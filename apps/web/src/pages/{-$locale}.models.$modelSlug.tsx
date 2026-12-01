/**
 * [INPUT]: 依赖 @tanstack/react-router、@modelapse/domain 的 computeLifespanDays，依赖 ../components/ExhibitCard、../components/JsonLdScript、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出模型数字纪念碑详情页路由 /{-$locale}/models/$modelSlug
 * [POS]: apps/web/src/pages 的单模型纪念碑档案页，通过 createServerFn 按模型加载最小 DTO，在正文内注入 TechArticle+BreadcrumbList JSON-LD 并配置专属 PNG OG 海报
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { computeLifespanDays } from "@modelapse/domain";
import { ExhibitCard } from "../components/ExhibitCard";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  ArchetypeBadge,
  LifecycleBadge,
  OpenWeightsBadge,
} from "../components/SpecimenBadges";
import {
  RELATION_LABELS,
  UI_COPY,
  formatLifespanDuration,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getModelDetailDataFn } from "../lib/museum-server";
import {
  NOINDEX_ROBOTS,
  buildBreadcrumbJsonLd,
  buildGraphJsonLd,
  buildModelMonumentJsonLd,
  buildRouteHead,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/models/$modelSlug")({
  loader: async ({ params }) => {
    const data = await getModelDetailDataFn({
      data: { modelSlug: params.modelSlug },
    });
    if (!data) {
      throw notFound();
    }
    return data;
  },
  head: ({ loaderData, params }) => {
    const locale = resolveLocale(params.locale);
    const model = loaderData?.model;
    if (!model) {
      return buildRouteHead({
        locale,
        path: `/models/${params.modelSlug}`,
        title: t(UI_COPY.notFound.title, locale),
        description: t(UI_COPY.notFound.body, locale),
        ogImagePath: `/og/models-${locale}.png`,
        robots: NOINDEX_ROBOTS,
      });
    }
    const description = t(model.curatorEpitaph, locale);
    const ogImagePath = `/og/models/${model.slug}-${locale}.png`;
    const title = `${model.name} — ${model.provider.name}`;
    return buildRouteHead({
      locale,
      path: `/models/${model.slug}`,
      title,
      description,
      ogType: "article",
      ogImagePath,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: ModelMonumentPage,
});

function ModelMonumentPage() {
  const { locale } = Route.useParams();
  const { model, era, exhibits, lineageTargets, templatesBySlug } =
    Route.useLoaderData();
  const lifespanDays = computeLifespanDays(model.releasedAt, model.retiredAt);
  const lifespanWidthPercent = Math.min(
    100,
    Math.max(12, Math.round((lifespanDays / 1200) * 100)),
  );
  const ogImagePath = `/og/models/${model.slug}-${locale}.png`;
  const modelJsonLd = buildGraphJsonLd(
    buildModelMonumentJsonLd({
      locale,
      slug: model.slug,
      name: model.name,
      providerName: model.provider.name,
      releasedAt: model.releasedAt,
      retiredAt: model.retiredAt,
      checkpointId: model.checkpointId ?? null,
      description: t(model.curatorEpitaph, locale),
      ogImagePath,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.models, locale), path: "/models" },
      { name: model.name, path: `/models/${model.slug}` },
    ]),
  );

  return (
    <div key={model.slug}>
      <JsonLdScript
        id={`jsonld-model-${model.slug}-${locale}`}
        data={modelJsonLd}
      />
      <section className="monument-header">
        <div className="badge-row">
          <LifecycleBadge status={model.status} locale={locale} />
          <ArchetypeBadge archetype={model.archetype} locale={locale} />
          <OpenWeightsBadge openWeights={model.openWeights} locale={locale} />
          {era ? (
            <Link
              to="/{-$locale}/eras"
              params={{ locale }}
              hash={era.slug}
              className="badge"
            >
              <span translate="no">{era.period}</span>
              {" · "}
              <span>{t(era.title, locale)}</span>
            </Link>
          ) : null}
        </div>

        <h1
          className="display-title"
          style={{ marginTop: "0.75rem" }}
          translate="no"
        >
          {model.name}
        </h1>
        <p className="lead-copy" style={{ marginTop: "0.45rem" }}>
          <span translate="no">{model.provider.name}</span>
          {" · "}
          <span>{t(model.biography, locale)}</span>
        </p>

        <div className="lifespan-bar">
          <span className="mono-stamp">
            {formatLifespanStamp(model.releasedAt, model.retiredAt, locale)}
          </span>
          <div className="lifespan-track" aria-hidden="true">
            <div
              className={`lifespan-fill ${
                model.status === "retired" ? "lifespan-fill--retired" : ""
              }`}
              style={{ width: `${lifespanWidthPercent}%` }}
            />
          </div>
          <span className="mono-stamp">
            {formatLifespanDuration(model.releasedAt, model.retiredAt, locale)}
          </span>
        </div>

        {model.sunsetCause ? (
          <p
            style={{
              margin: "0.95rem 0 0",
              fontSize: "0.88rem",
              color: "var(--ember)",
            }}
          >
            <span>{`${t(UI_COPY.monument.sunsetNote, locale)}${locale === "en" ? ": " : "："}`}</span>
            <span>{t(model.sunsetCause, locale)}</span>
          </p>
        ) : null}
      </section>

      {model.checkpointId ||
      (model.apiAliases && model.apiAliases.length > 0) ||
      model.aliasDriftNote ? (
        <section
          className="checkpoint-panel"
          aria-label={t(UI_COPY.monument.checkpointPanelTitle, locale)}
        >
          <div className="checkpoint-panel__head">
            <span className="mono-stamp">
              {t(UI_COPY.monument.checkpointPanelTitle, locale)}
            </span>
          </div>

          {model.apiAliases && model.apiAliases.length > 0 && model.checkpointId ? (
            <div className="alias-route-flow">
              <div className="alias-route-flow__group">
                <span className="alias-route-flow__label">
                  {t(UI_COPY.monument.apiAliasesLabel, locale)}
                </span>
                <div className="badge-row">
                  {model.apiAliases.map((alias) => (
                    <code key={alias} className="alias-chip" translate="no">
                      {alias}
                    </code>
                  ))}
                </div>
              </div>
              <span className="alias-route-flow__arrow" aria-hidden="true">
                →
              </span>
              <div className="alias-route-flow__group">
                <span className="alias-route-flow__label">
                  {t(UI_COPY.monument.checkpointIdLabel, locale)}
                </span>
                <code className="checkpoint-chip" translate="no">
                  {model.checkpointId}
                </code>
              </div>
            </div>
          ) : (
            <dl className="proof-grid" style={{ marginTop: "0.75rem" }}>
              {model.checkpointId ? (
                <div className="proof-item">
                  <dt>{t(UI_COPY.monument.checkpointIdLabel, locale)}</dt>
                  <dd>
                    <code className="checkpoint-chip" translate="no">
                      {model.checkpointId}
                    </code>
                  </dd>
                </div>
              ) : null}
              {model.apiAliases && model.apiAliases.length > 0 ? (
                <div className="proof-item">
                  <dt>{t(UI_COPY.monument.apiAliasesLabel, locale)}</dt>
                  <dd>
                    <div className="badge-row">
                      {model.apiAliases.map((alias) => (
                        <code key={alias} className="alias-chip" translate="no">
                          {alias}
                        </code>
                      ))}
                    </div>
                  </dd>
                </div>
              ) : null}
            </dl>
          )}

          {model.aliasDriftNote ? (
            <p className="checkpoint-panel__note">
              <strong>
                {`${t(UI_COPY.monument.aliasDriftNoteLabel, locale)}${locale === "en" ? ": " : "："}`}
              </strong>
              <span>{t(model.aliasDriftNote, locale)}</span>
            </p>
          ) : null}
        </section>
      ) : null}

      <section
        className="grid-2"
        style={{ marginTop: "1.5rem" }}
        aria-label={locale === "en" ? "Epitaphs" : "双声道墓志铭"}
      >
        <div className="plate-card">
          <div className="plate-card__body">
            <span className="mono-stamp">
              {t(UI_COPY.monument.curatorVoice, locale)}
            </span>
            <blockquote className="epitaph-quote">
              {t(model.curatorEpitaph, locale)}
            </blockquote>
          </div>
        </div>

        {model.selfEpitaph ? (
          <div className="plate-card">
            <div className="plate-card__body">
              <span className="mono-stamp">
                {t(UI_COPY.monument.selfVoice, locale)}
              </span>
              <blockquote className="epitaph-quote epitaph-quote--self">
                {t(model.selfEpitaph, locale)}
              </blockquote>
            </div>
          </div>
        ) : null}
      </section>

      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">
            {t(UI_COPY.monument.specimensWall, locale)} ({exhibits.length})
          </h2>
          {exhibits[0] ? (
            <Link
              to="/{-$locale}/compare"
              params={{ locale }}
              search={{
                template: exhibits[0].templateSlug,
                models: model.slug,
              }}
              className="text-link"
            >
              {t(UI_COPY.stage.compareTemplate, locale)}
            </Link>
          ) : null}
        </div>

        <div className="grid-2">
          {exhibits.map((exhibit) => (
            <ExhibitCard
              key={exhibit.id}
              exhibit={exhibit}
              locale={locale}
              template={templatesBySlug[exhibit.templateSlug]}
              showModel={false}
              showTemplate={true}
            />
          ))}
        </div>
      </section>

      {model.lineage.length > 0 ? (
        <section className="section-block">
          <div className="section-head">
            <h2 className="section-title">
              {t(UI_COPY.monument.lineageTitle, locale)}
            </h2>
          </div>

          <div className="grid-3">
            {model.lineage.map((edge) => {
              const target = lineageTargets[edge.targetSlug];
              return (
                <div
                  key={`${edge.relation}-${edge.targetSlug}`}
                  className="plate-card"
                >
                  <div className="plate-card__body">
                    <span className="badge">
                      {t(RELATION_LABELS[edge.relation], locale)}
                    </span>
                    {target ? (
                      <h3 className="plate-title">
                        <Link
                          to="/{-$locale}/models/$modelSlug"
                          params={{ locale, modelSlug: target.slug }}
                          className="text-link"
                        >
                          {target.name}
                        </Link>
                      </h3>
                    ) : (
                      <span className="mono-stamp">{edge.targetSlug}</span>
                    )}
                    {edge.note ? (
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.86rem",
                          color: "var(--ink-muted)",
                        }}
                      >
                        {t(edge.note, locale)}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section style={{ marginTop: "2.5rem" }}>
        <details className="archival-details">
          <summary>
            <span>{t(UI_COPY.monument.archiveDetails, locale)}</span>
          </summary>
          <div className="archival-details__body">
            <dl className="proof-grid">
              <div className="proof-item">
                <dt>{t(UI_COPY.monument.paramsScale, locale)}</dt>
                <dd>{model.parameterScale}</dd>
              </div>
              <div className="proof-item">
                <dt>{t(UI_COPY.monument.contextWindow, locale)}</dt>
                <dd>{model.contextWindow}</dd>
              </div>
              <div className="proof-item">
                <dt>{t(UI_COPY.monument.weightsPolicy, locale)}</dt>
                <dd>
                  {model.openWeights
                    ? t(UI_COPY.filters.openWeights, locale)
                    : t(UI_COPY.filters.closedWeights, locale)}
                </dd>
              </div>
              <div className="proof-item">
                <dt>{t(UI_COPY.monument.eraChapter, locale)}</dt>
                <dd>
                  {era
                    ? `${era.period} · ${t(era.title, locale)}`
                    : model.eraSlug}
                </dd>
              </div>
            </dl>
          </div>
        </details>
      </section>
    </div>
  );
}
