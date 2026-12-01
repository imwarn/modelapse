/**
 * [INPUT]: 依赖 @tanstack/react-router、@modelapse/domain、../components/EvolutionStage、../components/ExhibitStageView、../components/JsonLdScript、../components/SpecimenBadges、../components/SunsetRadar、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出博物馆大厅首页路由 /{-$locale}/
 * [POS]: apps/web/src/pages 的主展厅入口，集成镇馆演化舞台、已谢幕烟花墙、拔电抢救雷达、经典母版走廊、六章断代导览、策展志入口与正文内 WebSite JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import { EXHIBIT_HALL_LABELS } from "@modelapse/domain";
import { EvolutionStage } from "../components/EvolutionStage";
import { ExhibitStageView } from "../components/ExhibitStageView";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  ArchetypeBadge,
  LifecycleBadge,
  VersionBadge,
} from "../components/SpecimenBadges";
import { SunsetRadar } from "../components/SunsetRadar";
import {
  JOURNAL_CATEGORY_LABELS,
  UI_COPY,
  formatDateDot,
  formatLifespanDuration,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getHomePageDataFn } from "../lib/museum-server";
import { buildRouteHead, buildWebsiteJsonLd } from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/")({
  loader: () => getHomePageDataFn(),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const description = t(UI_COPY.home.lead, locale);
    return buildRouteHead({
      locale,
      path: "/",
      title:
        locale === "en"
          ? "Modelapse — The Museum of Ephemeral AI Models"
          : "Modelapse — AI 烟花模型与模板测试数字博物馆",
      description,
      ogImagePath: `/og/home-${locale}.svg`,
    });
  },
  component: MuseumHallPage,
});

function MuseumHallPage() {
  const { locale } = Route.useParams();
  const {
    stats,
    stageTemplates,
    initialStageTemplateSlug,
    initialStageExhibits,
    sunsetItems,
    templates,
    eras,
    journals,
    modelsBySlug,
    sunsetWatch,
  } = Route.useLoaderData();
  const websiteJsonLd = buildWebsiteJsonLd(
    locale,
    t(UI_COPY.home.lead, locale),
  );

  return (
    <div>
      <JsonLdScript id={`jsonld-website-${locale}`} data={websiteJsonLd} />
      <section className="hero-band">
        <div>
          <h1 className="display-title">{t(UI_COPY.home.headline, locale)}</h1>
          <p className="lead-copy">{t(UI_COPY.home.lead, locale)}</p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
              marginTop: "1.4rem",
            }}
          >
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

        <div className="hero-metrics" aria-label="Archive telemetry">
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
        initialExhibits={initialStageExhibits}
        modelsBySlug={modelsBySlug}
      />

      {sunsetItems.length > 0 ? (
        <section className="section-block">
          <div className="section-head">
            <div>
              <h2 className="section-title">
                {t(UI_COPY.home.sunsetTitle, locale)}
              </h2>
              <p className="lead-copy" style={{ marginTop: "0.35rem" }}>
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
                    <span className="badge badge--mono">
                      {formatLifespanDuration(
                        model.releasedAt,
                        model.retiredAt,
                        locale,
                      )}
                    </span>
                  </div>

                  <h3 className="section-title" style={{ fontSize: "1.5rem" }}>
                    <Link
                      to="/{-$locale}/models/$modelSlug"
                      params={{ locale, modelSlug: model.slug }}
                    >
                      {model.name}
                    </Link>
                  </h3>

                  <span className="mono-stamp">
                    {model.provider.name} ·{" "}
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

      <SunsetRadar entries={sunsetWatch} locale={locale} />

      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">
            {t(UI_COPY.home.templatesTitle, locale)}
          </h2>
          <Link
            to="/{-$locale}/templates"
            params={{ locale }}
            className="text-link"
          >
            {t(UI_COPY.home.viewAllTemplates, locale)}
          </Link>
        </div>

        <div className="ledger-list">
          {templates.map((template) => (
            <Link
              key={template.slug}
              to="/{-$locale}/templates/$templateSlug"
              params={{ locale, templateSlug: template.slug }}
              className="ledger-row"
            >
              <span className="mono-stamp">
                No.{String(template.order).padStart(2, "0")}
              </span>
              <div>
                <div className="plate-title">{t(template.title, locale)}</div>
                <div
                  style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}
                >
                  {t(template.subtitle, locale)}
                </div>
              </div>
              <div className="badge-row">
                <span className="badge">
                  {t(EXHIBIT_HALL_LABELS[template.hall], locale)}
                </span>
                <VersionBadge version={template.version} />
              </div>
              <span className="mono-stamp">{template.renderMode}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">{t(UI_COPY.home.erasTitle, locale)}</h2>
          <Link to="/{-$locale}/eras" params={{ locale }} className="text-link">
            {t(UI_COPY.home.viewAllEras, locale)}
          </Link>
        </div>

        <div className="grid-3">
          {eras.map((era) => (
            <Link
              key={era.slug}
              to="/{-$locale}/eras"
              params={{ locale }}
              hash={era.slug}
              className="plate-card"
            >
              <div className="plate-card__body">
                <span className="mono-stamp">
                  {String(era.order).padStart(2, "0")} · {era.period}
                </span>
                <h3 className="plate-title">{t(era.title, locale)}</h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.86rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  {t(era.definingShift, locale)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {journals.length > 0 ? (
        <section className="section-block">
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

          <div className="grid-3">
            {journals.map((article) => (
              <Link
                key={article.slug}
                to="/{-$locale}/journal/$slug"
                params={{ locale, slug: article.slug }}
                className="plate-card"
              >
                <div className="plate-card__body">
                  <div className="badge-row">
                    <span className="badge">
                      {t(JOURNAL_CATEGORY_LABELS[article.category], locale)}
                    </span>
                    <span className="mono-stamp">
                      {formatDateDot(article.publishedAt)}
                    </span>
                  </div>
                  <h3 className="plate-title">{t(article.title, locale)}</h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.86rem",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {t(article.summary, locale)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
