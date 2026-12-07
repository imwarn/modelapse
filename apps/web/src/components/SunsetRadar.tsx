/**
 * [INPUT]: 依赖 react、@tanstack/react-router 的 Link、@modelapse/domain 的 Locale 与 SourceArchiveEntry、./SourceArchiveBadge、../lib/i18n（含 REPOSITORY_URL）与 ../lib/museum-types
 * [OUTPUT]: 导出 SunsetRadar 退役模型抢救雷达与社区考古遗物征集组件（默认 3 条不对称焦点布局、可展开双列归档列表、排版式封存比率、WCAG 非纯色状态圆点与防 404 官方公告留档抽屉）
 * [POS]: apps/web/src/components 的退役抢救监测与社区捐赠展栏，呈现待退役/已封存模型抢救焦点、官方公告防 404 留档与真实 GitHub 仓库遗物提交入口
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
const INITIAL_VISIBLE_COUNT = 3;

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
  const spotlightItems = orderedItems.slice(0, INITIAL_VISIBLE_COUNT);
  const archivedItems = orderedItems.slice(INITIAL_VISIBLE_COUNT);
  const leadItem = spotlightItems[0] ?? null;
  const secondarySpotlightItems = spotlightItems.slice(1);
  const hiddenCount = archivedItems.length;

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

  const renderRadarCard = (
    entry: SunsetWatchEntry,
    variant: "lead" | "compact",
  ) => {
    const pct = Math.min(
      100,
      Math.round(
        (entry.capturedTemplatesCount / entry.targetTemplatesCount) * 100,
      ),
    );
    const isUrgent = entry.status === "counting_down";
    const cardClass =
      variant === "lead"
        ? `plate-card radar-card radar-spotlight__lead${isUrgent ? " radar-card--urgent" : ""}`
        : `plate-card radar-card radar-card--compact${isUrgent ? " radar-card--urgent" : ""}`;

    return (
      <article key={entry.id} className={cardClass}>
        <div className="plate-card__body">
          <div className="badge-row">
            {renderStatusBadge(entry.status, locale)}
            <span className="mono-stamp">
              {t(UI_COPY.radar.sunsetDateLabel, locale)}{" "}
              {formatDateDot(entry.sunsetDate)}
            </span>
          </div>

          <div className="radar-card__heading">
            <h3 className={variant === "lead" ? "section-title radar-lead-title" : "plate-title"}>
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
          </div>

          <div className="radar-ratio mono-stamp">
            <span
              className={`radar-ratio__num${isUrgent ? " radar-ratio__num--urgent" : ""}`}
            >
              {entry.capturedTemplatesCount}/{entry.targetTemplatesCount}
            </span>
            <span>{t(UI_COPY.radar.sealedProgress, locale)}</span>
            <span className="radar-ratio__pct">· {pct}%</span>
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
  };

  return (
    <section className="section-block home-deferred-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">{t(UI_COPY.radar.title, locale)}</h2>
          <p className="lead-copy section-lead">
            {t(UI_COPY.radar.lead, locale)}
          </p>
        </div>
        <span className="mono-stamp">
          {watchItems.length}{" "}
          {locale === "en" ? "tracked windows" : "条监测窗口"}
        </span>
      </div>

      {leadItem ? (
        <>
          <div className="radar-spotlight">
            {renderRadarCard(leadItem, "lead")}
            {secondarySpotlightItems.length > 0 ? (
              <div className="radar-spotlight__stack">
                {secondarySpotlightItems.map((entry) =>
                  renderRadarCard(entry, "compact"),
                )}
              </div>
            ) : null}
          </div>

          {showAll && archivedItems.length > 0 ? (
            <div className="radar-archive-grid">
              {archivedItems.map((entry) => {
                const pct = Math.min(
                  100,
                  Math.round(
                    (entry.capturedTemplatesCount /
                      entry.targetTemplatesCount) *
                      100,
                  ),
                );
                return (
                  <article key={entry.id} className="radar-archive-item">
                    <div className="radar-archive-item__top">
                      <div className="badge-row">
                        {renderStatusBadge(entry.status, locale)}
                        <span className="mono-stamp">
                          {formatDateDot(entry.sunsetDate)}
                        </span>
                      </div>
                      <span className="radar-ratio mono-stamp">
                        <span className="radar-ratio__num">
                          {entry.capturedTemplatesCount}/
                          {entry.targetTemplatesCount}
                        </span>
                        <span className="radar-ratio__pct">· {pct}%</span>
                      </span>
                    </div>

                    <h3 className="plate-title radar-archive-item__title">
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
                      <span className="mono-stamp">{entry.providerName}</span>
                    </h3>

                    <p className="radar-note">{t(entry.note, locale)}</p>

                    <div className="radar-archive-item__foot">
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
                          archive={findArchivedSource(
                            sourcesByUrl,
                            entry.sourceUrl,
                          )}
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
          ) : null}

          {hiddenCount > 0 ? (
            <div className="radar-expand-wrap">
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
          <p className="lead-copy relic-callout__body">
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
