/**
 * [INPUT]: depends on @tanstack/react-router Link, @modelapse/domain Locale, ./SpecimenBadges, ../lib/i18n, and ../lib/lineage-graph
 * [OUTPUT]: exports LineageInspector focused node detail bar (for both archived monuments and unarchived chronicle ghost nodes) and zero-404 LineageMobileSummary collapsible brand outline
 * [POS]: apps/web/src/components companion detail/outline subcomponents extracted from LineageGraphView.tsx for single-responsibility clarity
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale } from "@modelapse/domain";
import {
  CAPTURE_CHANNEL_LABELS,
  REPOSITORY_URL,
  UI_COPY,
  formatLifespanStamp,
  formatSunsetCountdown,
  t,
} from "../lib/i18n";
import type {
  LineageGraphLayout,
  LineageGraphNode,
} from "../lib/lineage-graph";
import {
  ArchetypeBadge,
  LifecycleBadge,
  OpenWeightsBadge,
  PreservationPriorityBadge,
} from "./SpecimenBadges";

export interface LineageInspectorProps {
  readonly locale: Locale;
  readonly focusedNode: LineageGraphNode | null;
  readonly ancestorNodes: readonly LineageGraphNode[];
  readonly descendantNodes: readonly LineageGraphNode[];
  readonly peerNodes: readonly LineageGraphNode[];
  readonly onSelectNode: (slug: string) => void;
}

function renderNodeLinkPill(
  node: LineageGraphNode,
  onSelectNode: (slug: string) => void,
  showYear: boolean,
) {
  const priority =
    node.archiveState === "unarchived"
      ? node.chronicle?.preservation.priority
      : null;

  return (
    <button
      key={node.slug}
      type="button"
      className={[
        "node-pill",
        node.archiveState === "unarchived" ? "node-pill--ghost" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={() => onSelectNode(node.slug)}
    >
      {showYear ? (
        <span className="node-year">{node.releasedAt.slice(0, 4)}</span>
      ) : null}
      <span translate="no">{node.name}</span>
      {priority ? (
        <span
          className={`node-pill__tag node-pill__tag--${priority.toLowerCase()}`}
          translate="no"
        >
          {priority}
        </span>
      ) : null}
    </button>
  );
}

function formatHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function LineageInspector({
  locale,
  focusedNode,
  ancestorNodes,
  descendantNodes,
  peerNodes,
  onSelectNode,
}: LineageInspectorProps) {
  const archivedModel = focusedNode?.model ?? null;
  const chronicle = focusedNode?.chronicle ?? null;
  const isArchived =
    focusedNode?.archiveState === "archived" && archivedModel !== null;
  const sunsetTarget =
    focusedNode?.status !== "retired"
      ? (chronicle?.preservation.sunsetDeadline ?? null)
      : null;

  const isExtinctRelicTarget =
    chronicle !== null &&
    (chronicle.preservation.priority === "P3" ||
      chronicle.preservation.captureChannel === "tier3_archival_relic" ||
      chronicle.preservation.captureChannel === "tier4_witness");

  return (
    <div className="lineage-inspector" aria-live="polite">
      {focusedNode ? (
        <div className="lineage-inspector__grid">
          <div>
            <div className="badge-row">
              {chronicle ? (
                <PreservationPriorityBadge
                  priority={chronicle.preservation.priority}
                  locale={locale}
                />
              ) : null}
              <LifecycleBadge status={focusedNode.status} locale={locale} />
              {archivedModel ? (
                <ArchetypeBadge
                  archetype={archivedModel.archetype}
                  locale={locale}
                />
              ) : null}
              <OpenWeightsBadge
                openWeights={focusedNode.openWeights}
                locale={locale}
              />
              {!isArchived ? (
                <span className="badge">
                  {t(UI_COPY.lineageGraph.unarchivedBadge, locale)}
                </span>
              ) : null}
            </div>

            <h3
              className="section-title"
              style={{ fontSize: "1.45rem", marginTop: "0.55rem" }}
              translate="no"
            >
              {focusedNode.name}
            </h3>

            <div className="mono-stamp" style={{ marginTop: "0.2rem" }}>
              <span translate="no">{focusedNode.provider.name}</span>
              {" · "}
              <span>
                {formatLifespanStamp(
                  focusedNode.releasedAt,
                  focusedNode.retiredAt,
                  locale,
                )}
              </span>
              {isArchived ? (
                <>
                  {" · "}
                  <span>
                    {focusedNode.specimenCount}{" "}
                    {locale === "en" ? "specimens" : "件展品"}
                  </span>
                </>
              ) : null}
            </div>

            <p className="plate-card__note" style={{ marginTop: "0.6rem" }}>
              {archivedModel
                ? t(archivedModel.curatorEpitaph, locale)
                : chronicle
                  ? t(chronicle.significance, locale)
                  : ""}
            </p>

            {chronicle ? (
              <div className="lineage-inspector__chronicle-meta">
                <div className="lineage-inspector__specs">
                  {chronicle.architecture ? (
                    <span className="badge badge--mono" translate="no">
                      {chronicle.architecture}
                    </span>
                  ) : null}
                  <span className="badge badge--mono" translate="no">
                    {chronicle.parameterScale}
                  </span>
                  <span className="badge badge--mono" translate="no">
                    ctx {chronicle.contextWindow}
                  </span>
                  {chronicle.license ? (
                    <span className="badge" translate="no">
                      {chronicle.license}
                    </span>
                  ) : null}
                  {sunsetTarget ? (
                    <span className="badge badge--ember">
                      {t(UI_COPY.lineageGraph.sunsetCountdown, locale)}
                      {": "}
                      <span translate="no">
                        {formatSunsetCountdown(sunsetTarget, locale)}
                      </span>
                    </span>
                  ) : null}
                </div>

                <p className="lineage-inspector__reason">
                  <strong className="mono-stamp">
                    {t(UI_COPY.lineageGraph.captureChannel, locale)}
                    {locale === "en" ? ": " : "："}
                  </strong>
                  <span>
                    {t(
                      CAPTURE_CHANNEL_LABELS[
                        chronicle.preservation.captureChannel
                      ],
                      locale,
                    )}
                  </span>
                  {" — "}
                  <span>{t(chronicle.preservation.reason, locale)}</span>
                </p>

                {chronicle.checkpointIds.length > 0 ? (
                  <div className="lineage-inspector__checkpoints">
                    <span className="mono-stamp">
                      {t(UI_COPY.lineageGraph.checkpointIds, locale)}
                    </span>
                    <div className="badge-row">
                      {chronicle.checkpointIds.map((checkpointId) => (
                        <code
                          key={checkpointId}
                          className="alias-chip"
                          translate="no"
                        >
                          {checkpointId}
                        </code>
                      ))}
                    </div>
                  </div>
                ) : null}

                {chronicle.sources.length > 0 ? (
                  <div className="lineage-inspector__sources">
                    <span className="mono-stamp">
                      {t(UI_COPY.lineageGraph.sources, locale)}
                      {locale === "en" ? ":" : "："}
                    </span>
                    {chronicle.sources.slice(0, 3).map((sourceUrl) => (
                      <a
                        key={sourceUrl}
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link"
                        translate="no"
                      >
                        {formatHostname(sourceUrl)}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="lineage-inspector__actions">
              {isArchived ? (
                <Link
                  to="/{-$locale}/models/$modelSlug"
                  params={{ locale, modelSlug: focusedNode.slug }}
                  className="action-btn"
                >
                  <span>{t(UI_COPY.stage.inspectMonument, locale)}</span>
                </Link>
              ) : (
                <a
                  href={
                    isExtinctRelicTarget
                      ? `${REPOSITORY_URL}/issues/new?template=donate-relic.yml`
                      : `${REPOSITORY_URL}/blob/main/CONTRIBUTING.md`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-btn"
                >
                  <span>
                    {isExtinctRelicTarget
                      ? t(UI_COPY.lineageGraph.donateRelicCta, locale)
                      : t(UI_COPY.lineageGraph.captureGuideCta, locale)}
                  </span>
                </a>
              )}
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
                  {ancestorNodes.map((node) =>
                    renderNodeLinkPill(node, onSelectNode, true),
                  )}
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
                  {descendantNodes.map((node) =>
                    renderNodeLinkPill(node, onSelectNode, true),
                  )}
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
                  {peerNodes.map((node) =>
                    renderNodeLinkPill(node, onSelectNode, false),
                  )}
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
  onSelectNode,
}: Readonly<{
  locale: Locale;
  graph: LineageGraphLayout;
  onSelectNode?: (slug: string) => void;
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
                  {laneNodes.map((node) => {
                    const priority = node.chronicle?.preservation.priority;
                    return (
                      <li
                        key={node.slug}
                        className="lineage-mobile-lane__item"
                      >
                        {node.archiveState === "archived" ? (
                          <Link
                            to="/{-$locale}/models/$modelSlug"
                            params={{ locale, modelSlug: node.slug }}
                            className="text-link"
                          >
                            <span translate="no">{node.name}</span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className="text-link lineage-mobile-lane__btn"
                            onClick={() => onSelectNode?.(node.slug)}
                          >
                            <span translate="no">{node.name}</span>
                            {priority ? (
                              <span
                                className={`node-pill__tag node-pill__tag--${priority.toLowerCase()}`}
                                translate="no"
                              >
                                {priority}
                              </span>
                            ) : null}
                          </button>
                        )}
                        <span className="mono-stamp" translate="no">
                          {node.releasedAt.slice(0, 7)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}
