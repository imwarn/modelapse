/**
 * [INPUT]: 依赖 react、@tanstack/react-router、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出烟花模型名录路由 /{-$locale}/models/
 * [POS]: apps/web/src/pages 的模型纪念碑索引页，通过 createServerFn 仅加载模型摘要，支持生命周期/权重/断代实时筛选
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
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
import { getModelsIndexDataFn } from "../lib/museum-server";
import { buildRouteHead } from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/models/")({
  loader: () => getModelsIndexDataFn(),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    return buildRouteHead({
      locale,
      path: "/models",
      title:
        locale === "en"
          ? "Firework Model Monuments"
          : "烟花模型纪念碑名录",
      description:
        locale === "en"
          ? "Browse every archived AI model monument by retirement status, open-weights availability, and historical era."
          : "按退役状态、开源权重与时代断代浏览全部 AI 模型数字纪念碑、生卒天数与墓志铭。",
      ogImagePath: `/og/models-${locale}.svg`,
    });
  },
  component: ModelsDirectoryPage,
});

type LifecycleFilter = "all" | "retired" | "active";
type WeightsFilter = "all" | "open" | "closed";

function ModelsDirectoryPage() {
  const { locale } = Route.useParams();
  const { eras, rows } = Route.useLoaderData();
  const [lifecycle, setLifecycle] = useState<LifecycleFilter>("all");
  const [weights, setWeights] = useState<WeightsFilter>("all");
  const [eraFilter, setEraFilter] = useState<string>("all");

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
      return true;
    });
  }, [rows, lifecycle, weights, eraFilter]);

  return (
    <div>
      <header>
        <h1 className="display-title">
          {locale === "en" ? "Firework Model Monuments" : "烟花模型纪念碑名录"}
        </h1>
        <p className="lead-copy">
          {locale === "en"
            ? "Each monument records birth date, sunset date, lifespan in days, dual epitaphs, and verified specimens."
            : "每座纪念碑都刻有诞生日、谢幕日、璀璨存续天数、双声道墓志铭与同题标本墙。"}
        </p>
      </header>

      <div className="filter-bar" role="region" aria-label="Filters">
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

        <span className="mono-stamp" style={{ marginLeft: "auto" }}>
          {filtered.length} / {rows.length}
        </span>
      </div>

      <div className="grid-2">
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
                {formatLifespanStamp(model.releasedAt, model.retiredAt, locale)}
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
    </div>
  );
}
