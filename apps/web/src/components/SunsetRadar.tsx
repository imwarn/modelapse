/**
 * [INPUT]: 依赖 react、@tanstack/react-router 的 Link、@modelapse/domain 的 Locale 与 SourceArchiveEntry、./SourceArchiveBadge、../lib/i18n（含 REPOSITORY_URL）与 ../lib/museum-types
 * [OUTPUT]: 导出 SunsetRadar 退役模型抢救雷达与社区考古遗物征集组件（含 WCAG 非纯色状态圆点、倒计时轻柔纯透明度呼吸与防 404 官方公告留档抽屉）
 * [POS]: apps/web/src/components 的退役抢救监测与社区捐赠展栏，呈现待退役/已封存模型进度条、官方公告防 404 留档与真实 GitHub 仓库遗物提交入口
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale, SourceArchiveEntry } from "@modelapse/domain";
import { useEffect, useState } from "react";
import { REPOSITORY_URL, UI_COPY, formatDateDot, t } from "../lib/i18n";
import {
  findArchivedSource,
  normalizeSunsetWatchEntries,
  type SunsetWatchEntry,
  type SunsetWatchStatus,
} from "../lib/museum-types";
import { SourceArchiveBadge } from "./SourceArchiveBadge";

const DONATE_RELIC_ISSUE_URL = `${REPOSITORY_URL}/issues/new?template=donate-relic.yml`;
const CONTRIBUTING_GUIDE_URL = `${REPOSITORY_URL}/blob/main/CONTRIBUTING.md`;
const INITIAL_VISIBLE_COUNT = 9;

function renderStatusBadge(status: SunsetWatchStatus, locale: Locale) {
  if (status === "counting_down") {
    return (
      <span className="badge badge--ember">
        <span
          className="badge__dot badge__dot--countdown"
          aria-hidden="true"
        />
        <span>{t(UI_COPY.radar.statusCountingDown, locale)}</span>
      </span>
    );
  }
  if (status === "weights_archived") {
    return (
      <span className="badge badge--cobalt">
        <span className="badge__dot badge__dot--sunset" aria-hidden="true" />
        <span>{t(UI_COPY.radar.statusWeightsArchived, locale)}</span>
      </span>
    );
  }
  return (
    <span className="badge badge--amber">
      <span className="badge__dot badge__dot--active" aria-hidden="true" />
      <span>{t(UI_COPY.radar.statusRescued, locale)}</span>
    </span>
  );
}

export function SunsetRadar({
  entries,
  locale,
  sourcesByUrl,
}: Readonly<{
  entries: readonly SunsetWatchEntry[];
  locale: Locale;
  sourcesByUrl?: Readonly<Record<string, SourceArchiveEntry>> | undefined;
}>) {
  const [watchItems, setWatchItems] =
    useState<readonly SunsetWatchEntry[]>(entries);
  const [showAll, setShowAll] = useState(false);

  const orderedItems = [
    ...watchItems.filter((item) => item.status === "counting_down"),
    ...watchItems.filter((item) => item.status !== "counting_down"),
  ];
  const visibleItems = showAll
    ? orderedItems
    : orderedItems.slice(0, INITIAL_VISIBLE_COUNT);
  const hiddenCount = Math.max(0, orderedItems.length - visibleItems.length);

  useEffect(() => {
    setWatchItems(entries);
  }, [entries]);

  useEffect(() => {
    if (entries.length > 0 || typeof fetch !== "function") {
      return;
    }
    let cancelled = false;
    const init: RequestInit & { priority?: "high" | "low" | "auto" } = {
      headers: { Accept: "application/json" },
      priority: "low",
    };
    void fetch("/data/sunset-watch.json", init)
      .then((res) => (res.ok ? res.json() : []))
      .then((payload) => {
        if (cancelled) {
          return;
        }
        const normalized = normalizeSunsetWatchEntries(payload);
        if (normalized.length > 0) {
          setWatchItems(normalized);
        }
      })
      .catch(() => {
        // Gracefully stay empty if static radar shard is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, [entries.length]);

  return (
    <section className="section-block home-deferred-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">{t(UI_COPY.radar.title, locale)}</h2>
          <p className="lead-copy" style={{ marginTop: "0.35rem" }}>
            {t(UI_COPY.radar.lead, locale)}
          </p>
        </div>
        <span className="mono-stamp">
          {watchItems.length}{" "}
          {locale === "en" ? "tracked windows" : "条监测窗口"}
        </span>
      </div>

      {watchItems.length > 0 ? (
        <>
        <div className="grid-3">
          {visibleItems.map((entry) => {
            const pct = Math.min(
              100,
              Math.round(
                (entry.capturedTemplatesCount / entry.targetTemplatesCount) *
                  100,
              ),
            );

            return (
              <article key={entry.id} className="plate-card radar-card">
                <div className="plate-card__body">
                  <div className="badge-row">
                    {renderStatusBadge(entry.status, locale)}
                    <span className="mono-stamp">
                      {t(UI_COPY.radar.sunsetDateLabel, locale)}{" "}
                      {formatDateDot(entry.sunsetDate)}
                    </span>
                  </div>

                  <h3 className="plate-title">
                    {entry.linkedModelSlug ? (
                      <Link
                        to="/{-$locale}/models/$modelSlug"
                        params={{ locale, modelSlug: entry.linkedModelSlug }}
                        className="text-link"
                      >
                        <span translate="no">{entry.modelName}</span>
                      </Link>
                    ) : (
                      <span translate="no">{entry.modelName}</span>
                    )}
                  </h3>

                  <span className="mono-stamp">{entry.providerName}</span>

                  <div className="radar-progress">
                    <div className="radar-progress__head">
                      <span className="mono-stamp">
                        {entry.capturedTemplatesCount}/
                        {entry.targetTemplatesCount}{" "}
                        {t(UI_COPY.radar.sealedProgress, locale)}
                      </span>
                      <span className="mono-stamp">{pct}%</span>
                    </div>
                    <div className="lifespan-track" aria-hidden="true">
                      <div
                        className={`lifespan-fill ${
                          entry.status === "counting_down"
                            ? "lifespan-fill--retired"
                            : ""
                        }`}
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>

                  <p className="radar-note">{t(entry.note, locale)}</p>
                </div>

                <div className="plate-card__footer">
                  {entry.linkedModelSlug ? (
                    <Link
                      to="/{-$locale}/models/$modelSlug"
                      params={{ locale, modelSlug: entry.linkedModelSlug }}
                      className="text-link"
                    >
                      {t(UI_COPY.stage.inspectMonument, locale)}
                    </Link>
                  ) : (
                    <span className="mono-stamp">
                      {locale === "en" ? "Rescue queue" : "待归档队列"}
                    </span>
                  )}
                  {entry.sourceUrl ? (
                    <SourceArchiveBadge
                      url={entry.sourceUrl}
                      archive={findArchivedSource(sourcesByUrl, entry.sourceUrl)}
                      locale={locale}
                      linkLabel={t(UI_COPY.radar.viewSource, locale)}
                      compact={true}
                    />
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
        {orderedItems.length > INITIAL_VISIBLE_COUNT ? (
          <div style={{ marginTop: "1rem", display: "flex", justifyContent: "center" }}>
            <button
              type="button"
              className="action-btn action-btn--subtle"
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll
                ? locale === "en"
                  ? "Show fewer tracked windows"
                  : "收起已封存监测窗口"
                : locale === "en"
                  ? `Show all ${orderedItems.length} tracked windows (+${hiddenCount} sealed)`
                  : `展开全部 ${orderedItems.length} 条监测窗口（含其余 ${hiddenCount} 条已封存）`}
            </button>
          </div>
        ) : null}
        </>
      ) : null}

      <div className="relic-callout">
        <div>
          <h3 className="plate-title">
            {t(UI_COPY.radar.donateTitle, locale)}
          </h3>
          <p className="lead-copy" style={{ marginTop: "0.4rem", fontSize: "0.9rem" }}>
            {t(UI_COPY.radar.donateBody, locale)}
          </p>
        </div>
        <div className="relic-callout__actions">
          <a
            href={DONATE_RELIC_ISSUE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="action-btn"
          >
            {t(UI_COPY.radar.donateButton, locale)}
          </a>
          <a
            href={CONTRIBUTING_GUIDE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="action-btn action-btn--subtle"
          >
            {t(UI_COPY.radar.guideButton, locale)}
          </a>
        </div>
      </div>
    </section>
  );
}
