/**
 * [INPUT]: 依赖 @tanstack/react-router、@modelapse/domain 的 EXHIBIT_HALL_LABELS，依赖 ../components/BreadcrumbNav、../components/EvolutionStage、../components/ExhibitCard、../components/JsonLdScript、../components/SourceArchiveBadge、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出单套母版一题跨代画廊路由 /{-$locale}/templates/$templateSlug（含可见面包屑、跨语种 Prompt 伴读译文与 `<pre><code>` 语义、出处防 404 留档与长画廊离屏渲染优化）
 * [POS]: apps/web/src/pages 的母版专题展厅，通过 createServerFn 按母版加载单题全模型精简标本墙，在正文内注入 Dataset+BreadcrumbList JSON-LD 并配置专属 PNG OG 海报
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { EXHIBIT_HALL_LABELS, resolveTemplateTier } from "@modelapse/domain";
import { BreadcrumbNav } from "../components/BreadcrumbNav";
import { EvolutionStage } from "../components/EvolutionStage";
import { ExhibitCard } from "../components/ExhibitCard";
import { JsonLdScript } from "../components/JsonLdScript";
import { SourceArchiveBadge } from "../components/SourceArchiveBadge";
import {
  TemplateTierBadge,
  VersionBadge,
} from "../components/SpecimenBadges";
import { UI_COPY, resolveLocale, t } from "../lib/i18n";
import { getTemplateDetailDataFn } from "../lib/museum-server";
import type { TemplateBrief } from "../lib/museum-types";
import {
  NOINDEX_ROBOTS,
  buildBreadcrumbJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
  buildTemplateJsonLd,
  truncateSeoText,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/templates/$templateSlug")({
  loader: async ({ params }) => {
    const data = await getTemplateDetailDataFn({
      data: {
        templateSlug: params.templateSlug,
        locale: resolveLocale(params.locale),
      },
    });
    if (!data) {
      throw notFound();
    }
    return data;
  },
  head: ({ loaderData, params }) => {
    const locale = resolveLocale(params.locale);
    const template = loaderData?.template;
    if (!template) {
      return buildRouteHead({
        locale,
        path: `/templates/${params.templateSlug}`,
        title: t(UI_COPY.notFound.title, locale),
        description: t(UI_COPY.notFound.body, locale),
        ogImagePath: `/og/templates-${locale}.png`,
        robots: NOINDEX_ROBOTS,
      });
    }
    const titleBase = t(template.title, locale);
    const hallLabel = t(EXHIBIT_HALL_LABELS[template.hall], locale);
    const exhibitCount = loaderData.exhibits.length;
    const title =
      locale === "en"
        ? truncateSeoText(`${titleBase} (${exhibitCount} Models)`, 64)
        : truncateSeoText(`${titleBase}（${exhibitCount} 模型跨代实测）`, 44);
    const description = truncateSeoText(
      locale === "en"
        ? `${t(template.curatorialNote, locale)} Compare ${exhibitCount} model specimens across generations using one canonical prompt.`
        : `${t(template.curatorialNote, locale)} 共收录 ${exhibitCount} 座模型同题实测标本，可在线跨代对比。`,
      locale === "en" ? 165 : 135,
    );
    return buildRouteHead({
      locale,
      path: `/templates/${template.slug}`,
      title,
      description,
      keywords: [
        titleBase,
        template.slug,
        hallLabel,
        template.origin.author,
        locale === "en" ? "LLM benchmark prompt" : "AI 模型经典考题",
      ],
      ogImagePath: `/og/templates/${template.slug}-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: TemplateGalleryPage,
});

function TemplateGalleryPage() {
  const { locale } = Route.useParams();
  const { template, exhibits, modelsBySlug, originSource } = Route.useLoaderData();

  const tier = resolveTemplateTier(template);
  const templateBrief: TemplateBrief = {
    slug: template.slug,
    order: template.order,
    tier,
    ...(template.baselineEra !== undefined
      ? { baselineEra: template.baselineEra }
      : {}),
    hall: template.hall,
    renderMode: template.renderMode,
    runtimePolicy: template.runtimePolicy,
    version: template.version,
    title: template.title,
    subtitle: template.subtitle,
    watchFor: template.watchFor,
    prompt: template.prompt,
    ...(template.promptLanguage !== undefined
      ? { promptLanguage: template.promptLanguage }
      : {}),
    ...(template.promptTranslation !== undefined
      ? { promptTranslation: template.promptTranslation }
      : {}),
  };

  const ogImagePath = `/og/templates/${template.slug}-${locale}.png`;
  const templateJsonLd = buildGraphJsonLd(
    buildTemplateJsonLd({
      locale,
      slug: template.slug,
      title: t(template.title, locale),
      description: t(template.curatorialNote, locale),
      prompt: template.prompt,
      version: template.version,
      exhibitCount: exhibits.length,
      originAuthor: template.origin.author,
      ogImagePath,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.templates, locale), path: "/templates" },
      { name: t(template.title, locale), path: `/templates/${template.slug}` },
    ]),
  );

  return (
    <div key={template.slug}>
      <JsonLdScript
        id={`jsonld-template-${template.slug}-${locale}`}
        data={templateJsonLd}
      />
      <BreadcrumbNav
        locale={locale}
        items={[
          { label: t(UI_COPY.nav.hall, locale), to: "/{-$locale}" },
          { label: t(UI_COPY.nav.templates, locale), to: "/{-$locale}/templates" },
          {
            label: t(template.title, locale),
            to: "/{-$locale}/templates/$templateSlug",
            params: { templateSlug: template.slug },
          },
        ]}
      />
      <header style={{ marginBottom: "1.75rem" }}>
        <div className="badge-row">
          <span className="mono-stamp" translate="no">
            {`No.${String(template.order).padStart(2, "0")}`}
          </span>
          <TemplateTierBadge
            tier={tier}
            baselineEra={template.baselineEra}
            locale={locale}
          />
          <span className="badge">
            {t(EXHIBIT_HALL_LABELS[template.hall], locale)}
          </span>
          <VersionBadge version={template.version} />
          <span className="badge badge--mono" translate="no">
            {template.runtimePolicy}
          </span>
        </div>

        <h1 className="display-title" style={{ marginTop: "0.7rem" }}>
          {t(template.title, locale)}
        </h1>
        <p className="lead-copy">{t(template.curatorialNote, locale)}</p>
      </header>

      <section className="prompt-plate" style={{ marginBottom: "1.75rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <div className="badge-row">
            <span className="mono-stamp">
              {locale === "en" ? "Canonical Test Prompt" : "公开完整 Prompt 全文"}
            </span>
            {template.promptLanguage ? (
              <span className="badge badge--mono">
                {template.promptLanguage === "zh"
                  ? t(UI_COPY.companion.originalInZh, locale)
                  : t(UI_COPY.companion.originalInEn, locale)}
              </span>
            ) : null}
          </div>
          <div className="prompt-origin-row">
            <span className="mono-stamp">
              <span>{`${locale === "en" ? "Origin" : "出处"}: `}</span>
              {!template.origin.sourceUrl ? (
                <span translate="no">{template.origin.author}</span>
              ) : null}
            </span>
            {template.origin.sourceUrl ? (
              <SourceArchiveBadge
                url={template.origin.sourceUrl}
                archive={originSource}
                locale={locale}
                linkLabel={template.origin.author}
                compact={true}
              />
            ) : null}
          </div>
        </div>
        <pre
          translate="no"
          tabIndex={0}
          role="region"
          aria-label={t(template.title, locale)}
        >
          <code>{template.prompt}</code>
        </pre>
        {template.promptLanguage &&
        template.promptLanguage !== locale &&
        template.promptTranslation ? (
          <details className="prompt-translation-details">
            <summary>
              <span>{t(UI_COPY.companion.promptTranslationToggle, locale)}</span>
            </summary>
            <p className="prompt-translation-details__body">
              {t(template.promptTranslation, locale)}
            </p>
          </details>
        ) : null}
        <p
          style={{
            margin: "0.9rem 0 0",
            paddingTop: "0.85rem",
            borderTop: "1px solid var(--border)",
            fontSize: "0.88rem",
            color: "var(--ink-muted)",
          }}
        >
          <strong style={{ color: "var(--ink)", fontWeight: 500 }}>
            {locale === "en" ? "What to watch for: " : "鉴赏看点："}
          </strong>
          <span>{t(template.watchFor, locale)}</span>
        </p>
        {tier === "frontier" ? (
          <p className="frontier-scope-note">
            {t(UI_COPY.templates.frontierScopeBanner, locale)}
          </p>
        ) : null}
      </section>

      <EvolutionStage
        locale={locale}
        templates={[templateBrief]}
        initialTemplateSlug={template.slug}
        initialExhibits={exhibits}
        modelsBySlug={modelsBySlug}
        lockedTemplateSlug={template.slug}
      />

      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">
            {locale === "en"
              ? `Chronological Specimen Gallery (${exhibits.length})`
              : `全模型年代作品墙（${exhibits.length}）`}
          </h2>
          <Link
            to="/{-$locale}/compare"
            params={{ locale }}
            search={{ template: template.slug }}
            className="action-btn"
          >
            {t(UI_COPY.stage.compareTemplate, locale)}
          </Link>
        </div>

        <div className="grid-2 gallery-grid--deferred gallery-grid--specimens">
          {exhibits.map((exhibit) => (
            <ExhibitCard
              key={exhibit.id}
              exhibit={exhibit}
              locale={locale}
              model={modelsBySlug[exhibit.modelSlug]}
              template={templateBrief}
              showModel={true}
              showTemplate={false}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
