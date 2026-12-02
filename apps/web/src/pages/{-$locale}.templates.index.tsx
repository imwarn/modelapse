/**
 * [INPUT]: 依赖 react、@tanstack/react-router、@modelapse/domain 的 exhibitHalls 与 EXHIBIT_HALL_LABELS，依赖 ../components/JsonLdScript、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出经典测试母版展厅索引路由 /{-$locale}/templates/
 * [POS]: apps/web/src/pages 的母版目录页，通过 createServerFn 仅加载母版元数据与标本计数，支持五大展厅实时筛选并注入 CollectionPage+BreadcrumbList JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import {
  EXHIBIT_HALL_LABELS,
  exhibitHalls,
  type ExhibitHall,
} from "@modelapse/domain";
import { useMemo, useState } from "react";
import { JsonLdScript } from "../components/JsonLdScript";
import { VersionBadge } from "../components/SpecimenBadges";
import { UI_COPY, resolveLocale, t } from "../lib/i18n";
import { getTemplatesIndexDataFn } from "../lib/museum-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/templates/")({
  loader: () => getTemplatesIndexDataFn(),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title =
      locale === "en" ? "Signature Test Templates" : "经典测试母版展厅";
    const description =
      locale === "en"
        ? "Explore the shared prompt templates that reveal spatial geometry, physics intuition, typography, and reasoning leaps."
        : "浏览跨越五座主题展厅的经典测试母版，以同一道考题照见各代 AI 模型的空间、物理与审美演进。";
    return buildRouteHead({
      locale,
      path: "/templates",
      title,
      description,
      ogImagePath: `/og/templates-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: TemplatesHallPage,
});

function TemplatesHallPage() {
  const { locale } = Route.useParams();
  const { rows } = Route.useLoaderData();
  const [selectedHall, setSelectedHall] = useState<ExhibitHall | "all">("all");

  const pageTitle =
    locale === "en" ? "Signature Test Templates" : "经典测试母版展厅";
  const pageDescription =
    locale === "en"
      ? "Explore the shared prompt templates that reveal spatial geometry, physics intuition, typography, and reasoning leaps."
      : "浏览跨越五座主题展厅的经典测试母版，以同一道考题照见各代 AI 模型的空间、物理与审美演进。";
  const jsonLd = buildGraphJsonLd(
    buildCollectionPageJsonLd({
      locale,
      path: "/templates",
      name: pageTitle,
      description: pageDescription,
      ogImagePath: `/og/templates-${locale}.png`,
      itemCount: rows.length,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.templates, locale), path: "/templates" },
    ]),
  );

  const filtered = useMemo(
    () =>
      selectedHall === "all"
        ? rows
        : rows.filter(({ template }) => template.hall === selectedHall),
    [rows, selectedHall],
  );

  return (
    <div>
      <JsonLdScript id={`jsonld-templates-${locale}`} data={jsonLd} />
      <header>
        <h1 className="display-title">{pageTitle}</h1>
        <p className="lead-copy">
          {locale === "en"
            ? "Every template defines an immutable prompt and runtime contract so models from 2022 through 2026 can be observed under the exact same light."
            : "每套母版都锁定公开 Prompt 与沙盒运行时契约，让 2022 至 2026 年的每一代模型站在同一束光下接受检验。"}
        </p>
      </header>

      <section className="directory-shell">
        <div className="filter-bar-sticky-wrap">
          <div
            className="filter-bar"
            role="region"
            aria-label={locale === "en" ? "Hall filters" : "展厅筛选器"}
          >
            <div className="filter-group">
              <button
                type="button"
                className="tab-btn"
                aria-pressed={selectedHall === "all"}
                onClick={() => setSelectedHall("all")}
              >
                {t(UI_COPY.filters.allHalls, locale)}
              </button>
              {exhibitHalls.map((hall) => (
                <button
                  key={hall}
                  type="button"
                  className="tab-btn"
                  aria-pressed={selectedHall === hall}
                  onClick={() => setSelectedHall(hall)}
                >
                  {t(EXHIBIT_HALL_LABELS[hall], locale)}
                </button>
              ))}
            </div>
            <div className="filter-bar__meta">
              {selectedHall !== "all" ? (
                <button
                  type="button"
                  className="filter-bar__reset"
                  onClick={() => setSelectedHall("all")}
                >
                  {t(UI_COPY.filters.resetFilters, locale)}
                </button>
              ) : null}
              <span className="mono-stamp">
                {filtered.length} / {rows.length}
              </span>
            </div>
          </div>
        </div>

        <div className="grid-2 gallery-grid--deferred">
        {filtered.map(({ template, exhibitCount }) => (
          <article key={template.slug} className="plate-card">
            <div className="plate-card__body">
              <div className="badge-row">
                <span className="mono-stamp">
                  No.{String(template.order).padStart(2, "0")}
                </span>
                <span className="badge">
                  {t(EXHIBIT_HALL_LABELS[template.hall], locale)}
                </span>
                <VersionBadge version={template.version} />
              </div>

              <h2 className="section-title" style={{ fontSize: "1.5rem" }}>
                <Link
                  to="/{-$locale}/templates/$templateSlug"
                  params={{ locale, templateSlug: template.slug }}
                >
                  {t(template.title, locale)}
                </Link>
              </h2>

              <p
                style={{
                  margin: 0,
                  fontSize: "0.9rem",
                  color: "var(--ink-muted)",
                }}
              >
                {t(template.curatorialNote, locale)}
              </p>

              <pre className="code-block" style={{ maxHeight: "110px" }}>
                {template.prompt}
              </pre>
            </div>

            <div className="plate-card__footer">
              <Link
                to="/{-$locale}/templates/$templateSlug"
                params={{ locale, templateSlug: template.slug }}
                className="text-link"
              >
                {locale === "en" ? "Open Cross-Era Gallery" : "进入一题跨代画廊"}
              </Link>
              <span className="mono-stamp">
                {exhibitCount} {locale === "en" ? "specimens" : "件展品"} ·{" "}
                {template.renderMode}
              </span>
            </div>
          </article>
        ))}
        </div>
      </section>
    </div>
  );
}
