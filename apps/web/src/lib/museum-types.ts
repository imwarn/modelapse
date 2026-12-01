/**
 * [INPUT]: 依赖 @modelapse/domain 的馆藏类型定义（EvidenceLevel、ExhibitHall、ExhibitRenderMode、ExhibitVerdict、FireworkArchetype、JournalCategory、LocalizedText、MonumentLifecycleStatus、MuseumExhibit、ProvenanceTier）
 * [OUTPUT]: 导出客户端安全的轻量 DTO 类型（含首页精简契约 StageCheckpointBrief、ExhibitPreviewDTO、StageExhibitDTO、HomeTemplateBrief、HomeEraBrief）、退役抢救雷达条目模型与解析器、经典对决预设清单及纯函数展品筛选器
 * [POS]: apps/web/src/lib 的纯类型与客户端安全工具层，严禁导入 museum-snapshot.ts 以保障首包零静态快照体积
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  EvidenceLevel,
  ExhibitHall,
  ExhibitRenderMode,
  ExhibitVerdict,
  FireworkArchetype,
  JournalCategory,
  LocalizedText,
  MonumentLifecycleStatus,
  MuseumExhibit,
  ProvenanceTier,
} from "@modelapse/domain";

export interface SiteStatsDTO {
  readonly generatedAt: string;
  readonly monumentCount: number;
  readonly retiredMonumentCount: number;
  readonly templateCount: number;
  readonly exhibitCount: number;
  readonly eraCount: number;
  readonly journalCount: number;
}

export interface ModelBrief {
  readonly slug: string;
  readonly name: string;
  readonly providerName: string;
  readonly eraSlug: string;
  readonly status: MonumentLifecycleStatus;
  readonly releasedAt: string;
  readonly retiredAt: string | null;
  readonly archetype: FireworkArchetype;
  readonly openWeights: boolean;
  readonly curatorEpitaph: LocalizedText;
}

export interface HomeTemplateBrief {
  readonly slug: string;
  readonly order: number;
  readonly hall: ExhibitHall;
  readonly renderMode: ExhibitRenderMode;
  readonly version: string;
  readonly title: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly watchFor: LocalizedText;
}

export interface TemplateBrief extends HomeTemplateBrief {
  readonly runtimePolicy: string;
  readonly prompt: string;
}

export interface HomeEraBrief {
  readonly slug: string;
  readonly order: number;
  readonly period: string;
  readonly title: LocalizedText;
  readonly definingShift: LocalizedText;
}

export interface StageCheckpointBrief {
  readonly id: string;
  readonly modelSlug: string;
  readonly capturedAt: string;
}

export interface ExhibitProofPreview {
  readonly payloadSha256: string;
  readonly sizeBytes: number;
}

/**
 * Minimal exhibit payload needed by ExhibitStageView.
 * Full MuseumExhibit objects are structurally assignable to ExhibitPreviewDTO.
 * For `html_sandbox` exhibits, `payload` may be empty because the iframe loads `/sandbox/:sha256`.
 */
export interface ExhibitPreviewDTO {
  readonly id: string;
  readonly modelSlug: string;
  readonly templateSlug: string;
  readonly renderMode: ExhibitRenderMode;
  readonly title: LocalizedText;
  readonly excerpt: LocalizedText;
  readonly payload: string;
  readonly proof: ExhibitProofPreview;
}

/**
 * Minimal exhibit payload needed by EvolutionStage plaque + stage canvas.
 * Full MuseumExhibit objects are structurally assignable to StageExhibitDTO.
 */
export interface StageExhibitDTO extends ExhibitPreviewDTO {
  readonly provenanceTier: ProvenanceTier;
  readonly evidenceLevel: EvidenceLevel;
  readonly capturedAt: string;
  readonly verdict: ExhibitVerdict;
  readonly curatorNote: LocalizedText;
}

export interface JournalSummaryDTO {
  readonly slug: string;
  readonly publishedAt: string;
  readonly category: JournalCategory;
  readonly readingMinutes: number;
  readonly title: LocalizedText;
  readonly summary: LocalizedText;
}

export type SunsetWatchStatus =
  | "counting_down"
  | "rescued"
  | "weights_archived";

export interface SunsetWatchEntry {
  readonly id: string;
  readonly modelName: string;
  readonly providerName: string;
  readonly status: SunsetWatchStatus;
  readonly sunsetDate: string;
  readonly sourceUrl: string | null;
  readonly targetTemplatesCount: number;
  readonly capturedTemplatesCount: number;
  readonly linkedModelSlug: string | null;
  readonly note: LocalizedText;
}

export interface ComparePreset {
  readonly id: string;
  readonly templateSlug: string;
  readonly modelSlugs: readonly string[];
  readonly label: LocalizedText;
  readonly summary: LocalizedText;
}

export const COMPARE_PRESETS: readonly ComparePreset[] = [
  {
    id: "pelican-4yr-leap",
    templateSlug: "pelican-svg",
    modelSlugs: ["text-davinci-003", "gpt-4-0314", "gemini-2-5-pro"],
    label: {
      zh: "鹈鹕四年跃迁",
      en: "4-Year Pelican Leap",
    },
    summary: {
      zh: "text-davinci-003 · GPT-4 (0314) · Gemini 2.5 Pro",
      en: "text-davinci-003 · GPT-4 (0314) · Gemini 2.5 Pro",
    },
  },
  {
    id: "hexagon-physics-awakening",
    templateSlug: "spinning-hexagon",
    modelSlugs: ["gpt-4-0314", "deepseek-r1-zero"],
    label: {
      zh: "旋转六边形穿模觉醒",
      en: "Hexagon Physics Awakening",
    },
    summary: {
      zh: "GPT-4 (0314) vs DeepSeek-R1-Zero",
      en: "GPT-4 (0314) vs DeepSeek-R1-Zero",
    },
  },
  {
    id: "retro-racer-arcade",
    templateSlug: "retro-racer",
    modelSlugs: ["text-davinci-003", "claude-3-5-sonnet", "gemini-2-5-pro"],
    label: {
      zh: "复古街机进化",
      en: "Retro Arcade Evolution",
    },
    summary: {
      zh: "text-davinci-003 · Claude 3.5 Sonnet · Gemini 2.5 Pro",
      en: "text-davinci-003 · Claude 3.5 Sonnet · Gemini 2.5 Pro",
    },
  },
  {
    id: "chunfengli-metro-sign",
    templateSlug: "metro-sign-zh",
    modelSlugs: ["chatglm-6b", "qwen-2-5-72b"],
    label: {
      zh: "春风里中文站牌",
      en: "Chunfengli Metro Sign",
    },
    summary: {
      zh: "ChatGLM-6B vs Qwen 2.5 72B",
      en: "ChatGLM-6B vs Qwen 2.5 72B",
    },
  },
];

export function filterAvailableComparePresets(
  presets: readonly ComparePreset[],
  templateModelIndex: Readonly<Record<string, readonly string[]>>,
): readonly ComparePreset[] {
  return presets.filter((preset) => {
    const models = templateModelIndex[preset.templateSlug];
    if (!models || models.length === 0) {
      return false;
    }
    const modelSet = new Set(models);
    return preset.modelSlugs.every((slug) => modelSet.has(slug));
  });
}

export function selectCompareExhibits(
  availableExhibits: readonly MuseumExhibit[],
  requestedModelSlugs?: readonly string[],
): readonly MuseumExhibit[] {
  if (availableExhibits.length === 0) {
    return [];
  }

  const byModel = new Map<string, MuseumExhibit>(
    availableExhibits.map((exhibit) => [exhibit.modelSlug, exhibit]),
  );

  const requested = (requestedModelSlugs ?? [])
    .map((slug) => byModel.get(slug))
    .filter((item): item is MuseumExhibit => item !== undefined);

  if (requested.length >= 2) {
    return requested.slice(0, 3);
  }

  const earliest = availableExhibits[0]!;
  const latest = availableExhibits[availableExhibits.length - 1]!;

  if (requested.length === 1) {
    const only = requested[0]!;
    const companion = only.id !== latest.id ? latest : earliest;
    return companion.id === only.id ? [only] : [only, companion];
  }

  return earliest.id === latest.id ? [earliest] : [earliest, latest];
}

function isValidStatus(value: unknown): value is SunsetWatchStatus {
  return (
    value === "counting_down" ||
    value === "rescued" ||
    value === "weights_archived"
  );
}

function isLocalizedText(value: unknown): value is LocalizedText {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return typeof candidate.zh === "string" && typeof candidate.en === "string";
}

export function normalizeSunsetWatchEntries(
  raw: unknown,
): readonly SunsetWatchEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const entries: SunsetWatchEntry[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const row = item as Record<string, unknown>;
    if (
      typeof row.id !== "string" ||
      typeof row.modelName !== "string" ||
      typeof row.providerName !== "string" ||
      !isValidStatus(row.status) ||
      typeof row.sunsetDate !== "string" ||
      typeof row.targetTemplatesCount !== "number" ||
      typeof row.capturedTemplatesCount !== "number" ||
      !isLocalizedText(row.note)
    ) {
      continue;
    }

    entries.push({
      id: row.id,
      modelName: row.modelName,
      providerName: row.providerName,
      status: row.status,
      sunsetDate: row.sunsetDate,
      sourceUrl: typeof row.sourceUrl === "string" ? row.sourceUrl : null,
      targetTemplatesCount: Math.max(1, Math.round(row.targetTemplatesCount)),
      capturedTemplatesCount: Math.max(
        0,
        Math.round(row.capturedTemplatesCount),
      ),
      linkedModelSlug:
        typeof row.linkedModelSlug === "string" ? row.linkedModelSlug : null,
      note: row.note,
    });
  }

  return entries;
}
