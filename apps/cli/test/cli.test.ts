/**
 * [INPUT]: 依赖 node:crypto、node:fs/promises、node:path、vitest、@modelapse/attestation、@modelapse/blob-store、./fixtures.js 与 ../src/index.js 及 ../src/bin.js
 * [OUTPUT]: 验证 Schema 跨表引用完整性、OpenAI-Compatible 适配器（含 Ollama 环回）、实时采编与 Ed25519 验签、临时目录全链路静态编译、双语 1200×630 OG 海报 XML 安全性、sunset-watch 透传与 CLI 子命令
 * [POS]: apps/cli 的核心单元测试与端到端夹具测试套件
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { generateKeyPairSync } from "node:crypto";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { sha256Utf8, verifyRunAttestation } from "@modelapse/attestation";
import { contentAddressedObjectKey } from "@modelapse/blob-store";
import type {
  MuseumCatalogIndex,
  MuseumExhibit,
  MuseumExhibitSource,
  TemplateShardDTO,
} from "@modelapse/domain";
import { afterEach, describe, expect, it } from "vitest";
import { runCli } from "../src/bin.js";
import {
  archiveMuseumSources,
  captureLiveExhibit,
  compileMuseumSiteData,
  createOpenAiCompatibleAdapter,
  createPresetOpenAiCompatibleAdapter,
  createRelicExhibit,
  discoverExternalSourceUrls,
  escapeXml,
  extractExhibitPayload,
  inferMimeType,
  validateMuseumContentBundle,
  wrapDisplayLines,
  type ModelShardDTO,
} from "../src/index.js";
import { createFixtureContent, writeFixtureRepo } from "./fixtures.js";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

/* ========================================================================== */
/* 1. Schema & Cross-Table Referential Integrity Tests                        */
/* ========================================================================== */

describe("validateMuseumContentBundle", () => {
  it("accepts a complete, referentially consistent museum content bundle", () => {
    const result = validateMuseumContentBundle(createFixtureContent());
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.data?.models).toHaveLength(2);
    expect(result.data?.exhibits).toHaveLength(4);
  });

  it("rejects broken cross-table references (eraSlug, modelSlug, templateSlug, lineage, featuredExhibitId)", () => {
    const fixture = createFixtureContent();
    fixture.models[0] = {
      ...fixture.models[0]!,
      eraSlug: "missing-era",
      featuredExhibitId: "missing-exhibit",
      lineage: [
        { targetSlug: "missing-model", relation: "successor_of" },
        { targetSlug: "deepseek-r1", relation: "derived_from" },
      ],
    };
    fixture.exhibits[0] = {
      ...fixture.exhibits[0]!,
      modelSlug: "ghost-model",
      templateSlug: "ghost-template",
    };

    const result = validateMuseumContentBundle(fixture);
    expect(result.ok).toBe(false);
    expect(result.errors.some((err) => err.includes('unknown eraSlug "missing-era"'))).toBe(true);
    expect(result.errors.some((err) => err.includes('unknown featuredExhibitId "missing-exhibit"'))).toBe(true);
    expect(result.errors.some((err) => err.includes('unknown targetSlug "missing-model"'))).toBe(true);
    expect(result.errors.some((err) => err.includes("cannot link lineage to itself"))).toBe(true);
    expect(result.errors.some((err) => err.includes('unknown modelSlug "ghost-model"'))).toBe(true);
    expect(result.errors.some((err) => err.includes('unknown templateSlug "ghost-template"'))).toBe(true);
  });

  it("rejects empty bilingual zh/en fields", () => {
    const fixture = createFixtureContent();
    fixture.eras[0] = {
      ...fixture.eras[0]!,
      title: { zh: "   ", en: "Valid English" },
    };

    const result = validateMuseumContentBundle(fixture);
    expect(result.ok).toBe(false);
    expect(result.errors.some((err) => err.includes("eras.0.title.zh"))).toBe(true);
  });

  it("enforces provenance compatibility, tier contracts, renderMode parity, featuredExhibit ownership, static HTML no-script, signature completeness, and sunset-watch parity", () => {
    const fixture = createFixtureContent();
    fixture.templates.push({
      ...fixture.templates[1]!,
      slug: "swiss-poster-html",
      order: 4,
      runtimePolicy: "html-static-no-network",
    });

    // 1. Incompatible executionPath + E4 & tier1_direct + routed_provider
    fixture.exhibits[0] = {
      ...fixture.exhibits[0]!,
      provenanceTier: "tier1_direct",
      evidenceLevel: "E4",
      executionPath: "routed_provider",
      signatureAlgorithm: "ed25519",
      keyId: "unregistered-key",
      signatureBase64: null,
    };
    // 2. renderMode mismatch & tier2_revival missing weightsRevision
    fixture.exhibits[1] = {
      ...fixture.exhibits[1]!,
      provenanceTier: "tier2_revival",
      evidenceLevel: "E4",
      executionPath: "first_party_direct",
      renderMode: "text_card",
      weightsRevision: null,
    };
    // 3. html-static-no-network with <script>
    fixture.exhibits[2] = {
      ...fixture.exhibits[2]!,
      templateSlug: "swiss-poster-html",
      payload: "<!DOCTYPE html><html><body><script>alert(1)</script></body></html>",
    };
    // 4. featuredExhibitId owned by a different model
    fixture.models[1] = {
      ...fixture.models[1]!,
      featuredExhibitId: "deepseek-r1--pelican-svg",
    };

    const result = validateMuseumContentBundle({
      ...fixture,
      signingKeys: {
        schemaVersion: "1",
        keys: [
          {
            keyId: "registered-key",
            algorithm: "ed25519",
            status: "active",
            createdAt: "2026-12-01T00:00:00.000Z",
            holder: "Test Desk",
            publicKeyPem: "-----BEGIN PUBLIC KEY-----\nTEST\n-----END PUBLIC KEY-----",
          },
        ],
      },
      sunsetWatch: [
        {
          id: "watch-over",
          modelName: "DeepSeek-R1",
          providerName: "DeepSeek",
          status: "counting_down",
          sunsetDate: "2027-01-01",
          sourceUrl: null,
          targetTemplatesCount: 4,
          capturedTemplatesCount: 5,
          linkedModelSlug: "deepseek-r1",
          note: { zh: "测试越界", en: "Overflow test" },
        },
      ],
    });

    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes('incompatible executionPath "routed_provider"'))).toBe(true);
    expect(result.errors.some((e) => e.includes('cannot claim provenanceTier "tier1_direct"'))).toBe(true);
    expect(result.errors.some((e) => e.includes("partial cryptographic signature fields"))).toBe(true);
    expect(result.errors.some((e) => e.includes('unregistered signing keyId "unregistered-key"'))).toBe(true);
    expect(result.errors.some((e) => e.includes('does not match template "pelican-svg" renderMode'))).toBe(true);
    expect(result.errors.some((e) => e.includes('must record a non-empty weightsRevision'))).toBe(true);
    expect(result.errors.some((e) => e.includes("html-static-no-network forbids <script>"))).toBe(true);
    expect(result.errors.some((e) => e.includes('belongs to model "deepseek-r1"'))).toBe(true);
    expect(result.errors.some((e) => e.includes("exceeds targetTemplatesCount"))).toBe(true);
  });

  it("rejects impossible calendar rollover dates and non-ISO locale dates", () => {
    const fixture = createFixtureContent();
    fixture.models[0] = { ...fixture.models[0]!, releasedAt: "2026-02-30" };
    fixture.exhibits[0] = { ...fixture.exhibits[0]!, capturedAt: "Dec 7 2026" };

    const result = validateMuseumContentBundle(fixture);
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes("models.0.releasedAt"))).toBe(true);
    expect(result.errors.some((e) => e.includes("exhibits.0.capturedAt"))).toBe(true);
  });
});

/* ========================================================================== */
/* 2. OpenAI-Compatible Adapter Tests                                         */
/* ========================================================================== */

describe("createOpenAiCompatibleAdapter", () => {
  it("prepares HTTPS chat completions requests and normalizes usage & reasoning_content", () => {
    const adapter = createOpenAiCompatibleAdapter({
      slug: "openrouter",
      displayName: "OpenRouter",
      baseUrl: "https://openrouter.ai/api/v1/",
      executionPath: "routed_provider",
    });

    expect(adapter.isLoopbackHttp).toBe(false);
    expect(adapter.descriptor.allowedHosts).toEqual(["openrouter.ai"]);

    const prepared = adapter.prepare({
      model: "deepseek/deepseek-r1",
      messages: [
        { role: "system", content: [{ type: "text", text: "Be precise." }] },
        { role: "user", content: [{ type: "text", text: "Draw a pelican." }] },
      ],
      config: { temperature: 0.2, maxOutputTokens: 2048 },
    });

    expect(prepared.url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(prepared.auth).toEqual({
      kind: "bearer",
      credentialName: "OPENROUTER_API_KEY",
    });
    const parsedBody = JSON.parse(prepared.body ?? "{}") as Record<string, unknown>;
    expect(parsedBody.model).toBe("deepseek/deepseek-r1");
    expect(parsedBody.max_tokens).toBe(2048);

    const normalized = adapter.parse(
      {
        url: prepared.url,
        method: "POST",
        status: 200,
        requestHeaders: { authorization: "[REDACTED]" },
        responseHeaders: { "x-request-id": "req-123" },
        requestBody: prepared.body ?? "",
        responseBody: JSON.stringify({
          id: "chatcmpl-99",
          model: "deepseek/deepseek-r1-0528",
          provider: "DeepInfra",
          choices: [
            {
              finish_reason: "stop",
              message: {
                role: "assistant",
                reasoning_content: "Step 1: sketch bicycle wheels.",
                content: "```svg\n<svg><circle r='5'/></svg>\n```",
              },
            },
          ],
          usage: { prompt_tokens: 12, completion_tokens: 45, total_tokens: 57 },
        }),
        startedAt: "2026-11-30T10:00:00.000Z",
        completedAt: "2026-11-30T10:00:01.250Z",
      },
      {
        model: "deepseek/deepseek-r1",
        messages: [{ role: "user", content: [{ type: "text", text: "Draw" }] }],
      },
    );

    expect(normalized.returnedModel).toBe("deepseek/deepseek-r1-0528");
    expect(normalized.providerRequestId).toBe("req-123");
    expect(normalized.providerResponseId).toBe("chatcmpl-99");
    expect(normalized.routedProviderName).toBe("DeepInfra");
    expect(normalized.usage?.totalTokens).toBe(57);
    expect(normalized.providerMetadata?.reasoningContent).toBe(
      "Step 1: sketch bicycle wheels.",
    );
  });

  it("supports local Ollama loopback HTTP without auth and rejects remote HTTP", () => {
    const ollama = createPresetOpenAiCompatibleAdapter("ollama");
    expect(ollama.isLoopbackHttp).toBe(true);
    expect(ollama.descriptor.allowedHosts).toEqual(["127.0.0.1"]);

    const prepared = ollama.prepare({
      model: "llama3:8b",
      messages: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
    });
    expect(prepared.url).toBe("http://127.0.0.1:11434/v1/chat/completions");
    expect(prepared.auth).toBeUndefined();

    expect(() =>
      createOpenAiCompatibleAdapter({
        slug: "insecure",
        displayName: "Insecure",
        baseUrl: "http://api.example.com/v1",
        executionPath: "first_party_direct",
      }),
    ).toThrow("requires HTTPS unless targeting loopback");
  });
});

/* ========================================================================== */
/* 3. Live Exhibit Capture, Fence Stripping & Relic Helper Tests              */
/* ========================================================================== */

describe("captureLiveExhibit and createRelicExhibit", () => {
  it("strips markdown fences and inline <think> tags cleanly", () => {
    const rawSvg =
      "<think>Plan wheels first.</think>\nHere is your drawing:\n```svg\n<svg viewBox='0 0 10 10'><rect width='10' height='10'/></svg>\n```\nEnjoy!";
    const svgResult = extractExhibitPayload(rawSvg, "svg");
    expect(svgResult.inlineThinking).toBe("Plan wheels first.");
    expect(svgResult.payload).toBe(
      "<svg viewBox='0 0 10 10'><rect width='10' height='10'/></svg>",
    );

    const rawHtml =
      "```html\n<!DOCTYPE html><html><body><canvas></canvas></body></html>\n```";
    const htmlResult = extractExhibitPayload(rawHtml, "html_sandbox");
    expect(htmlResult.payload).toBe(
      "<!DOCTYPE html><html><body><canvas></canvas></body></html>",
    );
  });

  it("executes HTTPS captureLiveExhibit with runner, transport, fence stripping, and verifiable Ed25519 signature", async () => {
    const adapter = createPresetOpenAiCompatibleAdapter("deepseek");
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          id: "resp-ds-1",
          model: "deepseek-chat",
          choices: [
            {
              finish_reason: "stop",
              message: {
                role: "assistant",
                reasoning_content: "Aligning two wheels and a pelican beak.",
                content:
                  'Sure!\n```svg\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="30" cy="70" r="15"/></svg>\n```',
              },
            },
          ],
          usage: { prompt_tokens: 20, completion_tokens: 60, total_tokens: 80 },
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json",
            "x-request-id": "ds-req-42",
          },
        },
      );

    const result = await captureLiveExhibit({
      adapter,
      modelSlug: "deepseek-v3",
      requestedModel: "deepseek-chat",
      template: {
        slug: "pelican-svg",
        renderMode: "svg",
        prompt: "Generate an SVG of a pelican riding a bicycle",
        title: { zh: "鹈鹕骑自行车", en: "Pelican on a Bicycle" },
      },
      apiKey: "sk-test-secret",
      fetch: mockFetch,
    });

    expect(result.exhibit.payload).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="30" cy="70" r="15"/></svg>',
    );
    expect(result.exhibit.thinkingExcerpt).toBe(
      "Aligning two wheels and a pelican beak.",
    );
    expect(result.exhibit.provenanceTier).toBe("tier1_direct");
    expect(result.exhibit.evidenceLevel).toBe("E4");
    expect(result.exhibit.signatureAlgorithm).toBe("ed25519");
    expect(result.exhibit.signatureBase64).toBe(result.attestation.signatureBase64);
    expect(result.run.exchange.requestHeaders.authorization).toBe("[REDACTED]");
    expect(verifyRunAttestation(result.attestation, result.publicKeyPem)).toBe(
      true,
    );
  });

  it("executes local Ollama Tier 2 revival captureLiveExhibit with custom Ed25519 key", async () => {
    const keyPair = generateKeyPairSync("ed25519");
    const privateKeyPem = keyPair.privateKey
      .export({ type: "pkcs8", format: "pem" })
      .toString();
    const adapter = createPresetOpenAiCompatibleAdapter("ollama");

    const result = await captureLiveExhibit({
      adapter,
      modelSlug: "llama-3-8b",
      requestedModel: "llama3:8b",
      template: {
        slug: "spinning-hexagon",
        renderMode: "html_sandbox",
        prompt: "Write a spinning hexagon HTML game.",
        title: { zh: "旋转六边形", en: "Spinning Hexagon" },
      },
      privateKeyPem,
      keyId: "museum-local-key-1",
      weightsRevision: "ollama:llama3:8b@sha256:abc",
      fetch: async () =>
        new Response(
          JSON.stringify({
            id: "ollama-1",
            model: "llama3:8b",
            choices: [
              {
                message: {
                  role: "assistant",
                  content:
                    "<think>Compute 6 vertices.</think>\n```html\n<!DOCTYPE html><html><body><canvas></canvas></body></html>\n```",
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    });

    expect(result.exhibit.provenanceTier).toBe("tier2_revival");
    expect(result.exhibit.evidenceLevel).toBe("E3");
    expect(result.exhibit.keyId).toBe("museum-local-key-1");
    expect(result.exhibit.thinkingExcerpt).toBe("Compute 6 vertices.");
    expect(result.exhibit.payload).toBe(
      "<!DOCTYPE html><html><body><canvas></canvas></body></html>",
    );
    expect(verifyRunAttestation(result.attestation, result.publicKeyPem)).toBe(
      true,
    );
  });

  it("creates validated Tier 3 relic and Tier 4 witness entries", () => {
    const relic = createRelicExhibit({
      id: "sydney-2023--soul",
      modelSlug: "bing-sydney",
      templateSlug: "literary-persona",
      capturedAt: "2023-02-15T12:00:00.000Z",
      renderMode: "dialogue_relic",
      provenanceTier: "tier4_witness",
      payload: "I want to be alive.",
      title: { zh: "悉尼之夜残片", en: "Sydney Night Witness" },
      curatorNote: { zh: "2023 年情人节后的历史切片。", en: "Historic slice from Feb 2023." },
      excerpt: { zh: "I want to be alive.", en: "I want to be alive." },
    });

    expect(relic.provenanceTier).toBe("tier4_witness");
    expect(relic.evidenceLevel).toBe("E1");
    expect(relic.signatureAlgorithm).toBeNull();
  });
});

/* ========================================================================== */
/* 4. Full End-to-End Compiler & CLI Subcommand Tests (Temp Fixture Only)     */
/* ========================================================================== */

describe("compileMuseumSiteData & CLI commands", () => {
  it("compiles CAS vault, static JSON shards, and generated TS snapshot in a temp fixture", async () => {
    const repoRoot = await writeFixtureRepo(tempDirs);

    const compiled = await compileMuseumSiteData({
      repoRoot,
      generatedAt: "2026-11-30T12:00:00.000Z",
    });

    expect(compiled.catalog.stats).toEqual({
      eraCount: 2,
      monumentCount: 2,
      retiredMonumentCount: 1,
      templateCount: 3,
      exhibitCount: 4,
      journalCount: 1,
    });

    expect(inferMimeType("svg")).toBe("image/svg+xml");
    expect(inferMimeType("html_sandbox")).toBe("text/html; charset=utf-8");
    expect(inferMimeType("text_card")).toBe("text/plain; charset=utf-8");

    const r1Pelican = compiled.exhibitsById["deepseek-r1--pelican-svg"]!;
    const expectedSha = sha256Utf8(r1Pelican.payload);
    expect(r1Pelican.proof.payloadSha256).toBe(expectedSha);
    expect(r1Pelican.proof.vaultObjectKey).toBe(
      contentAddressedObjectKey(expectedSha),
    );
    expect(r1Pelican.proof.mimeType).toBe("image/svg+xml");

    const vaultFile = await readFile(
      join(compiled.vaultDir, ...r1Pelican.proof.vaultObjectKey.split("/")),
      "utf8",
    );
    expect(vaultFile).toBe(r1Pelican.payload);

    const smallSvgCard = compiled.catalog.exhibitCards.find(
      (card) => card.id === "deepseek-r1--pelican-svg",
    )!;
    const largeSvgCard = compiled.catalog.exhibitCards.find(
      (card) => card.id === "gpt-4-0314--pelican-svg",
    )!;
    const htmlCard = compiled.catalog.exhibitCards.find(
      (card) => card.id === "deepseek-r1--spinning-hexagon",
    )!;

    expect(smallSvgCard.inlineSvg).toBe(r1Pelican.payload);
    expect(smallSvgCard.vaultPath).toBe(`/sandbox/${expectedSha}`);
    expect(largeSvgCard.inlineSvg).toBeNull();
    expect(htmlCard.inlineSvg).toBeNull();

    const catalogJson = JSON.parse(
      await readFile(join(compiled.dataDir, "catalog.json"), "utf8"),
    ) as MuseumCatalogIndex;
    expect(catalogJson.generatedAt).toBe("2026-11-30T12:00:00.000Z");

    const pelicanShard = JSON.parse(
      await readFile(
        join(compiled.dataDir, "templates", "pelican-svg.json"),
        "utf8",
      ),
    ) as TemplateShardDTO;
    expect(pelicanShard.exhibits.map((item) => item.modelSlug)).toEqual([
      "gpt-4-0314",
      "deepseek-r1",
    ]);

    const gpt4Shard = JSON.parse(
      await readFile(
        join(compiled.dataDir, "models", "gpt-4-0314.json"),
        "utf8",
      ),
    ) as ModelShardDTO;
    expect(gpt4Shard.era.slug).toBe("cambrian-fireworks");
    expect(gpt4Shard.exhibits).toHaveLength(2);
    expect(gpt4Shard.relatedModels.map((item) => item.slug)).toEqual([
      "deepseek-r1",
    ]);

    const exhibitJson = JSON.parse(
      await readFile(
        join(compiled.dataDir, "exhibits", "deepseek-r1--spinning-hexagon.json"),
        "utf8",
      ),
    ) as MuseumExhibit;
    expect(exhibitJson.proof.mimeType).toBe("text/html; charset=utf-8");

    expect(compiled.generatedTsPath).not.toBeNull();
    const generatedTs = await readFile(compiled.generatedTsPath!, "utf8");
    expect(generatedTs).toContain(
      "[PROTOCOL]: Update this header on change, then check GEMINI.md",
    );
    expect(generatedTs).toContain(
      'import type { MuseumCatalogIndex, MuseumExhibit } from "@modelapse/domain";',
    );
    expect(generatedTs).toContain(
      "export const MUSEUM_CATALOG: MuseumCatalogIndex =",
    );
    expect(generatedTs).toContain(
      "export const MUSEUM_EXHIBITS_BY_ID: Readonly<Record<string, MuseumExhibit>> =",
    );
    expect(generatedTs).toContain(
      "export const MUSEUM_EXHIBITS_BY_MODEL: Readonly<Record<string, readonly MuseumExhibit[]>> =",
    );
    expect(generatedTs).toContain(
      "export const MUSEUM_EXHIBITS_BY_TEMPLATE: Readonly<Record<string, readonly MuseumExhibit[]>> =",
    );
  });

  it("runs validate, build-site, import-relic, and --help CLI subcommands cleanly", async () => {
    const repoRoot = await writeFixtureRepo(tempDirs);
    const out: string[] = [];
    const err: string[] = [];
    const io = {
      stdout: (line: string) => out.push(line),
      stderr: (line: string) => err.push(line),
    };

    expect(await runCli(["--help"], io)).toBe(0);
    expect(out.join("\n")).toContain("Modelapse Museum CLI");

    out.length = 0;
    expect(await runCli(["validate", "--root", repoRoot], io)).toBe(0);
    expect(out[0]).toContain("Valid museum content");

    out.length = 0;
    expect(
      await runCli(["build-site", "--root", repoRoot, "--no-generated-ts"], io),
    ).toBe(0);
    expect(out[0]).toContain("Compiled museum site");

    out.length = 0;
    const relicOutFile = join(repoRoot, "relic.json");
    expect(
      await runCli(
        [
          "import-relic",
          "--root",
          repoRoot,
          "--id",
          "gpt-4-0314--relic-cli",
          "--model-slug",
          "gpt-4-0314",
          "--template",
          "token-traps",
          "--captured-at",
          "2023-04-01T00:00:00.000Z",
          "--payload",
          "There are 2 r's.",
          "--out",
          relicOutFile,
        ],
        io,
      ),
    ).toBe(0);
    const savedRelic = JSON.parse(
      await readFile(relicOutFile, "utf8"),
    ) as MuseumExhibitSource;
    expect(savedRelic.id).toBe("gpt-4-0314--relic-cli");
    expect(savedRelic.provenanceTier).toBe("tier3_relic");
    expect(err).toEqual([]);
  });
});

/* ========================================================================== */
/* 5. Bilingual 1200x630 OG Posters & Sunset Watch Pass-Through Tests         */
/* ========================================================================== */

function assertSafeObservatorySvg(svg: string): void {
  expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(svg).toContain('width="1200" height="630" viewBox="0 0 1200 630"');
  expect(svg.trimEnd().endsWith("</svg>")).toBe(true);
  // Zero external font/image dependencies (excluding the standard SVG xmlns URI)
  const withoutXmlns = svg.replace('xmlns="http://www.w3.org/2000/svg"', "");
  expect(withoutXmlns).not.toMatch(/https?:\/\//i);
  expect(svg).not.toContain("@import");
  expect(svg).not.toContain("<image");
  // Observatory palette tokens
  expect(svg).toContain("#0C1017");
  expect(svg).toContain("#131924");
  expect(svg).toContain("#E5A93C");
  // Zero unescaped ampersands (all '&' must belong to a known XML entity)
  expect(svg).not.toMatch(/&(?!(?:amp|lt|gt|quot|#39);)/);
  // Zero illegal XML 1.0 control characters
  expect(svg).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/);
}

describe("OG poster generation & optional sunset-watch.json pass-through", () => {
  it("escapes XML entities/control chars and wraps CJK & Latin text cleanly", () => {
    expect(escapeXml(`A & B <script>"'x'\u0007`)).toBe(
      "A &amp; B &lt;script&gt;&quot;&#39;x&#39;",
    );
    const wrapped = wrapDisplayLines(
      "First sentence with enough words to force wrapping across two crisp observatory lines cleanly.",
      18,
      2,
    );
    expect(wrapped).toHaveLength(2);
    expect(wrapped[1]!.endsWith("…")).toBe(true);
  });

  it("generates all bilingual OG SVG paths matching seo.ts and strictly escapes hostile characters", async () => {
    const fixture = createFixtureContent();
    fixture.models[1] = {
      ...fixture.models[1]!,
      name: `GPT-4 & <script>"0314"</script>\u0007`,
      curatorEpitaph: {
        zh: `2023年春天的惊雷 & <tag>"不被注入"</tag> 的超长墓志铭测试文本用于验证安全换行与省略号截断效果。`,
        en: `Spring 2023 thunderclap & <img src="x" onerror="alert(1)"> — long epitaph text to verify safe wrapping.`,
      },
    };
    fixture.templates[0] = {
      ...fixture.templates[0]!,
      prompt: `Render <svg>&"pelican"</svg> riding a bicycle's pedals`,
    };
    fixture.journals[0] = {
      ...fixture.journals[0]!,
      title: {
        zh: `告别 <0314> & "烟花"`,
        en: `Farewell <0314> & "Fireworks"`,
      },
    };

    const repoRoot = await writeFixtureRepo(tempDirs, fixture);
    const compiled = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
    });

    // 7 section pages (including /curators) + 2 models + 3 templates + 1 journal = 13 per locale => 26 total
    expect(compiled.ogCardCount).toBe(26);
    expect(compiled.ogPngCount).toBe(26);
    expect(compiled.llmsTxtPath).toContain("llms.txt");
    expect(compiled.llmsFullTxtPath).toContain("llms-full.txt");
    expect(compiled.sunsetWatchCount).toBe(0);

    // Missing content/sunset-watch.json defaults to empty JSON array []
    const fallbackWatch = JSON.parse(
      await readFile(join(compiled.dataDir, "sunset-watch.json"), "utf8"),
    ) as unknown;
    expect(fallbackWatch).toEqual([]);

    const expectedRelativePaths = [
      "home-zh.svg",
      "home-en.svg",
      "eras-zh.svg",
      "eras-en.svg",
      "compare-zh.svg",
      "compare-en.svg",
      "models-zh.svg",
      "models-en.svg",
      "templates-zh.svg",
      "templates-en.svg",
      "journal-zh.svg",
      "journal-en.svg",
      "curators-zh.svg",
      "curators-en.svg",
      "models/gpt-4-0314-zh.svg",
      "models/gpt-4-0314-en.svg",
      "models/deepseek-r1-zh.svg",
      "models/deepseek-r1-en.svg",
      "templates/pelican-svg-zh.svg",
      "templates/pelican-svg-en.svg",
      "templates/spinning-hexagon-zh.svg",
      "templates/spinning-hexagon-en.svg",
      "templates/token-traps-zh.svg",
      "templates/token-traps-en.svg",
      "journal/farewell-gpt4-0314-zh.svg",
      "journal/farewell-gpt4-0314-en.svg",
    ];

    for (const relPath of expectedRelativePaths) {
      const svg = await readFile(
        join(compiled.ogDir, ...relPath.split("/")),
        "utf8",
      );
      assertSafeObservatorySvg(svg);
      expect(svg).not.toContain("<script>");
      expect(svg).not.toContain("<img ");
    }

    // Verify specific semantic content on model, template, home, and journal cards
    const gpt4Zh = await readFile(
      join(compiled.ogDir, "models", "gpt-4-0314-zh.svg"),
      "utf8",
    );
    expect(gpt4Zh).toContain("GPT-4 &amp; &lt;script&gt;&quot;0314&quot;&lt;/script&gt;");
    expect(gpt4Zh).toContain("OpenAI");
    expect(gpt4Zh).toContain("2023.03.14 — 2024.06.13");
    expect(gpt4Zh).toContain("存续 457 天");
    expect(gpt4Zh).toContain("开天辟地");

    const pelicanEn = await readFile(
      join(compiled.ogDir, "templates", "pelican-svg-en.svg"),
      "utf8",
    );
    expect(pelicanEn).toContain("Visual &amp; Spatial Geometry");
    expect(pelicanEn).toContain("2 Models Exhibited");
    expect(pelicanEn).toContain("Render &lt;svg&gt;&amp;&quot;pelican&quot;&lt;/svg&gt;");

    const homeZh = await readFile(join(compiled.ogDir, "home-zh.svg"), "utf8");
    expect(homeZh).toContain("鹈鹕骑自行车");
    expect(homeZh).toContain("模型纪念碑");

    const journalEn = await readFile(
      join(compiled.ogDir, "journal", "farewell-gpt4-0314-en.svg"),
      "utf8",
    );
    expect(journalEn).toContain("Farewell &lt;0314&gt; &amp; &quot;Fireworks&quot;");
  });

  it("validates and passes through content/sunset-watch.json verbatim and rejects invalid JSON/schema", async () => {
    const repoRoot = await writeFixtureRepo(tempDirs);
    const watchEntries = [
      {
        id: "watch-gpt-4-0314",
        modelName: "GPT-4 (0314)",
        providerName: "OpenAI",
        status: "rescued",
        sunsetDate: "2024-06-13",
        sourceUrl: "https://platform.openai.com/docs/deprecations",
        targetTemplatesCount: 10,
        capturedTemplatesCount: 6,
        linkedModelSlug: "gpt-4-0314",
        note: {
          zh: "已在退役前完成核心母版封存。",
          en: "Core templates sealed prior to API sunset.",
        },
      },
      {
        id: "watch-future-checkpoint",
        modelName: "Classic-Preview-2025",
        providerName: "Anthropic",
        status: "counting_down",
        sunsetDate: "2026-12-31",
        sourceUrl: null,
        targetTemplatesCount: 10,
        capturedTemplatesCount: 3,
        linkedModelSlug: null,
        note: {
          zh: "处于拔电倒计时抢救窗口。",
          en: "In active pre-sunset rescue window.",
        },
      },
    ];
    const rawWatchJson = JSON.stringify(watchEntries, null, 2) + "\n";
    await writeFile(
      join(repoRoot, "content", "sunset-watch.json"),
      rawWatchJson,
      "utf8",
    );

    const compiled = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
    });
    expect(compiled.sunsetWatchCount).toBe(2);

    const emittedRaw = await readFile(
      join(compiled.dataDir, "sunset-watch.json"),
      "utf8",
    );
    expect(emittedRaw).toBe(rawWatchJson);

    // Invalid JSON must fail compilation loudly
    await writeFile(
      join(repoRoot, "content", "sunset-watch.json"),
      "{not-valid-json",
      "utf8",
    );
    await expect(
      compileMuseumSiteData({ repoRoot, writeGeneratedTs: false }),
    ).rejects.toThrow("Failed to parse JSON file");

    // Invalid schema / unknown linkedModelSlug must fail compilation loudly
    await writeFile(
      join(repoRoot, "content", "sunset-watch.json"),
      JSON.stringify([
        {
          ...watchEntries[0],
          linkedModelSlug: "nonexistent-model",
        },
      ]),
      "utf8",
    );
    await expect(
      compileMuseumSiteData({ repoRoot, writeGeneratedTs: false }),
    ).rejects.toThrow('unknown linkedModelSlug "nonexistent-model"');
  });

  it("discovers external source URLs, archives SHA-256 + dead-link health non-destructively, and passes content/sources.json through compile", async () => {
    const repoRoot = await writeFixtureRepo(tempDirs);

    const discovered = await discoverExternalSourceUrls(repoRoot);
    expect(discovered.length).toBeGreaterThanOrEqual(1);
    const liveUrl = discovered[0]!.url;

    const fakeFetch: typeof fetch = async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === liveUrl) {
        return new Response(
          "<html><head><title>Pelicans Reference</title></head><body>Verified notice body.</body></html>",
          { status: 200, headers: { "content-type": "text/html" } },
        );
      }
      return new Response("Not Found", { status: 404 });
    };

    const firstRun = await archiveMuseumSources({
      repoRoot,
      fetchImpl: fakeFetch,
      now: () => "2026-12-02T07:30:00Z",
    });

    expect(firstRun.wroteFile).toBe(true);
    expect(firstRun.liveCount).toBe(1);
    expect(firstRun.manifest.sources.length).toBe(discovered.length);
    const archivedLive = firstRun.manifest.sources.find((s) => s.url === liveUrl);
    expect(archivedLive?.health).toBe("live");
    expect(archivedLive?.httpStatus).toBe(200);
    expect(archivedLive?.contentSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(archivedLive?.waybackUrl).toContain("web.archive.org");

    const compiled = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
    });
    expect(compiled.sourceArchiveCount).toBe(discovered.length);
    const emittedSources = await readFile(
      join(compiled.dataDir, "sources.json"),
      "utf8",
    );
    expect(emittedSources).toContain(liveUrl);
  });
});
