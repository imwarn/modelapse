/**
 * [INPUT]: depends on node:fs/promises, node:path, vitest, @modelapse/domain chronicle contracts, ../src/chronicle-schema.js, ../src/compiler.js, and ./fixtures.js
 * [OUTPUT]: verifies optional chronicle schema validation, orphan/self-link/duplicate/missing-archived-slug rejection, static public/data/chronicle.json compilation, chronological sorting, and llms*.txt endpoint indexing
 * [POS]: apps/cli/test dedicated chronicle validation & compilation suite (separate file keeping cli.test.ts <= 800 lines)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  CHRONICLE_PRIORITY_META,
  PRE_DAWN_ERA,
  chronicleRelationTypes,
  preservationPriorities,
  type ChronicleManifest,
} from "@modelapse/domain";
import { afterEach, describe, expect, it } from "vitest";
import { validateChronicleManifest } from "../src/chronicle-schema.js";
import {
  compileMuseumSiteData,
  validateMuseumRepository,
} from "../src/compiler.js";
import { writeFixtureRepo } from "./fixtures.js";

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await rm(dir, { recursive: true, force: true });
    }
  }
});

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function createValidChronicleFixture(): ChronicleManifest {
  return {
    schemaVersion: "1",
    generatedAt: "2026-12-02",
    rubric: {
      P0: {
        label: { zh: "P0 紧急抢救", en: "P0 Imminent Extinction" },
        summary: { zh: "即将停服的闭源窗口", en: "Imminent closed shutdown" },
        action: { zh: "立即直连采集", en: "Capture immediately via API" },
      },
      P1: {
        label: { zh: "P1 当下必采", en: "P1 Active Frontier" },
        summary: { zh: "现役高价值旗舰", en: "Active frontier landmark" },
        action: { zh: "排期锁定快照采集", en: "Schedule pinned snapshot capture" },
      },
      P2: {
        label: { zh: "P2 权重永生", en: "P2 Open-Weight Revival" },
        summary: { zh: "公开权重可随时复现", en: "Open weights preserved on hubs" },
        action: { zh: "排期本地权重复活", en: "Queue Tier 2 local revival" },
      },
      P3: {
        label: { zh: "P3 绝版化石", en: "P3 Extinct Fossil" },
        summary: { zh: "已永久停服的闭源模型", en: "Permanently retired closed API" },
        action: { zh: "收集社区考古遗物", en: "Collect Tier 3/4 community relics" },
      },
    },
    // Intentionally out of chronological order to verify compiler sorting.
    models: [
      {
        slug: "deepseek-r1",
        name: "DeepSeek-R1",
        provider: { slug: "deepseek", name: "DeepSeek" },
        swimlane: "deepseek",
        family: "DeepSeek",
        eraSlug: "reasoning-awakening",
        releasedAt: "2025-01-20",
        datePrecision: "day",
        status: "weights_archived",
        retiredAt: null,
        sunsetAnnouncedAt: null,
        openWeights: true,
        license: "MIT",
        architecture: "MoE (671B total / 37B active)",
        parameterScale: "671B MoE",
        contextWindow: "128K",
        modalities: ["text"],
        checkpointIds: ["deepseek-ai/DeepSeek-R1"],
        lineage: [
          {
            targetSlug: "deepseek-v3",
            relation: "specialized_from",
            note: { zh: "基于 V3-Base 纯 RL 后训练", en: "Pure RL post-training on V3-Base" },
          },
          {
            targetSlug: "gpt-4-0314",
            relation: "same_generation_as",
          },
        ],
        significance: {
          zh: "开源慢思考分水岭。",
          en: "Open-weight reasoning watershed.",
        },
        preservation: {
          priority: "P2",
          reason: { zh: "馆内已封存核心标本且权重开源永存。", en: "Archived monument with MIT weights on HuggingFace." },
          captureChannel: "archived_complete",
          sunsetDeadline: null,
        },
        sources: ["https://huggingface.co/deepseek-ai/DeepSeek-R1"],
        confidence: "modelapse_existing",
      },
      {
        slug: "deepseek-r1-distill-qwen-32b",
        name: "DeepSeek-R1-Distill-Qwen-32B",
        provider: { slug: "deepseek", name: "DeepSeek" },
        swimlane: "deepseek",
        family: "DeepSeek",
        eraSlug: "reasoning-awakening",
        releasedAt: "2025-01-20",
        datePrecision: "day",
        status: "weights_archived",
        retiredAt: null,
        openWeights: true,
        license: "MIT",
        architecture: "Dense Transformer",
        parameterScale: "32B",
        contextWindow: "128K",
        modalities: ["text"],
        checkpointIds: ["deepseek-ai/DeepSeek-R1-Distill-Qwen-32B"],
        lineage: [
          {
            targetSlug: "deepseek-r1",
            relation: "distilled_from",
            note: { zh: "由 R1 800K 思维链样本蒸馏而来", en: "Distilled from 800K R1 reasoning traces" },
          },
        ],
        significance: {
          zh: "证明推理能力可跨架构高效蒸馏。",
          en: "Demonstrated cross-architecture reasoning distillation.",
        },
        preservation: {
          priority: "P2",
          reason: { zh: "开源权重永存，可排期 Tier 2 本地采集。", en: "Open weights preserved; queue Tier 2 local capture." },
          captureChannel: "tier2_open_weights",
        },
        sources: ["https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-32B"],
        confidence: "verified",
      },
      {
        slug: "gpt-4o-2024-05-13",
        name: "GPT-4o (2024-05-13)",
        provider: { slug: "openai", name: "OpenAI" },
        swimlane: "openai",
        family: "GPT-4",
        eraSlug: "context-price-wars",
        releasedAt: "2024-05-13",
        datePrecision: "day",
        status: "sunset_announced",
        retiredAt: null,
        sunsetAnnouncedAt: "2026-10-01",
        openWeights: false,
        license: "Proprietary",
        architecture: "Omni Multimodal Transformer",
        parameterScale: "Undisclosed",
        contextWindow: "128K",
        modalities: ["text", "image", "audio"],
        checkpointIds: ["gpt-4o-2024-05-13"],
        lineage: [
          {
            targetSlug: "gpt-4-0314",
            relation: "successor_of",
          },
        ],
        significance: {
          zh: "首个原生全模态旗舰快照。",
          en: "First native omni-modal flagship snapshot.",
        },
        preservation: {
          priority: "P0",
          reason: { zh: "官方已公告退服窗口，急需补齐剩余母版。", en: "Official sunset announced; urgently complete remaining templates." },
          captureChannel: "e4_direct_api",
          sunsetDeadline: "2026-12-31",
        },
        sources: ["https://platform.openai.com/docs/deprecations"],
        confidence: "verified",
      },
      {
        slug: "deepseek-v3",
        name: "DeepSeek-V3",
        provider: { slug: "deepseek", name: "DeepSeek" },
        swimlane: "deepseek",
        family: "DeepSeek",
        eraSlug: "reasoning-awakening",
        releasedAt: "2024-12-26",
        datePrecision: "day",
        status: "weights_archived",
        retiredAt: null,
        openWeights: true,
        license: "DeepSeek Model License",
        architecture: "MLA + DeepSeekMoE",
        parameterScale: "671B MoE",
        contextWindow: "128K",
        modalities: ["text"],
        checkpointIds: ["deepseek-ai/DeepSeek-V3"],
        lineage: [
          {
            targetSlug: "transformer-2017",
            relation: "forked_from",
          },
        ],
        significance: {
          zh: "以极低训练成本刷新开源通用底座上限。",
          en: "Redefined open-weight frontier cost efficiency.",
        },
        preservation: {
          priority: "P2",
          reason: { zh: "开源权重已归档于 HuggingFace。", en: "Open weights preserved on HuggingFace." },
          captureChannel: "tier2_open_weights",
        },
        sources: ["https://huggingface.co/deepseek-ai/DeepSeek-V3"],
        confidence: "verified",
      },
      {
        slug: "gpt-4-0314",
        name: "GPT-4 (0314)",
        provider: { slug: "openai", name: "OpenAI" },
        swimlane: "openai",
        family: "GPT-4",
        eraSlug: "cambrian-fireworks",
        releasedAt: "2023-03-14",
        datePrecision: "day",
        status: "retired",
        retiredAt: "2024-06-13",
        openWeights: false,
        license: "Proprietary",
        architecture: "MoE Transformer (rumored)",
        parameterScale: "Undisclosed",
        contextWindow: "8K / 32K",
        modalities: ["text"],
        checkpointIds: ["gpt-4-0314"],
        lineage: [
          {
            targetSlug: "transformer-2017",
            relation: "successor_of",
          },
        ],
        significance: {
          zh: "2023 年春天的通用智能坐标。",
          en: "Spring 2023 general capability landmark.",
        },
        preservation: {
          priority: "P3",
          reason: { zh: "API 已永久停服，馆内保存考古切片。", en: "API permanently shut down; archived via relics." },
          captureChannel: "tier3_archival_relic",
        },
        sources: ["https://platform.openai.com/docs/deprecations"],
        confidence: "modelapse_existing",
      },
      {
        slug: "transformer-2017",
        name: "Transformer (Attention Is All You Need)",
        provider: { slug: "google-research", name: "Google Research" },
        swimlane: "precursors",
        family: "Transformer",
        eraSlug: "pre-dawn",
        releasedAt: "2017-06-12",
        datePrecision: "day",
        status: "retired",
        retiredAt: null,
        openWeights: false,
        license: "Research Paper",
        architecture: "Encoder-Decoder Self-Attention",
        parameterScale: "65M–213M",
        contextWindow: "512",
        modalities: ["text"],
        checkpointIds: [],
        lineage: [],
        significance: {
          zh: "现代大语言模型共同的架构根系。",
          en: "Architectural root of all modern LLMs.",
        },
        preservation: {
          priority: "P3",
          reason: { zh: "奠基论文坐标，仅作为谱系根系记录。", en: "Foundational paper root node." },
          captureChannel: "tier4_witness",
        },
        sources: ["https://arxiv.org/abs/1706.03762"],
        confidence: "verified",
      },
    ],
  };
}

describe("domain chronicle contracts & CLI chronicle validation/compilation", () => {
  it("exposes PRE_DAWN_ERA, all 7 ChronicleRelationTypes, and complete P0-P3 metadata from @modelapse/domain", () => {
    expect(PRE_DAWN_ERA.slug).toBe("pre-dawn");
    expect(PRE_DAWN_ERA.order).toBe(0);
    expect(chronicleRelationTypes).toContain("distilled_from");
    expect(chronicleRelationTypes).toContain("forked_from");
    expect(chronicleRelationTypes).toHaveLength(7);

    for (const priority of preservationPriorities) {
      const meta = CHRONICLE_PRIORITY_META[priority];
      expect(meta.priority).toBe(priority);
      expect(meta.badgeLabel.zh.length).toBeGreaterThan(0);
      expect(meta.badgeLabel.en.length).toBeGreaterThan(0);
      expect(meta.actionGuidance.en.length).toBeGreaterThan(0);
    }
  });

  it("keeps content/chronicle/index.json optional so existing repos without chronicle pass validation and compilation untouched", async () => {
    const repoRoot = await writeFixtureRepo(tempDirs);

    const validation = await validateMuseumRepository(repoRoot);
    expect(validation.ok).toBe(true);
    expect(validation.data?.chronicle).toBeUndefined();

    const compiled = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
      generatedAt: "2026-12-02T00:00:00.000Z",
    });

    expect(compiled.chronicleModelCount).toBe(0);
    expect(await pathExists(join(compiled.dataDir, "chronicle.json"))).toBe(false);

    const llmsTxt = await readFile(compiled.llmsTxtPath, "utf8");
    expect(llmsTxt).not.toContain("/data/chronicle.json");
  });

  it("validates and compiles content/chronicle/index.json into sorted apps/web/public/data/chronicle.json and indexes it in llms*.txt without polluting archived monuments", async () => {
    const repoRoot = await writeFixtureRepo(tempDirs);
    const chronicle = createValidChronicleFixture();

    await mkdir(join(repoRoot, "content", "chronicle"), { recursive: true });
    await writeFile(
      join(repoRoot, "content", "chronicle", "index.json"),
      JSON.stringify(chronicle, null, 2),
      "utf8",
    );

    const validation = await validateMuseumRepository(repoRoot);
    expect(validation.ok).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(validation.data?.chronicle?.models).toHaveLength(6);

    const compiled = await compileMuseumSiteData({
      repoRoot,
      writeGeneratedTs: false,
      generatedAt: "2026-12-02T00:00:00.000Z",
    });

    // Archived monuments count must stay strictly at the 2 fixture monuments (zero pollution).
    expect(compiled.catalog.stats.monumentCount).toBe(2);
    expect(compiled.chronicleModelCount).toBe(6);

    const publicChroniclePath = join(compiled.dataDir, "chronicle.json");
    expect(await pathExists(publicChroniclePath)).toBe(true);

    const emitted = JSON.parse(
      await readFile(publicChroniclePath, "utf8"),
    ) as ChronicleManifest;
    expect(emitted.schemaVersion).toBe("1");
    expect(emitted.models.map((item) => item.slug)).toEqual([
      "transformer-2017",
      "gpt-4-0314",
      "gpt-4o-2024-05-13",
      "deepseek-v3",
      "deepseek-r1",
      "deepseek-r1-distill-qwen-32b",
    ]);

    const llmsTxt = await readFile(compiled.llmsTxtPath, "utf8");
    expect(llmsTxt).toContain("https://modelapse.com/data/chronicle.json");
    expect(llmsTxt).toContain("6 open and closed AI models");

    const llmsFullTxt = await readFile(compiled.llmsFullTxtPath, "utf8");
    expect(llmsFullTxt).toContain(
      "- Full AI Model Chronicle JSON (6 models): https://modelapse.com/data/chronicle.json",
    );
  });

  it("rejects orphan targetSlug references, self-links, duplicate slugs, missing archived slugs, and invalid enums", async () => {
    const base = createValidChronicleFixture();

    // 1. Orphan lineage targetSlug
    const withOrphan: ChronicleManifest = {
      ...base,
      models: base.models.map((item) =>
        item.slug === "gpt-4-0314"
          ? {
              ...item,
              lineage: [{ targetSlug: "nonexistent-ancestor", relation: "successor_of" }],
            }
          : item,
      ),
    };
    const orphanRes = validateChronicleManifest(
      withOrphan,
      new Set(["gpt-4-0314", "deepseek-r1"]),
    );
    expect(orphanRes.ok).toBe(false);
    expect(
      orphanRes.errors.some((e) =>
        e.includes('references unknown targetSlug "nonexistent-ancestor"'),
      ),
    ).toBe(true);

    // 2. Self-link rejection
    const withSelfLink: ChronicleManifest = {
      ...base,
      models: base.models.map((item) =>
        item.slug === "deepseek-v3"
          ? {
              ...item,
              lineage: [{ targetSlug: "deepseek-v3", relation: "forked_from" }],
            }
          : item,
      ),
    };
    const selfRes = validateChronicleManifest(
      withSelfLink,
      new Set(["gpt-4-0314", "deepseek-r1"]),
    );
    expect(selfRes.ok).toBe(false);
    expect(
      selfRes.errors.some((e) => e.includes("cannot link lineage to itself")),
    ).toBe(true);

    // 3. Duplicate chronicle slug rejection
    const withDuplicate: ChronicleManifest = {
      ...base,
      models: [...base.models, base.models[0]!],
    };
    const dupRes = validateChronicleManifest(
      withDuplicate,
      new Set(["gpt-4-0314", "deepseek-r1"]),
    );
    expect(dupRes.ok).toBe(false);
    expect(
      dupRes.errors.some((e) => e.includes("Duplicate chronicle model slug")),
    ).toBe(true);

    // 4. Missing archived model monument slug (end-to-end via validateMuseumRepository)
    const repoRoot = await writeFixtureRepo(tempDirs);
    const missingArchived: ChronicleManifest = {
      ...base,
      models: base.models
        .filter((item) => item.slug !== "deepseek-r1")
        .map((item) => ({
          ...item,
          lineage: item.lineage.filter((edge) => edge.targetSlug !== "deepseek-r1"),
        })),
    };
    await mkdir(join(repoRoot, "content", "chronicle"), { recursive: true });
    await writeFile(
      join(repoRoot, "content", "chronicle", "index.json"),
      JSON.stringify(missingArchived, null, 2),
      "utf8",
    );

    const missingRes = await validateMuseumRepository(repoRoot);
    expect(missingRes.ok).toBe(false);
    expect(
      missingRes.errors.some((e) =>
        e.includes('Chronicle is missing archived model monument "deepseek-r1"'),
      ),
    ).toBe(true);

    // 5. Invalid enum (bad eraSlug) fails Zod validation
    const invalidEra = {
      ...base,
      models: [
        {
          ...base.models[0]!,
          eraSlug: "invalid-era-slug",
        },
      ],
    };
    const eraRes = validateChronicleManifest(invalidEra);
    expect(eraRes.ok).toBe(false);
    expect(eraRes.errors.some((e) => e.includes("chronicle.models.0.eraSlug"))).toBe(
      true,
    );

    // 6. Directed lineage cycle & duplicate edge are rejected
    const cyclic = {
      ...base,
      models: base.models.map((item) => {
        if (item.slug === "deepseek-v3") {
          return {
            ...item,
            lineage: [
              ...item.lineage,
              { targetSlug: "deepseek-r1", relation: "successor_of" as const },
              { targetSlug: "deepseek-r1", relation: "successor_of" as const },
            ],
          };
        }
        return item;
      }),
    };
    const cyclicRes = validateChronicleManifest(cyclic);
    expect(cyclicRes.ok).toBe(false);
    expect(
      cyclicRes.errors.some((e) => e.includes("Chronicle directed lineage cycle detected")),
    ).toBe(true);
    expect(
      cyclicRes.errors.some((e) => e.includes("has duplicate lineage edge")),
    ).toBe(true);
  });
});
