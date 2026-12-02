/**
 * [INPUT]: depends on react, @tanstack/react-router Link, @modelapse/domain Locale, ./SpecimenBadges, ../lib/i18n, ../lib/lineage-graph, and ../lib/museum-server ModelDirectoryRow
 * [OUTPUT]: exports LineageGraphView interactive zoomable/pannable SVG evolutionary lineage DAG with ancestor/descendant path highlighting, detail inspector, and mobile brand summary
 * [POS]: apps/web/src/components zero-dependency interactive visualization paired with ModelsDirectoryPage (/models?view=tree)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale } from "@modelapse/domain";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from "react";
import {
  RELATION_LABELS,
  UI_COPY,
  formatLifespanStamp,
  t,
} from "../lib/i18n";
import {
  DAG_NODE_HEIGHT,
  DAG_NODE_WIDTH,
  buildLineageGraph,
  computeLineageHighlight,
  type LineageGraphEdge,
  type LineageGraphNode,
} from "../lib/lineage-graph";
import type { ModelDirectoryRow } from "../lib/museum-server";
import {
  ArchetypeBadge,
  LifecycleBadge,
  OpenWeightsBadge,
} from "./SpecimenBadges";

const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2.1;
const DRAG_THRESHOLD_PX = 4;

function clampZoom(value: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(value.toFixed(2))));
}

function truncateSvgLabel(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

function buildEdgePath(
  from: LineageGraphNode,
  to: LineageGraphNode,
  kind: "evolution" | "peer",
): string {
  if (kind === "peer") {
    const mx = (from.cx + to.cx) / 2;
    const my = (from.cy + to.cy) / 2;
    const dx = to.cx - from.cx;
    const dy = to.cy - from.cy;
    const bend = Math.abs(dx) < 20 ? 34 : Math.sign(dy || 1) * 26;
    return `M ${from.cx} ${from.cy} Q ${mx + bend} ${my - 14}, ${to.cx} ${to.cy}`;
  }

  // Same time column: draw a clean outward arc along the right side to avoid crossing through nodes.
  if (Math.abs(from.x - to.x) < 12) {
    const xOut = from.x + DAG_NODE_WIDTH;
    const ctrlX = xOut + 42;
    return `M ${xOut} ${from.cy} C ${ctrlX} ${from.cy}, ${ctrlX} ${to.cy}, ${xOut} ${to.cy}`;
  }

  const forward = from.x < to.x;
  const x1 = forward ? from.x + DAG_NODE_WIDTH : from.x;
  const x2 = forward ? to.x : to.x + DAG_NODE_WIDTH;
  const midX = x1 + (x2 - x1) * 0.52;
  return `M ${x1} ${from.cy} C ${midX} ${from.cy}, ${midX} ${to.cy}, ${x2} ${to.cy}`;
}

function renderLifecycleGlyph(node: LineageGraphNode) {
  const gx = node.x + DAG_NODE_WIDTH - 16;
  const gy = node.y + 16;
  if (node.model.status === "retired") {
    return (
      <rect
        x={gx - 3.5}
        y={gy - 3.5}
        width={7}
        height={7}
        transform={`rotate(45 ${gx} ${gy})`}
        fill="var(--ember)"
      />
    );
  }
  if (node.model.status === "sunset_announced") {
    return (
      <circle
        cx={gx}
        cy={gy}
        r={4}
        fill="none"
        stroke="var(--cobalt)"
        strokeWidth={1.6}
      />
    );
  }
  return <circle cx={gx} cy={gy} r={3.8} fill="var(--accent)" />;
}

export interface LineageGraphViewProps {
  readonly locale: Locale;
  readonly allRows: readonly ModelDirectoryRow[];
  readonly matchingSlugs: ReadonlySet<string>;
  readonly hasActiveFilter: boolean;
}

export function LineageGraphView({
  locale,
  allRows,
  matchingSlugs,
  hasActiveFilter,
}: LineageGraphViewProps) {
  const markerPrefix = useId().replace(/:/g, "");
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const [zoom, setZoom] = useState<number>(0.76);
  const [pan, setPan] = useState<{ readonly x: number; readonly y: number }>({
    x: 16,
    y: 12,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [showPeers, setShowPeers] = useState(false);
  const [focusedSlug, setFocusedSlug] = useState<string | null>(null);

  const graph = useMemo(
    () =>
      buildLineageGraph(
        allRows,
        hasActiveFilter ? matchingSlugs : undefined,
      ),
    [allRows, hasActiveFilter, matchingSlugs],
  );

  const highlight = useMemo(
    () =>
      focusedSlug
        ? computeLineageHighlight(graph, focusedSlug, showPeers)
        : null,
    [graph, focusedSlug, showPeers],
  );

  const focusedNode = focusedSlug
    ? (graph.nodesBySlug[focusedSlug] ?? null)
    : null;

  const visibleEdges: readonly LineageGraphEdge[] = useMemo(
    () =>
      showPeers
        ? [...graph.peerEdges, ...graph.evolutionEdges]
        : graph.evolutionEdges,
    [graph.evolutionEdges, graph.peerEdges, showPeers],
  );

  function handleFitGraph() {
    const el = viewportRef.current;
    if (!el || graph.width <= 0 || graph.height <= 0) {
      setZoom(0.76);
      setPan({ x: 16, y: 12 });
      return;
    }
    const fitScale = Math.min(
      (el.clientWidth - 24) / graph.width,
      (el.clientHeight - 24) / graph.height,
      1,
    );
    const nextZoom = clampZoom(fitScale);
    const offsetX = Math.max(
      12,
      (el.clientWidth - graph.width * nextZoom) / 2,
    );
    const offsetY = Math.max(
      12,
      (el.clientHeight - graph.height * nextZoom) / 2,
    );
    setZoom(nextZoom);
    setPan({ x: Math.round(offsetX), y: Math.round(offsetY) });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) {
      return;
    }
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
      moved: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      drag.moved = true;
      setIsDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (drag.moved) {
      setPan({
        x: Math.round(drag.originPanX + dx),
        y: Math.round(drag.originPanY + dy),
      });
    }
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    if (drag.moved) {
      suppressNextClickRef.current = true;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
    dragStateRef.current = null;
    setIsDragging(false);
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    // Only capture wheel zoom with Ctrl/Meta pinch so normal page scroll is never hijacked.
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => clampZoom(prev + delta));
  }

  function selectNode(slug: string) {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    setFocusedSlug((prev) => (prev === slug ? null : slug));
  }

  function handleNodeKeyDown(
    event: KeyboardEvent<SVGGElement>,
    slug: string,
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setFocusedSlug((prev) => (prev === slug ? null : slug));
    } else if (event.key === "Escape") {
      setFocusedSlug(null);
    }
  }

  const ancestorNodes = highlight
    ? [...highlight.ancestorSlugs]
        .map((slug) => graph.nodesBySlug[slug])
        .filter((node): node is LineageGraphNode => Boolean(node))
        .sort((a, b) => a.model.releasedAt.localeCompare(b.model.releasedAt))
    : [];
  const descendantNodes = highlight
    ? [...highlight.descendantSlugs]
        .map((slug) => graph.nodesBySlug[slug])
        .filter((node): node is LineageGraphNode => Boolean(node))
        .sort((a, b) => a.model.releasedAt.localeCompare(b.model.releasedAt))
    : [];
  const peerNodes = highlight
    ? [...highlight.peerSlugs]
        .map((slug) => graph.nodesBySlug[slug])
        .filter((node): node is LineageGraphNode => Boolean(node))
    : [];

  return (
    <div>
      <section
        className="lineage-dag-shell"
        aria-label={t(UI_COPY.filters.viewTree, locale)}
      >
        <div className="lineage-dag-toolbar">
          <div className="lineage-dag-controls">
            <button
              type="button"
              className="ctrl-btn"
              aria-label={t(UI_COPY.lineageGraph.zoomOut, locale)}
              onClick={() => setZoom((z) => clampZoom(z - 0.15))}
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
              onClick={() => setZoom((z) => clampZoom(z + 0.15))}
            >
              +
            </button>
            <button
              type="button"
              className="ctrl-btn"
              onClick={handleFitGraph}
            >
              <span>{t(UI_COPY.lineageGraph.resetView, locale)}</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${showPeers ? "is-active" : ""}`}
              aria-pressed={showPeers}
              onClick={() => setShowPeers((prev) => !prev)}
            >
              <span>{t(UI_COPY.lineageGraph.showPeers, locale)}</span>
            </button>
            {focusedSlug ? (
              <button
                type="button"
                className="ctrl-btn"
                onClick={() => setFocusedSlug(null)}
              >
                <span>{t(UI_COPY.lineageGraph.clearFocus, locale)}</span>
              </button>
            ) : null}
          </div>

          <div className="lineage-dag-legend" aria-hidden="true">
            <span className="lineage-legend-item">
              <span className="lineage-legend-line" />
              {t(RELATION_LABELS.successor_of, locale)}
            </span>
            <span className="lineage-legend-item">
              <span className="lineage-legend-line lineage-legend-line--derived" />
              {t(RELATION_LABELS.derived_from, locale)}
            </span>
            <span className="lineage-legend-item">
              <span className="lineage-legend-line lineage-legend-line--replacement" />
              {t(RELATION_LABELS.replacement_for, locale)}
            </span>
            <span className="lineage-legend-item">
              <span className="lineage-legend-line lineage-legend-line--specialized" />
              {t(RELATION_LABELS.specialized_from, locale)}
            </span>
          </div>
        </div>

        <div
          ref={viewportRef}
          className={`lineage-dag-viewport ${isDragging ? "is-dragging" : ""}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onWheel={handleWheel}
          onClick={(event) => {
            if (suppressNextClickRef.current) {
              suppressNextClickRef.current = false;
              return;
            }
            if (event.target === event.currentTarget) {
              setFocusedSlug(null);
            }
          }}
        >
          <svg
            className="lineage-dag-svg"
            role="img"
            aria-label={
              locale === "en"
                ? `Interactive lineage graph of ${graph.nodes.length} AI models and ${graph.evolutionEdges.length} evolutionary edges`
                : `${graph.nodes.length} 座 AI 模型与 ${graph.evolutionEdges.length} 条演化血缘边的交互式谱系图谱`
            }
          >
            <defs>
              <marker
                id={`${markerPrefix}-accent`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent)" />
              </marker>
              <marker
                id={`${markerPrefix}-cobalt`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--cobalt)" />
              </marker>
              <marker
                id={`${markerPrefix}-ember`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--ember)" />
              </marker>
            </defs>

            <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
              {/* Swimlane backgrounds and brand labels */}
              {graph.lanes.map((lane, idx) => (
                <g key={lane.id}>
                  <rect
                    x={0}
                    y={lane.y}
                    width={graph.width}
                    height={lane.height}
                    className={
                      idx % 2 === 0
                        ? "lineage-lane-band"
                        : "lineage-lane-band--alt"
                    }
                    onClick={() => setFocusedSlug(null)}
                  />
                  <line
                    x1={0}
                    y1={lane.y}
                    x2={graph.width}
                    y2={lane.y}
                    className="lineage-lane-divider"
                  />
                  <text
                    x={16}
                    y={lane.y + 28}
                    className="lineage-lane-label"
                  >
                    {t(lane.label, locale)}
                  </text>
                </g>
              ))}

              {/* Chronological column guides */}
              {graph.columns.map((col) => (
                <g key={col.key}>
                  <line
                    x1={col.x}
                    y1={36}
                    x2={col.x}
                    y2={graph.height - 16}
                    className="lineage-grid-line"
                  />
                  <text
                    x={col.x + 4}
                    y={24}
                    className="lineage-col-label"
                  >
                    {col.label}
                  </text>
                </g>
              ))}

              {/* Directed evolutionary & optional peer edges */}
              {visibleEdges.map((edge) => {
                const from = graph.nodesBySlug[edge.fromSlug];
                const to = graph.nodesBySlug[edge.toSlug];
                if (!from || !to) {
                  return null;
                }
                const isHighlighted = highlight
                  ? highlight.activeEdgeIds.has(edge.id)
                  : false;
                const isDimmed = highlight
                  ? !isHighlighted
                  : hasActiveFilter &&
                    !from.matchesFilter &&
                    !to.matchesFilter;
                const markerEnd =
                  edge.kind === "peer"
                    ? undefined
                    : edge.relation === "derived_from"
                      ? `url(#${markerPrefix}-cobalt)`
                      : edge.relation === "replacement_for"
                        ? `url(#${markerPrefix}-ember)`
                        : `url(#${markerPrefix}-accent)`;

                return (
                  <path
                    key={edge.id}
                    d={buildEdgePath(from, to, edge.kind)}
                    markerEnd={markerEnd}
                    className={[
                      "lineage-edge",
                      `lineage-edge--${edge.relation}`,
                      isHighlighted ? "is-highlighted" : "",
                      isDimmed ? "is-dimmed" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  />
                );
              })}

              {/* Model nodes */}
              {graph.nodes.map((node) => {
                const isFocused = focusedSlug === node.slug;
                const isRelated =
                  highlight !== null &&
                  !isFocused &&
                  highlight.activeNodeSlugs.has(node.slug);
                const isDimmed =
                  highlight !== null &&
                  !highlight.activeNodeSlugs.has(node.slug);
                const isFilteredOut =
                  highlight === null && hasActiveFilter && !node.matchesFilter;
                const nodeMeta = `${node.model.releasedAt.slice(0, 7)} · ${truncateSvgLabel(node.model.provider.name, 14)}`;

                return (
                  <g
                    key={node.slug}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isFocused}
                    aria-label={`${node.model.name} (${node.model.provider.name}, ${node.model.releasedAt})`}
                    className={[
                      "lineage-node",
                      isFocused ? "is-focused" : "",
                      isRelated ? "is-related" : "",
                      isDimmed ? "is-dimmed" : "",
                      isFilteredOut ? "is-filtered-out" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={(event) => {
                      event.stopPropagation();
                      selectNode(node.slug);
                    }}
                    onKeyDown={(event) => handleNodeKeyDown(event, node.slug)}
                  >
                    <rect
                      x={node.x}
                      y={node.y}
                      width={DAG_NODE_WIDTH}
                      height={DAG_NODE_HEIGHT}
                      rx={3}
                      className="lineage-node__box"
                    />
                    {renderLifecycleGlyph(node)}
                    <text
                      x={node.x + 12}
                      y={node.y + 25}
                      className="lineage-node__name"
                    >
                      {truncateSvgLabel(node.model.name, 20)}
                    </text>
                    <text
                      x={node.x + 12}
                      y={node.y + 46}
                      className="lineage-node__meta"
                    >
                      {nodeMeta}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Focused model inspector bar */}
        <div className="lineage-inspector" aria-live="polite">
          {focusedNode ? (
            <div className="lineage-inspector__grid">
              <div>
                <div className="badge-row">
                  <LifecycleBadge
                    status={focusedNode.model.status}
                    locale={locale}
                  />
                  <ArchetypeBadge
                    archetype={focusedNode.model.archetype}
                    locale={locale}
                  />
                  <OpenWeightsBadge
                    openWeights={focusedNode.model.openWeights}
                    locale={locale}
                  />
                </div>
                <h3
                  className="section-title"
                  style={{ fontSize: "1.45rem", marginTop: "0.55rem" }}
                  translate="no"
                >
                  {focusedNode.model.name}
                </h3>
                <div className="mono-stamp" style={{ marginTop: "0.2rem" }}>
                  <span translate="no">{focusedNode.model.provider.name}</span>
                  {" · "}
                  <span>
                    {formatLifespanStamp(
                      focusedNode.model.releasedAt,
                      focusedNode.model.retiredAt,
                      locale,
                    )}
                  </span>
                </div>
                <p
                  className="plate-card__note"
                  style={{ marginTop: "0.6rem" }}
                >
                  {t(focusedNode.model.curatorEpitaph, locale)}
                </p>
                <div style={{ marginTop: "0.85rem" }}>
                  <Link
                    to="/{-$locale}/models/$modelSlug"
                    params={{ locale, modelSlug: focusedNode.slug }}
                    className="action-btn"
                  >
                    <span>{t(UI_COPY.stage.inspectMonument, locale)}</span>
                  </Link>
                </div>
              </div>

              <div className="lineage-inspector__links">
                <div className="lineage-inspector__group">
                  <span className="mono-stamp">
                    {t(UI_COPY.lineageGraph.ancestors, locale)} (
                    {ancestorNodes.length})
                  </span>
                  {ancestorNodes.length > 0 ? (
                    <div className="timeline-nodes">
                      {ancestorNodes.map((node) => (
                        <button
                          key={node.slug}
                          type="button"
                          className="node-pill"
                          onClick={() => setFocusedSlug(node.slug)}
                        >
                          <span className="node-year">
                            {node.model.releasedAt.slice(0, 4)}
                          </span>
                          <span translate="no">{node.model.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="mono-stamp">
                      {t(UI_COPY.lineageGraph.noDirectLineage, locale)}
                    </span>
                  )}
                </div>

                <div className="lineage-inspector__group">
                  <span className="mono-stamp">
                    {t(UI_COPY.lineageGraph.descendants, locale)} (
                    {descendantNodes.length})
                  </span>
                  {descendantNodes.length > 0 ? (
                    <div className="timeline-nodes">
                      {descendantNodes.map((node) => (
                        <button
                          key={node.slug}
                          type="button"
                          className="node-pill"
                          onClick={() => setFocusedSlug(node.slug)}
                        >
                          <span className="node-year">
                            {node.model.releasedAt.slice(0, 4)}
                          </span>
                          <span translate="no">{node.model.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="mono-stamp">—</span>
                  )}
                </div>

                {peerNodes.length > 0 ? (
                  <div className="lineage-inspector__group">
                    <span className="mono-stamp">
                      {t(UI_COPY.lineageGraph.peers, locale)} (
                      {peerNodes.length})
                    </span>
                    <div className="timeline-nodes">
                      {peerNodes.map((node) => (
                        <button
                          key={node.slug}
                          type="button"
                          className="node-pill"
                          onClick={() => setFocusedSlug(node.slug)}
                        >
                          <span translate="no">{node.model.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="lineage-inspector__empty">
              {t(UI_COPY.lineageGraph.emptyPrompt, locale)}
            </p>
          )}
        </div>
      </section>

      {/* Native searchable brand-lane outline for compact mobile & Find-in-Page */}
      <details className="archival-details lineage-mobile-summary">
        <summary>
          <span>{t(UI_COPY.lineageGraph.listSummary, locale)}</span>
        </summary>
        <div className="archival-details__body">
          <div className="lineage-mobile-summary__grid">
            {graph.lanes.map((lane) => {
              const laneNodes = graph.nodes.filter(
                (node) => node.laneId === lane.id && node.matchesFilter,
              );
              if (laneNodes.length === 0) {
                return null;
              }
              return (
                <div key={lane.id} className="lineage-mobile-lane">
                  <div className="mono-stamp">{t(lane.label, locale)}</div>
                  <ul className="lineage-mobile-lane__list">
                    {laneNodes.map((node) => (
                      <li key={node.slug} className="lineage-mobile-lane__item">
                        <Link
                          to="/{-$locale}/models/$modelSlug"
                          params={{ locale, modelSlug: node.slug }}
                          className="text-link"
                        >
                          <span translate="no">{node.model.name}</span>
                        </Link>
                        <span className="mono-stamp" translate="no">
                          {node.model.releasedAt.slice(0, 7)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </details>
    </div>
  );
}
