/**
 * [INPUT]: 依赖 @tanstack/react-router、@modelapse/domain、../components/EvolutionStage、../components/ExhibitStageView、../components/JsonLdScript、../components/SpecimenBadges、../components/SunsetRadar、../lib/i18n、../lib/museum-server、../lib/museum-types 与 ../lib/seo
 * [OUTPUT]: 导出博物馆大厅首页路由 /{-$locale}/
 * [POS]: apps/web/src/pages 的主展厅入口，消费精简水合 DTO，集成镇馆演化舞台、已谢幕烟花墙、拔电抢救雷达、精选母版索引、无卡片断代时间带、非对称策展志版式与正文内 WebSite+Organization JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import { EXHIBIT_HALL_LABELS, resolveTemplateTier } from "@modelapse/domain";
import { EvolutionStage } from "../components/EvolutionStage";
import { ExhibitStageView } from "../components/ExhibitStageView";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  ArchetypeBadge,
  LifecycleBadge,
  TemplateTierBadge,
} from "../components/SpecimenBadges";
import { SunsetRadar } from "../components/SunsetRadar";
import {
  JOURNAL_CATEGORY_LABELS,
  SITE_DESCRIPTION,
  UI_COPY,
  formatDateDot,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getHomePageDataFn } from "../lib/museum-server";
import type { HomeTemplateBrief } from "../lib/museum-types";
import { buildRouteHead, buildWebsiteJsonLd } from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/")({
  loader: ({ params }) =>
    getHomePageDataFn({ data: { locale: resolveLocale(params.locale) } }),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const description = t(SITE_DESCRIPTION, locale);
    const title =
      locale === "en"
        ? "Modelapse - The Time-Lapse Museum of AI Models & Signature Tests"
        : "Modelapse - AI 模型演化与经典实测数字博物馆";
    return buildRouteHead({
      locale,
      path: "/",
      title,
      description,
      ogImagePath: `/og/home-${locale}.png`,
      ogImageAlt: title,
    });
  },
  component: MuseumHallPage,
});

function MuseumHallPage() {
  const { locale } = Route.useParams();
  const {
    stats,
    stageTemplateSlugs,
    initialStageTemplateSlug,
    initialStageCheckpoints,
    initialStageExhibit,
    sunsetItems,
    templates,
    eras,
    journals,
    modelsBySlug,
    sunsetWatch,
    sourcesByUrl,
  } = Route.useLoaderData();

  const templatesBySlug = new Map(templates.map((tpl) => [tpl.slug, tpl]));
  const stageTemplates = stageTemplateSlugs
    .map((slug) => templatesBySlug.get(slug))
    .filter((tpl): tpl is HomeTemplateBrief => tpl !== undefined);
  const featuredTemplates = templates.slice(0, 5);
  const [leadJournal, ...restJournals] = journals;

  const websiteJsonLd = buildWebsiteJsonLd(
    locale,
    t(SITE_DESCRIPTION, locale),
  );

  return (
    <div>
      <JsonLdScript id={`jsonld-website-${locale}`} data={websiteJsonLd} />
      <section className="hero-band">
        <div>
          <h1 className="display-title display-title--hero">
            {t(UI_COPY.home.headline, locale)}
          </h1>
          <p className="lead-copy">{t(UI_COPY.home.lead, locale)}</p>
          <div className="hero-actions">
            <Link
              to="/{-$locale}/compare"
              params={{ locale }}
              className="action-btn"
            >
              {t(UI_COPY.home.openCompare, locale)}
            </Link>
            <Link
              to="/{-$locale}/models"
              params={{ locale }}
              className="action-btn action-btn--subtle"
            >
              {t(UI_COPY.home.viewAllModels, locale)}
            </Link>
          </div>
        </div>

        <div
          className="hero-metrics"
          aria-label={locale === "en" ? "Archive telemetry" : "馆藏核心指标"}
        >
          <div className="metric-cell">
            <span className="metric-value">{stats.monumentCount}</span>
            <span className="metric-label">
              {locale === "en" ? "Model Monuments" : "收录模型纪念碑"}
            </span>
          </div>
          <div className="metric-cell">
            <span className="metric-value metric-value--ember">
              {stats.retiredMonumentCount}
            </span>
            <span className="metric-label">
              {locale === "en" ? "Sunset Fireworks" : "已谢幕烟花模型"}
            </span>
          </div>
          <div className="metric-cell">
            <span className="metric-value">{stats.templateCount}</span>
            <span className="metric-label">
              {locale === "en" ? "Signature Templates" : "经典测试母版"}
            </span>
          </div>
          <div className="metric-cell">
            <span className="metric-value">{stats.exhibitCount}</span>
            <span className="metric-label">
              {locale === "en" ? "Archived Specimens" : "封存可验真标本"}
            </span>
          </div>
        </div>
      </section>

      <EvolutionStage
        locale={locale}
        templates={stageTemplates}
        initialTemplateSlug={initialStageTemplateSlug}
        initialCheckpoints={initialStageCheckpoints}
        initialExhibit={initialStageExhibit}
        modelsBySlug={modelsBySlug}
      />

      {sunsetItems.length > 0 ? (
        <section className="section-block">
          <div className="section-head">
            <div>
              <h2 className="section-title">
                {t(UI_COPY.home.sunsetTitle, locale)}
              </h2>
              <p className="lead-copy section-lead">
                {t(UI_COPY.home.sunsetLead, locale)}
              </p>
            </div>
            <Link
              to="/{-$locale}/models"
              params={{ locale }}
              className="text-link"
            >
              {t(UI_COPY.home.viewAllModels, locale)}
            </Link>
          </div>

          <div className="grid-2">
            {sunsetItems.map(({ model, featuredExhibit, specimenCount }) => (
              <article key={model.slug} className="plate-card">
                {featuredExhibit ? (
                  <ExhibitStageView
                    exhibit={featuredExhibit}
                    locale={locale}
                    size="compact"
                    autoLaunchSandbox={false}
                  />
                ) : null}
                <div className="plate-card__body">
                  <div className="badge-row">
                    <LifecycleBadge status={model.status} locale={locale} />
                    <ArchetypeBadge
                      archetype={model.archetype}
                      locale={locale}
                    />
                  </div>

                  <h3 className="section-title sunset-model-title">
                    <Link
                      to="/{-$locale}/models/$modelSlug"
                      params={{ locale, modelSlug: model.slug }}
                    >
                      {model.name}
                    </Link>
                  </h3>

                  <span className="mono-stamp">
                    {model.providerName} ·{" "}
                    {formatLifespanStamp(
                      model.releasedAt,
                      model.retiredAt,
                      locale,
                    )}
                  </span>

                  <blockquote className="epitaph-quote">
                    {t(model.curatorEpitaph, locale)}
                  </blockquote>
                </div>

                <div className="plate-card__footer">
                  <Link
                    to="/{-$locale}/models/$modelSlug"
                    params={{ locale, modelSlug: model.slug }}
                    className="text-link"
                  >
                    {t(UI_COPY.stage.inspectMonument, locale)}
                  </Link>
                  <span className="mono-stamp">
                    {specimenCount}{" "}
                    {locale === "en" ? "specimens" : "件展品"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <SunsetRadar
        entries={sunsetWatch}
        locale={locale}
        sourcesByUrl={sourcesByUrl}
      />

      <section className="section-block home-deferred-section">
        <div className="section-head">
          <h2 className="section-title">
            {t(UI_COPY.home.templatesTitle, locale)}
          </h2>
          <Link
            to="/{-$locale}/templates"
            params={{ locale }}
            className="text-link"
          >
            {`${t(UI_COPY.home.viewAllTemplates, locale)} (${templates.length})`}
          </Link>
        </div>

        <div className="templates-curated-grid">
          {featuredTemplates.map((template) => {
            const tier = resolveTemplateTier(template);
            return (
              <Link
                key={template.slug}
                to="/{-$locale}/templates/$templateSlug"
                params={{ locale, templateSlug: template.slug }}
                className="template-curated-item"
              >
                <div className="plate-title">{t(template.title, locale)}</div>
                <p className="card-summary template-curated-item__sub">
                  {t(template.subtitle, locale)}
                </p>
                <div className="badge-row">
                  <span className="badge">
                    {t(EXHIBIT_HALL_LABELS[template.hall], locale)}
                  </span>
                  {tier === "frontier" ? (
                    <TemplateTierBadge
                      tier={tier}
                      baselineEra={template.baselineEra}
                      locale={locale}
                    />
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section-block home-deferred-section">
        <div className="section-head">
          <h2 className="section-title">{t(UI_COPY.home.erasTitle, locale)}</h2>
          <Link to="/{-$locale}/eras" params={{ locale }} className="text-link">
            {t(UI_COPY.home.viewAllEras, locale)}
          </Link>
        </div>

        <div className="eras-timeline-band">
          {eras.map((era) => (
            <Link
              key={era.slug}
              to="/{-$locale}/eras"
              params={{ locale }}
              hash={era.slug}
              className="era-timeline-item"
            >
              <span className="mono-stamp">{era.period}</span>
              <h3 className="plate-title">{t(era.title, locale)}</h3>
              <p className="card-summary">{t(era.definingShift, locale)}</p>
            </Link>
          ))}
        </div>
      </section>

      {leadJournal ? (
        <section className="section-block home-deferred-section">
          <div className="section-head">
            <h2 className="section-title">
              {t(UI_COPY.home.journalTitle, locale)}
            </h2>
            <Link
              to="/{-$locale}/journal"
              params={{ locale }}
              className="text-link"
            >
              {t(UI_COPY.home.viewAllJournal, locale)}
            </Link>
          </div>

          <div className="journal-editorial-grid">
            <Link
              to="/{-$locale}/journal/$slug"
              params={{ locale, slug: leadJournal.slug }}
              className="journal-feature"
            >
              <div className="badge-row">
                <span className="badge">
                  {t(JOURNAL_CATEGORY_LABELS[leadJournal.category], locale)}
                </span>
                <span className="mono-stamp">
                  {formatDateDot(leadJournal.publishedAt)}
                </span>
              </div>
              <h3 className="section-title journal-feature__title">
                {t(leadJournal.title, locale)}
              </h3>
              <p className="card-summary journal-feature__summary">
                {t(leadJournal.summary, locale)}
              </p>
              <span className="text-link journal-feature__cta">
                {locale === "en" ? "Read essay" : "阅读全文"}
              </span>
            </Link>

            {restJournals.length > 0 ? (
              <div className="journal-stack">
                {restJournals.map((article) => (
                  <Link
                    key={article.slug}
                    to="/{-$locale}/journal/$slug"
                    params={{ locale, slug: article.slug }}
                    className="journal-stack-item"
                  >
                    <div className="badge-row">
                      <span className="badge">
                        {t(JOURNAL_CATEGORY_LABELS[article.category], locale)}
                      </span>
                      <span className="mono-stamp">
                        {formatDateDot(article.publishedAt)}
                      </span>
                    </div>
                    <h3 className="plate-title">{t(article.title, locale)}</h3>
                    <p className="card-summary">{t(article.summary, locale)}</p>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
