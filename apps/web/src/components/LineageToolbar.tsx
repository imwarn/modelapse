/**
 * [INPUT]: depends on @modelapse/domain Locale, ../lib/i18n (CHRONICLE_RELATION_LABELS, UI_COPY, t), and ../lib/lineage-graph types
 * [OUTPUT]: exports LineageToolbar with Archived vs Full Chronicle scope switcher, zoom/fit/peers controls, P0–P3 priority filter bar, status banner, and SVG relation/node legend
 * [POS]: apps/web/src/components companion control bar extracted from LineageGraphView.tsx to keep both files modular and <= 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { Locale } from "@modelapse/domain";
import { CHRONICLE_RELATION_LABELS, UI_COPY, t } from "../lib/i18n";
import type {
  ChroniclePriorityCounts,
  LineagePriorityFilter,
} from "../lib/lineage-graph";

export type LineageScopeMode = "archived" | "chronicle";
export type ChronicleLoadState = "idle" | "loading" | "ready" | "error";

export interface LineageToolbarProps {
  readonly locale: Locale;
  readonly scope: LineageScopeMode;
  readonly effectiveScope: LineageScopeMode;
  readonly chronicleLoadState: ChronicleLoadState;
  readonly archivedCount: number;
  readonly chronicleCount: number | null;
  readonly zoom: number;
  readonly showPeers: boolean;
  readonly hasFocusedNode: boolean;
  readonly priorityFilter: LineagePriorityFilter;
  readonly priorityCounts: ChroniclePriorityCounts | null;
  readonly onChangeScope: (next: LineageScopeMode) => void;
  readonly onChangePriorityFilter: (next: LineagePriorityFilter) => void;
  readonly onZoomOut: () => void;
  readonly onZoomIn: () => void;
  readonly onFitGraph: () => void;
  readonly onTogglePeers: () => void;
  readonly onClearFocus: () => void;
}

const PRIORITY_OPTIONS: readonly {
  readonly key: LineagePriorityFilter;
  readonly copyKey: keyof typeof UI_COPY.lineageGraph;
  readonly toneClass: string;
}[] = [
  { key: "all", copyKey: "priorityAll", toneClass: "" },
  {
    key: "archived",
    copyKey: "priorityArchived",
    toneClass: "lineage-priority-pill--archived",
  },
  { key: "P0", copyKey: "priorityP0", toneClass: "lineage-priority-pill--p0" },
  { key: "P1", copyKey: "priorityP1", toneClass: "lineage-priority-pill--p1" },
  { key: "P2", copyKey: "priorityP2", toneClass: "lineage-priority-pill--p2" },
  { key: "P3", copyKey: "priorityP3", toneClass: "lineage-priority-pill--p3" },
];

export function LineageToolbar({
  locale,
  scope,
  effectiveScope,
  chronicleLoadState,
  archivedCount,
  chronicleCount,
  zoom,
  showPeers,
  hasFocusedNode,
  priorityFilter,
  priorityCounts,
  onChangeScope,
  onChangePriorityFilter,
  onZoomOut,
  onZoomIn,
  onFitGraph,
  onTogglePeers,
  onClearFocus,
}: LineageToolbarProps) {
  const isChronicleActive = effectiveScope === "chronicle";

  return (
    <>
      <div className="lineage-dag-toolbar">
        <div className="lineage-dag-controls">
          <div
            className="lineage-scope-switch"
            role="group"
            aria-label={
              locale === "en" ? "Lineage graph dataset scope" : "图谱数据范围"
            }
          >
            <button
              type="button"
              className={`tab-btn ${scope === "archived" ? "is-active" : ""}`}
              aria-pressed={scope === "archived"}
              onClick={() => onChangeScope("archived")}
            >
              <span>{t(UI_COPY.lineageGraph.scopeArchived, locale)}</span>
              <span className="mono-stamp" translate="no">
                {" "}
                ({archivedCount})
              </span>
            </button>
            <button
              type="button"
              className={`tab-btn ${scope === "chronicle" ? "is-active" : ""}`}
              aria-pressed={scope === "chronicle"}
              onClick={() => onChangeScope("chronicle")}
            >
              <span>{t(UI_COPY.lineageGraph.scopeChronicle, locale)}</span>
              {chronicleCount !== null ? (
                <span className="mono-stamp" translate="no">
                  {" "}
                  ({chronicleCount})
                </span>
              ) : null}
            </button>
          </div>

          <button
            type="button"
            className="ctrl-btn"
            aria-label={t(UI_COPY.lineageGraph.zoomOut, locale)}
            onClick={onZoomOut}
          >
            −
          </button>
          <span
            className="mono-stamp lineage-dag-zoom-label"
            translate="no"
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="ctrl-btn"
            aria-label={t(UI_COPY.lineageGraph.zoomIn, locale)}
            onClick={onZoomIn}
          >
            +
          </button>
          <button type="button" className="ctrl-btn" onClick={onFitGraph}>
            <span>{t(UI_COPY.lineageGraph.resetView, locale)}</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${showPeers ? "is-active" : ""}`}
            aria-pressed={showPeers}
            onClick={onTogglePeers}
          >
            <span>{t(UI_COPY.lineageGraph.showPeers, locale)}</span>
          </button>
          {hasFocusedNode ? (
            <button type="button" className="ctrl-btn" onClick={onClearFocus}>
              <span>{t(UI_COPY.lineageGraph.clearFocus, locale)}</span>
            </button>
          ) : null}
        </div>

        <div className="lineage-dag-legend" aria-hidden="true">
          <span className="lineage-legend-item">
            <span className="lineage-legend-line" />
            {t(CHRONICLE_RELATION_LABELS.successor_of, locale)}
          </span>
          <span className="lineage-legend-item">
            <span className="lineage-legend-line lineage-legend-line--derived" />
            {t(CHRONICLE_RELATION_LABELS.derived_from, locale)}
          </span>
          {isChronicleActive ? (
            <>
              <span className="lineage-legend-item">
                <span className="lineage-legend-line lineage-legend-line--distilled" />
                {t(CHRONICLE_RELATION_LABELS.distilled_from, locale)}
              </span>
              <span className="lineage-legend-item">
                <span className="lineage-legend-line lineage-legend-line--forked" />
                {t(CHRONICLE_RELATION_LABELS.forked_from, locale)}
              </span>
            </>
          ) : (
            <span className="lineage-legend-item">
              <span className="lineage-legend-line lineage-legend-line--replacement" />
              {t(CHRONICLE_RELATION_LABELS.replacement_for, locale)}
            </span>
          )}
          <span className="lineage-legend-item">
            <span className="lineage-legend-line lineage-legend-line--specialized" />
            {t(CHRONICLE_RELATION_LABELS.specialized_from, locale)}
          </span>
          {isChronicleActive ? (
            <>
              <span className="lineage-legend-item">
                <span className="lineage-legend-node lineage-legend-node--archived" />
                {t(UI_COPY.lineageGraph.archivedLegend, locale)}
              </span>
              <span className="lineage-legend-item">
                <span className="lineage-legend-node lineage-legend-node--ghost" />
                {t(UI_COPY.lineageGraph.ghostLegend, locale)}
              </span>
            </>
          ) : null}
        </div>
      </div>

      {scope === "chronicle" && chronicleLoadState === "loading" ? (
        <div className="lineage-status-banner" role="status" aria-live="polite">
          <span className="mono-stamp">
            {t(UI_COPY.lineageGraph.loadingChronicle, locale)}
          </span>
        </div>
      ) : null}

      {scope === "chronicle" && chronicleLoadState === "error" ? (
        <div
          className="lineage-status-banner lineage-status-banner--error"
          role="status"
          aria-live="polite"
        >
          <span className="mono-stamp">
            {t(UI_COPY.lineageGraph.chronicleError, locale)}
          </span>
        </div>
      ) : null}

      {isChronicleActive && priorityCounts ? (
        <div
          className="lineage-priority-bar"
          role="group"
          aria-label={t(UI_COPY.lineageGraph.preservationPriority, locale)}
        >
          <span className="mono-stamp">
            {t(UI_COPY.lineageGraph.preservationPriority, locale)}
            {locale === "en" ? ":" : "："}
          </span>
          {PRIORITY_OPTIONS.map((opt) => {
            const count = priorityCounts[opt.key];
            const isActive = priorityFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                className={[
                  "lineage-priority-pill",
                  opt.toneClass,
                  isActive ? "is-active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-pressed={isActive}
                onClick={() => onChangePriorityFilter(opt.key)}
              >
                <span>{t(UI_COPY.lineageGraph[opt.copyKey], locale)}</span>
                <span className="mono-stamp" translate="no">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
