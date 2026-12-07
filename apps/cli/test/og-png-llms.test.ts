/**
 * [INPUT]: depends on node:fs/promises, node:path, vitest, ./fixtures.js, and ../src/index.js
 * [OUTPUT]: verifies deterministic 1200x630 OG PNG rasterization (bundled OFL fonts), Time-Lapse Frames OG brand mark, and compiled /llms.txt & /llms-full.txt GEO completeness
 * [POS]: apps/cli/test regression suite for OG PNG rasterizer and GEO Markdown index generator
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  compileMuseumSiteData,
  rasterizeOgSvgToPng,
  resolveBundledOgFontFiles,
} from "../src/index.js";
import { createFixtureContent, writeFixtureRepo } from "./fixtures.js";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

describe("OG PNG rasterizer & GEO llms*.txt compilation", () => {
  it("resolves all bundled OFL fonts and rasterizes 1200x630 PNGs alongside SVGs with Time-Lapse Frames mark", async () => {
    const fonts = resolveBundledOgFontFiles();
    expect(fonts.length).toBeGreaterThanOrEqual(5);

    const fixture = createFixtureContent();
    fixture.models[0] = {
      ...fixture.models[0]!,
      checkpointId: "DeepSeek-R1-0528",
      apiAliases: ["deepseek-reasoner", "deepseek-r1"],
      aliasDriftNote: {
        zh: "公开别名已指向固定权重快照。",
        en: "Public alias pinned to a concrete checkpoint snapshot.",
      },
    };

    fixture.exhibits[0] = {
      ...fixture.exhibits[0]!,
      keyId: "modelapse-curator-2026-v1",
    };

    const repoRoot = await writeFixtureRepo(tempDirs, fixture);
    const pair = generateKeyPairSync("ed25519");
    const pubPem = pair.publicKey
      .export({ type: "spki", format: "pem" })
      .toString();
    await writeFile(
      join(repoRoot, "content", "signing-keys.json"),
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
      ) + "\n",
      "utf8",
    );

    const compiled = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
    });

    expect(compiled.ogPngCount).toBe(compiled.ogCardCount);
    expect(compiled.ogPngCount).toBe(26);

    // Check Time-Lapse Frames brand mark & new brand copy in SVG, plus valid 1200x630 PNG binary
    const homeZhSvg = await readFile(join(compiled.ogDir, "home-zh.svg"), "utf8");
    expect(homeZhSvg).toContain('fill-rule="evenodd"');
    expect(homeZhSvg).toContain("AI 模型演化与经典实测数字博物馆");
    expect(homeZhSvg).not.toContain("AI 烟花模型与模板测试数字博物馆");

    const samplePngs = [
      "home-zh.png",
      "home-en.png",
      "curators-zh.png",
      "curators-en.png",
      "models/gpt-4-0314-zh.png",
      "templates/pelican-svg-en.png",
      "journal/farewell-gpt4-0314-en.png",
    ];
    for (const relPath of samplePngs) {
      const buf = await readFile(join(compiled.ogDir, ...relPath.split("/")));
      expect(buf.subarray(0, 8).equals(PNG_MAGIC), relPath).toBe(true);
      expect(buf.readUInt32BE(16), `${relPath} width`).toBe(1200);
      expect(buf.readUInt32BE(20), `${relPath} height`).toBe(630);
    }

    // Synchronous rasterizer also emits a valid 1200x630 PNG
    const syncPng = rasterizeOgSvgToPng(homeZhSvg, fonts);
    expect(syncPng.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
    expect(syncPng.readUInt32BE(16)).toBe(1200);
    expect(syncPng.readUInt32BE(20)).toBe(630);

    // Verify compiled /llms.txt and /llms-full.txt content
    const llmsTxt = await readFile(compiled.llmsTxtPath, "utf8");
    expect(llmsTxt).toContain("# Modelapse");
    expect(llmsTxt).toContain("The Time-Lapse Museum of AI Models");
    expect(llmsTxt).toContain("https://modelapse.com/en/models/deepseek-r1");
    expect(llmsTxt).toContain("DeepSeek-R1-0528");
    expect(llmsTxt).toContain("https://github.com/imwarn/modelapse");

    const llmsFullTxt = await readFile(compiled.llmsFullTxtPath, "utf8");
    expect(llmsFullTxt).toContain("# Modelapse — Complete Archival Index");
    expect(llmsFullTxt).toContain("DeepSeek-R1-0528");
    expect(llmsFullTxt).toContain("deepseek-reasoner");
    expect(llmsFullTxt).toContain("Public alias pinned to a concrete checkpoint snapshot.");
    expect(llmsFullTxt).toContain("modelapse-curator-2026-v1");
    expect(llmsFullTxt).toContain("https://modelapse.com/data/signing-keys.json");

    // Direct pure builders match compiled output
    expect(
      buildLlmsTxt({
        catalog: compiled.catalog,
        exhibitsByModel: compiled.exhibitsByModel,
        exhibitsByTemplate: compiled.exhibitsByTemplate,
      }),
    ).toBe(llmsTxt);
    expect(
      buildLlmsFullTxt({
        catalog: compiled.catalog,
        exhibitsByModel: compiled.exhibitsByModel,
        exhibitsByTemplate: compiled.exhibitsByTemplate,
      }),
    ).toContain("# Modelapse — Complete Archival Index");

    // Chinese home poster breaks cleanly at clause punctuation without splitting "谢幕"
    expect(homeZhSvg).toContain("延时见证 AI 模型的代际跃迁，</text>");
    expect(homeZhSvg).toContain("为每一代高光与谢幕留痕。</text>");

    // Incremental recompilation skips re-rasterizing unchanged PNG cards
    expect(compiled.ogPngRasterizedCount).toBe(26);
    expect(compiled.ogPngSkippedCount).toBe(0);

    const incremental = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
    });
    expect(incremental.ogPngCount).toBe(26);
    expect(incremental.ogPngRasterizedCount).toBe(0);
    expect(incremental.ogPngSkippedCount).toBe(26);

    // Explicit forceOgPng re-rasterizes all cards even when SVGs are unchanged
    const forced = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
      forceOgPng: true,
    });
    expect(forced.ogPngRasterizedCount).toBe(26);
    expect(forced.ogPngSkippedCount).toBe(0);
  });
});
