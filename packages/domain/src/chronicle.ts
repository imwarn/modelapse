/**
 * [INPUT]: depends on ./museum.js LocalizedText and EraChapter contracts
 * [OUTPUT]: exports ChronicleRelationType, ChronicleLifecycleStatus, ChronicleSwimlaneId, ChronicleEraSlug, PreservationPriority, CaptureChannel, ChronicleConfidence, ChronicleDatePrecision, ChronicleLineageEdge, ChroniclePreservationMeta, ChronicleModelEntry, ChronicleRubricEntry, ChronicleManifest, PRE_DAWN_ERA, and CHRONICLE_PRIORITY_META
 * [POS]: packages/domain AI model chronicle & imprint-preservation triage contract shared by offline CLI validation/compilation (apps/cli) and interactive Full Chronicle lineage visualization (apps/web)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { EraChapter, LocalizedText } from "./museum.js";

/* ========================================================================== */
/* Chronicle Enums & Classification Primitives                                */
/* ========================================================================== */

export const chronicleRelationTypes = [
  "successor_of",
  "replacement_for",
  "derived_from",
  "distilled_from",
  "specialized_from",
  "forked_from",
  "same_generation_as",
] as const;
export type ChronicleRelationType = (typeof chronicleRelationTypes)[number];

export const chronicleLifecycleStatuses = [
  "active",
  "sunset_announced",
  "retired",
  "weights_archived",
] as const;
export type ChronicleLifecycleStatus =
  (typeof chronicleLifecycleStatuses)[number];

export const chronicleSwimlaneIds = [
  "precursors",
  "openai",
  "anthropic",
  "google-deepmind",
  "deepseek",
  "china-open",
  "global-open",
  "global-frontier",
] as const;
export type ChronicleSwimlaneId = (typeof chronicleSwimlaneIds)[number];

export const chronicleEraSlugs = [
  "pre-dawn",
  "dawn-sparks",
  "cambrian-fireworks",
  "context-price-wars",
  "reasoning-awakening",
  "edge-agent-wave",
  "living-sky",
] as const;
export type ChronicleEraSlug = (typeof chronicleEraSlugs)[number];

export const preservationPriorities = ["P0", "P1", "P2", "P3"] as const;
export type PreservationPriority = (typeof preservationPriorities)[number];

export const captureChannels = [
  "e4_direct_api",
  "tier2_open_weights",
  "tier3_archival_relic",
  "tier4_witness",
  "archived_complete",
] as const;
export type CaptureChannel = (typeof captureChannels)[number];

export const chronicleConfidences = [
  "verified",
  "modelapse_existing",
  "estimated",
] as const;
export type ChronicleConfidence = (typeof chronicleConfidences)[number];

export const chronicleDatePrecisions = ["day", "month", "year"] as const;
export type ChronicleDatePrecision = (typeof chronicleDatePrecisions)[number];

/* ========================================================================== */
/* Chronicle Precursor Era & Preservation Priority Metadata                   */
/* ========================================================================== */

export const PRE_DAWN_ERA: EraChapter = {
  slug: "pre-dawn",
  order: 0,
  period: "2017.06 — 2020.05",
  yearRange: [2017, 2020],
  title: {
    zh: "前夜 · 架构奠基",
    en: "Pre-Dawn: Architecture Foundations",
  },
  subtitle: {
    zh: "Transformer 诞生与预训练范式成形",
    en: "Transformer Genesis & Pretraining Foundations",
  },
  summary: {
    zh: "从 2017 年 Transformer 论文到 BERT、GPT-1/2 与 T5，自注意力机制与大规模无监督预训练为后续所有大语言模型奠定基因根系。",
    en: "From the 2017 Transformer paper through BERT, GPT-1/2, and T5, self-attention and large-scale pretraining forged the roots of every modern LLM lineage.",
  },
  definingShift: {
    zh: "从循环网络转向自注意力与通用预训练骨干。",
    en: "Shift from recurrence to self-attention and general pretraining backbones.",
  },
};

export interface ChroniclePriorityDescriptor {
  readonly priority: PreservationPriority;
  readonly tone: "ember" | "amber" | "cobalt" | "muted";
  readonly badgeLabel: LocalizedText;
  readonly shortDescription: LocalizedText;
  readonly actionGuidance: LocalizedText;
}

export const CHRONICLE_PRIORITY_META: Record<
  PreservationPriority,
  ChroniclePriorityDescriptor
> = {
  P0: {
    priority: "P0",
    tone: "ember",
    badgeLabel: {
      zh: "P0 紧急抢救",
      en: "P0 Imminent Extinction",
    },
    shortDescription: {
      zh: "已公告停服窗口、短命预览快照或高漂移风险的浮动闭源别名，亟需抢在拔电前直连封存",
      en: "Live closed endpoint with an announced shutdown window, volatile preview tag, or floating-alias drift risk needing urgent sealing",
    },
    actionGuidance: {
      zh: "优先通过 CLI 直连官方 API 采集 Core 10 经典母版并做 Ed25519 存证",
      en: "Run direct CLI capture across Core 10 templates with Ed25519 sealing before shutdown",
    },
  },
  P1: {
    priority: "P1",
    tone: "amber",
    badgeLabel: {
      zh: "P1 当下必采",
      en: "P1 Active Frontier",
    },
    shortDescription: {
      zh: "拥有锁定快照标识与鲜明代际个性的现役闭源旗舰，应趁窗口清晰尽早留痕",
      en: "Iconic active closed-source landmark with a pinned checkpoint ID and distinct character—capture before silent routing drift",
    },
    actionGuidance: {
      zh: "排期执行 E4 官方 API 实采，优先锁定带日期的底层快照 ID",
      en: "Schedule E4 first-party API capture against the dated checkpoint identifier",
    },
  },
  P2: {
    priority: "P2",
    tone: "cobalt",
    badgeLabel: {
      zh: "P2 权重永生",
      en: "P2 Open-Weight Revival",
    },
    shortDescription: {
      zh: "原始权重已永久保存于公开仓库的关键谱系节点，无灭绝风险，可从容排期复活补全谱系",
      en: "Influential open-weight milestone permanently archived on public weight hubs—safe from extinction and revivable on demand",
    },
    actionGuidance: {
      zh: "通过本地受控推理环境或权重托管端点执行 Tier 2 复现采编",
      en: "Queue Tier 2 controlled local or open-weight hosted runs to complete lineage branches",
    },
  },
  P3: {
    priority: "P3",
    tone: "muted",
    badgeLabel: {
      zh: "P3 绝版化石",
      en: "P3 Extinct Fossil",
    },
    shortDescription: {
      zh: "官方 API 已永久停服且无公开权重的历史闭源模型，仅能依靠考古原件与社区捐赠打捞",
      en: "Permanently retired closed-source model with no public weights—recoverable only via primary archival relics or community logs",
    },
    actionGuidance: {
      zh: "通过论文、冻结评测集或社区时间戳对话遗物走 Tier 3/4 考古登记",
      en: "Recover via papers, frozen public benchmarks, or timestamped community donations (Tier 3/4)",
    },
  },
};

/* ========================================================================== */
/* Chronicle Manifest & Model Node Contracts                                  */
/* ========================================================================== */

export interface ChronicleLineageEdge {
  readonly targetSlug: string;
  readonly relation: ChronicleRelationType;
  readonly note?: LocalizedText | undefined;
}

export interface ChroniclePreservationMeta {
  readonly priority: PreservationPriority;
  readonly reason: LocalizedText;
  readonly captureChannel: CaptureChannel;
  readonly sunsetDeadline?: string | null | undefined;
}

export interface ChronicleModelEntry {
  readonly slug: string;
  readonly name: string;
  readonly provider: {
    readonly slug: string;
    readonly name: string;
  };
  readonly swimlane: ChronicleSwimlaneId;
  readonly family: string;
  readonly eraSlug: ChronicleEraSlug;
  readonly releasedAt: string;
  readonly datePrecision: ChronicleDatePrecision;
  readonly status: ChronicleLifecycleStatus;
  readonly retiredAt: string | null;
  readonly sunsetAnnouncedAt?: string | null | undefined;
  readonly openWeights: boolean;
  readonly license?: string | null | undefined;
  readonly architecture?: string | null | undefined;
  readonly parameterScale: string;
  readonly contextWindow: string;
  readonly modalities: readonly string[];
  readonly checkpointIds: readonly string[];
  readonly lineage: readonly ChronicleLineageEdge[];
  readonly significance: LocalizedText;
  readonly preservation: ChroniclePreservationMeta;
  readonly sources: readonly string[];
  readonly confidence: ChronicleConfidence;
}

export interface ChronicleRubricEntry {
  readonly label: LocalizedText;
  readonly summary: LocalizedText;
  readonly action: LocalizedText;
}

export interface ChronicleManifest {
  readonly schemaVersion: "1";
  readonly generatedAt: string;
  readonly rubric?:
    | Readonly<Record<PreservationPriority, ChronicleRubricEntry>>
    | undefined;
  readonly models: readonly ChronicleModelEntry[];
}
