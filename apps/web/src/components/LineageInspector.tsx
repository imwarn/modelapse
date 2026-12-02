/**
 * [INPUT]: depends on @tanstack/react-router Link, @modelapse/domain Locale, ./SpecimenBadges, ../lib/i18n, and ../lib/lineage-graph
 * [OUTPUT]: exports LineageInspector focused node detail bar and LineageMobileSummary collapsible brand outline
 * [POS]: apps/web/src/components companion detail/outline subcomponents extracted from LineageGraphView.tsx for single-responsibility clarity
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale } from "@modelapse/domain";
import { UI_COPY, formatLifespanStamp, t } from "../lib/i18n";
import type {
  LineageGraphLayout,
  LineageGraphNode,
} from "../lib/lineage-graph";
import {
  ArchetypeBadge,
  LifecycleBadge,
  OpenWeightsBadge,
} from "./SpecimenBadges";

export interface LineageInspectorProps {
  readonly locale: Locale;
  readonly focusedNode: LineageGraphNode | null;
  readonly ancestorNodes: readonly LineageGraphNode[];
  readonly descendantNodes: readonly LineageGraphNode[];
  readonly peerNodes: readonly LineageGraphNode[];
  readonly onSelectNode: (slug: string) => void;
}

export function LineageInspector({
  locale,
  focusedNode,
  ancestorNodes,
  descendantNodes,
  peerNodes,
  onSelectNode,
}: LineageInspectorProps) {
  return (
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
            <p className="plate-card__note" style={{ marginTop: "0.6rem" }}>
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
                      onClick={() => onSelectNode(node.slug)}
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
                      onClick={() => onSelectNode(node.slug)}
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
                  {t(UI_COPY.lineageGraph.peers, locale)} ({peerNodes.length})
                </span>
                <div className="timeline-nodes">
                  {peerNodes.map((node) => (
                    <button
                      key={node.slug}
                      type="button"
                      className="node-pill"
                      onClick={() => onSelectNode(node.slug)}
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
  );
}

export function LineageMobileSummary({
  locale,
  graph,
}: Readonly<{
  locale: Locale;
  graph: LineageGraphLayout;
}>) {
  return (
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
  );
}
