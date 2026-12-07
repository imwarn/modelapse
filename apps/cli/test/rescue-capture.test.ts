/**
 * [INPUT]: 依赖 vitest、node:crypto、node:fs/promises、node:path、@modelapse/evidence-transport、../src/bin.js、../src/capture.js、../src/openai-compatible.js 与 ./fixtures.js
 * [OUTPUT]: 提供 Dec-11 抢救加固契约的 Vitest 离线回归测试（全量 mock fetch，零外网调用）
 * [POS]: apps/cli/test 的独立抢救采编测试套件，守护推理模型参数兼容、/v1/responses 自动路由与 SSE 聚合、环境变量签名密钥加载、Azure 经典/Foundry 端点与 fail-closed 防静默重定向
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { generateKeyPairSync } from "node:crypto";
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FetchLike } from "@modelapse/evidence-transport";
import { afterEach, describe, expect, it } from "vitest";
import { runCli } from "../src/bin.js";
import { resolvePrivateKeyPemFromEnv } from "../src/capture.js";
import {
  createOpenAiCompatibleAdapter,
  createPresetOpenAiCompatibleAdapter,
} from "../src/openai-compatible.js";
import { writeFixtureRepo } from "./fixtures.js";

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

async function makeTempRepo(): Promise<string> {
  return writeFixtureRepo(tempDirs);
}

function jsonResponse(payload: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("rescue capture hardening", () => {
  it("sends max_completion_tokens and omits unsupported temperature for o3 and gpt-5 models", () => {
    const adapter = createPresetOpenAiCompatibleAdapter("openai");

    for (const model of ["o3-2025-04-16", "gpt-5-2025-08-07"]) {
      const prepared = adapter.prepare({
        model,
        messages: [{ role: "user", content: [{ type: "text", text: "Count r's" }] }],
        config: { maxOutputTokens: 4096, temperature: 0.7, topP: 0.9, reasoningEffort: "high" },
      });
      const body = JSON.parse(prepared.body ?? "{}") as Record<string, unknown>;

      expect(prepared.url).toBe("https://api.openai.com/v1/chat/completions");
      expect(body.max_completion_tokens).toBe(4096);
      expect(body.max_tokens).toBeUndefined();
      expect(body.temperature).toBeUndefined();
      expect(body.top_p).toBeUndefined();
      expect(body.reasoning_effort).toBe("high");
    }
  });

  it("auto-routes o3-pro and gpt-5-pro to /v1/responses with SSE streaming and reasoning summary", async () => {
    const root = await makeTempRepo();

    for (const model of ["o3-pro-2025-06-10", "gpt-5-pro-2025-10-06"]) {
      let seenUrl = "";
      let seenBody: Record<string, unknown> = {};
      const ssePayload = [
        `event: response.reasoning_summary_text.delta\ndata: ${JSON.stringify({ type: "response.reasoning_summary_text.delta", delta: "Check letters in strawberry: " })}`,
        `event: response.reasoning_summary_text.delta\ndata: ${JSON.stringify({ type: "response.reasoning_summary_text.delta", delta: "s-t-r-a-w-b-e-r-r-y -> 3." })}`,
        `event: response.output_text.delta\ndata: ${JSON.stringify({ type: "response.output_text.delta", delta: "There are 3 " })}`,
        `event: response.output_text.delta\ndata: ${JSON.stringify({ type: "response.output_text.delta", delta: "letter r's in strawberry." })}`,
        `event: response.completed\ndata: ${JSON.stringify({ type: "response.completed", response: { id: `resp_${model}`, model, status: "completed", usage: { input_tokens: 12, output_tokens: 24, total_tokens: 36 } } })}`,
        "",
      ].join("\n\n");

      const mockFetch: FetchLike = async (input, init) => {
        seenUrl = String(input);
        seenBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return new Response(ssePayload, {
          status: 200,
          headers: { "content-type": "text/event-stream", "x-request-id": `req_${model}` },
        });
      };

      const stdout: string[] = [];
      const stderr: string[] = [];
      const code = await runCli(
        [
          "capture",
          "--root", root,
          "--provider", "openai",
          "--model", model,
          "--template", "token-traps",
          "--stream",
          "--reasoning-effort", "high",
          "--temperature", "0.5",
        ],
        {
          stdout: (line) => stdout.push(line),
          stderr: (line) => stderr.push(line),
          fetch: mockFetch,
          env: { OPENAI_API_KEY: "sk-test-responses" },
        },
      );

      expect(code, stderr.join("\n")).toBe(0);
      expect(seenUrl).toBe("https://api.openai.com/v1/responses");
      expect(seenBody.stream).toBe(true);
      expect(seenBody.temperature).toBeUndefined();
      expect(seenBody.reasoning).toEqual({ effort: "high" });

      const exhibit = JSON.parse(stdout.join("\n")) as Record<string, unknown>;
      expect(exhibit.payload).toBe("There are 3 letter r's in strawberry.");
      expect(exhibit.thinkingExcerpt).toBe("Check letters in strawberry: s-t-r-a-w-b-e-r-r-y -> 3.");
    }
  });

  it("auto-loads registered curator signing key from MODELAPSE_SIGNING_KEY_PEM_B64 when --key-file is omitted", async () => {
    const root = await makeTempRepo();
    const pair = generateKeyPairSync("ed25519");
    const privatePem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const publicPem = pair.publicKey.export({ type: "spki", format: "pem" }).toString();
    const b64Key = Buffer.from(privatePem, "utf8").toString("base64");

    expect(resolvePrivateKeyPemFromEnv({ env: { MODELAPSE_SIGNING_KEY_PEM_B64: b64Key } })).toBe(
      privatePem.trim(),
    );

    await writeFile(
      join(root, "content", "signing-keys.json"),
      JSON.stringify({
        schemaVersion: "1",
        keys: [
          {
            keyId: "curator-rescue-2026",
            algorithm: "ed25519",
            status: "active",
            createdAt: "2026-12-01T00:00:00.000Z",
            holder: "Rescue Test Desk",
            publicKeyPem: publicPem,
          },
        ],
      }),
      "utf8",
    );

    const mockFetch: FetchLike = async () =>
      jsonResponse(
        {
          id: "chatcmpl-keytest",
          model: "o3-2025-04-16",
          choices: [{ message: { role: "assistant", content: "3" }, finish_reason: "stop" }],
          usage: { prompt_tokens: 10, completion_tokens: 2, total_tokens: 12 },
        },
        { "x-request-id": "req-keytest" },
      );

    const stdout: string[] = [];
    const stderr: string[] = [];
    const code = await runCli(
      ["capture", "--root", root, "--provider", "openai", "--model", "o3-2025-04-16", "--template", "token-traps"],
      {
        stdout: (line) => stdout.push(line),
        stderr: (line) => stderr.push(line),
        fetch: mockFetch,
        env: { OPENAI_API_KEY: "sk-test-key", MODELAPSE_SIGNING_KEY_PEM_B64: b64Key },
      },
    );

    expect(code, stderr.join("\n")).toBe(0);
    const exhibit = JSON.parse(stdout.join("\n")) as { keyId: string; signatureBase64: string };
    expect(exhibit.keyId).toBe("curator-rescue-2026");
    expect(exhibit.signatureBase64.length).toBeGreaterThan(20);
  });

  it("supports Azure OpenAI classic ?api-version= + api-key header and Foundry /openai/v1 URL", () => {
    const classic = createOpenAiCompatibleAdapter({
      slug: "azure-openai",
      displayName: "Azure Classic",
      baseUrl: "https://demo-res.openai.azure.com/openai/deployments/o3-deploy",
      executionPath: "cloud_hosted",
      apiVersion: "2025-01-01-preview",
    });
    const classicReq = classic.prepare({
      model: "o3-2025-04-16",
      messages: [{ role: "user", content: [{ type: "text", text: "Hi" }] }],
      config: { maxOutputTokens: 2048, temperature: 0.4 },
    });
    expect(classicReq.url).toBe(
      "https://demo-res.openai.azure.com/openai/deployments/o3-deploy/chat/completions?api-version=2025-01-01-preview",
    );
    expect(classicReq.auth).toEqual({
      kind: "header",
      header: "api-key",
      credentialName: "AZURE_OPENAI_API_KEY",
    });
    const classicBody = JSON.parse(classicReq.body ?? "{}") as Record<string, unknown>;
    expect(classicBody.max_completion_tokens).toBe(2048);
    expect(classicBody.temperature).toBeUndefined();

    const foundry = createOpenAiCompatibleAdapter({
      slug: "azure-openai",
      displayName: "Azure Foundry",
      baseUrl: "https://demo-res.services.ai.azure.com/openai/v1",
      executionPath: "cloud_hosted",
    });
    const foundryReq = foundry.prepare({
      model: "gpt-5-2025-08-07",
      messages: [{ role: "user", content: [{ type: "text", text: "Hi" }] }],
      config: { maxOutputTokens: 1024 },
    });
    expect(foundryReq.url).toBe("https://demo-res.services.ai.azure.com/openai/v1/chat/completions");
    expect(foundryReq.auth).toEqual({
      kind: "bearer",
      credentialName: "AZURE_OPENAI_API_KEY",
    });
  });

  it("aborts fail-closed on --strict-model-match when returnedModel silently reroutes to another family", async () => {
    const root = await makeTempRepo();
    const mockFetch: FetchLike = async () =>
      jsonResponse({
        id: "chatcmpl-reroute",
        model: "gpt-4o-mini-2024-07-18",
        choices: [{ message: { role: "assistant", content: "3" }, finish_reason: "stop" }],
      });

    const stdout: string[] = [];
    const stderr: string[] = [];
    const code = await runCli(
      [
        "capture",
        "--root", root,
        "--provider", "openai",
        "--model", "o3-2025-04-16",
        "--template", "token-traps",
        "--strict-model-match",
      ],
      {
        stdout: (line) => stdout.push(line),
        stderr: (line) => stderr.push(line),
        fetch: mockFetch,
        env: { OPENAI_API_KEY: "sk-test-reroute" },
      },
    );

    expect(code).toBe(1);
    expect(stdout).toHaveLength(0);
    expect(stderr.join("\n")).toMatch(/o3-2025-04-16|gpt-4o-mini|mismatch|rerout/i);
  });

  it("blocks known silent-reroute direct API traps pre-flight before issuing any network request", async () => {
    const root = await makeTempRepo();
    let networkCalled = false;
    const mockFetch: FetchLike = async () => {
      networkCalled = true;
      return jsonResponse({});
    };

    const stderr: string[] = [];
    const code = await runCli(
      [
        "capture",
        "--root", root,
        "--provider", "xai",
        "--base-url", "https://api.x.ai/v1",
        "--api-key-env", "XAI_API_KEY",
        "--model", "grok-4-0709",
        "--template", "token-traps",
      ],
      {
        stdout: () => {},
        stderr: (line) => stderr.push(line),
        fetch: mockFetch,
        env: { XAI_API_KEY: "xai-test-key" },
      },
    );

    expect(code).toBe(1);
    expect(networkCalled).toBe(false);
    expect(stderr.join("\n")).toMatch(/silent-reroute trap|grok-4\.3|Azure AI Foundry/i);
  });
});
