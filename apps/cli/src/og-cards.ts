/**
 * [INPUT]: 依赖 node:fs/promises、node:path、@modelapse/domain 的博物馆领域契约、./og-cards-overview.js 的索引总览海报渲染器及 ./og-svg.js 的天文台 SVG 原语
 * [OUTPUT]: 导出 buildMuseumOgCards、writeMuseumOgCardsWithDiff、writeMuseumOgCards 并重导出 escapeXml 与 wrapDisplayLines，生成全站双语 1200×630 OG 海报并按字节比对跳过未变写入
 * [POS]: apps/cli 的编译期 OG 藏品海报编排器，由 compiler.ts 调用并输出至 apps/web/public/og/，与 apps/web/src/lib/seo.ts 路径契约 100% 对齐
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  ARCHETYPE_LABELS,
  EXHIBIT_HALL_LABELS,
  TEMPLATE_TIER_LABELS,
  compareCodePoint,
  computeLifespanDays,
  pickLocale,
  resolveTemplateTier,
  supportedLocales,
  type EraChapter,
  type ExhibitTemplate,
  type JournalArticle,
  type JournalCategory,
  type Locale,
  type ModelMonument,
  type MonumentLifecycleStatus,
  type MuseumCatalogIndex,
  type MuseumExhibit,
} from "@modelapse/domain";
import {
  renderComparePoster,
  renderCuratorsPoster,
  renderErasPoster,
  renderHomePoster,
  renderJournalIndexPoster,
  renderModelsIndexPoster,
  renderTemplatesIndexPoster,
} from "./og-cards-overview.js";
import {
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  PALETTE,
  escapeXml,
  formatDateDot,
  formatVersionBadge,
  renderHeadingBlock,
  renderPillRow,
  renderPosterShell,
  renderTextLines,
  wrapDisplayLines,
} from "./og-svg.js";

export { escapeXml, wrapDisplayLines };

export interface OgCardArtifact {
  readonly relativePath: string;
  readonly svg: string;
}

export interface BuildOgCardsInput {
  readonly catalog: MuseumCatalogIndex;
  readonly exhibitsByModel: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly exhibitsByTemplate: Readonly<Record<string, readonly MuseumExhibit[]>>;
}

const LIFECYCLE_BADGE: Record<
  MonumentLifecycleStatus,
  { readonly zh: string; readonly en: string; readonly color: string }
> = {
  retired: { zh: "已化作烟花", en: "RETIRED FIREWORK", color: PALETTE.copper },
  sunset_announced: { zh: "即将谢幕", en: "SUNSET SCHEDULED", color: PALETTE.gold },
  active: { zh: "仍在发光", en: "STILL LIT", color: PALETTE.blue },
};

const JOURNAL_CATEGORY_BADGE: Record<
  JournalCategory,
  { readonly zh: string; readonly en: string; readonly color: string }
> = {
  obituary: { zh: "退役悼词", en: "MODEL OBITUARY", color: PALETTE.copper },
  evolution_study: { zh: "演化考据", en: "EVOLUTION STUDY", color: PALETTE.gold },
  curatorial_essay: { zh: "策展手记", en: "CURATORIAL ESSAY", color: PALETTE.blue },
};

/* ========================================================================== */
/* Entity Detail Posters (Model Monument / Template / Journal)                */
/* ========================================================================== */

function renderModelPoster(
  model: ModelMonument,
  era: EraChapter | undefined,
  exhibitCount: number,
  locale: Locale,
): string {
  const lifecycle = LIFECYCLE_BADGE[model.status];
  const archetypeLabel = pickLocale(ARCHETYPE_LABELS[model.archetype], locale);
  const days = computeLifespanDays(model.releasedAt, model.retiredAt);
  const startStr = formatDateDot(model.releasedAt);
  const endStr = model.retiredAt
    ? formatDateDot(model.retiredAt)
    : locale === "en"
      ? "Active"
      : "现役";
  const lifespanText =
    locale === "en"
      ? `${startStr} — ${endStr}  ·  ${model.retiredAt ? `Burned ${days} days` : `Active ${days} days`}`
      : `${startStr} — ${endStr}  ·  ${model.retiredAt ? `存续 ${days} 天` : `已亮起 ${days} 天`}`;

  const nameFontSize = model.name.length > 26 ? 40 : model.name.length > 18 ? 46 : 52;
  const nameMaxUnits = Math.floor((1024 * 0.94) / nameFontSize);
  const epitaph = pickLocale(model.curatorEpitaph, locale);
  const epitaphLines = wrapDisplayLines(
    locale === "en" ? `“${epitaph}”` : `「${epitaph}」`,
    locale === "en" ? 38 : 34,
    3,
  );

  const pills = [
    { label: model.provider.name, color: PALETTE.ink },
    { label: archetypeLabel, color: PALETTE.gold },
    {
      label: model.openWeights
        ? locale === "en"
          ? "Open Weights"
          : "开源权重"
        : locale === "en"
          ? "Hosted API"
          : "闭源托管",
      color: model.openWeights ? PALETTE.blue : PALETTE.muted,
    },
  ];

  const eraSuffix = era ? ` · ${pickLocale(era.title, locale)}` : "";
  const footerLeft =
    locale === "en"
      ? `${model.parameterScale} · ${model.contextWindow} · ${exhibitCount} sealed specimens${eraSuffix}`
      : `参数 ${model.parameterScale} · 上下文 ${model.contextWindow} · ${exhibitCount} 件封存标本${eraSuffix}`;

  const bodySvg = [
    renderPillRow(pills, 88, 134, 960, 15),
    renderTextLines({
      x: 88,
      y: 238,
      lines: wrapDisplayLines(model.name, nameMaxUnits, 1),
      lineHeight: 56,
      fontSize: nameFontSize,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    `<text x="88" y="286" font-family="${FONT_MONO}" font-size="20" font-weight="600" fill="${model.retiredAt ? PALETTE.copper : PALETTE.gold}">${escapeXml(lifespanText)}</text>`,
    `<rect x="88" y="322" width="1024" height="164" rx="12" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.2"/>`,
    `<rect x="88" y="322" width="5" height="164" rx="2" fill="${PALETTE.gold}"/>`,
    `<text x="118" y="356" font-family="${FONT_MONO}" font-size="13" letter-spacing="1.4" fill="${PALETTE.subtle}">${escapeXml(locale === "en" ? "CURATOR EPITAPH" : "策展人墓志铭")}</text>`,
    renderTextLines({
      x: 118,
      y: 396,
      lines: epitaphLines,
      lineHeight: 34,
      fontSize: 23,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
    }),
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: `${model.name} — ${archetypeLabel}`,
    eyebrow: locale === "en" ? "MODEL MONUMENT" : "模型纪念碑",
    topBadgeLabel: locale === "en" ? lifecycle.en : lifecycle.zh,
    topBadgeColor: lifecycle.color,
    bodySvg,
    footerLeft,
    footerRight:
      locale === "en"
        ? `modelapse.com/en/models/${model.slug}`
        : `modelapse.com/models/${model.slug}`,
  });
}

function renderTemplatePoster(
  template: ExhibitTemplate,
  exhibits: readonly MuseumExhibit[],
  locale: Locale,
): string {
  const hallLabel = pickLocale(EXHIBIT_HALL_LABELS[template.hall], locale);
  const title = pickLocale(template.title, locale);
  const subtitle = pickLocale(template.subtitle, locale);
  const uniqueModels = new Set(exhibits.map((item) => item.modelSlug)).size;
  const tier = resolveTemplateTier(template);
  const tierPillLabel =
    tier === "frontier"
      ? `${pickLocale(TEMPLATE_TIER_LABELS.frontier, locale)}${template.baselineEra ? ` · ${template.baselineEra}` : ""}`
      : pickLocale(TEMPLATE_TIER_LABELS.core, locale);

  const metaPills = [
    {
      label: tierPillLabel,
      color: tier === "frontier" ? PALETTE.copper : PALETTE.gold,
    },
    { label: formatVersionBadge(template.version), color: PALETTE.gold },
    {
      label:
        locale === "en"
          ? `${uniqueModels} Models Exhibited`
          : `${uniqueModels} 座参展模型`,
      color: PALETTE.blue,
    },
    {
      label:
        locale === "en"
          ? `${exhibits.length} Sealed Specimens`
          : `${exhibits.length} 件数字标本`,
      color: PALETTE.copper,
    },
  ];

  const bodySvg = [
    renderPillRow(metaPills, 88, 132, 960, 15),
    renderTextLines({
      x: 88,
      y: 230,
      lines: wrapDisplayLines(title, 21, 1),
      lineHeight: 52,
      fontSize: 44,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    renderTextLines({
      x: 88,
      y: 274,
      lines: wrapDisplayLines(subtitle, locale === "en" ? 46 : 44, 1),
      lineHeight: 28,
      fontSize: 20,
      fontFamily: FONT_SANS,
      fill: PALETTE.muted,
    }),
    `<rect x="88" y="308" width="1024" height="178" rx="12" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.2"/>`,
    `<text x="116" y="342" font-family="${FONT_MONO}" font-size="13" letter-spacing="1.6" fill="${PALETTE.gold}">${escapeXml(locale === "en" ? "CANONICAL TEST PROMPT" : "标准测试 PROMPT 摘要")}</text>`,
    renderTextLines({
      x: 116,
      y: 382,
      lines: wrapDisplayLines(template.prompt, 49, 3, true),
      lineHeight: 32,
      fontSize: 18,
      fontFamily: FONT_MONO,
      fill: "#D2D9E6",
    }),
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: `${title} — ${hallLabel}`,
    eyebrow:
      tier === "frontier"
        ? locale === "en"
          ? `FRONTIER ADD-ON TEMPLATE${template.baselineEra ? ` · ${template.baselineEra}` : ""}`
          : `前沿加试母版${template.baselineEra ? ` · ${template.baselineEra}` : ""}`
        : locale === "en"
          ? "SIGNATURE TEST TEMPLATE"
          : "经典测试母版",
    topBadgeLabel: hallLabel,
    topBadgeColor: tier === "frontier" ? PALETTE.copper : PALETTE.gold,
    bodySvg,
    footerLeft:
      locale === "en"
        ? `Origin: ${template.origin.author} · Mode: ${template.renderMode}`
        : `母版源流：${template.origin.author} · 展陈模式：${template.renderMode}`,
    footerRight:
      locale === "en"
        ? `modelapse.com/en/templates/${template.slug}`
        : `modelapse.com/templates/${template.slug}`,
  });
}

function renderJournalPoster(
  journal: JournalArticle,
  modelsBySlug: ReadonlyMap<string, ModelMonument>,
  locale: Locale,
): string {
  const category = JOURNAL_CATEGORY_BADGE[journal.category];
  const title = pickLocale(journal.title, locale);
  const summary = pickLocale(journal.summary, locale);
  const metaLine =
    locale === "en"
      ? `${formatDateDot(journal.publishedAt)}  ·  ${journal.readingMinutes} min read`
      : `${formatDateDot(journal.publishedAt)}  ·  约 ${journal.readingMinutes} 分钟阅读`;

  const titleLines = wrapDisplayLines(title, locale === "en" ? 23 : 22, 2);
  const summaryStartY = titleLines.length > 1 ? 302 : 254;
  const featuredPills = journal.featuredModelSlugs.slice(0, 4).map((slug) => {
    const model = modelsBySlug.get(slug);
    return {
      label: model ? model.name : slug,
      color: model?.status === "retired" ? PALETTE.copper : PALETTE.gold,
    };
  });

  const bodySvg = [
    `<text x="88" y="152" font-family="${FONT_MONO}" font-size="16" fill="${PALETTE.gold}">${escapeXml(metaLine)}</text>`,
    renderTextLines({
      x: 88,
      y: 210,
      lines: titleLines,
      lineHeight: 52,
      fontSize: 40,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    renderTextLines({
      x: 88,
      y: summaryStartY,
      lines: wrapDisplayLines(summary, locale === "en" ? 44 : 40, 3),
      lineHeight: 34,
      fontSize: 21,
      fontFamily: FONT_SANS,
      fill: PALETTE.muted,
    }),
    featuredPills.length > 0 ? renderPillRow(featuredPills, 88, 444, 1112, 15) : "",
  ]
    .filter(Boolean)
    .join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "CURATORIAL JOURNAL" : "策展志",
    topBadgeLabel: locale === "en" ? category.en : category.zh,
    topBadgeColor: category.color,
    bodySvg,
    footerLeft:
      locale === "en"
        ? `${journal.sections.length} sections · Modelapse Curatorial Archive`
        : `共 ${journal.sections.length} 节正文 · Modelapse 数字策展档案`,
    footerRight:
      locale === "en"
        ? `modelapse.com/en/journal/${journal.slug}`
        : `modelapse.com/journal/${journal.slug}`,
  });
}

/* ========================================================================== */
/* Public OG Card Builder & Disk Writer                                       */
/* ========================================================================== */

export function buildMuseumOgCards(input: BuildOgCardsInput): OgCardArtifact[] {
  const { catalog, exhibitsByModel, exhibitsByTemplate } = input;
  const eraBySlug = new Map(catalog.eras.map((era) => [era.slug, era]));
  const modelsBySlug = new Map(catalog.models.map((m) => [m.slug, m]));
  const artifacts: OgCardArtifact[] = [];

  for (const locale of supportedLocales) {
    artifacts.push(
      { relativePath: `home-${locale}.svg`, svg: renderHomePoster(catalog, locale) },
      { relativePath: `eras-${locale}.svg`, svg: renderErasPoster(catalog, locale) },
      { relativePath: `compare-${locale}.svg`, svg: renderComparePoster(catalog, locale) },
      { relativePath: `models-${locale}.svg`, svg: renderModelsIndexPoster(catalog, locale) },
      { relativePath: `templates-${locale}.svg`, svg: renderTemplatesIndexPoster(catalog, locale) },
      { relativePath: `journal-${locale}.svg`, svg: renderJournalIndexPoster(catalog, locale) },
      { relativePath: `curators-${locale}.svg`, svg: renderCuratorsPoster(catalog, locale) },
    );

    for (const model of catalog.models) {
      artifacts.push({
        relativePath: `models/${model.slug}-${locale}.svg`,
        svg: renderModelPoster(
          model,
          eraBySlug.get(model.eraSlug),
          (exhibitsByModel[model.slug] ?? []).length,
          locale,
        ),
      });
    }

    for (const template of catalog.templates) {
      artifacts.push({
        relativePath: `templates/${template.slug}-${locale}.svg`,
        svg: renderTemplatePoster(
          template,
          exhibitsByTemplate[template.slug] ?? [],
          locale,
        ),
      });
    }

    for (const journal of catalog.journals) {
      artifacts.push({
        relativePath: `journal/${journal.slug}-${locale}.svg`,
        svg: renderJournalPoster(journal, modelsBySlug, locale),
      });
    }
  }

  return artifacts;
}

export interface WriteMuseumOgCardsResult {
  readonly writtenPaths: readonly string[];
  readonly unchangedRelativePaths: ReadonlySet<string>;
}

export async function writeMuseumOgCardsWithDiff(
  ogDir: string,
  artifacts: readonly OgCardArtifact[],
): Promise<WriteMuseumOgCardsResult> {
  const writtenPaths: string[] = [];
  const unchangedRelativePaths = new Set<string>();

  await Promise.all(
    artifacts.map(async (artifact) => {
      const targetPath = join(ogDir, ...artifact.relativePath.split("/"));
      let existing: string | null = null;
      try {
        existing = await readFile(targetPath, "utf8");
      } catch {
        existing = null;
      }

      if (existing === artifact.svg) {
        unchangedRelativePaths.add(artifact.relativePath);
      } else {
        await mkdir(dirname(targetPath), { recursive: true });
        await writeFile(targetPath, artifact.svg, "utf8");
      }
      writtenPaths.push(targetPath);
    }),
  );

  return {
    writtenPaths: writtenPaths.sort(compareCodePoint),
    unchangedRelativePaths,
  };
}

export async function writeMuseumOgCards(
  ogDir: string,
  input: BuildOgCardsInput,
): Promise<readonly string[]> {
  const artifacts = buildMuseumOgCards(input);
  const { writtenPaths } = await writeMuseumOgCardsWithDiff(ogDir, artifacts);
  return writtenPaths;
}
