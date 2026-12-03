/**
 * [INPUT]: 依赖 node:fs/promises、node:path、@modelapse/domain 的馆藏与编年史契约及常量（ARCHETYPE_LABELS/EXHIBIT_HALL_LABELS/PROVENANCE_TIER_META/computeLifespanDays/ChronicleManifest）及 ./schema.js 的 SigningKeyRegistry/SunsetWatchEntry 类型
 * [OUTPUT]: 导出 buildLlmsTxt、buildLlmsFullTxt 与 writeMuseumLlmsTxt，在编译期生成符合 llmstxt.org 规范的 /llms.txt 与全量结构化档案 /llms-full.txt（含可选 /data/chronicle.json 索引）
 * [POS]: apps/cli 的 GEO（生成式搜索引擎优化）索引生成器，由 compiler.ts 调度写入 apps/web/public/
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  ARCHETYPE_LABELS,
  EXHIBIT_HALL_LABELS,
  PROVENANCE_TIER_META,
  TEMPLATE_TIER_LABELS,
  computeLifespanDays,
  provenanceTiers,
  resolveTemplateTier,
  type ChronicleManifest,
  type MuseumCatalogIndex,
  type MuseumExhibit,
} from "@modelapse/domain";
import type { SigningKeyRegistry, SunsetWatchEntry } from "./schema.js";

const SITE_ORIGIN = "https://modelapse.com";
const REPOSITORY_URL = "https://github.com/imwarn/modelapse";

export interface BuildLlmsTxtInput {
  readonly catalog: MuseumCatalogIndex;
  readonly exhibitsByModel: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly exhibitsByTemplate: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly sunsetWatch?: readonly SunsetWatchEntry[] | undefined;
  readonly signingKeys?: SigningKeyRegistry | undefined;
  readonly chronicle?: ChronicleManifest | undefined;
}

export interface WriteLlmsTxtResult {
  readonly llmsTxtPath: string;
  readonly llmsFullTxtPath: string;
}

function formatDateDot(isoDate: string): string {
  return isoDate.slice(0, 10);
}

function formatStatus(status: string): string {
  if (status === "retired") return "retired";
  if (status === "sunset_announced") return "sunset scheduled";
  return "active";
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/* ========================================================================== */
/* /llms.txt — Concise Curated Index (llmstxt.org specification)              */
/* ========================================================================== */

export function buildLlmsTxt(input: BuildLlmsTxtInput): string {
  const { catalog, exhibitsByModel, exhibitsByTemplate } = input;
  const { stats } = catalog;
  const lines: string[] = [];

  lines.push("# Modelapse");
  lines.push("");
  lines.push(
    "> Modelapse — The Time-Lapse Museum of AI Models & Signature Tests (AI 模型演化与经典实测数字博物馆). A bilingual (Chinese & English), cookie-free archival museum preserving runnable, cryptographically verifiable specimens of landmark and retired AI models (2022–2026) evaluated under shared signature test templates.",
  );
  lines.push("");
  lines.push(
    `Modelapse tracks ${stats.monumentCount} model monuments (${stats.retiredMonumentCount} retired, ${stats.monumentCount - stats.retiredMonumentCount} active/sunset-scheduled), ${stats.templateCount} versioned signature test templates, ${stats.exhibitCount} sealed specimens across ${stats.eraCount} historical eras, and ${stats.journalCount} curatorial essays.`,
  );
  lines.push("");
  lines.push(
    `Every specimen is content-addressed by SHA-256, isolated inside zero-network sandboxes, and classified under a four-tier provenance framework (Tier 1 Direct Seal with Ed25519 signatures, Tier 2 Revived Open Weights, Tier 3 Archival Relics, Tier 4 Cultural Witnesses). Default Chinese pages live at ${SITE_ORIGIN}/ and English pages live under ${SITE_ORIGIN}/en. For complete model timelines, pinned checkpoint IDs, floating API alias drift records, and canonical prompts, read ${SITE_ORIGIN}/llms-full.txt.`,
  );
  lines.push("");

  lines.push("## Primary Navigation");
  lines.push("");
  lines.push(
    `- [Museum Hall (English)](${SITE_ORIGIN}/en): Interactive time-lapse stage ("One Prompt, Four Years"), sunset monuments, rescue radar, and full archive entry`,
  );
  lines.push(
    `- [博物馆大厅 (中文默认首页)](${SITE_ORIGIN}/): 中文主展厅、一题观四年延时舞台、退役模型墙与拔电抢救雷达`,
  );
  lines.push(
    `- [Six-Chapter AI Chronology](${SITE_ORIGIN}/en/eras): Chronological walkthrough of AI eras from 2022 to 2026 (中文: ${SITE_ORIGIN}/eras)`,
  );
  lines.push(
    `- [Model Monuments Directory](${SITE_ORIGIN}/en/models): Filterable directory of all ${stats.monumentCount} models with release/sunset lifespans and epitaphs (中文: ${SITE_ORIGIN}/models)`,
  );
  lines.push(
    `- [Signature Test Templates](${SITE_ORIGIN}/en/templates): All ${stats.templateCount} locked benchmark prompts across five exhibition halls (中文: ${SITE_ORIGIN}/templates)`,
  );
  lines.push(
    `- [Cross-Era Side-by-Side Compare](${SITE_ORIGIN}/en/compare): Compare 2–3 models from different eras on the exact same prompt (中文: ${SITE_ORIGIN}/compare)`,
  );
  lines.push(
    `- [Curatorial Journal & Obituaries](${SITE_ORIGIN}/en/journal): Long-form model obituaries, alias-drift studies, and curatorial essays (中文: ${SITE_ORIGIN}/journal)`,
  );
  lines.push(
    `- [Curators & AI Build Colophon](${SITE_ORIGIN}/en/curators): Living relay archive of human curator Warn and the successive AI models that built Modelapse (中文: ${SITE_ORIGIN}/curators)`,
  );
  lines.push("");

  lines.push("## Six-Chapter AI Chronology");
  lines.push("");
  for (const era of catalog.eras) {
    lines.push(
      `- [${String(era.order).padStart(2, "0")} · ${era.period} · ${era.title.en} (${era.title.zh})](${SITE_ORIGIN}/en/eras#${era.slug}): ${oneLine(era.definingShift.en)}`,
    );
  }
  lines.push("");

  lines.push("## Signature Test Templates");
  lines.push("");
  for (const template of catalog.templates) {
    const count = (exhibitsByTemplate[template.slug] ?? []).length;
    const hall = EXHIBIT_HALL_LABELS[template.hall].en;
    const tier = resolveTemplateTier(template);
    const tierTag =
      tier === "frontier"
        ? `${TEMPLATE_TIER_LABELS.frontier.en}${template.baselineEra ? ` (${template.baselineEra})` : ""}`
        : TEMPLATE_TIER_LABELS.core.en;
    lines.push(
      `- [${template.title.en} / ${template.title.zh}](${SITE_ORIGIN}/en/templates/${template.slug}): ${tierTag} · ${hall} · ${template.renderMode} · ${count} specimens — ${oneLine(template.subtitle.en)}`,
    );
  }
  lines.push("");

  lines.push("## Model Monuments");
  lines.push("");
  for (const model of catalog.models) {
    const count = (exhibitsByModel[model.slug] ?? []).length;
    const span = `${formatDateDot(model.releasedAt)}–${model.retiredAt ? formatDateDot(model.retiredAt) : "active"}`;
    const checkpointPart = model.checkpointId
      ? ` · checkpoint \`${model.checkpointId}\``
      : "";
    lines.push(
      `- [${model.name} (${model.provider.name})](${SITE_ORIGIN}/en/models/${model.slug}): ${span} (${formatStatus(model.status)}, ${count} specimens${checkpointPart}) — ${oneLine(model.curatorEpitaph.en)}`,
    );
  }
  lines.push("");

  lines.push("## Curatorial Journal & Obituaries");
  lines.push("");
  for (const article of catalog.journals) {
    lines.push(
      `- [${article.title.en} / ${article.title.zh}](${SITE_ORIGIN}/en/journal/${article.slug}): ${formatDateDot(article.publishedAt)} (${article.category}) — ${oneLine(article.summary.en)}`,
    );
  }
  lines.push("");

  lines.push("## Optional");
  lines.push("");
  lines.push(
    `- [Complete Structured Archival Index (llms-full.txt)](${SITE_ORIGIN}/llms-full.txt): Full bilingual model metadata, checkpoint IDs, floating API alias drift notes, verbatim canonical prompts, and Ed25519 verification keys`,
  );
  lines.push(
    `- [Ed25519 Signing Public Keys](${SITE_ORIGIN}/data/signing-keys.json): Active cryptographic verification keys for Tier 1 Direct Seal specimens`,
  );
  lines.push(
    `- [Static Catalog JSON](${SITE_ORIGIN}/data/catalog.json): Machine-readable index of eras, models, templates, exhibit cards, and journals`,
  );
  lines.push(
    `- [Sunset Rescue Watchlist JSON](${SITE_ORIGIN}/data/sunset-watch.json): Active countdown and archival rescue progress for retiring models`,
  );
  lines.push(
    `- [Curators & AI Build Colophon JSON](${SITE_ORIGIN}/data/curators.json): Structured relay archive of human curator Warn and the AI models that built Modelapse`,
  );
  lines.push(
    `- [Archived External Notices & Sources JSON](${SITE_ORIGIN}/data/sources.json): Link-rot-resistant ledger of official deprecation notices, open-weight repos, Wayback snapshots, and SHA-256 digests`,
  );
  if (input.chronicle && input.chronicle.models.length > 0) {
    lines.push(
      `- [Full AI Model Chronicle & Preservation Map JSON](${SITE_ORIGIN}/data/chronicle.json): Unbroken evolutionary lineage and P0–P3 imprint preservation triage across ${input.chronicle.models.length} open and closed AI models`,
    );
  }
  lines.push(`- [XML Sitemap](${SITE_ORIGIN}/sitemap.xml): Canonical bilingual page index`);
  lines.push(`- [Source Repository](${REPOSITORY_URL}): Open-source code, CLI, and curatorial dataset`);
  lines.push("");

  return lines.join("\n");
}

/* ========================================================================== */
/* /llms-full.txt — Complete Structured Museum Archive for AI Search & RAG    */
/* ========================================================================== */

export function buildLlmsFullTxt(input: BuildLlmsTxtInput): string {
  const { catalog, exhibitsByModel, exhibitsByTemplate, sunsetWatch, signingKeys } =
    input;
  const { stats } = catalog;
  const eraBySlug = new Map(catalog.eras.map((era) => [era.slug, era]));
  const lines: string[] = [];

  lines.push("# Modelapse — Complete Archival Index");
  lines.push("");
  lines.push(
    "> Modelapse — The Time-Lapse Museum of AI Models & Signature Tests (AI 模型演化与经典实测数字博物馆). Complete machine-readable Markdown reference covering every archived AI model monument, pinned checkpoint anchor, floating API alias drift study, verbatim signature prompt, cryptographic verification key, and curatorial essay.",
  );
  lines.push("");
  lines.push(`- Canonical Origin: ${SITE_ORIGIN}`);
  lines.push(`- Languages: Chinese default (${SITE_ORIGIN}/), English (${SITE_ORIGIN}/en)`);
  lines.push(`- Repository: ${REPOSITORY_URL}`);
  lines.push(`- Catalog Compiled At: ${catalog.generatedAt}`);
  lines.push(
    `- Collection Scale: ${stats.monumentCount} models (${stats.retiredMonumentCount} retired) · ${stats.templateCount} signature templates · ${stats.exhibitCount} archived specimens · ${stats.eraCount} eras · ${stats.journalCount} curatorial essays`,
  );
  lines.push("");

  lines.push("## Cryptographic Provenance & Verification");
  lines.push("");
  lines.push(
    `All live-captured Tier 1 specimens are hashed with SHA-256 and signed with Ed25519. Public verification keys are published at ${SITE_ORIGIN}/data/signing-keys.json.`,
  );
  lines.push("");
  if (signingKeys && signingKeys.keys.length > 0) {
    lines.push("### Published Ed25519 Verification Keys");
    lines.push("");
    for (const key of signingKeys.keys) {
      lines.push(
        `- \`${key.keyId}\` (${key.algorithm}, status: ${key.status}, holder: ${key.holder}, created: ${key.createdAt})`,
      );
    }
    lines.push("");
  }

  lines.push("### Four-Tier Provenance Framework");
  lines.push("");
  for (const tier of provenanceTiers) {
    const meta = PROVENANCE_TIER_META[tier];
    lines.push(
      `- **${meta.badgeLabel.en} / ${meta.badgeLabel.zh}** (\`${tier}\`, default evidence \`${meta.defaultEvidenceLevel}\`): ${meta.shortDescription.en} (${meta.shortDescription.zh})`,
    );
  }
  lines.push("");

  lines.push("## Six-Chapter AI Chronology");
  lines.push("");
  for (const era of catalog.eras) {
    lines.push(
      `### ${String(era.order).padStart(2, "0")}. ${era.title.en} / ${era.title.zh} (${era.period})`,
    );
    lines.push(`- URLs: ${SITE_ORIGIN}/en/eras#${era.slug} | ${SITE_ORIGIN}/eras#${era.slug}`);
    lines.push(`- Subtitle: ${era.subtitle.en} / ${era.subtitle.zh}`);
    lines.push(`- Defining Shift (EN): ${oneLine(era.definingShift.en)}`);
    lines.push(`- 时代拐点 (ZH): ${oneLine(era.definingShift.zh)}`);
    lines.push(`- Summary (EN): ${oneLine(era.summary.en)}`);
    lines.push(`- 章节综述 (ZH): ${oneLine(era.summary.zh)}`);
    lines.push("");
  }

  lines.push("## Signature Test Templates (Canonical Prompts & Observation Criteria)");
  lines.push("");
  for (const template of catalog.templates) {
    const exhibits = exhibitsByTemplate[template.slug] ?? [];
    const tier = resolveTemplateTier(template);
    const tierLine =
      tier === "frontier"
        ? `${TEMPLATE_TIER_LABELS.frontier.en} (${TEMPLATE_TIER_LABELS.frontier.zh})${template.baselineEra ? ` · Baseline Era: ${template.baselineEra}` : ""}`
        : `${TEMPLATE_TIER_LABELS.core.en} (${TEMPLATE_TIER_LABELS.core.zh})${template.baselineEra ? ` · Baseline Era: ${template.baselineEra}` : ""}`;
    lines.push(
      `### No.${String(template.order).padStart(2, "0")} ${template.title.en} / ${template.title.zh} (\`${template.slug}\`)`,
    );
    lines.push(
      `- URLs: ${SITE_ORIGIN}/en/templates/${template.slug} | ${SITE_ORIGIN}/templates/${template.slug}`,
    );
    lines.push(`- Tier: ${tierLine}`);
    lines.push(
      `- Hall: ${EXHIBIT_HALL_LABELS[template.hall].en} (${EXHIBIT_HALL_LABELS[template.hall].zh})`,
    );
    lines.push(
      `- Version: ${template.version} · Render Mode: ${template.renderMode} · Runtime Policy: ${template.runtimePolicy} · Specimens: ${exhibits.length}`,
    );
    lines.push(
      `- Origin: ${template.origin.author}${template.origin.sourceUrl ? ` (${template.origin.sourceUrl})` : ""}`,
    );
    lines.push(`- Curatorial Note (EN): ${oneLine(template.curatorialNote.en)}`);
    lines.push(`- 策展说明 (ZH): ${oneLine(template.curatorialNote.zh)}`);
    lines.push(`- What to Watch For (EN): ${oneLine(template.watchFor.en)}`);
    lines.push(`- 鉴赏看点 (ZH): ${oneLine(template.watchFor.zh)}`);
    lines.push("- Canonical Prompt:");
    lines.push("```text");
    lines.push(template.prompt.trim());
    lines.push("```");
    lines.push("");
  }

  lines.push("## Complete Model Monuments Registry");
  lines.push("");
  for (const model of catalog.models) {
    const era = eraBySlug.get(model.eraSlug);
    const exhibits = exhibitsByModel[model.slug] ?? [];
    const lifespanDays = computeLifespanDays(model.releasedAt, model.retiredAt);
    lines.push(`### ${model.name} — ${model.provider.name} (\`${model.slug}\`)`);
    lines.push(
      `- URLs: ${SITE_ORIGIN}/en/models/${model.slug} | ${SITE_ORIGIN}/models/${model.slug}`,
    );
    lines.push(
      `- Lifecycle: ${formatStatus(model.status)} · Released: ${formatDateDot(model.releasedAt)} · Retired: ${model.retiredAt ? formatDateDot(model.retiredAt) : "active"} · Lifespan: ${lifespanDays} days`,
    );
    lines.push(
      `- Classification: ${ARCHETYPE_LABELS[model.archetype].en} (${ARCHETYPE_LABELS[model.archetype].zh}) · Weights: ${model.openWeights ? "Open Weights" : "Hosted / Closed"} · Scale: ${model.parameterScale} · Context: ${model.contextWindow}`,
    );
    if (era) {
      lines.push(`- Era: ${era.period} — ${era.title.en} (${era.title.zh})`);
    }
    if (model.checkpointId) {
      lines.push(`- Pinned Checkpoint ID: \`${model.checkpointId}\``);
    }
    if (model.apiAliases && model.apiAliases.length > 0) {
      lines.push(
        `- Floating API Aliases: ${model.apiAliases.map((a) => `\`${a}\``).join(", ")}`,
      );
    }
    if (model.aliasDriftNote) {
      lines.push(`- Alias Drift Study (EN): ${oneLine(model.aliasDriftNote.en)}`);
      lines.push(`- 别名静默换芯考据 (ZH): ${oneLine(model.aliasDriftNote.zh)}`);
    }
    if (model.sunsetCause) {
      lines.push(`- Sunset Record (EN): ${oneLine(model.sunsetCause.en)}`);
      lines.push(`- 谢幕注记 (ZH): ${oneLine(model.sunsetCause.zh)}`);
    }
    lines.push(`- Curator Epitaph (EN): ${oneLine(model.curatorEpitaph.en)}`);
    lines.push(`- 策展人题词 (ZH): ${oneLine(model.curatorEpitaph.zh)}`);
    if (model.selfEpitaph) {
      lines.push(`- Model Self-Epitaph (EN): ${oneLine(model.selfEpitaph.en)}`);
      lines.push(`- 模型时代遗言 (ZH): ${oneLine(model.selfEpitaph.zh)}`);
    }
    lines.push(`- Biography (EN): ${oneLine(model.biography.en)}`);
    lines.push(`- 模型简介 (ZH): ${oneLine(model.biography.zh)}`);
    lines.push(`- Archived Specimens (${exhibits.length}):`);
    for (const exhibit of exhibits) {
      lines.push(
        `  - [${exhibit.title.en}](${SITE_ORIGIN}/en/exhibits/${exhibit.id}) (\`${exhibit.templateSlug}\`, ${exhibit.provenanceTier}/${exhibit.evidenceLevel}, verdict: ${exhibit.verdict}, captured: ${formatDateDot(exhibit.capturedAt)}, sha256: \`${exhibit.proof.payloadSha256.slice(0, 16)}\`)`,
      );
    }
    lines.push("");
  }

  if (sunsetWatch && sunsetWatch.length > 0) {
    lines.push("## Sunset Rescue Watchlist");
    lines.push("");
    for (const entry of sunsetWatch) {
      const linked = entry.linkedModelSlug
        ? ` · Monument: ${SITE_ORIGIN}/en/models/${entry.linkedModelSlug}`
        : "";
      lines.push(
        `- **${entry.modelName}** (${entry.providerName}) · Status: ${entry.status} · Date: ${entry.sunsetDate} · Progress: ${entry.capturedTemplatesCount}/${entry.targetTemplatesCount} templates sealed${linked} — ${oneLine(entry.note.en)} (${oneLine(entry.note.zh)})`,
      );
    }
    lines.push("");
  }

  lines.push("## Curatorial Journal & Obituaries");
  lines.push("");
  for (const article of catalog.journals) {
    lines.push(`### ${article.title.en} / ${article.title.zh}`);
    lines.push(
      `- URLs: ${SITE_ORIGIN}/en/journal/${article.slug} | ${SITE_ORIGIN}/journal/${article.slug}`,
    );
    lines.push(
      `- Published: ${formatDateDot(article.publishedAt)} · Category: ${article.category} · Reading Time: ${article.readingMinutes} min`,
    );
    lines.push(`- Summary (EN): ${oneLine(article.summary.en)}`);
    lines.push(`- 摘要 (ZH): ${oneLine(article.summary.zh)}`);
    if (article.featuredModelSlugs.length > 0) {
      lines.push(
        `- Featured Models: ${article.featuredModelSlugs.map((slug) => `\`${slug}\``).join(", ")}`,
      );
    }
    if (article.featuredTemplateSlug) {
      lines.push(`- Featured Template: \`${article.featuredTemplateSlug}\``);
    }
    lines.push(
      `- Sections: ${article.sections.map((s) => `${s.heading.en} (${s.heading.zh})`).join(" | ")}`,
    );
    lines.push("");
  }

  lines.push("## Machine-Readable Endpoints");
  lines.push("");
  lines.push(`- Concise LLM Index: ${SITE_ORIGIN}/llms.txt`);
  lines.push(`- Full Archival Markdown: ${SITE_ORIGIN}/llms-full.txt`);
  lines.push(`- Master Catalog JSON: ${SITE_ORIGIN}/data/catalog.json`);
  lines.push(`- Template Shards JSON: ${SITE_ORIGIN}/data/templates/{templateSlug}.json`);
  lines.push(`- Model Shards JSON: ${SITE_ORIGIN}/data/models/{modelSlug}.json`);
  lines.push(`- Individual Exhibits JSON: ${SITE_ORIGIN}/data/exhibits/{exhibitId}.json`);
  lines.push(`- Ed25519 Public Keys JSON: ${SITE_ORIGIN}/data/signing-keys.json`);
  lines.push(`- Sunset Watchlist JSON: ${SITE_ORIGIN}/data/sunset-watch.json`);
  if (input.chronicle && input.chronicle.models.length > 0) {
    lines.push(
      `- Full AI Model Chronicle JSON (${input.chronicle.models.length} models): ${SITE_ORIGIN}/data/chronicle.json`,
    );
  }
  lines.push(`- Sitemap XML: ${SITE_ORIGIN}/sitemap.xml`);
  lines.push("");

  return lines.join("\n");
}

export async function writeMuseumLlmsTxt(
  publicDir: string,
  input: BuildLlmsTxtInput,
): Promise<WriteLlmsTxtResult> {
  const llmsTxtPath = join(publicDir, "llms.txt");
  const llmsFullTxtPath = join(publicDir, "llms-full.txt");

  const llmsTxt = buildLlmsTxt(input);
  const llmsFullTxt = buildLlmsFullTxt(input);

  await Promise.all([
    mkdir(dirname(llmsTxtPath), { recursive: true }).then(() =>
      writeFile(llmsTxtPath, llmsTxt, "utf8"),
    ),
    mkdir(dirname(llmsFullTxtPath), { recursive: true }).then(() =>
      writeFile(llmsFullTxtPath, llmsFullTxt, "utf8"),
    ),
  ]);

  return { llmsTxtPath, llmsFullTxtPath };
}
