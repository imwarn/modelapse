/**
 * [INPUT]: depends on react, @modelapse/domain Locale & ChronicleModelEntry, ./LineageInspector, ./LineageToolbar, ../lib/i18n, ../lib/lineage-graph, and ../lib/museum-server ModelDirectoryRow
 * [OUTPUT]: exports LineageGraphView interactive 2D-scrollable/drag-pannable & pointer-zoomable SVG evolutionary lineage DAG supporting both Archived Monuments (39) and Full Chronicle Map (384) with P0–P3 ghost nodes
 * [POS]: apps/web/src/components zero-dependency interactive visualization paired with ModelsDirectoryPage (/models?view=tree)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ChronicleModelEntry, Locale } from "@modelapse/domain";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from "react";
import { UI_COPY, t } from "../lib/i18n";
import {
  DAG_NODE_HEIGHT,
  DAG_NODE_WIDTH,
  buildChronicleLineageGraph,
  buildLineageGraph,
  computeLaneScrollTop,
  computeLineageHighlight,
  countChroniclePriorities,
  type LineageGraphEdge,
  type LineageGraphNode,
  type LineagePriorityFilter,
} from "../lib/lineage-graph";
import type { ModelDirectoryRow } from "../lib/museum-server";
import { LineageInspector, LineageMobileSummary } from "./LineageInspector";
import {
  LineageToolbar,
  type ChronicleLoadState,
  type LineageScopeMode,
} from "./LineageToolbar";

const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.1;
const DRAG_THRESHOLD_PX = 4;

function clampZoom(value: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(value.toFixed(2))));
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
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
  if (node.status === "retired") {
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
  if (node.status === "weights_archived") {
    return (
      <rect
        x={gx - 3.6}
        y={gy - 3.6}
        width={7.2}
        height={7.2}
        fill="none"
        stroke="var(--cobalt)"
        strokeWidth={1.6}
      />
    );
  }
  if (node.status === "sunset_announced") {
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

function resolveEdgeMarker(
  edge: LineageGraphEdge,
  markerPrefix: string,
): string | undefined {
  if (edge.kind === "peer") {
    return undefined;
  }
  if (
    edge.relation === "derived_from" ||
    edge.relation === "distilled_from" ||
    edge.relation === "forked_from"
  ) {
    return `url(#${markerPrefix}-cobalt)`;
  }
  if (edge.relation === "replacement_for") {
    return `url(#${markerPrefix}-ember)`;
  }
  return `url(#${markerPrefix}-accent)`;
}

export interface LineageGraphViewProps {
  readonly locale: Locale;
  readonly allRows: readonly ModelDirectoryRow[];
  readonly matchingSlugs: ReadonlySet<string>;
  readonly hasActiveFilter: boolean;
  readonly scope?: LineageScopeMode;
  readonly chronicleEntries?: readonly ChronicleModelEntry[] | null;
  readonly chronicleLoadState?: ChronicleLoadState;
  readonly priorityFilter?: LineagePriorityFilter;
  readonly onChangeScope?: (next: LineageScopeMode) => void;
  readonly onChangePriorityFilter?: (next: LineagePriorityFilter) => void;
}

export function LineageGraphView({
  locale,
  allRows,
  matchingSlugs,
  hasActiveFilter,
  scope = "archived",
  chronicleEntries = null,
  chronicleLoadState = "idle",
  priorityFilter = "all",
  onChangeScope,
  onChangePriorityFilter,
}: LineageGraphViewProps) {
  const markerPrefix = useId().replace(/:/g, "");
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originScrollLeft: number;
    originScrollTop: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const [zoom, setZoom] = useState<number>(0.76);
  const [isDragging, setIsDragging] = useState(false);
  const [showPeers, setShowPeers] = useState(false);
  const [focusedSlug, setFocusedSlug] = useState<string | null>(null);

  const effectiveScope: LineageScopeMode =
    scope === "chronicle" && chronicleEntries && chronicleEntries.length > 0
      ? "chronicle"
      : "archived";

  const archivedSlugSet = useMemo(
    () => new Set(allRows.map((row) => row.model.slug)),
    [allRows],
  );

  const priorityCounts = useMemo(
    () =>
      chronicleEntries && chronicleEntries.length > 0
        ? countChroniclePriorities(archivedSlugSet, chronicleEntries)
        : null,
    [archivedSlugSet, chronicleEntries],
  );

  const graph = useMemo(() => {
    const activeMatching = hasActiveFilter ? matchingSlugs : undefined;
    if (effectiveScope === "chronicle" && chronicleEntries) {
      return buildChronicleLineageGraph(
        allRows,
        chronicleEntries,
        activeMatching,
      );
    }
    return buildLineageGraph(allRows, activeMatching);
  }, [
    allRows,
    chronicleEntries,
    effectiveScope,
    hasActiveFilter,
    matchingSlugs,
  ]);

  const effectiveFocusedSlug =
    focusedSlug && graph.nodesBySlug[focusedSlug] ? focusedSlug : null;

  const highlight = useMemo(
    () =>
      effectiveFocusedSlug
        ? computeLineageHighlight(graph, effectiveFocusedSlug, showPeers)
        : null,
    [graph, effectiveFocusedSlug, showPeers],
  );

  const focusedNode = effectiveFocusedSlug
    ? (graph.nodesBySlug[effectiveFocusedSlug] ?? null)
    : null;

  const visibleEdges: readonly LineageGraphEdge[] = useMemo(
    () =>
      showPeers
        ? [...graph.peerEdges, ...graph.evolutionEdges]
        : graph.evolutionEdges,
    [graph.evolutionEdges, graph.peerEdges, showPeers],
  );

  function applyZoom(
    nextRaw: number,
    anchorClientX?: number,
    anchorClientY?: number,
  ) {
    const nextZoom = clampZoom(nextRaw);
    const el = viewportRef.current;
    if (!el || nextZoom === zoom) {
      setZoom(nextZoom);
      return;
    }
    const rect = el.getBoundingClientRect();
    const viewX =
      anchorClientX !== undefined
        ? anchorClientX - rect.left
        : el.clientWidth / 2;
    const viewY =
      anchorClientY !== undefined
        ? anchorClientY - rect.top
        : el.clientHeight / 2;
    const graphX = (el.scrollLeft + viewX) / zoom;
    const graphY = (el.scrollTop + viewY) / zoom;

    setZoom(nextZoom);
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        el.scrollLeft = Math.max(0, Math.round(graphX * nextZoom - viewX));
        el.scrollTop = Math.max(0, Math.round(graphY * nextZoom - viewY));
      });
    }
  }

  function handleFitGraph() {
    const el = viewportRef.current;
    if (!el || graph.width <= 0 || graph.height <= 0) {
      setZoom(0.76);
      return;
    }
    const fitScale = Math.min(
      (el.clientWidth - 24) / graph.width,
      (el.clientHeight - 24) / graph.height,
      1,
    );
    setZoom(clampZoom(fitScale));
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        el.scrollTo({
          left: 0,
          top: 0,
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
      });
    }
  }

  function scrollToLane(laneY: number, laneHeight: number) {
    const el = viewportRef.current;
    if (!el) {
      return;
    }
    const targetTop = computeLaneScrollTop(
      laneY,
      laneHeight,
      zoom,
      el.clientHeight,
    );
    el.scrollTo({
      top: targetTop,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  function focusAndCenterNode(slug: string) {
    setFocusedSlug(slug);
    const el = viewportRef.current;
    const node = graph.nodesBySlug[slug];
    if (!el || !node) {
      return;
    }
    el.scrollTo({
      left: Math.max(0, Math.round(node.cx * zoom - el.clientWidth / 2)),
      top: Math.max(0, Math.round(node.cy * zoom - el.clientHeight / 2)),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    // Only capture primary mouse drag; touch & trackpad use native 2D inertial scrolling.
    if (event.button !== 0 || event.pointerType === "touch") {
      return;
    }
    const el = viewportRef.current;
    if (!el) {
      return;
    }
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originScrollLeft: el.scrollLeft,
      originScrollTop: el.scrollTop,
      moved: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current;
    const el = viewportRef.current;
    if (!drag || !el || drag.pointerId !== event.pointerId) {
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
      el.scrollLeft = Math.max(0, Math.round(drag.originScrollLeft - dx));
      el.scrollTop = Math.max(0, Math.round(drag.originScrollTop - dy));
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
    // Ctrl/Meta + wheel (or trackpad pinch) zooms around pointer; normal two-finger swipe scrolls natively in 2D.
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.1 : 0.1;
    applyZoom(zoom + delta, event.clientX, event.clientY);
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
        .sort((a, b) => a.releasedAt.localeCompare(b.releasedAt))
    : [];
  const descendantNodes = highlight
    ? [...highlight.descendantSlugs]
        .map((slug) => graph.nodesBySlug[slug])
        .filter((node): node is LineageGraphNode => Boolean(node))
        .sort((a, b) => a.releasedAt.localeCompare(b.releasedAt))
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
        <LineageToolbar
          locale={locale}
          scope={scope}
          effectiveScope={effectiveScope}
          chronicleLoadState={chronicleLoadState}
          archivedCount={allRows.length}
          chronicleCount={chronicleEntries ? chronicleEntries.length : null}
          zoom={zoom}
          showPeers={showPeers}
          hasFocusedNode={effectiveFocusedSlug !== null}
          priorityFilter={priorityFilter}
          priorityCounts={priorityCounts}
          onChangeScope={(next) => {
            setFocusedSlug(null);
            onChangeScope?.(next);
          }}
          onChangePriorityFilter={(next) => onChangePriorityFilter?.(next)}
          onZoomOut={() => applyZoom(zoom - 0.15)}
          onZoomIn={() => applyZoom(zoom + 0.15)}
          onFitGraph={handleFitGraph}
          onTogglePeers={() => setShowPeers((prev) => !prev)}
          onClearFocus={() => setFocusedSlug(null)}
        />

        {graph.lanes.length > 1 ? (
          <div
            className="lineage-lane-jumps"
            role="navigation"
            aria-label={
              locale === "en" ? "Jump to brand swimlane" : "快速跳转品牌泳道"
            }
          >
            <span className="mono-stamp">
              {locale === "en" ? "Jump lane:" : "泳道直达："}
            </span>
            {graph.lanes.map((lane) => (
              <button
                key={lane.id}
                type="button"
                className="lineage-lane-jump-btn"
                onClick={() => scrollToLane(lane.y, lane.height)}
              >
                {t(lane.label, locale)}
              </button>
            ))}
          </div>
        ) : null}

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
            width={Math.round(graph.width * zoom)}
            height={Math.round(graph.height * zoom)}
            viewBox={`0 0 ${graph.width} ${graph.height}`}
            preserveAspectRatio="xMinYMin meet"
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

            <g>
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

                return (
                  <path
                    key={edge.id}
                    d={buildEdgePath(from, to, edge.kind)}
                    markerEnd={resolveEdgeMarker(edge, markerPrefix)}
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

              {/* Model nodes (archived monuments + unarchived chronicle priority ghosts) */}
              {graph.nodes.map((node) => {
                const isFocused = effectiveFocusedSlug === node.slug;
                const isRelated =
                  highlight !== null &&
                  !isFocused &&
                  highlight.activeNodeSlugs.has(node.slug);
                const isDimmed =
                  highlight !== null &&
                  !highlight.activeNodeSlugs.has(node.slug);
                const isFilteredOut =
                  highlight === null && hasActiveFilter && !node.matchesFilter;
                const isGhost = node.archiveState === "unarchived";
                const priority = node.chronicle?.preservation.priority ?? null;
                const priorityClass =
                  isGhost && priority
                    ? `lineage-node--${priority.toLowerCase()}`
                    : "";
                const nodeMeta = `${node.releasedAt.slice(0, 7)} · ${truncateSvgLabel(node.provider.name, isGhost ? 11 : 14)}`;

                return (
                  <g
                    key={node.slug}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isFocused}
                    aria-label={`${node.name} (${node.provider.name}, ${node.releasedAt}${priority && isGhost ? `, ${priority}` : ""})`}
                    className={[
                      "lineage-node",
                      isGhost
                        ? "lineage-node--chronicle"
                        : "lineage-node--archived",
                      priorityClass,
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
                      {truncateSvgLabel(node.name, 19)}
                    </text>
                    <text
                      x={node.x + 12}
                      y={node.y + 46}
                      className="lineage-node__meta"
                    >
                      {nodeMeta}
                    </text>
                    {isGhost && priority ? (
                      <text
                        x={node.x + DAG_NODE_WIDTH - 10}
                        y={node.y + 46}
                        textAnchor="end"
                        className={`lineage-node__priority-tag lineage-node__priority-tag--${priority.toLowerCase()}`}
                      >
                        {priority}
                      </text>
                    ) : !isGhost &&
                      effectiveScope === "chronicle" &&
                      node.specimenCount > 0 ? (
                      <text
                        x={node.x + DAG_NODE_WIDTH - 10}
                        y={node.y + 46}
                        textAnchor="end"
                        className="lineage-node__specimen-tag"
                      >
                        ★{node.specimenCount}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        <LineageInspector
          locale={locale}
          focusedNode={focusedNode}
          ancestorNodes={ancestorNodes}
          descendantNodes={descendantNodes}
          peerNodes={peerNodes}
          onSelectNode={focusAndCenterNode}
        />
      </section>

      <LineageMobileSummary
        locale={locale}
        graph={graph}
        onSelectNode={focusAndCenterNode}
      />
    </div>
  );
}
