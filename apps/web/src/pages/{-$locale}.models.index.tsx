/**
 * [INPUT]: depends on react (including lazy/Suspense), @tanstack/react-router, @modelapse/domain PRE_DAWN_ERA & ChronicleModelEntry, ../components/JsonLdScript, dynamic ../components/LineageGraphView, ../components/LineageToolbar, ../components/SpecimenBadges, ../lib/chronicle-client, ../lib/i18n, ../lib/lineage-graph, ../lib/museum-server, and ../lib/seo
 * [OUTPUT]: exports /{-$locale}/models/ route with archived monument cards, semantic <search> filter bar, code-split interactive Archived vs Full Chronicle SVG lineage graph, lazy /data/chronicle.json loading, and URL-synced scope/provider filters
 * [POS]: apps/web/src/pages model directory & lineage index route keeping Grid View and initial SSR strictly scoped to archived monuments while unlocking Full Chronicle Map on demand
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  PRE_DAWN_ERA,
  type ChronicleModelEntry,
} from "@modelapse/domain";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { JsonLdScript } from "../components/JsonLdScript";
import type {
  ChronicleLoadState,
  LineageScopeMode,
} from "../components/LineageToolbar";

const LazyLineageGraphView = lazy(() =>
  import("../components/LineageGraphView").then((mod) => ({
    default: mod.LineageGraphView,
  })),
);
import {
  ArchetypeBadge,
  LifecycleBadge,
  OpenWeightsBadge,
} from "../components/SpecimenBadges";
import {
  fetchChronicleCatalog,
  getCachedChronicleCatalog,
} from "../lib/chronicle-client";
import {
  UI_COPY,
  formatLifespanDuration,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import {
  getChronicleProviderFilterOptions,
  getProviderFilterOptions,
  mergeModelsDirectorySearch,
  resolveEffectiveDirectoryFilters,
  type DirectoryLifecycleFilter,
  type LineagePriorityFilter,
  type ModelsDirectorySearch,
} from "../lib/lineage-graph";
import { getModelsIndexDataFn } from "../lib/museum-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/models/")({
  validateSearch: (search: Record<string, unknown>): ModelsDirectorySearch => ({
    view:
      search.view === "tree" || search.view === "grid"
        ? search.view
        : undefined,
    scope:
      search.scope === "chronicle" || search.scope === "archived"
        ? search.scope
        : undefined,
    provider:
      typeof search.provider === "string" && search.provider.trim().length > 0
        ? search.provider.trim()
        : undefined,
  }),
  loader: ({ params }) =>
    getModelsIndexDataFn({ data: { locale: resolveLocale(params.locale) } }),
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
      keywords:
        locale === "en"
          ? [
              "AI model archive",
              "deprecated LLM checkpoints",
              "open weights AI models",
              "AI evolution lineage tree",
            ]
          : ["AI 模型档案", "退役大模型停服时间", "开源权重模型目录", "AI 血脉演进图谱"],
      ogImagePath: `/og/models-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: ModelsDirectoryPage,
});

type LifecycleFilter = DirectoryLifecycleFilter;
type WeightsFilter = "all" | "open" | "closed";

function ModelsDirectoryPage() {
  const { locale } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { eras, rows } = Route.useLoaderData();

  const [lifecycle, setLifecycle] = useState<LifecycleFilter>("all");
  const [weights, setWeights] = useState<WeightsFilter>("all");
  const [eraFilter, setEraFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] =
    useState<LineagePriorityFilter>("all");

  const [chronicleEntries, setChronicleEntries] = useState<
    readonly ChronicleModelEntry[] | null
  >(() => getCachedChronicleCatalog()?.models ?? null);
  const [chronicleLoadState, setChronicleLoadState] =
    useState<ChronicleLoadState>(() =>
      getCachedChronicleCatalog() ? "ready" : "idle",
    );

  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Gate URL search overrides until post-hydration mount so prerendered static
  // /models HTML (default grid view) hydrates cleanly with zero React #418 errors.
  const viewMode: "grid" | "tree" =
    hydrated && search.view === "tree" ? "tree" : "grid";
  const graphScope: LineageScopeMode =
    hydrated && viewMode === "tree" && search.scope === "chronicle"
      ? "chronicle"
      : "archived";
  const providerFilter = hydrated ? (search.provider ?? "all") : "all";

  useEffect(() => {
    if (graphScope !== "chronicle") {
      return;
    }
    const cached = getCachedChronicleCatalog();
    if (cached) {
      setChronicleEntries(cached.models);
      setChronicleLoadState("ready");
      return;
    }

    let cancelled = false;
    setChronicleLoadState("loading");
    void fetchChronicleCatalog()
      .then((manifest) => {
        if (!cancelled) {
          setChronicleEntries(manifest.models);
          setChronicleLoadState("ready");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setChronicleLoadState("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [graphScope]);

  const effectiveChronicleMode =
    viewMode === "tree" &&
    graphScope === "chronicle" &&
    chronicleEntries !== null &&
    chronicleEntries.length > 0;

  const archivedSlugSet = useMemo(
    () => new Set(rows.map(({ model }) => model.slug)),
    [rows],
  );

  const archivedProviderSlugs = useMemo(
    () => new Set(rows.map(({ model }) => model.provider.slug)),
    [rows],
  );

  const providerOptions = useMemo(
    () =>
      effectiveChronicleMode && chronicleEntries
        ? getChronicleProviderFilterOptions(chronicleEntries)
        : getProviderFilterOptions(rows),
    [chronicleEntries, effectiveChronicleMode, rows],
  );

  const availableProviderSlugs = useMemo(
    () => new Set(providerOptions.map((option) => option.slug)),
    [providerOptions],
  );

  const {
    lifecycle: effectiveLifecycle,
    eraFilter: effectiveEraFilter,
    providerFilter: effectiveProviderFilter,
    priorityFilter: effectivePriorityFilter,
  } = useMemo(
    () =>
      resolveEffectiveDirectoryFilters(
        { lifecycle, eraFilter, providerFilter, priorityFilter },
        effectiveChronicleMode,
        availableProviderSlugs,
      ),
    [
      availableProviderSlugs,
      effectiveChronicleMode,
      eraFilter,
      lifecycle,
      priorityFilter,
      providerFilter,
    ],
  );

  const eraOptions = useMemo(
    () => (effectiveChronicleMode ? [PRE_DAWN_ERA, ...eras] : eras),
    [effectiveChronicleMode, eras],
  );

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

  function updateSearch(patch: Partial<ModelsDirectorySearch>) {
    void navigate({
      replace: true,
      search: mergeModelsDirectorySearch(search, patch),
    });
  }

  function handleChangeView(nextView: "grid" | "tree") {
    if (nextView === "grid") {
      setPriorityFilter("all");
      if (lifecycle === "weights_archived") {
        setLifecycle("all");
      }
      if (eraFilter === PRE_DAWN_ERA.slug) {
        setEraFilter("all");
      }
      const nextProvider =
        providerFilter !== "all" && archivedProviderSlugs.has(providerFilter)
          ? providerFilter
          : undefined;
      updateSearch({ view: "grid", scope: undefined, provider: nextProvider });
      return;
    }
    updateSearch({ view: "tree" });
  }

  function handleChangeScope(nextScope: LineageScopeMode) {
    if (nextScope === "archived") {
      setPriorityFilter("all");
      if (lifecycle === "weights_archived") {
        setLifecycle("all");
      }
      if (eraFilter === PRE_DAWN_ERA.slug) {
        setEraFilter("all");
      }
      const nextProvider =
        providerFilter !== "all" && archivedProviderSlugs.has(providerFilter)
          ? providerFilter
          : undefined;
      updateSearch({ view: "tree", scope: undefined, provider: nextProvider });
      return;
    }
    updateSearch({ view: "tree", scope: "chronicle" });
  }

  const filteredArchived = useMemo(() => {
    return rows.filter(({ model }) => {
      if (effectiveLifecycle === "retired" && model.status !== "retired") {
        return false;
      }
      if (effectiveLifecycle === "active" && model.status === "retired") {
        return false;
      }
      if (weights === "open" && !model.openWeights) {
        return false;
      }
      if (weights === "closed" && model.openWeights) {
        return false;
      }
      if (effectiveEraFilter !== "all" && model.eraSlug !== effectiveEraFilter) {
        return false;
      }
      if (
        effectiveProviderFilter !== "all" &&
        model.provider.slug !== effectiveProviderFilter
      ) {
        return false;
      }
      return true;
    });
  }, [
    rows,
    effectiveLifecycle,
    weights,
    effectiveEraFilter,
    effectiveProviderFilter,
  ]);

  const filteredChronicleSlugs = useMemo(() => {
    if (!effectiveChronicleMode || !chronicleEntries) {
      return null;
    }
    const matched = new Set<string>();
    for (const entry of chronicleEntries) {
      if (effectiveLifecycle === "retired" && entry.status !== "retired") {
        continue;
      }
      if (
        effectiveLifecycle === "active" &&
        entry.status !== "active" &&
        entry.status !== "sunset_announced"
      ) {
        continue;
      }
      if (
        effectiveLifecycle === "weights_archived" &&
        entry.status !== "weights_archived"
      ) {
        continue;
      }
      if (weights === "open" && !entry.openWeights) {
        continue;
      }
      if (weights === "closed" && entry.openWeights) {
        continue;
      }
      if (effectiveEraFilter !== "all" && entry.eraSlug !== effectiveEraFilter) {
        continue;
      }
      if (
        effectiveProviderFilter !== "all" &&
        entry.provider.slug !== effectiveProviderFilter
      ) {
        continue;
      }
      if (
        effectivePriorityFilter === "archived" &&
        !archivedSlugSet.has(entry.slug)
      ) {
        continue;
      }
      if (
        effectivePriorityFilter !== "all" &&
        effectivePriorityFilter !== "archived" &&
        entry.preservation.priority !== effectivePriorityFilter
      ) {
        continue;
      }
      matched.add(entry.slug);
    }
    return matched;
  }, [
    archivedSlugSet,
    chronicleEntries,
    effectiveChronicleMode,
    effectiveEraFilter,
    effectiveLifecycle,
    effectivePriorityFilter,
    effectiveProviderFilter,
    weights,
  ]);

  const hasActiveFilter =
    effectiveLifecycle !== "all" ||
    weights !== "all" ||
    effectiveEraFilter !== "all" ||
    effectiveProviderFilter !== "all" ||
    effectivePriorityFilter !== "all";

  const matchingSlugs = useMemo(
    () =>
      filteredChronicleSlugs ??
      new Set(filteredArchived.map(({ model }) => model.slug)),
    [filteredArchived, filteredChronicleSlugs],
  );

  const totalScopeCount =
    effectiveChronicleMode && chronicleEntries
      ? chronicleEntries.length
      : rows.length;
  const matchedScopeCount = matchingSlugs.size;

  const lifecycleOptions: readonly LifecycleFilter[] = effectiveChronicleMode
    ? ["all", "active", "retired", "weights_archived"]
    : ["all", "retired", "active"];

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
        <div
          className={viewMode === "grid" ? "filter-bar-sticky-wrap" : undefined}
        >
          <search
            className="filter-bar"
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
                onClick={() => handleChangeView("grid")}
              >
                {t(UI_COPY.filters.viewGrid, locale)}
              </button>
              <button
                type="button"
                className="tab-btn"
                aria-pressed={viewMode === "tree"}
                onClick={() => handleChangeView("tree")}
              >
                {t(UI_COPY.filters.viewTree, locale)}
              </button>
            </div>

            <div className="filter-group">
              {lifecycleOptions.map((key) => {
                const label =
                  key === "weights_archived"
                    ? UI_COPY.filters.weightsArchived
                    : UI_COPY.filters[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className="tab-btn"
                    aria-pressed={effectiveLifecycle === key}
                    onClick={() => setLifecycle(key)}
                  >
                    {t(label, locale)}
                  </button>
                );
              })}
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
                value={effectiveProviderFilter}
                onChange={(event) =>
                  updateSearch({
                    provider:
                      event.target.value === "all"
                        ? undefined
                        : event.target.value,
                  })
                }
              >
                <option value="all">
                  {t(UI_COPY.filters.allProviders, locale)} (
                  {providerOptions.length})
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
                value={effectiveEraFilter}
                onChange={(event) => setEraFilter(event.target.value)}
              >
                <option value="all">
                  {t(UI_COPY.filters.allEras, locale)}
                </option>
                {eraOptions.map((era) => (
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
                    setPriorityFilter("all");
                    updateSearch({ provider: undefined });
                  }}
                >
                  {t(UI_COPY.filters.resetFilters, locale)}
                </button>
              ) : null}
              <span className="mono-stamp">
                {matchedScopeCount} / {totalScopeCount}
              </span>
            </div>
          </search>
        </div>

        {viewMode === "tree" ? (
          <Suspense
            fallback={
              <div
                className="specimen-frame stage-loading-frame"
                role="status"
                aria-busy="true"
              >
                <span className="mono-stamp">
                  {locale === "en"
                    ? "Loading interactive lineage graph…"
                    : "正在加载交互式模型进化图谱…"}
                </span>
              </div>
            }
          >
            <LazyLineageGraphView
              locale={locale}
              allRows={rows}
              matchingSlugs={matchingSlugs}
              hasActiveFilter={hasActiveFilter}
              scope={graphScope}
              chronicleEntries={chronicleEntries}
              chronicleLoadState={chronicleLoadState}
              priorityFilter={effectivePriorityFilter}
              onChangeScope={handleChangeScope}
              onChangePriorityFilter={setPriorityFilter}
            />
          </Suspense>
        ) : (
          <div className="grid-2 gallery-grid--deferred">
            {filteredArchived.map(({ model, eraPeriod, specimenCount }) => (
              <article key={model.slug} className="plate-card">
                <div className="plate-card__body">
                  <div className="badge-row">
                    <LifecycleBadge status={model.status} locale={locale} />
                    <ArchetypeBadge
                      archetype={model.archetype}
                      locale={locale}
                    />
                    <OpenWeightsBadge
                      openWeights={model.openWeights}
                      locale={locale}
                    />
                  </div>

                  <h2
                    className="section-title"
                    style={{ fontSize: "1.55rem" }}
                  >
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
