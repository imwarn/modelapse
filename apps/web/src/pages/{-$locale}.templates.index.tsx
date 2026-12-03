/**
 * [INPUT]: 依赖 react、@tanstack/react-router、@modelapse/domain 的 exhibitHalls、EXHIBIT_HALL_LABELS、resolveTemplateTier 与 TemplateTier，依赖 ../components/JsonLdScript、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出经典测试母版展厅索引路由 /{-$locale}/templates/
 * [POS]: apps/web/src/pages 的母版目录页，通过 createServerFn 仅加载母版元数据与标本计数，支持「经典 10 题 / 2025+ 前沿加试」层级与五大展厅实时筛选并注入 CollectionPage+BreadcrumbList JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import {
  EXHIBIT_HALL_LABELS,
  exhibitHalls,
  resolveTemplateTier,
  type ExhibitHall,
  type TemplateTier,
} from "@modelapse/domain";
import { useMemo, useState } from "react";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  TemplateTierBadge,
  VersionBadge,
} from "../components/SpecimenBadges";
import { UI_COPY, resolveLocale, t } from "../lib/i18n";
import { getTemplatesIndexDataFn } from "../lib/museum-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/templates/")({
  loader: ({ params }) =>
    getTemplatesIndexDataFn({ data: { locale: resolveLocale(params.locale) } }),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title =
      locale === "en" ? "Signature Test Templates" : "经典测试母版展厅";
    const description =
      locale === "en"
        ? "Explore immutable Core 10 longitudinal prompts (2022–2026) and 2025+ Frontier Add-ons testing SVG spatial geometry, physics, Swiss typography, and zero-CDN 3D."
        : "浏览跨越五座主题展厅的经典 10 题纵贯基准与 2025+ 前沿加试测试母版，以同一道冻结考题照见历代 AI 模型的空间几何、物理直觉、排版与推理演进。";
    return buildRouteHead({
      locale,
      path: "/templates",
      title,
      description,
      keywords:
        locale === "en"
          ? [
              "LLM benchmark prompts",
              "Pelican on a Bicycle SVG",
              "AI signature test templates",
              "zero-CDN 3D LLM test",
            ]
          : ["AI 经典测试母版", "鹈鹕骑自行车 SVG", "旋转六边形物理测试", "大模型实测考题"],
      ogImagePath: `/og/templates-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: TemplatesHallPage,
});

function TemplatesHallPage() {
  const { locale } = Route.useParams();
  const { rows } = Route.useLoaderData();
  const [selectedTier, setSelectedTier] = useState<TemplateTier | "all">("all");
  const [selectedHall, setSelectedHall] = useState<ExhibitHall | "all">("all");

  const pageTitle =
    locale === "en" ? "Signature Test Templates" : "经典测试母版展厅";
  const pageDescription =
    locale === "en"
      ? "Explore the shared prompt templates—Core 10 longitudinal baselines (2022–2026) and 2025+ Frontier Add-ons—that reveal spatial geometry, typography, physics, and reasoning leaps."
      : "浏览冻结的经典 10 题纵贯基准与 2025+ 前沿加试母版，以统一考题照见各代 AI 模型的空间、排版、物理与审美演进。";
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

  const hasActiveFilter = selectedTier !== "all" || selectedHall !== "all";

  const filtered = useMemo(
    () =>
      rows.filter(({ template }) => {
        if (
          selectedTier !== "all" &&
          resolveTemplateTier(template) !== selectedTier
        ) {
          return false;
        }
        if (selectedHall !== "all" && template.hall !== selectedHall) {
          return false;
        }
        return true;
      }),
    [rows, selectedTier, selectedHall],
  );

  function resetFilters() {
    setSelectedTier("all");
    setSelectedHall("all");
  }

  return (
    <div>
      <JsonLdScript id={`jsonld-templates-${locale}`} data={jsonLd} />
      <header>
        <h1 className="display-title">{pageTitle}</h1>
        <p className="lead-copy">
          {locale === "en"
            ? "Core 10 immutable prompts form the 2022–2026 longitudinal baseline, complemented by 2025+ Frontier Add-ons targeting editorial design, isometric geometry, and zero-CDN 3D projection."
            : "经典 10 题锁定 2022 至 2026 年的四年纵贯基线，并辅以 2025+ 前沿加试母版，专项检验瑞士网格排版、等距机械结构与零外联手写 3D 能力。"}
        </p>
      </header>

      <section className="directory-shell">
        <div className="filter-bar-sticky-wrap">
          <search
            className="filter-bar"
            aria-label={locale === "en" ? "Template filters" : "测试母版筛选"}
          >
            <div
              className="filter-group"
              role="group"
              aria-label={locale === "en" ? "Template tier" : "母版层级"}
            >
              {(
                [
                  ["all", UI_COPY.filters.allTiers],
                  ["core", UI_COPY.filters.coreTier],
                  ["frontier", UI_COPY.filters.frontierTier],
                ] as const
              ).map(([tierKey, copy]) => (
                <button
                  key={tierKey}
                  type="button"
                  className="tab-btn"
                  aria-pressed={selectedTier === tierKey}
                  onClick={() => setSelectedTier(tierKey)}
                >
                  {t(copy, locale)}
                </button>
              ))}
            </div>

            <div className="filter-group">
              <select
                className="ctrl-btn"
                aria-label={locale === "en" ? "Filter by exhibition hall" : "按展厅筛选"}
                value={selectedHall}
                onChange={(event) =>
                  setSelectedHall(event.target.value as ExhibitHall | "all")
                }
              >
                <option value="all">{t(UI_COPY.filters.allHalls, locale)}</option>
                {exhibitHalls.map((hall) => (
                  <option key={hall} value={hall}>
                    {t(EXHIBIT_HALL_LABELS[hall], locale)}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-bar__meta">
              {hasActiveFilter ? (
                <button
                  type="button"
                  className="filter-bar__reset"
                  onClick={resetFilters}
                >
                  {t(UI_COPY.filters.resetFilters, locale)}
                </button>
              ) : null}
              <span className="mono-stamp">
                {filtered.length} / {rows.length}
              </span>
            </div>
          </search>
        </div>

        <div className="grid-2 gallery-grid--deferred">
        {filtered.map(({ template, exhibitCount }) => (
          <article key={template.slug} className="plate-card">
            <div className="plate-card__body">
              <div className="badge-row">
                <span className="mono-stamp">
                  No.{String(template.order).padStart(2, "0")}
                </span>
                <TemplateTierBadge
                  tier={resolveTemplateTier(template)}
                  baselineEra={template.baselineEra}
                  locale={locale}
                />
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

              <pre
                className="code-block"
                style={{ maxHeight: "110px" }}
                tabIndex={0}
                role="region"
                aria-label={t(template.title, locale)}
              >
                <code>{template.prompt}</code>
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
