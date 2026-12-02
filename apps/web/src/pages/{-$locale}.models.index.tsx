/**
 * [INPUT]: 依赖 react、@tanstack/react-router、../components/JsonLdScript、../components/LineageGraphView、../components/SpecimenBadges、../lib/i18n、../lib/lineage-graph、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出模型档案名录与交互式 SVG 进化大图谱路由 /{-$locale}/models/
 * [POS]: apps/web/src/pages 的模型纪念碑索引页，支持生命周期/权重/断代/厂商实时筛选、名录卡片与可缩放路径高亮 SVG 进化图谱双视图切换，并注入 CollectionPage+BreadcrumbList JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { JsonLdScript } from "../components/JsonLdScript";
import { LineageGraphView } from "../components/LineageGraphView";
import {
  ArchetypeBadge,
  LifecycleBadge,
  OpenWeightsBadge,
} from "../components/SpecimenBadges";
import {
  UI_COPY,
  formatLifespanDuration,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getProviderFilterOptions } from "../lib/lineage-graph";
import { getModelsIndexDataFn } from "../lib/museum-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
} from "../lib/seo";

interface ModelsSearch {
  readonly view?: "grid" | "tree" | undefined;
  readonly provider?: string | undefined;
}

export const Route = createFileRoute("/{-$locale}/models/")({
  validateSearch: (search: Record<string, unknown>): ModelsSearch => ({
    view:
      search.view === "tree" || search.view === "grid"
        ? search.view
        : undefined,
    provider:
      typeof search.provider === "string" && search.provider.trim().length > 0
        ? search.provider.trim()
        : undefined,
  }),
  loader: () => getModelsIndexDataFn(),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title =
      locale === "en" ? "AI Model Monuments" : "AI 模型档案名录";
    const description =
      locale === "en"
        ? "Browse every archived AI model monument by retirement status, open-weights availability, brand lineage, and historical era."
        : "按退役状态、开源权重、厂商血缘与时代断代浏览全部 AI 模型数字档案、交互式进化图谱与双声道墓志铭。";
    return buildRouteHead({
      locale,
      path: "/models",
      title,
      description,
      ogImagePath: `/og/models-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: ModelsDirectoryPage,
});

type LifecycleFilter = "all" | "retired" | "active";
type WeightsFilter = "all" | "open" | "closed";

function ModelsDirectoryPage() {
  const { locale } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { eras, rows } = Route.useLoaderData();
  const [lifecycle, setLifecycle] = useState<LifecycleFilter>("all");
  const [weights, setWeights] = useState<WeightsFilter>("all");
  const [eraFilter, setEraFilter] = useState<string>("all");

  const viewMode: "grid" | "tree" = search.view === "tree" ? "tree" : "grid";
  const providerFilter = search.provider ?? "all";
  const providerOptions = useMemo(() => getProviderFilterOptions(rows), [rows]);

  const pageTitle =
    locale === "en" ? "AI Model Monuments" : "AI 模型档案名录";
  const pageDescription =
    locale === "en"
      ? "Browse every archived AI model monument by retirement status, open-weights availability, brand lineage, and historical era."
      : "按退役状态、开源权重、厂商血缘与时代断代浏览全部 AI 模型数字档案、交互式进化图谱与双声道墓志铭。";
  const jsonLd = buildGraphJsonLd(
    buildCollectionPageJsonLd({
      locale,
      path: "/models",
      name: pageTitle,
      description: pageDescription,
      ogImagePath: `/og/models-${locale}.png`,
      itemCount: rows.length,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.models, locale), path: "/models" },
    ]),
  );

  function updateSearch(patch: Partial<ModelsSearch>) {
    const nextView = patch.view !== undefined ? patch.view : search.view;
    const nextProvider =
      patch.provider !== undefined ? patch.provider : search.provider;
    void navigate({
      replace: true,
      search: {
        view: nextView === "tree" ? "tree" : undefined,
        provider:
          nextProvider && nextProvider !== "all" ? nextProvider : undefined,
      },
    });
  }

  const filtered = useMemo(() => {
    return rows.filter(({ model }) => {
      if (lifecycle === "retired" && model.status !== "retired") {
        return false;
      }
      if (lifecycle === "active" && model.status === "retired") {
        return false;
      }
      if (weights === "open" && !model.openWeights) {
        return false;
      }
      if (weights === "closed" && model.openWeights) {
        return false;
      }
      if (eraFilter !== "all" && model.eraSlug !== eraFilter) {
        return false;
      }
      if (providerFilter !== "all" && model.provider.slug !== providerFilter) {
        return false;
      }
      return true;
    });
  }, [rows, lifecycle, weights, eraFilter, providerFilter]);

  const hasActiveFilter =
    lifecycle !== "all" ||
    weights !== "all" ||
    eraFilter !== "all" ||
    providerFilter !== "all";
  const matchingSlugs = useMemo(
    () => new Set(filtered.map(({ model }) => model.slug)),
    [filtered],
  );

  return (
    <div>
      <JsonLdScript id={`jsonld-models-${locale}`} data={jsonLd} />
      <header>
        <h1 className="display-title">{pageTitle}</h1>
        <p className="lead-copy">
          {locale === "en"
            ? "Each monument records birth date, sunset date, lifespan in days, brand lineage, dual epitaphs, and verified specimens."
            : "每座档案都刻有诞生日、谢幕日、存续天数、血脉谱系、双声道墓志铭与同题标本墙。"}
        </p>
      </header>

      <section className="directory-shell">
        <div className={viewMode === "grid" ? "filter-bar-sticky-wrap" : undefined}>
          <div
            className="filter-bar"
            role="region"
            aria-label={locale === "en" ? "Model filters" : "模型筛选器"}
          >
        <div
          className="filter-group"
          role="group"
          aria-label={locale === "en" ? "Display mode" : "视图模式"}
        >
          <button
            type="button"
            className="tab-btn"
            aria-pressed={viewMode === "grid"}
            onClick={() => updateSearch({ view: "grid" })}
          >
            {t(UI_COPY.filters.viewGrid, locale)}
          </button>
          <button
            type="button"
            className="tab-btn"
            aria-pressed={viewMode === "tree"}
            onClick={() => updateSearch({ view: "tree" })}
          >
            {t(UI_COPY.filters.viewTree, locale)}
          </button>
        </div>

        <div className="filter-group">
          {(["all", "retired", "active"] as const).map((key) => (
            <button
              key={key}
              type="button"
              className="tab-btn"
              aria-pressed={lifecycle === key}
              onClick={() => setLifecycle(key)}
            >
              {t(UI_COPY.filters[key], locale)}
            </button>
          ))}
        </div>

        <div className="filter-group">
          <button
            type="button"
            className="tab-btn"
            aria-pressed={weights === "all"}
            onClick={() => setWeights("all")}
          >
            {t(UI_COPY.filters.all, locale)}
          </button>
          <button
            type="button"
            className="tab-btn"
            aria-pressed={weights === "open"}
            onClick={() => setWeights("open")}
          >
            {t(UI_COPY.filters.openWeights, locale)}
          </button>
          <button
            type="button"
            className="tab-btn"
            aria-pressed={weights === "closed"}
            onClick={() => setWeights("closed")}
          >
            {t(UI_COPY.filters.closedWeights, locale)}
          </button>
        </div>

        <div className="filter-group">
          <select
            aria-label={t(UI_COPY.filters.allProviders, locale)}
            className="ctrl-btn"
            value={providerFilter}
            onChange={(event) =>
              updateSearch({
                provider:
                  event.target.value === "all" ? undefined : event.target.value,
              })
            }
          >
            <option value="all">
              {t(UI_COPY.filters.allProviders, locale)} ({providerOptions.length})
            </option>
            {providerOptions.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.name} ({option.count})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <select
            aria-label={t(UI_COPY.monument.eraChapter, locale)}
            className="ctrl-btn"
            value={eraFilter}
            onChange={(event) => setEraFilter(event.target.value)}
          >
            <option value="all">{t(UI_COPY.filters.allEras, locale)}</option>
            {eras.map((era) => (
              <option key={era.slug} value={era.slug}>
                {era.period} · {t(era.title, locale)}
              </option>
            ))}
          </select>
        </div>

          <div className="filter-bar__meta">
            {hasActiveFilter ? (
              <button
                type="button"
                className="filter-bar__reset"
                onClick={() => {
                  setLifecycle("all");
                  setWeights("all");
                  setEraFilter("all");
                  updateSearch({ provider: undefined });
                }}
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

        {viewMode === "tree" ? (
          <LineageGraphView
            locale={locale}
            allRows={rows}
            matchingSlugs={matchingSlugs}
            hasActiveFilter={hasActiveFilter}
          />
        ) : (
          <div className="grid-2 gallery-grid--deferred">
          {filtered.map(({ model, eraPeriod, specimenCount }) => (
            <article key={model.slug} className="plate-card">
              <div className="plate-card__body">
                <div className="badge-row">
                  <LifecycleBadge status={model.status} locale={locale} />
                  <ArchetypeBadge archetype={model.archetype} locale={locale} />
                  <OpenWeightsBadge
                    openWeights={model.openWeights}
                    locale={locale}
                  />
                </div>

                <h2 className="section-title" style={{ fontSize: "1.55rem" }}>
                  <Link
                    to="/{-$locale}/models/$modelSlug"
                    params={{ locale, modelSlug: model.slug }}
                  >
                    {model.name}
                  </Link>
                </h2>

                <div className="mono-stamp">
                  {model.provider.name} ·{" "}
                  {formatLifespanStamp(
                    model.releasedAt,
                    model.retiredAt,
                    locale,
                  )}
                </div>

                <blockquote className="epitaph-quote">
                  {t(model.curatorEpitaph, locale)}
                </blockquote>

                <p
                  style={{
                    margin: 0,
                    fontSize: "0.86rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  {t(model.biography, locale)}
                </p>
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
                  {formatLifespanDuration(
                    model.releasedAt,
                    model.retiredAt,
                    locale,
                  )}
                  {eraPeriod ? ` · ${eraPeriod}` : ""} · {specimenCount}{" "}
                  {locale === "en" ? "specimens" : "件展品"}
                </span>
              </div>
            </article>
          ))}
        </div>
        )}
      </section>
    </div>
  );
}
