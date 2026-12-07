/**
 * [INPUT]: 依赖 ./model.js 的 ModelRelationType，依赖 ./provenance.js 的 EvidenceLevel 与 ExecutionPath，依赖 ./test.js 的 ArtifactType
 * [OUTPUT]: 导出 Locale、LocalizedText、ProvenanceTier、EraChapter、ModelMonument、TemplateTier、ExhibitTemplate（含分层 tier/baselineEra、零脚本静态 HTML 运行时策略与可选原语伴读译文）、MuseumExhibit、JournalArticle、SourceArchiveEntry、SourcesArchiveManifest、MuseumCatalogIndex 及 pickLocale/resolveTemplateTier/computeLifespanDays 纯函数
 * [POS]: packages/domain 的博物馆策展语义核心契约，连接离线 CLI 采编校验（apps/cli）与双语边缘展厅渲染（apps/web）
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ModelRelationType } from "./model.js";
import type { EvidenceLevel, ExecutionPath } from "./provenance.js";
import type { ArtifactType } from "./test.js";

/* ========================================================================== */
/* Localization Primitives                                                    */
/* ========================================================================== */

export const supportedLocales = ["zh", "en"] as const;
export type Locale = (typeof supportedLocales)[number];

export interface LocalizedText {
  readonly zh: string;
  readonly en: string;
}

export function pickLocale(text: LocalizedText, locale: Locale): string {
  return locale === "en" ? text.en : text.zh;
}

export function isSupportedLocale(value: string | undefined): value is Locale {
  return value === "zh" || value === "en";
}

/* ========================================================================== */
/* Museum Provenance Tiers (Solving the Ephemeral Firework Paradox)           */
/* ========================================================================== */

export const provenanceTiers = [
  "tier1_direct",
  "tier2_revival",
  "tier3_relic",
  "tier4_witness",
] as const;
export type ProvenanceTier = (typeof provenanceTiers)[number];

export interface ProvenanceTierDescriptor {
  readonly tier: ProvenanceTier;
  readonly defaultEvidenceLevel: EvidenceLevel;
  readonly badgeLabel: LocalizedText;
  readonly shortDescription: LocalizedText;
  readonly comparableInGallery: boolean;
}

export const PROVENANCE_TIER_META: Record<
  ProvenanceTier,
  ProvenanceTierDescriptor
> = {
  tier1_direct: {
    tier: "tier1_direct",
    defaultEvidenceLevel: "E4",
    badgeLabel: {
      zh: "直连封存",
      en: "Direct Seal",
    },
    shortDescription: {
      zh: "通过本地 CLI 直连官方 API 实时采集并完成 Ed25519 与 SHA-256 封存",
      en: "Captured directly from the official API via local CLI with Ed25519 and SHA-256 sealing",
    },
    comparableInGallery: true,
  },
  tier2_revival: {
    tier: "tier2_revival",
    defaultEvidenceLevel: "E3",
    badgeLabel: {
      zh: "权重复活",
      en: "Revived Weights",
    },
    shortDescription: {
      zh: "官方托管已停服，基于公开原始权重在受控本地推理环境重现并封存",
      en: "Reconstructed from preserved open weights in a controlled local runtime after hosted API sunset",
    },
    comparableInGallery: true,
  },
  tier3_relic: {
    tier: "tier3_relic",
    defaultEvidenceLevel: "E2",
    badgeLabel: {
      zh: "考古原件",
      en: "Archival Relic",
    },
    shortDescription: {
      zh: "模型已永久退役，打捞自原始论文、公开冻结评测集或带时间戳的一手历史原件",
      en: "Salvaged from papers, frozen public benchmarks, or timestamped primary-source archives of a retired model",
    },
    comparableInGallery: true,
  },
  tier4_witness: {
    tier: "tier4_witness",
    defaultEvidenceLevel: "E1",
    badgeLabel: {
      zh: "历史残片",
      en: "Cultural Witness",
    },
    shortDescription: {
      zh: "完整源码已失传，凭权威历史报道与社区见证收录的时代文化切片",
      en: "Preserved cultural footprint documented by primary press and community witnesses after full sunset",
    },
    comparableInGallery: false,
  },
};

/* ========================================================================== */
/* Era Chapters & Model Monuments                                             */
/* ========================================================================== */

export interface EraChapter {
  readonly slug: string;
  readonly order: number;
  readonly period: string;
  readonly yearRange: readonly [number, number];
  readonly title: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly summary: LocalizedText;
  readonly definingShift: LocalizedText;
}

export const fireworkArchetypes = [
  "pioneer",
  "meteor",
  "open_spark",
  "cult_classic",
  "price_breaker",
  "reasoning_dawn",
  "frontier_anchor",
] as const;
export type FireworkArchetype = (typeof fireworkArchetypes)[number];

export const ARCHETYPE_LABELS: Record<FireworkArchetype, LocalizedText> = {
  pioneer: { zh: "开天辟地", en: "Era Pioneer" },
  meteor: { zh: "惊鸿流星", en: "Bright Meteor" },
  open_spark: { zh: "开源火种", en: "Open Spark" },
  cult_classic: { zh: "一代白月光", en: "Cult Classic" },
  price_breaker: { zh: "破局者", en: "Price Breaker" },
  reasoning_dawn: { zh: "慢思考破晓", en: "Reasoning Dawn" },
  frontier_anchor: { zh: "时代坐标", en: "Era Anchor" },
};

export type MonumentLifecycleStatus = "active" | "sunset_announced" | "retired";

export interface ModelLineageEdge {
  readonly targetSlug: string;
  readonly relation: ModelRelationType;
  readonly note?: LocalizedText | undefined;
}

export interface ModelMonument {
  readonly slug: string;
  readonly name: string;
  readonly provider: {
    readonly slug: string;
    readonly name: string;
  };
  readonly eraSlug: string;
  readonly status: MonumentLifecycleStatus;
  readonly archetype: FireworkArchetype;
  readonly openWeights: boolean;
  readonly releasedAt: string;
  readonly retiredAt: string | null;
  readonly parameterScale: string;
  readonly contextWindow: string;
  readonly curatorEpitaph: LocalizedText;
  readonly selfEpitaph: LocalizedText | null;
  readonly biography: LocalizedText;
  readonly sunsetCause: LocalizedText | null;
  readonly lineage: readonly ModelLineageEdge[];
  readonly featuredExhibitId: string | null;
  readonly checkpointId?: string | null | undefined;
  readonly apiAliases?: readonly string[] | undefined;
  readonly aliasDriftNote?: LocalizedText | null | undefined;
}

export function computeLifespanDays(
  releasedAt: string,
  retiredAt: string | null,
  referenceDate = "2026-11-30",
): number {
  const start = Date.parse(releasedAt);
  const end = Date.parse(retiredAt ?? referenceDate);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return 1;
  }
  return Math.max(1, Math.round((end - start) / 86_400_000));
}

/* ========================================================================== */
/* Signature Exhibit Templates                                                */
/* ========================================================================== */

export const exhibitHalls = [
  "visual_spatial",
  "interactive_sandbox",
  "chinese_aesthetics",
  "logic_fossils",
  "craft_soul",
] as const;
export type ExhibitHall = (typeof exhibitHalls)[number];

export const EXHIBIT_HALL_LABELS: Record<ExhibitHall, LocalizedText> = {
  visual_spatial: {
    zh: "视觉与空间几何厅",
    en: "Visual & Spatial Geometry",
  },
  interactive_sandbox: {
    zh: "单文件交互沙盒厅",
    en: "Single-File Interactive Sandbox",
  },
  chinese_aesthetics: {
    zh: "中文语境与排版美学厅",
    en: "Chinese Context & Typography",
  },
  logic_fossils: {
    zh: "逻辑陷阱与时代化石厅",
    en: "Logic Traps & Tokenizer Fossils",
  },
  craft_soul: {
    zh: "工程克制与灵魂问答厅",
    en: "Engineering Restraint & Soul",
  },
};

export const templateTiers = ["core", "frontier"] as const;
export type TemplateTier = (typeof templateTiers)[number];

export const TEMPLATE_TIER_LABELS: Record<TemplateTier, LocalizedText> = {
  core: {
    zh: "经典基准",
    en: "Core Baseline",
  },
  frontier: {
    zh: "前沿加试",
    en: "Frontier Add-on",
  },
};

export function resolveTemplateTier(
  template: Pick<ExhibitTemplate, "tier">,
): TemplateTier {
  return template.tier ?? "core";
}

export const exhibitRenderModes = [
  "svg",
  "html_sandbox",
  "text_card",
  "code_diff",
  "dialogue_relic",
] as const;
export type ExhibitRenderMode = (typeof exhibitRenderModes)[number];

export type ExhibitRuntimePolicy =
  | "svg-static"
  | "html-static-no-network"
  | "browser-scripted-no-network"
  | "text-static";

export interface ExhibitTemplate {
  readonly slug: string;
  readonly order: number;
  readonly tier?: TemplateTier | undefined;
  readonly baselineEra?: string | undefined;
  readonly hall: ExhibitHall;
  readonly renderMode: ExhibitRenderMode;
  readonly artifactType: ArtifactType;
  readonly runtimePolicy: ExhibitRuntimePolicy;
  readonly version: string;
  readonly title: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly prompt: string;
  readonly promptLanguage?: Locale | undefined;
  readonly promptTranslation?: LocalizedText | undefined;
  readonly curatorialNote: LocalizedText;
  readonly watchFor: LocalizedText;
  readonly origin: {
    readonly author: string;
    readonly sourceUrl: string | null;
  };
}

/* ========================================================================== */
/* Museum Exhibits & Cryptographic Proof Envelope                             */
/* ========================================================================== */

export const exhibitVerdicts = [
  "highlight",
  "charming_flaw",
  "historic_failure",
  "cultural_relic",
] as const;
export type ExhibitVerdict = (typeof exhibitVerdicts)[number];

export const EXHIBIT_VERDICT_LABELS: Record<ExhibitVerdict, LocalizedText> = {
  highlight: { zh: "时代高光", en: "Era Highlight" },
  charming_flaw: { zh: "稚拙印记", en: "Charming Quirk" },
  historic_failure: { zh: "经典翻车化石", en: "Historic Flaw" },
  cultural_relic: { zh: "绝版遗物", en: "Iconic Relic" },
};

export interface ExhibitProofEnvelope {
  readonly payloadSha256: string;
  readonly promptSha256: string;
  readonly sizeBytes: number;
  readonly mimeType: string;
  readonly vaultObjectKey: string;
  readonly requestedModel: string;
  readonly returnedModel: string | null;
  readonly providerRequestId?: string | null | undefined;
  readonly providerResponseId?: string | null | undefined;
  readonly collector: string;
  readonly sourceUrl: string | null;
  readonly weightsRevision: string | null;
  readonly latencyMs: number | null;
  readonly signatureAlgorithm: "ed25519" | null;
  readonly keyId: string | null;
  readonly signatureBase64: string | null;
}

export interface MuseumExhibitSource {
  readonly id: string;
  readonly modelSlug: string;
  readonly templateSlug: string;
  readonly provenanceTier: ProvenanceTier;
  readonly evidenceLevel: EvidenceLevel;
  readonly executionPath: ExecutionPath;
  readonly capturedAt: string;
  readonly renderMode: ExhibitRenderMode;
  readonly verdict: ExhibitVerdict;
  readonly title: LocalizedText;
  readonly curatorNote: LocalizedText;
  readonly excerpt: LocalizedText;
  readonly thinkingExcerpt: string | null;
  readonly payload: string;
  readonly payloadLanguage?: Locale | undefined;
  readonly payloadTranslation?: LocalizedText | undefined;
  readonly collector: string;
  readonly requestedModel: string;
  readonly returnedModel: string | null;
  readonly providerRequestId?: string | null | undefined;
  readonly providerResponseId?: string | null | undefined;
  readonly sourceUrl: string | null;
  readonly weightsRevision: string | null;
  readonly latencyMs: number | null;
  readonly signatureAlgorithm?: "ed25519" | null | undefined;
  readonly keyId?: string | null | undefined;
  readonly signatureBase64?: string | null | undefined;
}

export interface MuseumExhibit {
  readonly id: string;
  readonly modelSlug: string;
  readonly templateSlug: string;
  readonly provenanceTier: ProvenanceTier;
  readonly evidenceLevel: EvidenceLevel;
  readonly executionPath: ExecutionPath;
  readonly capturedAt: string;
  readonly renderMode: ExhibitRenderMode;
  readonly verdict: ExhibitVerdict;
  readonly title: LocalizedText;
  readonly curatorNote: LocalizedText;
  readonly excerpt: LocalizedText;
  readonly thinkingExcerpt: string | null;
  readonly payload: string;
  readonly payloadLanguage?: Locale | undefined;
  readonly payloadTranslation?: LocalizedText | undefined;
  readonly proof: ExhibitProofEnvelope;
}

/* ========================================================================== */
/* Official Notice & External Reference Archive (Anti-Link-Rot Provenance)    */
/* ========================================================================== */

export const sourceArchiveHealthStatuses = [
  "live",
  "moved",
  "dead",
  "archived_only",
] as const;
export type SourceArchiveHealth = (typeof sourceArchiveHealthStatuses)[number];

export interface SourceArchiveEntry {
  readonly url: string;
  readonly title: LocalizedText;
  readonly publisher: string;
  readonly capturedAt: string;
  readonly httpStatus: number | null;
  readonly contentSha256: string | null;
  readonly health: SourceArchiveHealth;
  readonly waybackUrl: string | null;
  readonly quote: LocalizedText;
}

export interface SourcesArchiveManifest {
  readonly schemaVersion: "1";
  readonly updatedAt: string;
  readonly sources: readonly SourceArchiveEntry[];
}

/* ========================================================================== */
/* Curatorial Journal & Exhibitions                                           */
/* ========================================================================== */

export type JournalCategory =
  | "obituary"
  | "evolution_study"
  | "curatorial_essay";

export interface JournalArticle {
  readonly slug: string;
  readonly publishedAt: string;
  readonly readingMinutes: number;
  readonly category: JournalCategory;
  readonly title: LocalizedText;
  readonly summary: LocalizedText;
  readonly featuredModelSlugs: readonly string[];
  readonly featuredTemplateSlug: string | null;
  readonly sections: readonly {
    readonly heading: LocalizedText;
    readonly paragraphs: readonly LocalizedText[];
    readonly spotlightExhibitId?: string | null | undefined;
  }[];
}

/* ========================================================================== */
/* Lightweight Pre-compiled Site DTOs (Zero-D1 / Zero-CPU Edge Delivery)      */
/* ========================================================================== */

export interface ExhibitCardDTO {
  readonly id: string;
  readonly modelSlug: string;
  readonly modelName: string;
  readonly providerName: string;
  readonly modelReleasedAt: string;
  readonly modelRetiredAt: string | null;
  readonly modelStatus: MonumentLifecycleStatus;
  readonly templateSlug: string;
  readonly templateTitle: LocalizedText;
  readonly provenanceTier: ProvenanceTier;
  readonly evidenceLevel: EvidenceLevel;
  readonly capturedAt: string;
  readonly renderMode: ExhibitRenderMode;
  readonly verdict: ExhibitVerdict;
  readonly title: LocalizedText;
  readonly curatorNote: LocalizedText;
  readonly excerpt: LocalizedText;
  readonly payloadSha256: string;
  readonly vaultPath: string;
  readonly inlineSvg: string | null;
}

export interface TemplateShardDTO {
  readonly template: ExhibitTemplate;
  readonly exhibits: readonly MuseumExhibit[];
}

export interface MuseumCatalogIndex {
  readonly generatedAt: string;
  readonly stats: {
    readonly eraCount: number;
    readonly monumentCount: number;
    readonly retiredMonumentCount: number;
    readonly templateCount: number;
    readonly exhibitCount: number;
    readonly journalCount: number;
  };
  readonly eras: readonly EraChapter[];
  readonly models: readonly ModelMonument[];
  readonly templates: readonly ExhibitTemplate[];
  readonly exhibitCards: readonly ExhibitCardDTO[];
  readonly journals: readonly JournalArticle[];
}

/* ========================================================================== */
/* Strict ISO Calendar Date Validation & Deterministic Code-Point Sorting     */
/* ========================================================================== */

const STRICT_ISO_DATE_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2}))?$/;

/**
 * Validates strict ISO-8601 date (`YYYY-MM-DD`) or full timestamp strings
 * with real calendar round-trip verification (rejecting silent Date.parse
 * rollovers such as `2026-02-30` and locale-dependent formats like `Dec 7 2026`).
 */
export function isValidStrictIsoDate(value: string): boolean {
  const match = STRICT_ISO_DATE_RE.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return false;
  }
  if (match[4] !== undefined) {
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6]);
    if (hour > 23 || minute > 59 || second > 59) {
      return false;
    }
  }
  return !Number.isNaN(Date.parse(value));
}

/**
 * Locale-independent UTF-16 code-unit comparator for deterministic sorting of
 * slugs, IDs, URLs, and file paths across OS/ICU environments.
 */
export function compareCodePoint(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
