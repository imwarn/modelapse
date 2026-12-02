/**
 * [INPUT]: 依赖 @modelapse/domain 的馆藏类型、../generated/museum-snapshot.ts 的静态预编译快照与 ./museum-types 的纯函数筛选器
 * [OUTPUT]: 导出断代、模型、母版、展品、策展志与对决台预选的纯内存查询选择器（仅服务端与测试环境使用）
 * [POS]: apps/web/src/lib 的服务端内存数据读取层，由 museum-server.ts 的 createServerFn 隔离调用，零数据库依赖
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  resolveTemplateTier,
  type EraChapter,
  type ExhibitCardDTO,
  type ExhibitTemplate,
  type JournalArticle,
  type ModelMonument,
  type MuseumExhibit,
} from "@modelapse/domain";
import {
  MUSEUM_CATALOG,
  MUSEUM_EXHIBITS_BY_ID,
  MUSEUM_EXHIBITS_BY_MODEL,
  MUSEUM_EXHIBITS_BY_TEMPLATE,
} from "../generated/museum-snapshot";
import { selectCompareExhibits } from "./museum-types";

const ERA_BY_SLUG = new Map<string, EraChapter>(
  MUSEUM_CATALOG.eras.map((era) => [era.slug, era]),
);

const MODEL_BY_SLUG = new Map<string, ModelMonument>(
  MUSEUM_CATALOG.models.map((model) => [model.slug, model]),
);

const TEMPLATE_BY_SLUG = new Map<string, ExhibitTemplate>(
  MUSEUM_CATALOG.templates.map((template) => [template.slug, template]),
);

const JOURNAL_BY_SLUG = new Map<string, JournalArticle>(
  MUSEUM_CATALOG.journals.map((article) => [article.slug, article]),
);

const CARD_BY_ID = new Map<string, ExhibitCardDTO>(
  MUSEUM_CATALOG.exhibitCards.map((card) => [card.id, card]),
);

export function getCatalog() {
  return MUSEUM_CATALOG;
}

export function getEraBySlug(slug: string): EraChapter | null {
  return ERA_BY_SLUG.get(slug) ?? null;
}

export function getModelBySlug(slug: string): ModelMonument | null {
  return MODEL_BY_SLUG.get(slug) ?? null;
}

export function getTemplateBySlug(slug: string): ExhibitTemplate | null {
  return TEMPLATE_BY_SLUG.get(slug) ?? null;
}

export function getExhibitById(id: string): MuseumExhibit | null {
  return MUSEUM_EXHIBITS_BY_ID[id] ?? null;
}

export function getExhibitCardById(id: string): ExhibitCardDTO | null {
  return CARD_BY_ID.get(id) ?? null;
}

export function getJournalBySlug(slug: string): JournalArticle | null {
  return JOURNAL_BY_SLUG.get(slug) ?? null;
}

export function getSortedEras(): readonly EraChapter[] {
  return [...MUSEUM_CATALOG.eras].sort((a, b) => a.order - b.order);
}

export function getSortedTemplates(): readonly ExhibitTemplate[] {
  return [...MUSEUM_CATALOG.templates].sort((a, b) => a.order - b.order);
}

export function getModelsChronological(): readonly ModelMonument[] {
  return [...MUSEUM_CATALOG.models].sort((a, b) =>
    a.releasedAt.localeCompare(b.releasedAt),
  );
}

export function getModelsForEra(eraSlug: string): readonly ModelMonument[] {
  return getModelsChronological().filter((model) => model.eraSlug === eraSlug);
}

export function getRetiredMonuments(): readonly ModelMonument[] {
  return [...MUSEUM_CATALOG.models]
    .filter((model) => model.status === "retired" || model.retiredAt !== null)
    .sort((a, b) =>
      (b.retiredAt ?? b.releasedAt).localeCompare(a.retiredAt ?? a.releasedAt),
    );
}

export function getExhibitsForModel(
  modelSlug: string,
): readonly MuseumExhibit[] {
  const exhibits = MUSEUM_EXHIBITS_BY_MODEL[modelSlug] ?? [];
  return [...exhibits].sort((a, b) => {
    const templateA = getTemplateBySlug(a.templateSlug)?.order ?? 999;
    const templateB = getTemplateBySlug(b.templateSlug)?.order ?? 999;
    return templateA - templateB;
  });
}

export function getChronologicalExhibitsForTemplate(
  templateSlug: string,
): readonly MuseumExhibit[] {
  const exhibits = MUSEUM_EXHIBITS_BY_TEMPLATE[templateSlug] ?? [];
  return [...exhibits].sort((a, b) => {
    const modelA = getModelBySlug(a.modelSlug);
    const modelB = getModelBySlug(b.modelSlug);
    const dateA = modelA?.releasedAt ?? a.capturedAt;
    const dateB = modelB?.releasedAt ?? b.capturedAt;
    return dateA.localeCompare(dateB);
  });
}

export function getStageTemplates(): readonly ExhibitTemplate[] {
  const templates = getSortedTemplates();
  const withExhibits = templates.filter(
    (template) =>
      (MUSEUM_EXHIBITS_BY_TEMPLATE[template.slug]?.length ?? 0) > 0,
  );
  if (withExhibits.length === 0) {
    return templates;
  }

  return [...withExhibits].sort((a, b) => {
    const tierScore = (tpl: ExhibitTemplate) =>
      resolveTemplateTier(tpl) === "core" ? 0 : 1;
    const visualScore = (tpl: ExhibitTemplate) =>
      tpl.renderMode === "svg" || tpl.renderMode === "html_sandbox" ? 0 : 1;
    const tierDiff = tierScore(a) - tierScore(b);
    if (tierDiff !== 0) {
      return tierDiff;
    }
    const countDiff =
      (MUSEUM_EXHIBITS_BY_TEMPLATE[b.slug]?.length ?? 0) -
      (MUSEUM_EXHIBITS_BY_TEMPLATE[a.slug]?.length ?? 0);
    const visualDiff = visualScore(a) - visualScore(b);
    if (visualDiff !== 0) {
      return visualDiff;
    }
    if (countDiff !== 0) {
      return countDiff;
    }
    return a.order - b.order;
  });
}

export function getDefaultCompareSelection(
  requestedTemplateSlug?: string,
  requestedModelSlugs?: readonly string[],
): {
  readonly template: ExhibitTemplate | null;
  readonly availableExhibits: readonly MuseumExhibit[];
  readonly selectedExhibits: readonly MuseumExhibit[];
} {
  const stageTemplates = getStageTemplates();
  const template =
    (requestedTemplateSlug ? getTemplateBySlug(requestedTemplateSlug) : null) ??
    stageTemplates[0] ??
    MUSEUM_CATALOG.templates[0] ??
    null;

  if (!template) {
    return { template: null, availableExhibits: [], selectedExhibits: [] };
  }

  const availableExhibits = getChronologicalExhibitsForTemplate(template.slug);
  return {
    template,
    availableExhibits,
    selectedExhibits: selectCompareExhibits(
      availableExhibits,
      requestedModelSlugs,
    ),
  };
}
