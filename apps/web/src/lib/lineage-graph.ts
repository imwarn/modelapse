/**
 * [INPUT]: 依赖 @modelapse/domain 的 LocalizedText、ModelMonument、ModelRelationType 与 ./museum-server 的 ModelDirectoryRow
 * [OUTPUT]: 导出纯确定性模型血缘 DAG 布局引擎（buildLineageGraph）、祖先/后代/同代路径高亮计算器（computeLineageHighlight）与厂商筛选聚合器（getProviderFilterOptions）
 * [POS]: apps/web/src/lib 的零第三方依赖图谱算法层，支撑 /models 交互式 SVG 进化大图谱与 Vitest 单元测试
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  LocalizedText,
  ModelMonument,
  ModelRelationType,
} from "@modelapse/domain";
import type { ModelDirectoryRow } from "./museum-server";

export const DAG_NODE_WIDTH = 196;
export const DAG_NODE_HEIGHT = 64;

const LEFT_GUTTER = 164;
const RIGHT_PADDING = 48;
const TOP_HEADER = 56;
const BOTTOM_PADDING = 36;
const COL_STEP_X = 244;
const ROW_STEP_Y = 82;
const LANE_PAD_Y = 22;

export type SwimlaneId =
  | "google-deepmind"
  | "openai"
  | "anthropic"
  | "deepseek"
  | "china-open"
  | "global-open";

export interface SwimlaneMeta {
  readonly id: SwimlaneId;
  readonly label: LocalizedText;
  readonly y: number;
  readonly height: number;
}

export interface TimeColumnMeta {
  readonly index: number;
  readonly key: string;
  readonly label: string;
  readonly x: number;
}

export interface LineageGraphNode {
  readonly slug: string;
  readonly model: ModelMonument;
  readonly eraPeriod: string | null;
  readonly specimenCount: number;
  readonly laneId: SwimlaneId;
  readonly colIndex: number;
  readonly x: number;
  readonly y: number;
  readonly cx: number;
  readonly cy: number;
  readonly matchesFilter: boolean;
}

export interface LineageGraphEdge {
  readonly id: string;
  readonly fromSlug: string;
  readonly toSlug: string;
  readonly relation: ModelRelationType;
  readonly kind: "evolution" | "peer";
  readonly note?: LocalizedText | undefined;
}

export interface LineageGraphLayout {
  readonly width: number;
  readonly height: number;
  readonly columns: readonly TimeColumnMeta[];
  readonly lanes: readonly SwimlaneMeta[];
  readonly nodes: readonly LineageGraphNode[];
  readonly nodesBySlug: Readonly<Record<string, LineageGraphNode>>;
  readonly evolutionEdges: readonly LineageGraphEdge[];
  readonly peerEdges: readonly LineageGraphEdge[];
}

export interface LineageHighlightState {
  readonly focusSlug: string;
  readonly ancestorSlugs: ReadonlySet<string>;
  readonly descendantSlugs: ReadonlySet<string>;
  readonly peerSlugs: ReadonlySet<string>;
  readonly activeNodeSlugs: ReadonlySet<string>;
  readonly activeEdgeIds: ReadonlySet<string>;
}

export interface ProviderFilterOption {
  readonly slug: string;
  readonly name: string;
  readonly count: number;
}

const SWIMLANE_DEFS: readonly {
  readonly id: SwimlaneId;
  readonly label: LocalizedText;
}[] = [
  { id: "openai", label: { zh: "OpenAI 谱系", en: "OpenAI Lineage" } },
  { id: "anthropic", label: { zh: "Anthropic Claude", en: "Anthropic Claude" } },
  {
    id: "google-deepmind",
    label: { zh: "Google Gemini & Gemma", en: "Google Gemini & Gemma" },
  },
  { id: "deepseek", label: { zh: "DeepSeek 谱系", en: "DeepSeek Lineage" } },
  {
    id: "china-open",
    label: { zh: "中文前沿与开源系", en: "Chinese Open & Frontier" },
  },
  {
    id: "global-open",
    label: { zh: "海外开源与跨界系", en: "Global Open & Cross-Lab" },
  },
];

export function resolveSwimlaneId(model: ModelMonument): SwimlaneId {
  const provider = model.provider.name.toLowerCase();
  if (provider.includes("openai")) {
    return "openai";
  }
  if (provider.includes("anthropic")) {
    return "anthropic";
  }
  if (provider.includes("google") || provider.includes("deepmind")) {
    return "google-deepmind";
  }
  if (provider.includes("deepseek")) {
    return "deepseek";
  }
  if (
    provider.includes("qwen") ||
    provider.includes("zhipu") ||
    provider.includes("moonshot") ||
    provider.includes("01.ai")
  ) {
    return "china-open";
  }
  return "global-open";
}

function getTimeBucketKey(releasedAt: string): string {
  const year = releasedAt.slice(0, 4);
  const month = Number(releasedAt.slice(5, 7)) || 1;
  if (year <= "2022") {
    return "2022 H2";
  }
  return month <= 6 ? `${year} H1` : `${year} H2`;
}

export function getProviderFilterOptions(
  rows: readonly ModelDirectoryRow[],
): readonly ProviderFilterOption[] {
  const counts = new Map<string, { slug: string; name: string; count: number }>();
  for (const { model } of rows) {
    const existing = counts.get(model.provider.slug);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(model.provider.slug, {
        slug: model.provider.slug,
        name: model.provider.name,
        count: 1,
      });
    }
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
}

/**
 * Computes a collision-free, chronological swimlane DAG layout for all museum monuments.
 * Directed evolutionary edges run chronologically from ancestor (targetSlug) -> descendant (model.slug).
 */
export function buildLineageGraph(
  allRows: readonly ModelDirectoryRow[],
  matchingSlugs?: ReadonlySet<string>,
): LineageGraphLayout {
  const bucketSet = new Set<string>();
  for (const { model } of allRows) {
    bucketSet.add(getTimeBucketKey(model.releasedAt));
  }
  const sortedBuckets = [...bucketSet].sort((a, b) => a.localeCompare(b));
  const bucketToCol = new Map<string, number>(
    sortedBuckets.map((key, index) => [key, index]),
  );

  const columns: TimeColumnMeta[] = sortedBuckets.map((key, index) => ({
    index,
    key,
    label: key,
    x: LEFT_GUTTER + index * COL_STEP_X,
  }));

  // Group rows by swimlane and sort chronologically within each lane.
  const rowsByLane = new Map<SwimlaneId, ModelDirectoryRow[]>();
  for (const def of SWIMLANE_DEFS) {
    rowsByLane.set(def.id, []);
  }
  for (const row of allRows) {
    const laneId = resolveSwimlaneId(row.model);
    rowsByLane.get(laneId)?.push(row);
  }

  const lanes: SwimlaneMeta[] = [];
  const nodes: LineageGraphNode[] = [];
  let cursorY = TOP_HEADER;

  for (const def of SWIMLANE_DEFS) {
    const laneRows = rowsByLane.get(def.id) ?? [];
    if (laneRows.length === 0) {
      continue;
    }
    laneRows.sort(
      (a, b) =>
        a.model.releasedAt.localeCompare(b.model.releasedAt) ||
        a.model.slug.localeCompare(b.model.slug),
    );

    // Pack rows per column without collision inside this swimlane.
    const colSlots = new Map<number, number>();
    const placed: { row: ModelDirectoryRow; colIndex: number; subRow: number }[] =
      [];
    let maxSubRows = 1;

    for (const row of laneRows) {
      const colIndex = bucketToCol.get(getTimeBucketKey(row.model.releasedAt)) ?? 0;
      const subRow = colSlots.get(colIndex) ?? 0;
      colSlots.set(colIndex, subRow + 1);
      if (subRow + 1 > maxSubRows) {
        maxSubRows = subRow + 1;
      }
      placed.push({ row, colIndex, subRow });
    }

    const laneHeight =
      LANE_PAD_Y * 2 +
      (maxSubRows - 1) * ROW_STEP_Y +
      DAG_NODE_HEIGHT;

    lanes.push({
      id: def.id,
      label: def.label,
      y: cursorY,
      height: laneHeight,
    });

    for (const item of placed) {
      const x = LEFT_GUTTER + item.colIndex * COL_STEP_X;
      const y = cursorY + LANE_PAD_Y + item.subRow * ROW_STEP_Y;
      nodes.push({
        slug: item.row.model.slug,
        model: item.row.model,
        eraPeriod: item.row.eraPeriod,
        specimenCount: item.row.specimenCount,
        laneId: def.id,
        colIndex: item.colIndex,
        x,
        y,
        cx: x + DAG_NODE_WIDTH / 2,
        cy: y + DAG_NODE_HEIGHT / 2,
        matchesFilter: matchingSlugs
          ? matchingSlugs.has(item.row.model.slug)
          : true,
      });
    }

    cursorY += laneHeight;
  }

  const nodesBySlug: Record<string, LineageGraphNode> = {};
  for (const node of nodes) {
    nodesBySlug[node.slug] = node;
  }

  const evolutionEdges: LineageGraphEdge[] = [];
  const peerEdges: LineageGraphEdge[] = [];
  const seenPeerPairs = new Set<string>();
  const seenEvoKeys = new Set<string>();

  for (const node of nodes) {
    for (const edge of node.model.lineage) {
      if (!nodesBySlug[edge.targetSlug] || edge.targetSlug === node.slug) {
        continue;
      }
      if (edge.relation === "same_generation_as") {
        const [a, b] =
          node.slug < edge.targetSlug
            ? [node.slug, edge.targetSlug]
            : [edge.targetSlug, node.slug];
        const pairKey = `${a}<->${b}`;
        if (!seenPeerPairs.has(pairKey)) {
          seenPeerPairs.add(pairKey);
          peerEdges.push({
            id: `peer:${pairKey}`,
            fromSlug: a,
            toSlug: b,
            relation: "same_generation_as",
            kind: "peer",
            note: edge.note,
          });
        }
      } else {
        // Child model.lineage points to ancestor targetSlug; orient chronologically ancestor -> child.
        const evoKey = `${edge.targetSlug}->${node.slug}:${edge.relation}`;
        if (!seenEvoKeys.has(evoKey)) {
          seenEvoKeys.add(evoKey);
          evolutionEdges.push({
            id: `evo:${evoKey}`,
            fromSlug: edge.targetSlug,
            toSlug: node.slug,
            relation: edge.relation,
            kind: "evolution",
            note: edge.note,
          });
        }
      }
    }
  }

  const width =
    LEFT_GUTTER +
    Math.max(1, columns.length) * COL_STEP_X -
    (COL_STEP_X - DAG_NODE_WIDTH) +
    RIGHT_PADDING;
  const height = cursorY + BOTTOM_PADDING;

  return {
    width,
    height,
    columns,
    lanes,
    nodes,
    nodesBySlug,
    evolutionEdges,
    peerEdges,
  };
}

/**
 * Traverses all evolutionary ancestors and descendants of focusSlug (plus direct peers when enabled).
 */
export function computeLineageHighlight(
  graph: LineageGraphLayout,
  focusSlug: string,
  includePeers: boolean,
): LineageHighlightState {
  const incoming = new Map<string, LineageGraphEdge[]>();
  const outgoing = new Map<string, LineageGraphEdge[]>();

  for (const edge of graph.evolutionEdges) {
    let outList = outgoing.get(edge.fromSlug);
    if (!outList) {
      outList = [];
      outgoing.set(edge.fromSlug, outList);
    }
    outList.push(edge);

    let inList = incoming.get(edge.toSlug);
    if (!inList) {
      inList = [];
      incoming.set(edge.toSlug, inList);
    }
    inList.push(edge);
  }

  const ancestorSlugs = new Set<string>();
  const descendantSlugs = new Set<string>();
  const peerSlugs = new Set<string>();
  const activeEdgeIds = new Set<string>();

  // Walk upstream ancestors
  const upQueue = [focusSlug];
  const visitedUp = new Set<string>([focusSlug]);
  while (upQueue.length > 0) {
    const current = upQueue.shift()!;
    for (const edge of incoming.get(current) ?? []) {
      activeEdgeIds.add(edge.id);
      if (!visitedUp.has(edge.fromSlug)) {
        visitedUp.add(edge.fromSlug);
        ancestorSlugs.add(edge.fromSlug);
        upQueue.push(edge.fromSlug);
      }
    }
  }

  // Walk downstream descendants
  const downQueue = [focusSlug];
  const visitedDown = new Set<string>([focusSlug]);
  while (downQueue.length > 0) {
    const current = downQueue.shift()!;
    for (const edge of outgoing.get(current) ?? []) {
      activeEdgeIds.add(edge.id);
      if (!visitedDown.has(edge.toSlug)) {
        visitedDown.add(edge.toSlug);
        descendantSlugs.add(edge.toSlug);
        downQueue.push(edge.toSlug);
      }
    }
  }

  // Direct same-generation peers
  for (const edge of graph.peerEdges) {
    if (edge.fromSlug === focusSlug || edge.toSlug === focusSlug) {
      const other = edge.fromSlug === focusSlug ? edge.toSlug : edge.fromSlug;
      peerSlugs.add(other);
      if (includePeers) {
        activeEdgeIds.add(edge.id);
      }
    }
  }

  const activeNodeSlugs = new Set<string>([
    focusSlug,
    ...ancestorSlugs,
    ...descendantSlugs,
    ...(includePeers ? peerSlugs : []),
  ]);

  return {
    focusSlug,
    ancestorSlugs,
    descendantSlugs,
    peerSlugs,
    activeNodeSlugs,
    activeEdgeIds,
  };
}
