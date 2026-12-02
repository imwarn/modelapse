/**
 * [INPUT]: 依赖 @tanstack/react-start 的 createServerFn、@modelapse/domain 类型、./museum-types 与服务端专用的 ./museum-data
 * [OUTPUT]: 导出覆盖全部公开路由的 GET createServerFn 查询函数（含精简首页水合 DTO 与 /curators 建馆接力档案）及服务端安全读取 content/sunset-watch.json 与 content/curators.json 的逻辑
 * [POS]: apps/web/src/lib 的服务端数据隔离层，确保浏览器首包零静态打包 museum-snapshot.ts，预渲染与 SSR 仅交付当前路由最小 DTO
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

/// <reference types="vite/client" />

import type {
  EraChapter,
  ExhibitTemplate,
  JournalArticle,
  Locale,
  LocalizedText,
  ModelMonument,
  MuseumExhibit,
} from "@modelapse/domain";
import { createServerFn } from "@tanstack/react-start";
import {
  normalizeCuratorsManifest,
  normalizeSunsetWatchEntries,
  type CuratorsManifest,
  type ExhibitPreviewDTO,
  type HomeEraBrief,
  type HomeTemplateBrief,
  type JournalSummaryDTO,
  type ModelBrief,
  type SiteStatsDTO,
  type StageCheckpointBrief,
  type StageExhibitDTO,
  type SunsetWatchEntry,
  type TemplateBrief,
} from "./museum-types";

export interface HomeSunsetItem {
  readonly model: ModelBrief;
  readonly featuredExhibit: ExhibitPreviewDTO | null;
  readonly specimenCount: number;
}

export interface HomePageData {
  readonly stats: SiteStatsDTO;
  readonly stageTemplateSlugs: readonly string[];
  readonly initialStageTemplateSlug: string;
  readonly initialStageCheckpoints: readonly StageCheckpointBrief[];
  readonly initialStageExhibit: StageExhibitDTO | null;
  readonly sunsetItems: readonly HomeSunsetItem[];
  readonly templates: readonly HomeTemplateBrief[];
  readonly eras: readonly HomeEraBrief[];
  readonly journals: readonly JournalSummaryDTO[];
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly sunsetWatch: readonly SunsetWatchEntry[];
}

export interface ErasPageData {
  readonly eras: readonly EraChapter[];
  readonly modelsByEra: Readonly<Record<string, readonly ModelMonument[]>>;
  readonly exhibitsByEra: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly templatesBySlug: Readonly<Record<string, TemplateBrief>>;
}

export interface ModelDirectoryRow {
  readonly model: ModelMonument;
  readonly eraPeriod: string | null;
  readonly specimenCount: number;
}

export interface ModelsIndexData {
  readonly eras: readonly EraChapter[];
  readonly rows: readonly ModelDirectoryRow[];
}

export interface ModelDetailData {
  readonly model: ModelMonument;
  readonly era: EraChapter | null;
  readonly exhibits: readonly MuseumExhibit[];
  readonly lineageTargets: Readonly<Record<string, ModelBrief>>;
  readonly templatesBySlug: Readonly<Record<string, TemplateBrief>>;
}

export interface TemplateDirectoryRow {
  readonly template: ExhibitTemplate;
  readonly exhibitCount: number;
}

export interface TemplatesIndexData {
  readonly rows: readonly TemplateDirectoryRow[];
}

export interface TemplateDetailData {
  readonly template: ExhibitTemplate;
  readonly exhibits: readonly MuseumExhibit[];
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
}

export interface ExhibitDetailData {
  readonly exhibit: MuseumExhibit;
  readonly model: ModelMonument | null;
  readonly template: ExhibitTemplate | null;
}

export interface JournalIndexData {
  readonly articles: readonly JournalSummaryDTO[];
}

export interface JournalDetailData {
  readonly article: JournalArticle;
  readonly featuredTemplate: TemplateBrief | null;
  readonly featuredModels: readonly ModelBrief[];
  readonly spotlightExhibitsById: Readonly<Record<string, MuseumExhibit>>;
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly templatesBySlug: Readonly<Record<string, TemplateBrief>>;
}

export interface CompareBootstrapData {
  readonly templates: readonly TemplateBrief[];
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly templateModelIndex: Readonly<Record<string, readonly string[]>>;
  readonly initialTemplateSlug: string;
  readonly initialExhibits: readonly MuseumExhibit[];
}

export interface CuratorsPageData {
  readonly manifest: CuratorsManifest;
  readonly linkedModelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly stats: SiteStatsDTO;
}

function projectText(
  text: LocalizedText,
  locale?: Locale,
): LocalizedText {
  if (locale === "zh") {
    return { zh: text.zh, en: "" };
  }
  if (locale === "en") {
    return { zh: "", en: text.en };
  }
  return text;
}

function toModelBrief(model: ModelMonument, locale?: Locale): ModelBrief {
  return {
    slug: model.slug,
    name: model.name,
    providerName: model.provider.name,
    eraSlug: model.eraSlug,
    status: model.status,
    releasedAt: model.releasedAt,
    retiredAt: model.retiredAt,
    archetype: model.archetype,
    openWeights: model.openWeights,
    curatorEpitaph: projectText(model.curatorEpitaph, locale),
  };
}

function toHomeTemplateBrief(
  template: ExhibitTemplate,
  locale?: Locale,
): HomeTemplateBrief {
  return {
    slug: template.slug,
    order: template.order,
    hall: template.hall,
    renderMode: template.renderMode,
    version: template.version,
    title: projectText(template.title, locale),
    subtitle: projectText(template.subtitle, locale),
    watchFor: projectText(template.watchFor, locale),
  };
}

function toTemplateBrief(template: ExhibitTemplate): TemplateBrief {
  return {
    ...toHomeTemplateBrief(template),
    runtimePolicy: template.runtimePolicy,
    prompt: template.prompt,
  };
}

function toHomeEraBrief(era: EraChapter, locale?: Locale): HomeEraBrief {
  return {
    slug: era.slug,
    order: era.order,
    period: era.period,
    title: projectText(era.title, locale),
    definingShift: projectText(era.definingShift, locale),
  };
}

function toExhibitPreviewDTO(
  exhibit: MuseumExhibit,
  locale?: Locale,
): ExhibitPreviewDTO {
  return {
    id: exhibit.id,
    modelSlug: exhibit.modelSlug,
    templateSlug: exhibit.templateSlug,
    renderMode: exhibit.renderMode,
    title: projectText(exhibit.title, locale),
    excerpt: projectText(exhibit.excerpt, locale),
    // HTML sandboxes render via /sandbox/:sha256 iframe; omit raw HTML payload from SSR hydration.
    payload: exhibit.renderMode === "html_sandbox" ? "" : exhibit.payload,
    proof: {
      payloadSha256: exhibit.proof.payloadSha256,
      sizeBytes: exhibit.proof.sizeBytes,
    },
  };
}

function toStageExhibitDTO(
  exhibit: MuseumExhibit,
  locale?: Locale,
): StageExhibitDTO {
  return {
    ...toExhibitPreviewDTO(exhibit, locale),
    provenanceTier: exhibit.provenanceTier,
    evidenceLevel: exhibit.evidenceLevel,
    capturedAt: exhibit.capturedAt,
    verdict: exhibit.verdict,
    curatorNote: projectText(exhibit.curatorNote, locale),
  };
}

function toJournalSummary(
  article: JournalArticle,
  locale?: Locale,
): JournalSummaryDTO {
  return {
    slug: article.slug,
    publishedAt: article.publishedAt,
    category: article.category,
    readingMinutes: article.readingMinutes,
    title: projectText(article.title, locale),
    summary: projectText(article.summary, locale),
  };
}

async function readSunsetWatchOnServer(): Promise<readonly SunsetWatchEntry[]> {
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const cwd = typeof process !== "undefined" ? process.cwd() : "";
    const candidates = [
      path.resolve(cwd, "../../content/sunset-watch.json"),
      path.resolve(cwd, "content/sunset-watch.json"),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const rawText = fs.readFileSync(candidate, "utf8");
        if (rawText.trim().length > 0) {
          const parsed = JSON.parse(rawText) as unknown;
          return normalizeSunsetWatchEntries(parsed);
        }
      }
    }
  } catch {
    // Cloudflare Workers runtime has no host filesystem; fall through to bundled JSON.
  }

  try {
    const bundled = import.meta.glob<{ default?: unknown }>(
      "../../../../content/sunset-watch.json",
      { eager: true },
    );
    const firstMatch = Object.values(bundled)[0];
    const rawData =
      firstMatch && typeof firstMatch === "object" && "default" in firstMatch
        ? firstMatch.default
        : firstMatch;
    return normalizeSunsetWatchEntries(rawData);
  } catch {
    return [];
  }
}

export const getSiteStatsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteStatsDTO> => {
    const { getCatalog } = await import("./museum-data");
    const catalog = getCatalog();
    return {
      generatedAt: catalog.generatedAt,
      monumentCount: catalog.stats.monumentCount,
      retiredMonumentCount: catalog.stats.retiredMonumentCount,
      templateCount: catalog.stats.templateCount,
      exhibitCount: catalog.stats.exhibitCount,
      eraCount: catalog.stats.eraCount,
      journalCount: catalog.stats.journalCount,
    };
  },
);

export const getHomePageDataFn = createServerFn({ method: "GET" })
  .validator((input?: { locale?: Locale }) => ({
    locale: input?.locale === "en" ? ("en" as const) : input?.locale === "zh" ? ("zh" as const) : undefined,
  }))
  .handler(async ({ data }): Promise<HomePageData> => {
    const locale = data?.locale;
    const {
      getCatalog,
      getChronologicalExhibitsForTemplate,
      getExhibitById,
      getExhibitsForModel,
      getModelsChronological,
      getRetiredMonuments,
      getSortedEras,
      getSortedTemplates,
      getStageTemplates,
    } = await import("./museum-data");

    const catalog = getCatalog();
    const stageTemplateSlugs = getStageTemplates()
      .slice(0, 5)
      .map((tpl) => tpl.slug);
    const initialStageTemplateSlug = stageTemplateSlugs[0] ?? "";
    const fullInitialExhibits = initialStageTemplateSlug
      ? getChronologicalExhibitsForTemplate(initialStageTemplateSlug)
      : [];
    const initialStageCheckpoints: StageCheckpointBrief[] =
      fullInitialExhibits.map((exhibit) => ({
        id: exhibit.id,
        modelSlug: exhibit.modelSlug,
        capturedAt: exhibit.capturedAt,
      }));
    const initialStageExhibit = fullInitialExhibits[0]
      ? toStageExhibitDTO(fullInitialExhibits[0], locale)
      : null;

    const sunsetModels = getRetiredMonuments().slice(0, 4);
    const sunsetItems: HomeSunsetItem[] = sunsetModels.map((model) => {
      const modelExhibits = getExhibitsForModel(model.slug);
      const featuredRaw =
        (model.featuredExhibitId
          ? getExhibitById(model.featuredExhibitId)
          : null) ??
        modelExhibits[0] ??
        null;
      return {
        model: toModelBrief(model, locale),
        featuredExhibit: featuredRaw
          ? toExhibitPreviewDTO(featuredRaw, locale)
          : null,
        specimenCount: modelExhibits.length,
      };
    });

    const modelsBySlug: Record<string, ModelBrief> = {};
    for (const model of getModelsChronological()) {
      modelsBySlug[model.slug] = toModelBrief(model, locale);
    }

    const sunsetWatch = (await readSunsetWatchOnServer()).map((entry) => ({
      ...entry,
      note: projectText(entry.note, locale),
    }));

    return {
      stats: {
        generatedAt: catalog.generatedAt,
        monumentCount: catalog.stats.monumentCount,
        retiredMonumentCount: catalog.stats.retiredMonumentCount,
        templateCount: catalog.stats.templateCount,
        exhibitCount: catalog.stats.exhibitCount,
        eraCount: catalog.stats.eraCount,
        journalCount: catalog.stats.journalCount,
      },
      stageTemplateSlugs,
      initialStageTemplateSlug,
      initialStageCheckpoints,
      initialStageExhibit,
      sunsetItems,
      templates: getSortedTemplates().map((tpl) =>
        toHomeTemplateBrief(tpl, locale),
      ),
      eras: getSortedEras().map((era) => toHomeEraBrief(era, locale)),
      journals: catalog.journals
        .slice(0, 3)
        .map((article) => toJournalSummary(article, locale)),
      modelsBySlug,
      sunsetWatch,
    };
  });

export const getErasPageDataFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<ErasPageData> => {
    const {
      getExhibitById,
      getExhibitsForModel,
      getModelBySlug,
      getModelsForEra,
      getSortedEras,
      getTemplateBySlug,
    } = await import("./museum-data");

    const eras = getSortedEras();
    const modelsByEra: Record<string, readonly ModelMonument[]> = {};
    const exhibitsByEra: Record<string, readonly MuseumExhibit[]> = {};
    const modelsBySlug: Record<string, ModelBrief> = {};
    const templatesBySlug: Record<string, TemplateBrief> = {};

    for (const era of eras) {
      const models = getModelsForEra(era.slug);
      modelsByEra[era.slug] = models;

      for (const model of models) {
        modelsBySlug[model.slug] = toModelBrief(model);
      }

      const eraExhibits = models
        .map(
          (model) =>
            (model.featuredExhibitId
              ? getExhibitById(model.featuredExhibitId)
              : null) ?? getExhibitsForModel(model.slug)[0],
        )
        .filter((item): item is MuseumExhibit => Boolean(item))
        .slice(0, 2);

      exhibitsByEra[era.slug] = eraExhibits;

      for (const exhibit of eraExhibits) {
        if (!modelsBySlug[exhibit.modelSlug]) {
          const model = getModelBySlug(exhibit.modelSlug);
          if (model) {
            modelsBySlug[model.slug] = toModelBrief(model);
          }
        }
        if (!templatesBySlug[exhibit.templateSlug]) {
          const template = getTemplateBySlug(exhibit.templateSlug);
          if (template) {
            templatesBySlug[template.slug] = toTemplateBrief(template);
          }
        }
      }
    }

    return {
      eras,
      modelsByEra,
      exhibitsByEra,
      modelsBySlug,
      templatesBySlug,
    };
  },
);

export const getModelsIndexDataFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<ModelsIndexData> => {
    const {
      getEraBySlug,
      getExhibitsForModel,
      getModelsChronological,
      getSortedEras,
    } = await import("./museum-data");

    const eras = getSortedEras();
    const rows: ModelDirectoryRow[] = getModelsChronological().map((model) => ({
      model,
      eraPeriod: getEraBySlug(model.eraSlug)?.period ?? null,
      specimenCount: getExhibitsForModel(model.slug).length,
    }));

    return { eras, rows };
  },
);

export const getModelDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { modelSlug: string }) => ({
    modelSlug: String(input.modelSlug),
  }))
  .handler(async ({ data }): Promise<ModelDetailData | null> => {
    const {
      getEraBySlug,
      getExhibitsForModel,
      getModelBySlug,
      getTemplateBySlug,
    } = await import("./museum-data");

    const model = getModelBySlug(data.modelSlug);
    if (!model) {
      return null;
    }

    const era = getEraBySlug(model.eraSlug);
    const exhibits = getExhibitsForModel(model.slug);
    const lineageTargets: Record<string, ModelBrief> = {};
    for (const edge of model.lineage) {
      const target = getModelBySlug(edge.targetSlug);
      if (target) {
        lineageTargets[target.slug] = toModelBrief(target);
      }
    }

    const templatesBySlug: Record<string, TemplateBrief> = {};
    for (const exhibit of exhibits) {
      if (!templatesBySlug[exhibit.templateSlug]) {
        const template = getTemplateBySlug(exhibit.templateSlug);
        if (template) {
          templatesBySlug[template.slug] = toTemplateBrief(template);
        }
      }
    }

    return {
      model,
      era,
      exhibits,
      lineageTargets,
      templatesBySlug,
    };
  });

export const getTemplatesIndexDataFn = createServerFn({
  method: "GET",
}).handler(async (): Promise<TemplatesIndexData> => {
  const { getChronologicalExhibitsForTemplate, getSortedTemplates } =
    await import("./museum-data");

  const rows: TemplateDirectoryRow[] = getSortedTemplates().map((template) => ({
    template,
    exhibitCount: getChronologicalExhibitsForTemplate(template.slug).length,
  }));

  return { rows };
});

export const getTemplateDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { templateSlug: string }) => ({
    templateSlug: String(input.templateSlug),
  }))
  .handler(async ({ data }): Promise<TemplateDetailData | null> => {
    const {
      getChronologicalExhibitsForTemplate,
      getModelBySlug,
      getTemplateBySlug,
    } = await import("./museum-data");

    const template = getTemplateBySlug(data.templateSlug);
    if (!template) {
      return null;
    }

    const exhibits = getChronologicalExhibitsForTemplate(template.slug);
    const modelsBySlug: Record<string, ModelBrief> = {};
    for (const exhibit of exhibits) {
      const model = getModelBySlug(exhibit.modelSlug);
      if (model) {
        modelsBySlug[model.slug] = toModelBrief(model);
      }
    }

    return { template, exhibits, modelsBySlug };
  });

export const getExhibitDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { exhibitId: string }) => ({
    exhibitId: String(input.exhibitId),
  }))
  .handler(async ({ data }): Promise<ExhibitDetailData | null> => {
    const { getExhibitById, getModelBySlug, getTemplateBySlug } = await import(
      "./museum-data"
    );

    const exhibit = getExhibitById(data.exhibitId);
    if (!exhibit) {
      return null;
    }

    return {
      exhibit,
      model: getModelBySlug(exhibit.modelSlug),
      template: getTemplateBySlug(exhibit.templateSlug),
    };
  });

export const getJournalIndexDataFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<JournalIndexData> => {
    const { getCatalog } = await import("./museum-data");
    return {
      articles: getCatalog().journals.map((article) =>
        toJournalSummary(article),
      ),
    };
  },
);

export const getJournalDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { slug: string }) => ({ slug: String(input.slug) }))
  .handler(async ({ data }): Promise<JournalDetailData | null> => {
    const {
      getExhibitById,
      getJournalBySlug,
      getModelBySlug,
      getTemplateBySlug,
    } = await import("./museum-data");

    const article = getJournalBySlug(data.slug);
    if (!article) {
      return null;
    }

    const featuredTemplateRaw = article.featuredTemplateSlug
      ? getTemplateBySlug(article.featuredTemplateSlug)
      : null;
    const featuredTemplate = featuredTemplateRaw
      ? toTemplateBrief(featuredTemplateRaw)
      : null;

    const featuredModels: ModelBrief[] = [];
    const modelsBySlug: Record<string, ModelBrief> = {};
    const templatesBySlug: Record<string, TemplateBrief> = {};

    for (const slug of article.featuredModelSlugs) {
      const model = getModelBySlug(slug);
      if (model) {
        const brief = toModelBrief(model);
        featuredModels.push(brief);
        modelsBySlug[brief.slug] = brief;
      }
    }

    const spotlightExhibitsById: Record<string, MuseumExhibit> = {};
    for (const section of article.sections) {
      if (!section.spotlightExhibitId) {
        continue;
      }
      const exhibit = getExhibitById(section.spotlightExhibitId);
      if (!exhibit) {
        continue;
      }
      spotlightExhibitsById[exhibit.id] = exhibit;
      if (!modelsBySlug[exhibit.modelSlug]) {
        const model = getModelBySlug(exhibit.modelSlug);
        if (model) {
          modelsBySlug[model.slug] = toModelBrief(model);
        }
      }
      if (!templatesBySlug[exhibit.templateSlug]) {
        const template = getTemplateBySlug(exhibit.templateSlug);
        if (template) {
          templatesBySlug[template.slug] = toTemplateBrief(template);
        }
      }
    }

    return {
      article,
      featuredTemplate,
      featuredModels,
      spotlightExhibitsById,
      modelsBySlug,
      templatesBySlug,
    };
  });

export const getCompareBootstrapFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<CompareBootstrapData> => {
    const {
      getChronologicalExhibitsForTemplate,
      getModelsChronological,
      getStageTemplates,
    } = await import("./museum-data");

    const stageTemplates = getStageTemplates();
    const templates = stageTemplates.map(toTemplateBrief);
    const modelsBySlug: Record<string, ModelBrief> = {};
    for (const model of getModelsChronological()) {
      modelsBySlug[model.slug] = toModelBrief(model);
    }

    const templateModelIndex: Record<string, readonly string[]> = {};
    for (const template of stageTemplates) {
      templateModelIndex[template.slug] = getChronologicalExhibitsForTemplate(
        template.slug,
      ).map((exhibit) => exhibit.modelSlug);
    }

    const initialTemplateSlug = templates[0]?.slug ?? "";
    const initialExhibits = initialTemplateSlug
      ? getChronologicalExhibitsForTemplate(initialTemplateSlug)
      : [];

    return {
      templates,
      modelsBySlug,
      templateModelIndex,
      initialTemplateSlug,
      initialExhibits,
    };
  },
);

const FALLBACK_CURATORS_MANIFEST: CuratorsManifest = {
  humanCurator: {
    name: "Warn",
    role: {
      zh: "发起人 · 人类馆长与总策展人",
      en: "Founder · Human Curator & Chief Archivist",
    },
    since: "2026-09-24",
    repositoryUrl: "https://github.com/imwarn/modelapse",
    statement: {
      zh: "Modelapse 记录 AI 模型的代际跃迁与静默谢幕，也记录历代参与共建的 AI 建筑师。",
      en: "Modelapse preserves the leaps and sunsets of AI models—including the successive AI architects that built it.",
    },
  },
  relay: [],
};

async function readCuratorsManifestOnServer(): Promise<CuratorsManifest> {
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const cwd = typeof process !== "undefined" ? process.cwd() : "";
    const candidates = [
      path.resolve(cwd, "../../content/curators.json"),
      path.resolve(cwd, "content/curators.json"),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const rawText = fs.readFileSync(candidate, "utf8");
        if (rawText.trim().length > 0) {
          const parsed = normalizeCuratorsManifest(JSON.parse(rawText));
          if (parsed) {
            return parsed;
          }
        }
      }
    }
  } catch {
    // Cloudflare Workers runtime has no host filesystem; fall through to bundled JSON.
  }

  try {
    const bundled = import.meta.glob<{ default?: unknown }>(
      "../../../../content/curators.json",
      { eager: true },
    );
    const firstMatch = Object.values(bundled)[0];
    const rawData =
      firstMatch && typeof firstMatch === "object" && "default" in firstMatch
        ? firstMatch.default
        : firstMatch;
    return normalizeCuratorsManifest(rawData) ?? FALLBACK_CURATORS_MANIFEST;
  } catch {
    return FALLBACK_CURATORS_MANIFEST;
  }
}

export const getCuratorsPageDataFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<CuratorsPageData> => {
    const { getCatalog, getModelBySlug } = await import("./museum-data");
    const catalog = getCatalog();
    const manifest = await readCuratorsManifestOnServer();
    const linkedModelsBySlug: Record<string, ModelBrief> = {};

    for (const entry of manifest.relay) {
      if (!entry.linkedModelSlug) {
        continue;
      }
      const model = getModelBySlug(entry.linkedModelSlug);
      if (model) {
        linkedModelsBySlug[model.slug] = toModelBrief(model);
      }
    }

    return {
      manifest,
      linkedModelsBySlug,
      stats: {
        generatedAt: catalog.generatedAt,
        monumentCount: catalog.stats.monumentCount,
        retiredMonumentCount: catalog.stats.retiredMonumentCount,
        templateCount: catalog.stats.templateCount,
        exhibitCount: catalog.stats.exhibitCount,
        eraCount: catalog.stats.eraCount,
        journalCount: catalog.stats.journalCount,
      },
    };
  },
);
