/**
 * [INPUT]: 依赖 @tanstack/react-start 的 createServerFn、@modelapse/domain 类型、./content-json-server、./museum-types 与服务端专用的 ./museum-data
 * [OUTPUT]: 导出覆盖全部公开路由的 GET createServerFn 查询函数与精简路由 DTO（ModelDirectoryModelDTO、ExhibitDetailModelDTO、ExhibitDetailTemplateDTO、按 modelSlugsByEra 去重的 ErasPageData、首屏下离屏 SVG 投影、防 404 外链留档裁剪、模型反向谱系 incomingLineage 与 /curators 建馆接力档案）
 * [POS]: apps/web/src/lib 的服务端数据隔离层，确保浏览器首包零静态打包 museum-snapshot.ts，预渲染与 SSR 仅交付当前路由最小 DTO
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  EraChapter,
  ExhibitTemplate,
  JournalArticle,
  Locale,
  LocalizedText,
  ModelMonument,
  ModelRelationType,
  MuseumExhibit,
  SourceArchiveEntry,
} from "@modelapse/domain";
import { createServerFn } from "@tanstack/react-start";
import {
  pickSourcesForUrls,
  readCuratorsManifestOnServer,
  readSourcesArchiveOnServer,
  readSunsetWatchOnServer,
} from "./content-json-server";
import {
  selectCompareExhibits,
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
  readonly sourcesByUrl: Readonly<Record<string, SourceArchiveEntry>>;
}

export interface ErasPageData {
  readonly eras: readonly EraChapter[];
  readonly modelSlugsByEra: Readonly<Record<string, readonly string[]>>;
  readonly exhibitsByEra: Readonly<Record<string, readonly StageExhibitDTO[]>>;
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly templatesBySlug: Readonly<Record<string, HomeTemplateBrief>>;
}

export type ModelDirectoryModelDTO = Pick<
  ModelMonument,
  | "slug"
  | "name"
  | "provider"
  | "eraSlug"
  | "releasedAt"
  | "retiredAt"
  | "status"
  | "openWeights"
  | "archetype"
  | "curatorEpitaph"
  | "biography"
  | "lineage"
>;

export interface ModelDirectoryRow {
  readonly model: ModelDirectoryModelDTO;
  readonly eraPeriod: string | null;
  readonly specimenCount: number;
}

export interface ModelsIndexData {
  readonly eras: readonly HomeEraBrief[];
  readonly rows: readonly ModelDirectoryRow[];
}

export interface ModelIncomingLineageEdge {
  readonly sourceSlug: string;
  readonly relation: ModelRelationType;
  readonly note?: LocalizedText | undefined;
}

export interface ModelDetailData {
  readonly model: ModelMonument;
  readonly era: EraChapter | null;
  readonly exhibits: readonly StageExhibitDTO[];
  readonly incomingLineage: readonly ModelIncomingLineageEdge[];
  readonly lineageTargets: Readonly<Record<string, ModelBrief>>;
  readonly templatesBySlug: Readonly<Record<string, HomeTemplateBrief>>;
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
  readonly exhibits: readonly StageExhibitDTO[];
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly originSource: SourceArchiveEntry | null;
}

export type ExhibitDetailModelDTO = Pick<
  ModelMonument,
  "slug" | "name" | "provider" | "status" | "releasedAt" | "retiredAt" | "checkpointId"
>;

export type ExhibitDetailTemplateDTO = Pick<
  ExhibitTemplate,
  | "slug"
  | "order"
  | "tier"
  | "baselineEra"
  | "hall"
  | "renderMode"
  | "runtimePolicy"
  | "version"
  | "title"
  | "curatorialNote"
  | "prompt"
  | "promptLanguage"
  | "promptTranslation"
  | "origin"
>;

export interface ExhibitDetailData {
  readonly exhibit: MuseumExhibit;
  readonly model: ExhibitDetailModelDTO | null;
  readonly template: ExhibitDetailTemplateDTO | null;
  readonly sourceArchive: SourceArchiveEntry | null;
}

export interface JournalIndexData {
  readonly articles: readonly JournalSummaryDTO[];
}

export interface JournalDetailData {
  readonly article: JournalArticle;
  readonly featuredTemplate: HomeTemplateBrief | null;
  readonly featuredModels: readonly ModelBrief[];
  readonly spotlightExhibitsById: Readonly<Record<string, StageExhibitDTO>>;
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly templatesBySlug: Readonly<Record<string, HomeTemplateBrief>>;
}

export interface CompareBootstrapData {
  readonly templates: readonly TemplateBrief[];
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly templateModelIndex: Readonly<Record<string, readonly string[]>>;
  readonly initialTemplateSlug: string;
  readonly initialExhibits: readonly StageExhibitDTO[];
}

export interface CuratorsPageData {
  readonly manifest: CuratorsManifest;
  readonly linkedModelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly stats: SiteStatsDTO;
}

function normalizeLocaleInput(locale?: Locale): Locale | undefined {
  return locale === "en" ? "en" : locale === "zh" ? "zh" : undefined;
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

function toModelBrief(
  model: ModelMonument,
  locale?: Locale,
  options?: { readonly includeEpitaph?: boolean | undefined },
): ModelBrief {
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
    curatorEpitaph:
      options?.includeEpitaph === false
        ? { zh: "", en: "" }
        : projectText(model.curatorEpitaph, locale),
  };
}

function toModelDirectoryDTO(
  model: ModelMonument,
  locale?: Locale,
): ModelDirectoryModelDTO {
  return {
    slug: model.slug,
    name: model.name,
    provider: model.provider,
    eraSlug: model.eraSlug,
    releasedAt: model.releasedAt,
    retiredAt: model.retiredAt,
    status: model.status,
    openWeights: model.openWeights,
    archetype: model.archetype,
    curatorEpitaph: projectText(model.curatorEpitaph, locale),
    biography: projectText(model.biography, locale),
    lineage: model.lineage.map((edge) => ({
      ...edge,
      ...(edge.note !== undefined ? { note: projectText(edge.note, locale) } : {}),
    })),
  };
}

function toExhibitDetailModelDTO(
  model: ModelMonument,
): ExhibitDetailModelDTO {
  return {
    slug: model.slug,
    name: model.name,
    provider: model.provider,
    status: model.status,
    releasedAt: model.releasedAt,
    retiredAt: model.retiredAt,
    ...(model.checkpointId !== undefined
      ? { checkpointId: model.checkpointId }
      : {}),
  };
}

function toExhibitDetailTemplateDTO(
  template: ExhibitTemplate,
  locale?: Locale,
): ExhibitDetailTemplateDTO {
  return {
    slug: template.slug,
    order: template.order,
    ...(template.tier !== undefined ? { tier: template.tier } : {}),
    ...(template.baselineEra !== undefined
      ? { baselineEra: template.baselineEra }
      : {}),
    hall: template.hall,
    renderMode: template.renderMode,
    runtimePolicy: template.runtimePolicy,
    version: template.version,
    title: projectText(template.title, locale),
    curatorialNote: projectText(template.curatorialNote, locale),
    prompt: template.prompt,
    ...(template.promptLanguage !== undefined
      ? { promptLanguage: template.promptLanguage }
      : {}),
    ...(template.promptTranslation !== undefined
      ? { promptTranslation: projectText(template.promptTranslation, locale) }
      : {}),
    origin: template.origin,
  };
}

function toHomeTemplateBrief(
  template: ExhibitTemplate,
  locale?: Locale,
): HomeTemplateBrief {
  return {
    slug: template.slug,
    order: template.order,
    ...(template.tier !== undefined ? { tier: template.tier } : {}),
    ...(template.baselineEra !== undefined
      ? { baselineEra: template.baselineEra }
      : {}),
    hall: template.hall,
    renderMode: template.renderMode,
    runtimePolicy: template.runtimePolicy,
    version: template.version,
    title: projectText(template.title, locale),
    subtitle: projectText(template.subtitle, locale),
    watchFor: projectText(template.watchFor, locale),
  };
}

function toTemplateBrief(
  template: ExhibitTemplate,
  locale?: Locale,
): TemplateBrief {
  return {
    ...toHomeTemplateBrief(template, locale),
    runtimePolicy: template.runtimePolicy,
    prompt: template.prompt,
    ...(template.promptLanguage !== undefined
      ? { promptLanguage: template.promptLanguage }
      : {}),
    ...(template.promptTranslation !== undefined
      ? { promptTranslation: projectText(template.promptTranslation, locale) }
      : {}),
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

interface ExhibitDtoOptions {
  readonly inlineSvg?: boolean | undefined;
}

function shouldInlineSvgPayload(
  exhibit: MuseumExhibit,
  inlineSvgRequested: boolean,
): boolean {
  if (exhibit.renderMode !== "svg") {
    return false;
  }
  if (inlineSvgRequested) {
    return true;
  }
  // Keep SVGs that rely on host CSS `currentColor` inline so dark/light themes remain legible.
  return exhibit.payload.includes("currentColor");
}

function toExhibitPreviewDTO(
  exhibit: MuseumExhibit,
  locale?: Locale,
  options?: ExhibitDtoOptions,
): ExhibitPreviewDTO {
  const keepSvgPayload = shouldInlineSvgPayload(
    exhibit,
    options?.inlineSvg ?? true,
  );
  const slimmedPayload =
    exhibit.renderMode === "html_sandbox"
      ? ""
      : exhibit.renderMode === "svg" && !keepSvgPayload
        ? ""
        : exhibit.payload;

  return {
    id: exhibit.id,
    modelSlug: exhibit.modelSlug,
    templateSlug: exhibit.templateSlug,
    renderMode: exhibit.renderMode,
    title: projectText(exhibit.title, locale),
    excerpt: projectText(exhibit.excerpt, locale),
    // HTML sandboxes & offloaded SVG exhibits render via /sandbox/:sha256(.svg); omit raw payload from SSR hydration.
    payload: slimmedPayload,
    ...(exhibit.payloadLanguage !== undefined
      ? { payloadLanguage: exhibit.payloadLanguage }
      : {}),
    ...(exhibit.payloadTranslation !== undefined
      ? { payloadTranslation: projectText(exhibit.payloadTranslation, locale) }
      : {}),
    proof: {
      payloadSha256: exhibit.proof.payloadSha256,
      sizeBytes: exhibit.proof.sizeBytes,
    },
  };
}

function toStageExhibitDTO(
  exhibit: MuseumExhibit,
  locale?: Locale,
  options?: ExhibitDtoOptions,
): StageExhibitDTO {
  return {
    ...toExhibitPreviewDTO(exhibit, locale, options),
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

function projectSourceArchiveEntry(
  entry: SourceArchiveEntry,
  locale?: Locale,
): SourceArchiveEntry {
  return {
    ...entry,
    title: projectText(entry.title, locale),
    quote: projectText(entry.quote, locale),
  };
}

function projectEraChapter(era: EraChapter, locale?: Locale): EraChapter {
  if (!locale) {
    return era;
  }
  return {
    ...era,
    title: projectText(era.title, locale),
    subtitle: projectText(era.subtitle, locale),
    summary: projectText(era.summary, locale),
    definingShift: projectText(era.definingShift, locale),
  };
}

function projectModelMonument(
  model: ModelMonument,
  locale?: Locale,
): ModelMonument {
  if (!locale) {
    return model;
  }
  return {
    ...model,
    curatorEpitaph: projectText(model.curatorEpitaph, locale),
    selfEpitaph: model.selfEpitaph
      ? projectText(model.selfEpitaph, locale)
      : null,
    biography: projectText(model.biography, locale),
    sunsetCause: model.sunsetCause
      ? projectText(model.sunsetCause, locale)
      : null,
    lineage: model.lineage.map((edge) => ({
      ...edge,
      ...(edge.note !== undefined ? { note: projectText(edge.note, locale) } : {}),
    })),
    ...(model.aliasDriftNote !== undefined
      ? {
          aliasDriftNote: model.aliasDriftNote
            ? projectText(model.aliasDriftNote, locale)
            : null,
        }
      : {}),
  };
}

function projectExhibitTemplate(
  template: ExhibitTemplate,
  locale?: Locale,
): ExhibitTemplate {
  if (!locale) {
    return template;
  }
  return {
    ...template,
    title: projectText(template.title, locale),
    subtitle: projectText(template.subtitle, locale),
    ...(template.promptTranslation !== undefined
      ? { promptTranslation: projectText(template.promptTranslation, locale) }
      : {}),
    curatorialNote: projectText(template.curatorialNote, locale),
    watchFor: projectText(template.watchFor, locale),
  };
}

function projectJournalArticle(
  article: JournalArticle,
  locale?: Locale,
): JournalArticle {
  if (!locale) {
    return article;
  }
  return {
    ...article,
    title: projectText(article.title, locale),
    summary: projectText(article.summary, locale),
    sections: article.sections.map((section) => ({
      ...section,
      heading: projectText(section.heading, locale),
      paragraphs: section.paragraphs.map((paragraph) =>
        projectText(paragraph, locale),
      ),
    })),
  };
}

function projectMuseumExhibit(
  exhibit: MuseumExhibit,
  locale?: Locale,
): MuseumExhibit {
  if (!locale) {
    return exhibit;
  }
  return {
    ...exhibit,
    title: projectText(exhibit.title, locale),
    curatorNote: projectText(exhibit.curatorNote, locale),
    excerpt: projectText(exhibit.excerpt, locale),
    ...(exhibit.payloadTranslation !== undefined
      ? { payloadTranslation: projectText(exhibit.payloadTranslation, locale) }
      : {}),
  };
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
          ? toExhibitPreviewDTO(featuredRaw, locale, { inlineSvg: false })
          : null,
        specimenCount: modelExhibits.length,
      };
    });

    const modelsBySlug: Record<string, ModelBrief> = {};
    for (const model of getModelsChronological()) {
      modelsBySlug[model.slug] = toModelBrief(model, locale, {
        includeEpitaph: false,
      });
    }

    const [rawSunsetWatch, sourcesManifest] = await Promise.all([
      readSunsetWatchOnServer(),
      readSourcesArchiveOnServer(),
    ]);
    const sunsetWatch = rawSunsetWatch.map((entry) => ({
      ...entry,
      note: projectText(entry.note, locale),
    }));
    const rawPickedSources = pickSourcesForUrls(
      sourcesManifest,
      sunsetWatch.map((entry) => entry.sourceUrl),
    );
    const sourcesByUrl: Record<string, SourceArchiveEntry> = {};
    for (const [url, entry] of Object.entries(rawPickedSources)) {
      sourcesByUrl[url] = projectSourceArchiveEntry(entry, locale);
    }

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
      sourcesByUrl,
    };
  });

export const getErasPageDataFn = createServerFn({ method: "GET" })
  .validator((input?: { locale?: Locale }) => ({
    locale: normalizeLocaleInput(input?.locale),
  }))
  .handler(async ({ data }): Promise<ErasPageData> => {
    const locale = data?.locale;
    const {
      getExhibitById,
      getExhibitsForModel,
      getModelBySlug,
      getModelsForEra,
      getSortedEras,
      getTemplateBySlug,
    } = await import("./museum-data");

    const eras = getSortedEras().map((era) => projectEraChapter(era, locale));
    const modelSlugsByEra: Record<string, readonly string[]> = {};
    const exhibitsByEra: Record<string, readonly StageExhibitDTO[]> = {};
    const modelsBySlug: Record<string, ModelBrief> = {};
    const templatesBySlug: Record<string, HomeTemplateBrief> = {};

    for (const era of eras) {
      const models = getModelsForEra(era.slug);
      modelSlugsByEra[era.slug] = models.map((model) => model.slug);

      for (const model of models) {
        modelsBySlug[model.slug] = toModelBrief(model, locale);
      }

      const eraRawExhibits = models
        .map(
          (model) =>
            (model.featuredExhibitId
              ? getExhibitById(model.featuredExhibitId)
              : null) ?? getExhibitsForModel(model.slug)[0],
        )
        .filter((item): item is MuseumExhibit => Boolean(item))
        .slice(0, 2);

      exhibitsByEra[era.slug] = eraRawExhibits.map((exhibit) =>
        toStageExhibitDTO(exhibit, locale, { inlineSvg: era.order <= 1 }),
      );

      for (const exhibit of eraRawExhibits) {
        if (!modelsBySlug[exhibit.modelSlug]) {
          const model = getModelBySlug(exhibit.modelSlug);
          if (model) {
            modelsBySlug[model.slug] = toModelBrief(model, locale);
          }
        }
        if (!templatesBySlug[exhibit.templateSlug]) {
          const template = getTemplateBySlug(exhibit.templateSlug);
          if (template) {
            templatesBySlug[template.slug] = toHomeTemplateBrief(
              template,
              locale,
            );
          }
        }
      }
    }

    return {
      eras,
      modelSlugsByEra,
      exhibitsByEra,
      modelsBySlug,
      templatesBySlug,
    };
  });

export const getModelsIndexDataFn = createServerFn({ method: "GET" })
  .validator((input?: { locale?: Locale }) => ({
    locale: normalizeLocaleInput(input?.locale),
  }))
  .handler(async ({ data }): Promise<ModelsIndexData> => {
    const locale = data?.locale;
    const {
      getEraBySlug,
      getExhibitsForModel,
      getModelsChronological,
      getSortedEras,
    } = await import("./museum-data");

    const eras = getSortedEras().map((era) => toHomeEraBrief(era, locale));
    const rows: ModelDirectoryRow[] = getModelsChronological().map((model) => ({
      model: toModelDirectoryDTO(model, locale),
      eraPeriod: getEraBySlug(model.eraSlug)?.period ?? null,
      specimenCount: getExhibitsForModel(model.slug).length,
    }));

    return { eras, rows };
  });

export const getModelDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { modelSlug: string; locale?: Locale }) => ({
    modelSlug: String(input.modelSlug),
    locale: normalizeLocaleInput(input.locale),
  }))
  .handler(async ({ data }): Promise<ModelDetailData | null> => {
    const locale = data.locale;
    const {
      getCatalog,
      getEraBySlug,
      getExhibitsForModel,
      getModelBySlug,
      getTemplateBySlug,
    } = await import("./museum-data");

    const rawModel = getModelBySlug(data.modelSlug);
    if (!rawModel) {
      return null;
    }

    const model = projectModelMonument(rawModel, locale);
    const rawEra = getEraBySlug(rawModel.eraSlug);
    const era = rawEra ? projectEraChapter(rawEra, locale) : null;
    const rawExhibits = getExhibitsForModel(rawModel.slug);
    const exhibits = rawExhibits.map((exhibit, index) =>
      toStageExhibitDTO(exhibit, locale, { inlineSvg: index < 2 }),
    );
    const lineageTargets: Record<string, ModelBrief> = {};
    for (const edge of rawModel.lineage) {
      const target = getModelBySlug(edge.targetSlug);
      if (target) {
        lineageTargets[target.slug] = toModelBrief(target, locale);
      }
    }

    const incomingLineage: ModelIncomingLineageEdge[] = [];
    for (const candidate of getCatalog().models) {
      if (candidate.slug === rawModel.slug) {
        continue;
      }
      for (const edge of candidate.lineage) {
        if (edge.targetSlug !== rawModel.slug) {
          continue;
        }
        incomingLineage.push({
          sourceSlug: candidate.slug,
          relation: edge.relation,
          ...(edge.note !== undefined
            ? { note: projectText(edge.note, locale) }
            : {}),
        });
        if (!lineageTargets[candidate.slug]) {
          lineageTargets[candidate.slug] = toModelBrief(candidate, locale);
        }
      }
    }

    const templatesBySlug: Record<string, HomeTemplateBrief> = {};
    for (const exhibit of rawExhibits) {
      if (!templatesBySlug[exhibit.templateSlug]) {
        const template = getTemplateBySlug(exhibit.templateSlug);
        if (template) {
          templatesBySlug[template.slug] = toHomeTemplateBrief(
            template,
            locale,
          );
        }
      }
    }

    return {
      model,
      era,
      exhibits,
      incomingLineage,
      lineageTargets,
      templatesBySlug,
    };
  });

export const getTemplatesIndexDataFn = createServerFn({ method: "GET" })
  .validator((input?: { locale?: Locale }) => ({
    locale: normalizeLocaleInput(input?.locale),
  }))
  .handler(async ({ data }): Promise<TemplatesIndexData> => {
    const locale = data?.locale;
    const { getChronologicalExhibitsForTemplate, getSortedTemplates } =
      await import("./museum-data");

    const rows: TemplateDirectoryRow[] = getSortedTemplates().map(
      (template) => ({
        template: projectExhibitTemplate(template, locale),
        exhibitCount: getChronologicalExhibitsForTemplate(template.slug).length,
      }),
    );

    return { rows };
  });

export const getTemplateDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { templateSlug: string; locale?: Locale }) => ({
    templateSlug: String(input.templateSlug),
    locale: normalizeLocaleInput(input.locale),
  }))
  .handler(async ({ data }): Promise<TemplateDetailData | null> => {
    const locale = data.locale;
    const {
      getChronologicalExhibitsForTemplate,
      getModelBySlug,
      getTemplateBySlug,
    } = await import("./museum-data");

    const rawTemplate = getTemplateBySlug(data.templateSlug);
    if (!rawTemplate) {
      return null;
    }

    const template = projectExhibitTemplate(rawTemplate, locale);
    const rawExhibits = getChronologicalExhibitsForTemplate(rawTemplate.slug);
    const exhibits = rawExhibits.map((exhibit, index) =>
      toStageExhibitDTO(exhibit, locale, { inlineSvg: index === 0 }),
    );
    const modelsBySlug: Record<string, ModelBrief> = {};
    for (const exhibit of rawExhibits) {
      const model = getModelBySlug(exhibit.modelSlug);
      if (model) {
        modelsBySlug[model.slug] = toModelBrief(model, locale);
      }
    }

    const sourcesManifest = await readSourcesArchiveOnServer();
    const originPicked = pickSourcesForUrls(sourcesManifest, [
      rawTemplate.origin.sourceUrl,
    ]);
    const rawOriginSource = rawTemplate.origin.sourceUrl
      ? (originPicked[rawTemplate.origin.sourceUrl] ?? null)
      : null;
    const originSource = rawOriginSource
      ? projectSourceArchiveEntry(rawOriginSource, locale)
      : null;

    return { template, exhibits, modelsBySlug, originSource };
  });

export const getExhibitDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { exhibitId: string; locale?: Locale }) => ({
    exhibitId: String(input.exhibitId),
    locale: normalizeLocaleInput(input.locale),
  }))
  .handler(async ({ data }): Promise<ExhibitDetailData | null> => {
    const locale = data.locale;
    const { getExhibitById, getModelBySlug, getTemplateBySlug } = await import(
      "./museum-data"
    );

    const rawExhibit = getExhibitById(data.exhibitId);
    if (!rawExhibit) {
      return null;
    }

    const sourcesManifest = await readSourcesArchiveOnServer();
    const picked = pickSourcesForUrls(sourcesManifest, [
      rawExhibit.proof.sourceUrl,
    ]);
    const rawSourceArchive = rawExhibit.proof.sourceUrl
      ? (picked[rawExhibit.proof.sourceUrl] ?? null)
      : null;
    const rawModel = getModelBySlug(rawExhibit.modelSlug);
    const rawTemplate = getTemplateBySlug(rawExhibit.templateSlug);

    return {
      exhibit: projectMuseumExhibit(rawExhibit, locale),
      model: rawModel ? toExhibitDetailModelDTO(rawModel) : null,
      template: rawTemplate
        ? toExhibitDetailTemplateDTO(rawTemplate, locale)
        : null,
      sourceArchive: rawSourceArchive
        ? projectSourceArchiveEntry(rawSourceArchive, locale)
        : null,
    };
  });

export const getJournalIndexDataFn = createServerFn({ method: "GET" })
  .validator((input?: { locale?: Locale }) => ({
    locale: normalizeLocaleInput(input?.locale),
  }))
  .handler(async ({ data }): Promise<JournalIndexData> => {
    const locale = data?.locale;
    const { getCatalog } = await import("./museum-data");
    return {
      articles: getCatalog().journals.map((article) =>
        toJournalSummary(article, locale),
      ),
    };
  });

export const getJournalDetailDataFn = createServerFn({ method: "GET" })
  .validator((input: { slug: string; locale?: Locale }) => ({
    slug: String(input.slug),
    locale: normalizeLocaleInput(input.locale),
  }))
  .handler(async ({ data }): Promise<JournalDetailData | null> => {
    const locale = data.locale;
    const {
      getExhibitById,
      getJournalBySlug,
      getModelBySlug,
      getTemplateBySlug,
    } = await import("./museum-data");

    const rawArticle = getJournalBySlug(data.slug);
    if (!rawArticle) {
      return null;
    }
    const article = projectJournalArticle(rawArticle, locale);

    const featuredTemplateRaw = rawArticle.featuredTemplateSlug
      ? getTemplateBySlug(rawArticle.featuredTemplateSlug)
      : null;
    const featuredTemplate = featuredTemplateRaw
      ? toHomeTemplateBrief(featuredTemplateRaw, locale)
      : null;

    const featuredModels: ModelBrief[] = [];
    const modelsBySlug: Record<string, ModelBrief> = {};
    const templatesBySlug: Record<string, HomeTemplateBrief> = {};

    for (const slug of rawArticle.featuredModelSlugs) {
      const model = getModelBySlug(slug);
      if (model) {
        const brief = toModelBrief(model, locale);
        featuredModels.push(brief);
        modelsBySlug[brief.slug] = brief;
      }
    }

    const spotlightExhibitsById: Record<string, StageExhibitDTO> = {};
    for (const section of rawArticle.sections) {
      if (!section.spotlightExhibitId) {
        continue;
      }
      const exhibit = getExhibitById(section.spotlightExhibitId);
      if (!exhibit) {
        continue;
      }
      spotlightExhibitsById[exhibit.id] = toStageExhibitDTO(exhibit, locale, {
        inlineSvg: false,
      });
      if (!modelsBySlug[exhibit.modelSlug]) {
        const model = getModelBySlug(exhibit.modelSlug);
        if (model) {
          modelsBySlug[model.slug] = toModelBrief(model, locale);
        }
      }
      if (!templatesBySlug[exhibit.templateSlug]) {
        const template = getTemplateBySlug(exhibit.templateSlug);
        if (template) {
          templatesBySlug[template.slug] = toHomeTemplateBrief(
            template,
            locale,
          );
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

export const getCompareBootstrapFn = createServerFn({ method: "GET" })
  .validator((input?: { locale?: Locale }) => ({
    locale: normalizeLocaleInput(input?.locale),
  }))
  .handler(async ({ data }): Promise<CompareBootstrapData> => {
    const locale = data?.locale;
    const {
      getChronologicalExhibitsForTemplate,
      getModelsChronological,
      getStageTemplates,
    } = await import("./museum-data");

    const stageTemplates = getStageTemplates();
    const templates = stageTemplates.map((tpl) => toTemplateBrief(tpl, locale));
    const modelsBySlug: Record<string, ModelBrief> = {};
    for (const model of getModelsChronological()) {
      modelsBySlug[model.slug] = toModelBrief(model, locale, {
        includeEpitaph: false,
      });
    }

    const templateModelIndex: Record<string, readonly string[]> = {};
    for (const template of stageTemplates) {
      templateModelIndex[template.slug] = getChronologicalExhibitsForTemplate(
        template.slug,
      ).map((exhibit) => exhibit.modelSlug);
    }

    const initialTemplateSlug = templates[0]?.slug ?? "";
    const rawInitialExhibits = initialTemplateSlug
      ? getChronologicalExhibitsForTemplate(initialTemplateSlug)
      : [];
    const defaultSelectedIds = new Set(
      selectCompareExhibits(rawInitialExhibits).map((exhibit) => exhibit.id),
    );
    const initialExhibits = rawInitialExhibits.map((exhibit) =>
      toStageExhibitDTO(exhibit, locale, {
        inlineSvg: defaultSelectedIds.has(exhibit.id),
      }),
    );

    return {
      templates,
      modelsBySlug,
      templateModelIndex,
      initialTemplateSlug,
      initialExhibits,
    };
  });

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
