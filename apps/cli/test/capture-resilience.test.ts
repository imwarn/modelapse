/**
 * [INPUT]: 依赖 node:crypto、node:fs/promises、node:path、vitest、./fixtures.js 与 ../src/index.js
 * [OUTPUT]: 验证 x-ds-trace-id/eo-log-uuid/server-timing 头提取、Gemini/Gemma 思考配置与 400 回退、<thought> 提取、防截断与 429/5xx 重试、以及 checkpointId/apiAliases/signing-keys.json 编译透传
 * [POS]: apps/cli 的 Stage 1 韧性与快照溯源契约测试套件，避免单测试文件超过 800 行
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { generateKeyPairSync } from "node:crypto";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MuseumExhibit } from "@modelapse/domain";
import { afterEach, describe, expect, it } from "vitest";
import {
  captureLiveExhibit,
  compileMuseumSiteData,
  createPresetOpenAiCompatibleAdapter,
  extractExhibitPayload,
  validateExhibitPayload,
} from "../src/index.js";
import { createFixtureContent, writeFixtureRepo } from "./fixtures.js";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

describe("Stage 1 adapter headers, Gemini thinking & resilience retries", () => {
  it("captures DeepSeek x-ds-trace-id / eo-log-uuid / server-timing and maps providerRequestId/ResponseId", async () => {
    const adapter = createPresetOpenAiCompatibleAdapter("deepseek");
    const prepared = adapter.prepare({
      model: "deepseek-flash",
      messages: [{ role: "user", content: [{ type: "text", text: "Hi" }] }],
      config: { maxOutputTokens: 2048, reasoningEffort: "low" },
    });
    expect(prepared.capture.responseHeaderAllowlist).toEqual(
      expect.arrayContaining(["x-ds-trace-id", "eo-log-uuid", "server-timing"]),
    );

    const result = await captureLiveExhibit({
      adapter,
      modelSlug: "deepseek-v4-1-flash",
      requestedModel: "deepseek-flash",
      template: {
        slug: "token-traps",
        renderMode: "text_card",
        prompt: "9.11 or 9.9?",
        title: { zh: "化石题", en: "Fossil" },
      },
      apiKey: "sk-test",
      retryBaseDelayMs: 0,
      fetch: async () =>
        new Response(
          JSON.stringify({
            id: "resp-ds-999",
            model: "deepseek-flash",
            choices: [
              {
                finish_reason: "stop",
                message: {
                  role: "assistant",
                  reasoning_content: "9.90 > 9.11",
                  content: "9.9",
                },
              },
            ],
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "x-ds-trace-id": "ds-trace-abc",
              "eo-log-uuid": "eo-uuid-xyz",
            },
          },
        ),
    });

    expect(result.exhibit.providerRequestId).toBe("ds-trace-abc");
    expect(result.exhibit.providerResponseId).toBe("resp-ds-999");
    expect(result.exhibit.thinkingExcerpt).toBe("9.90 > 9.11");
  });

  it("extracts <thought> blocks from Gemini/Gemma and handles Gemma thinking_level omission + 400 fallback", async () => {
    const extracted = extractExhibitPayload(
      "<thought>Check place values first.</thought>\n9.9 is larger.",
      "text_card",
    );
    expect(extracted.inlineThinking).toBe("Check place values first.");
    expect(extracted.payload).toBe("9.9 is larger.");

    const gemini = createPresetOpenAiCompatibleAdapter("gemini");
    const geminiBody = JSON.parse(
      gemini.prepare({
        model: "gemini-3.8-flash",
        messages: [{ role: "user", content: [{ type: "text", text: "Hi" }] }],
        config: { reasoningEffort: "low" },
      }).body ?? "{}",
    ) as Record<string, unknown>;
    expect(geminiBody.reasoning_effort).toBeUndefined();
    expect(geminiBody.extra_body).toEqual({
      google: {
        thinking_config: { include_thoughts: true, thinking_level: "low" },
      },
    });

    const gemmaBody = JSON.parse(
      gemini.prepare({
        model: "gemma-4-26b-a4b-it",
        messages: [{ role: "user", content: [{ type: "text", text: "Hi" }] }],
        config: { reasoningEffort: "low" },
      }).body ?? "{}",
    ) as Record<string, unknown>;
    expect(gemmaBody.extra_body).toEqual({
      google: { thinking_config: { include_thoughts: true } },
    });

    // If a model still rejects thinking_config with HTTP 400, captureLiveExhibit falls back cleanly
    let calls = 0;
    const seenBodies: Record<string, unknown>[] = [];
    const res = await captureLiveExhibit({
      adapter: gemini,
      modelSlug: "gemini-compat-test",
      requestedModel: "gemini-3.8-flash",
      template: {
        slug: "token-traps",
        renderMode: "text_card",
        prompt: "Hi",
        title: { zh: "测试", en: "Test" },
      },
      apiKey: "test-key",
      retryBaseDelayMs: 0,
      fetch: async (_url, init) => {
        calls += 1;
        seenBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
        if (calls === 1) {
          return new Response(
            JSON.stringify({
              error: { code: 400, message: "thinking_config not supported" },
            }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            id: "gem-resp-1",
            model: "gemini-3.8-flash",
            choices: [
              {
                finish_reason: "stop",
                message: {
                  role: "assistant",
                  content: "<thought>Quick check</thought>\nAll good.",
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      },
    });

    expect(calls).toBe(2);
    expect(seenBodies[0]?.extra_body).toBeDefined();
    expect(seenBodies[1]?.extra_body).toBeUndefined();
    expect(res.exhibit.payload).toBe("All good.");
    expect(res.exhibit.thinkingExcerpt).toBe("Quick check");
    expect(res.exhibit.providerResponseId).toBe("gem-resp-1");
  });

  it("retries transient HTTP 429/5xx and truncated/malformed SVG by escalating maxOutputTokens", async () => {
    expect(validateExhibitPayload("<svg><g></svg>", "svg", "stop").ok).toBe(false);
    expect(validateExhibitPayload("<html><body>hi", "html_sandbox", "stop").ok).toBe(false);

    const adapter = createPresetOpenAiCompatibleAdapter("deepseek");
    let attempt = 0;
    const requestedMaxTokens: number[] = [];

    const result = await captureLiveExhibit({
      adapter,
      modelSlug: "deepseek-v4-1-flash",
      requestedModel: "deepseek-flash",
      template: {
        slug: "pelican-svg",
        renderMode: "svg",
        prompt: "Draw a pelican",
        title: { zh: "鹈鹕", en: "Pelican" },
      },
      runConfig: { maxOutputTokens: 4096, reasoningEffort: "high" },
      apiKey: "sk-test",
      retryBaseDelayMs: 0,
      fetch: async (_url, init) => {
        attempt += 1;
        const parsed = JSON.parse(String(init?.body ?? "{}")) as {
          max_tokens?: number;
        };
        requestedMaxTokens.push(parsed.max_tokens ?? 0);
        if (attempt === 1) {
          return new Response("rate limited", { status: 429 });
        }
        if (attempt === 2) {
          return new Response(
            JSON.stringify({
              id: "trunc-1",
              model: "deepseek-flash",
              choices: [
                {
                  finish_reason: "length",
                  message: { role: "assistant", content: "```svg\n<svg><g>" },
                },
              ],
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            id: "ok-2",
            model: "deepseek-flash",
            choices: [
              {
                finish_reason: "stop",
                message: {
                  role: "assistant",
                  content:
                    '```svg\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>\n```',
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      },
    });

    expect(attempt).toBe(3);
    expect(requestedMaxTokens).toEqual([4096, 4096, 16384]);
    expect(result.exhibit.providerResponseId).toBe("ok-2");
    expect(result.exhibit.payload).toContain("</svg>");
  });

  it("compiles checkpointId/apiAliases/providerTrace and passes through signing-keys.json", async () => {
    const fixture = createFixtureContent();
    fixture.models[0] = {
      ...fixture.models[0]!,
      checkpointId: "DeepSeek-R1-0528",
      apiAliases: ["deepseek-reasoner", "deepseek-r1"],
      aliasDriftNote: {
        zh: "公开别名指向固定权重快照。",
        en: "Public alias pinned to a concrete weights checkpoint.",
      },
    };
    fixture.exhibits[0] = {
      ...fixture.exhibits[0]!,
      keyId: "modelapse-curator-2026-v1",
      providerRequestId: "ds-trace-001",
      providerResponseId: "resp-001",
    };

    const repoRoot = await writeFixtureRepo(tempDirs, fixture);
    const pair = generateKeyPairSync("ed25519");
    const pubPem = pair.publicKey
      .export({ type: "spki", format: "pem" })
      .toString();
    const signingKeysJson =
      JSON.stringify(
        {
          schemaVersion: "1",
          keys: [
            {
              keyId: "modelapse-curator-2026-v1",
              algorithm: "ed25519",
              status: "active",
              createdAt: "2026-12-01T00:00:00.000Z",
              holder: "Modelapse Curatorial Desk",
              publicKeyPem: pubPem,
            },
          ],
        },
        null,
        2,
      ) + "\n";

    await writeFile(
      join(repoRoot, "content", "signing-keys.json"),
      signingKeysJson,
      "utf8",
    );

    const compiled = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
    });

    expect(compiled.signingKeyCount).toBe(1);
    const emittedKeys = await readFile(
      join(compiled.dataDir, "signing-keys.json"),
      "utf8",
    );
    expect(emittedKeys).toBe(signingKeysJson);

    const exhibit = compiled.exhibitsById[fixture.exhibits[0]!.id] as MuseumExhibit;
    expect(exhibit.proof.providerRequestId).toBe("ds-trace-001");
    expect(exhibit.proof.providerResponseId).toBe("resp-001");
    expect(compiled.catalog.models.find((m) => m.slug === fixture.models[0]!.slug)?.checkpointId).toBe(
      "DeepSeek-R1-0528",
    );
  });

  it("streams SSE chat completions with keep-alive comments, aggregates reasoning + content deltas, and seals the verbatim wire transcript", async () => {
    const adapter = createPresetOpenAiCompatibleAdapter("deepseek", {
      stream: true,
    });
    const prepared = adapter.prepare({
      model: "deepseek-v4-pro",
      messages: [{ role: "user", content: [{ type: "text", text: "Draw SVG" }] }],
      config: { maxOutputTokens: 16384 },
    });
    const preparedBody = JSON.parse(prepared.body ?? "{}") as Record<
      string,
      unknown
    >;
    expect(preparedBody.stream).toBe(true);
    expect(preparedBody.stream_options).toEqual({ include_usage: true });
    expect(prepared.headers.accept).toBe("text/event-stream");

    const sseWire = [
      ": keep-alive",
      "",
      `data: ${JSON.stringify({
        id: "chatcmpl-sse-42",
        model: "deepseek-v4-pro",
        choices: [{ index: 0, delta: { reasoning_content: "Step 1: " }, finish_reason: null }],
      })}`,
      "",
      `data: ${JSON.stringify({
        id: "chatcmpl-sse-42",
        model: "deepseek-v4-pro",
        choices: [{ index: 0, delta: { reasoning_content: "isometric projection." }, finish_reason: null }],
      })}`,
      "",
      `data: ${JSON.stringify({
        id: "chatcmpl-sse-42",
        model: "deepseek-v4-pro",
        choices: [{ index: 0, delta: { content: "```svg\n<svg viewBox=\"0 0 10 10\">" }, finish_reason: null }],
      })}`,
      "",
      `data: ${JSON.stringify({
        id: "chatcmpl-sse-42",
        model: "deepseek-v4-pro",
        choices: [{ index: 0, delta: { content: "<circle cx=\"5\" cy=\"5\" r=\"4\"/></svg>\n```" }, finish_reason: "stop" }],
      })}`,
      "",
      `data: ${JSON.stringify({
        id: "chatcmpl-sse-42",
        model: "deepseek-v4-pro",
        choices: [],
        usage: { prompt_tokens: 18, completion_tokens: 120, total_tokens: 138 },
      })}`,
      "",
      "data: [DONE]",
      "",
    ].join("\n");

    const res = await captureLiveExhibit({
      adapter,
      modelSlug: "deepseek-v4-pro-0813",
      requestedModel: "deepseek-v4-pro",
      template: {
        slug: "isometric-watch-svg",
        renderMode: "svg",
        runtimePolicy: "svg-static",
        prompt: "Draw SVG",
        title: { zh: "机芯", en: "Watch" },
      },
      apiKey: "sk-test",
      retryBaseDelayMs: 0,
      fetch: async () =>
        new Response(sseWire, {
          status: 200,
          headers: {
            "content-type": "text/event-stream; charset=utf-8",
            "x-ds-trace-id": "ds-sse-trace-77",
          },
        }),
    });

    expect(res.exhibit.payload).toBe(
      '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
    );
    expect(res.exhibit.thinkingExcerpt).toBe("Step 1: isometric projection.");
    expect(res.exhibit.providerRequestId).toBe("ds-sse-trace-77");
    expect(res.exhibit.providerResponseId).toBe("chatcmpl-sse-42");
    expect(res.run.exchange.responseBody).toBe(sseWire);
    expect(res.run.normalized?.usage?.totalTokens).toBe(138);
    expect(res.run.normalized?.providerMetadata?.streamed).toBe(true);
  });
});
