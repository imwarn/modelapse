/**
 * [INPUT]: 依赖 @tanstack/react-router、../components/JsonLdScript、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出策展人与建馆模型接力档案页路由 /{-$locale}/curators
 * [POS]: apps/web/src/pages 的自指馆史展厅（Build Colophon），记录人类馆长 Warn 与历代参与搭建 Modelapse 的 AI 模型接力轨迹、代码里程碑、实时存续/退役状态与馆内模型纪念碑直链
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import { JsonLdScript } from "../components/JsonLdScript";
import { LifecycleBadge } from "../components/SpecimenBadges";
import {
  UI_COPY,
  formatCatalogStats,
  formatDateDot,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getCuratorsPageDataFn } from "../lib/museum-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
  truncateSeoText,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/curators")({
  loader: () => getCuratorsPageDataFn(),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title = t(UI_COPY.curators.title, locale);
    return buildRouteHead({
      locale,
      path: "/curators",
      title,
      description: truncateSeoText(
        t(UI_COPY.curators.lead, locale),
        locale === "en" ? 165 : 135,
      ),
      keywords:
        locale === "en"
          ? [
              "Modelapse curators",
              "AI build colophon",
              "AI coding architect relay",
              "digital museum provenance",
            ]
          : ["Modelapse 策展人", "AI 建馆接力录", "数字博物馆编年史", "开源建馆架构师"],
      ogImagePath: `/og/curators-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: CuratorsColophonPage,
});

function CuratorsColophonPage() {
  const { locale } = Route.useParams();
  const { manifest, linkedModelsBySlug, stats } = Route.useLoaderData();
  const { humanCurator, relay } = manifest;
  const pageTitle = t(UI_COPY.curators.title, locale);
  const pageDescription = t(UI_COPY.curators.lead, locale);

  const jsonLd = buildGraphJsonLd(
    buildCollectionPageJsonLd({
      locale,
      path: "/curators",
      name: pageTitle,
      description: pageDescription,
      ogImagePath: `/og/curators-${locale}.png`,
      itemCount: relay.length + 1,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.curators, locale), path: "/curators" },
    ]),
  );

  return (
    <div>
      <JsonLdScript id={`jsonld-curators-${locale}`} data={jsonLd} />

      <header className="curators-hero">
        <div className="mono-stamp curators-hero__eyebrow" translate="no">
          {t(UI_COPY.curators.eyebrow, locale)}
        </div>
        <h1 className="display-title">{pageTitle}</h1>
        <p className="lead-copy">{pageDescription}</p>
        <div className="mono-stamp curators-hero__stats">
          <span>{formatCatalogStats(stats, locale)}</span>
          {" · "}
          <span>
            {relay.length} {t(UI_COPY.curators.relayCountSuffix, locale)}
          </span>
        </div>
      </header>

      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">
            {t(UI_COPY.curators.humanHeading, locale)}
          </h2>
          <span className="mono-stamp">
            {t(UI_COPY.curators.sinceLabel, locale)}{" "}
            <span translate="no">{formatDateDot(humanCurator.since)}</span>
          </span>
        </div>

        <article className="curator-founder-card">
          <div className="curator-founder-card__head">
            <div>
              <div className="badge-row">
                <span className="badge badge--amber">
                  {t(humanCurator.role, locale)}
                </span>
              </div>
              <h3 className="section-title curator-founder-card__name" translate="no">
                {humanCurator.name}
              </h3>
            </div>
            <a
              href={humanCurator.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="action-btn action-btn--subtle"
            >
              <span>{t(UI_COPY.footer.githubRepo, locale)}</span>
            </a>
          </div>
          <blockquote className="epitaph-quote epitaph-quote--self">
            {t(humanCurator.statement, locale)}
          </blockquote>
        </article>
      </section>

      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">
            {t(UI_COPY.curators.relayHeading, locale)}
          </h2>
          <span className="mono-stamp">
            {relay.length} {t(UI_COPY.curators.relayCountSuffix, locale)}
          </span>
        </div>

        <ol className="curator-relay-list">
          {relay.map((entry) => {
            const linkedMonument = entry.linkedModelSlug
              ? (linkedModelsBySlug[entry.linkedModelSlug] ?? null)
              : null;
            const effectiveStatus = linkedMonument?.status ?? entry.status;
            const batonLabel =
              locale === "en"
                ? `${t(UI_COPY.curators.batonPrefix, locale)} ${String(entry.baton).padStart(2, "0")}`
                : `${t(UI_COPY.curators.batonPrefix, locale)} ${String(entry.baton).padStart(2, "0")} 棒`;
            const milestoneItems =
              locale === "en" ? entry.milestones.en : entry.milestones.zh;

            return (
              <li key={entry.id} className="plate-card curator-relay-card">
                <div className="curator-relay-card__head">
                  <div className="badge-row">
                    <span className="badge badge--mono badge--amber">
                      {batonLabel}
                    </span>
                    <LifecycleBadge status={effectiveStatus} locale={locale} />
                    <span className="badge badge--mono" translate="no">
                      {entry.providerName}
                    </span>
                  </div>
                  <span className="mono-stamp" translate="no">
                    {entry.activePeriod}
                  </span>
                </div>

                <div className="plate-card__body">
                  <div className="curator-relay-card__identity">
                    <h3
                      className="section-title curator-relay-card__name"
                      translate="no"
                    >
                      {entry.modelName}
                    </h3>
                    <span className="curator-relay-card__role">
                      {t(entry.role, locale)}
                    </span>
                  </div>

                  <div className="curator-relay-card__meta mono-stamp">
                    <span>
                      {t(UI_COPY.curators.commitRangeLabel, locale)}:{" "}
                      <code translate="no">{entry.commitRange}</code>
                    </span>
                    {linkedMonument ? (
                      <>
                        {" · "}
                        <span>
                          {formatLifespanStamp(
                            linkedMonument.releasedAt,
                            linkedMonument.retiredAt,
                            locale,
                          )}
                        </span>
                      </>
                    ) : null}
                  </div>

                  <div>
                    <div className="mono-stamp curator-relay-card__subhead">
                      {t(UI_COPY.curators.milestonesLabel, locale)}
                    </div>
                    <ul className="curator-milestones">
                      {milestoneItems.map((milestone) => (
                        <li key={milestone}>{milestone}</li>
                      ))}
                    </ul>
                  </div>

                  <blockquote className="epitaph-quote">
                    {t(entry.relayNote, locale)}
                  </blockquote>
                </div>

                <div className="plate-card__footer">
                  {linkedMonument ? (
                    <Link
                      to="/{-$locale}/models/$modelSlug"
                      params={{ locale, modelSlug: linkedMonument.slug }}
                      className="text-link"
                    >
                      {t(UI_COPY.curators.viewOwnMonument, locale)}
                    </Link>
                  ) : (
                    <span className="mono-stamp">
                      {locale === "en"
                        ? "Builder record · Monument pending capture"
                        : "建馆履历已封存 · 馆内标本待补采"}
                    </span>
                  )}
                  <span className="mono-stamp" translate="no">
                    {entry.id}
                  </span>
                </div>
              </li>
            );
          })}

          <li className="curator-relay-slot" aria-label={t(UI_COPY.curators.nextSlotTitle, locale)}>
            <div className="badge-row">
              <span className="badge badge--mono">
                {locale === "en"
                  ? `BATON ${String(relay.length + 1).padStart(2, "0")} · OPEN`
                  : `接力第 ${String(relay.length + 1).padStart(2, "0")} 棒 · 虚位以待`}
              </span>
            </div>
            <h3 className="plate-title">{t(UI_COPY.curators.nextSlotTitle, locale)}</h3>
            <p className="plate-card__note">
              {t(UI_COPY.curators.nextSlotBody, locale)}
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}
