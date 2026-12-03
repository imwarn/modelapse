/**
 * [INPUT]: 依赖 @modelapse/domain 的馆藏类型定义（EvidenceLevel、ExhibitHall、ExhibitRenderMode、ExhibitVerdict、FireworkArchetype、JournalCategory、Locale、LocalizedText、MonumentLifecycleStatus、MuseumExhibit、ProvenanceTier、SourceArchiveEntry、SourceArchiveHealth、SourcesArchiveManifest）
 * [OUTPUT]: 导出客户端安全的轻量 DTO 类型（含首页精简契约 StageCheckpointBrief、ExhibitPreviewDTO、StageExhibitDTO、HomeTemplateBrief、HomeEraBrief）、退役抢救雷达/策展接力/外链防 404 留档解析器、原语推断 inferTextArtifactLanguage、经典对决预设清单、纯函数盲测洗牌与展品筛选器
 * [POS]: apps/web/src/lib 的纯类型与客户端安全工具层，严禁导入 museum-snapshot.ts 以保障首包零静态快照体积
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  EvidenceLevel,
  ExhibitHall,
  ExhibitRenderMode,
  ExhibitRuntimePolicy,
  ExhibitVerdict,
  FireworkArchetype,
  JournalCategory,
  Locale,
  LocalizedText,
  MonumentLifecycleStatus,
  MuseumExhibit,
  ProvenanceTier,
  SourceArchiveEntry,
  SourceArchiveHealth,
  SourcesArchiveManifest,
  TemplateTier,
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
  readonly tier?: TemplateTier | undefined;
  readonly baselineEra?: string | undefined;
  readonly hall: ExhibitHall;
  readonly renderMode: ExhibitRenderMode;
  readonly runtimePolicy?: ExhibitRuntimePolicy | undefined;
  readonly version: string;
  readonly title: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly watchFor: LocalizedText;
}

export interface TemplateBrief extends HomeTemplateBrief {
  readonly runtimePolicy: ExhibitRuntimePolicy;
  readonly prompt: string;
  readonly promptLanguage?: Locale | undefined;
  readonly promptTranslation?: LocalizedText | undefined;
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
  readonly payloadLanguage?: Locale | undefined;
  readonly payloadTranslation?: LocalizedText | undefined;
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
  {
    id: "swiss-poster-2026-duel",
    templateSlug: "swiss-poster-html",
    modelSlugs: ["gemini-3-flash-preview", "deepseek-v4-pro-0813", "gemini-4-hydrogen"],
    label: {
      zh: "2025+ 瑞士网格海报",
      en: "2025+ Swiss Grid Poster",
    },
    summary: {
      zh: "Gemini 3 Flash · DeepSeek-V4-Pro · Gemini 4 Hydrogen",
      en: "Gemini 3 Flash · DeepSeek-V4-Pro · Gemini 4 Hydrogen",
    },
  },
  {
    id: "watch-movement-isometric",
    templateSlug: "isometric-watch-svg",
    modelSlugs: ["gemini-3-flash-preview", "deepseek-v4-pro-0813", "gemini-4-neon"],
    label: {
      zh: "2025+ 机械表等距机芯",
      en: "2025+ Isometric Watch Movement",
    },
    summary: {
      zh: "Gemini 3 Flash · DeepSeek-V4-Pro · Gemini 4 Neon",
      en: "Gemini 3 Flash · DeepSeek-V4-Pro · Gemini 4 Neon",
    },
  },
  {
    id: "orrery-3d-zero-cdn",
    templateSlug: "celestial-orrery-3d",
    modelSlugs: ["gemini-3-flash-preview", "deepseek-v4-pro-0813", "gemini-4-hydrogen"],
    label: {
      zh: "2025+ 零外联 3D 天体仪",
      en: "2025+ Zero-CDN 3D Orrery",
    },
    summary: {
      zh: "Gemini 3 Flash · DeepSeek-V4-Pro · Gemini 4 Hydrogen",
      en: "Gemini 3 Flash · DeepSeek-V4-Pro · Gemini 4 Hydrogen",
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

export function selectCompareExhibits<
  T extends { readonly id: string; readonly modelSlug: string },
>(
  availableExhibits: readonly T[],
  requestedModelSlugs?: readonly string[],
): readonly T[] {
  if (availableExhibits.length === 0) {
    return [];
  }

  const byModel = new Map<string, T>(
    availableExhibits.map((exhibit) => [exhibit.modelSlug, exhibit]),
  );

  const requested = (requestedModelSlugs ?? [])
    .map((slug) => byModel.get(slug))
    .filter((item): item is T => item !== undefined);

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

export interface HumanCuratorProfile {
  readonly name: string;
  readonly role: LocalizedText;
  readonly since: string;
  readonly repositoryUrl: string;
  readonly statement: LocalizedText;
}

export interface CuratorRelayEntry {
  readonly id: string;
  readonly baton: number;
  readonly modelName: string;
  readonly providerName: string;
  readonly role: LocalizedText;
  readonly activePeriod: string;
  readonly status: MonumentLifecycleStatus;
  readonly retiredAt: string | null;
  readonly linkedModelSlug: string | null;
  readonly commitRange: string;
  readonly milestones: {
    readonly zh: readonly string[];
    readonly en: readonly string[];
  };
  readonly relayNote: LocalizedText;
}

export interface CuratorsManifest {
  readonly humanCurator: HumanCuratorProfile;
  readonly relay: readonly CuratorRelayEntry[];
}

function isMonumentLifecycleStatus(
  value: unknown,
): value is MonumentLifecycleStatus {
  return (
    value === "active" || value === "sunset_announced" || value === "retired"
  );
}

function isStringArray(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

export function normalizeCuratorsManifest(raw: unknown): CuratorsManifest | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const humanRaw = obj.humanCurator;
  if (typeof humanRaw !== "object" || humanRaw === null) {
    return null;
  }
  const human = humanRaw as Record<string, unknown>;
  if (
    typeof human.name !== "string" ||
    !isLocalizedText(human.role) ||
    typeof human.since !== "string" ||
    typeof human.repositoryUrl !== "string" ||
    !isLocalizedText(human.statement) ||
    !Array.isArray(obj.relay)
  ) {
    return null;
  }

  const relay: CuratorRelayEntry[] = [];
  for (const item of obj.relay) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const row = item as Record<string, unknown>;
    const milestonesRaw = row.milestones as Record<string, unknown> | undefined;
    if (
      typeof row.id !== "string" ||
      typeof row.baton !== "number" ||
      typeof row.modelName !== "string" ||
      typeof row.providerName !== "string" ||
      !isLocalizedText(row.role) ||
      typeof row.activePeriod !== "string" ||
      !isMonumentLifecycleStatus(row.status) ||
      typeof row.commitRange !== "string" ||
      !milestonesRaw ||
      !isStringArray(milestonesRaw.zh) ||
      !isStringArray(milestonesRaw.en) ||
      !isLocalizedText(row.relayNote)
    ) {
      continue;
    }

    relay.push({
      id: row.id,
      baton: Math.max(1, Math.round(row.baton)),
      modelName: row.modelName,
      providerName: row.providerName,
      role: row.role,
      activePeriod: row.activePeriod,
      status: row.status,
      retiredAt: typeof row.retiredAt === "string" ? row.retiredAt : null,
      linkedModelSlug:
        typeof row.linkedModelSlug === "string" ? row.linkedModelSlug : null,
      commitRange: row.commitRange,
      milestones: {
        zh: milestonesRaw.zh,
        en: milestonesRaw.en,
      },
      relayNote: row.relayNote,
    });
  }

  relay.sort((a, b) => a.baton - b.baton);

  return {
    humanCurator: {
      name: human.name,
      role: human.role,
      since: human.since,
      repositoryUrl: human.repositoryUrl,
      statement: human.statement,
    },
    relay,
  };
}

/**
 * Pure Fisher-Yates shuffle used by CompareStagePage Blind Test mode.
 * Never mutates input; deterministic when a seeded rng is injected in tests.
 */
export function shuffleBlindOrder<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): readonly T[] {
  const copy = [...items];
  for (let idx = copy.length - 1; idx > 0; idx -= 1) {
    const swapIdx = Math.floor(rng() * (idx + 1));
    const tmp = copy[idx]!;
    copy[idx] = copy[swapIdx]!;
    copy[swapIdx] = tmp;
  }
  return copy;
}

/**
 * Infers the primary natural language of a text/dialogue artifact when
 * explicit `payloadLanguage` metadata is not present on legacy entries.
 */
export function inferTextArtifactLanguage(
  payload: string,
  explicit?: Locale | undefined,
): Locale {
  if (explicit === "zh" || explicit === "en") {
    return explicit;
  }
  return /[\u4e00-\u9fff]/.test(payload) ? "zh" : "en";
}

function isSourceArchiveHealth(value: unknown): value is SourceArchiveHealth {
  return (
    value === "live" ||
    value === "moved" ||
    value === "dead" ||
    value === "archived_only"
  );
}

export function normalizeSourcesArchiveManifest(
  raw: unknown,
): SourcesArchiveManifest | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (
    obj.schemaVersion !== "1" ||
    typeof obj.updatedAt !== "string" ||
    !Array.isArray(obj.sources)
  ) {
    return null;
  }

  const sources: SourceArchiveEntry[] = [];
  for (const item of obj.sources) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const row = item as Record<string, unknown>;
    if (
      typeof row.url !== "string" ||
      !isLocalizedText(row.title) ||
      typeof row.publisher !== "string" ||
      typeof row.capturedAt !== "string" ||
      !isSourceArchiveHealth(row.health) ||
      !isLocalizedText(row.quote)
    ) {
      continue;
    }
    sources.push({
      url: row.url,
      title: row.title,
      publisher: row.publisher,
      capturedAt: row.capturedAt,
      httpStatus: typeof row.httpStatus === "number" ? row.httpStatus : null,
      contentSha256:
        typeof row.contentSha256 === "string" ? row.contentSha256 : null,
      health: row.health,
      waybackUrl: typeof row.waybackUrl === "string" ? row.waybackUrl : null,
      quote: row.quote,
    });
  }

  return {
    schemaVersion: "1",
    updatedAt: obj.updatedAt,
    sources,
  };
}

export function normalizeSourceLookupKey(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function indexSourcesByUrl(
  entries: readonly SourceArchiveEntry[],
): Readonly<Record<string, SourceArchiveEntry>> {
  const index: Record<string, SourceArchiveEntry> = {};
  for (const entry of entries) {
    index[entry.url] = entry;
    const normalized = normalizeSourceLookupKey(entry.url);
    if (!index[normalized]) {
      index[normalized] = entry;
    }
  }
  return index;
}

export function findArchivedSource(
  sourcesByUrl: Readonly<Record<string, SourceArchiveEntry>> | undefined,
  url: string | null | undefined,
): SourceArchiveEntry | null {
  if (!sourcesByUrl || !url) {
    return null;
  }
  return (
    sourcesByUrl[url] ??
    sourcesByUrl[normalizeSourceLookupKey(url)] ??
    null
  );
}
