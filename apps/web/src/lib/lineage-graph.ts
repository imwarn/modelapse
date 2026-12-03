/**
 * [INPUT]: depends on @modelapse/domain LocalizedText, ChronicleModelEntry, ChronicleRelationType, ChronicleLifecycleStatus, ChronicleSwimlaneId, ChronicleEraSlug, PreservationPriority, and ./museum-server ModelDirectoryModelDTO & ModelDirectoryRow
 * [OUTPUT]: exports deterministic model lineage DAG layout engines (buildLineageGraph & buildChronicleLineageGraph), ancestor/descendant/peer path highlighter (computeLineageHighlight), time-bucket/swimlane/scroll resolvers, scope-safe filter degradation (resolveEffectiveDirectoryFilters), URL search patch merger (mergeModelsDirectorySearch), and provider/priority filter aggregators
 * [POS]: apps/web/src/lib zero-dependency DAG algorithm layer powering both Archived Monuments (39) and Full Chronicle Map (384) interactive SVG graphs and Vitest suites
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  ChronicleEraSlug,
  ChronicleLifecycleStatus,
  ChronicleLineageEdge,
  ChronicleModelEntry,
  ChronicleRelationType,
  ChronicleSwimlaneId,
  LocalizedText,
  PreservationPriority,
} from "@modelapse/domain";
import type {
  ModelDirectoryModelDTO,
  ModelDirectoryRow,
} from "./museum-server";

export const DAG_NODE_WIDTH = 196;
export const DAG_NODE_HEIGHT = 64;

const LEFT_GUTTER = 164;
const RIGHT_PADDING = 48;
const TOP_HEADER = 56;
const BOTTOM_PADDING = 36;
const COL_STEP_X = 244;
const ROW_STEP_Y = 82;
const LANE_PAD_Y = 22;

export type SwimlaneId = ChronicleSwimlaneId;

export type LineagePriorityFilter =
  | "all"
  | "archived"
  | PreservationPriority;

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
  readonly name: string;
  readonly provider: {
    readonly slug: string;
    readonly name: string;
  };
  readonly family: string;
  readonly eraSlug: ChronicleEraSlug | string;
  readonly releasedAt: string;
  readonly retiredAt: string | null;
  readonly status: ChronicleLifecycleStatus;
  readonly openWeights: boolean;
  readonly archiveState: "archived" | "unarchived";
  readonly model: ModelDirectoryModelDTO | null;
  readonly chronicle: ChronicleModelEntry | null;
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
  readonly relation: ChronicleRelationType;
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

export interface ChroniclePriorityCounts {
  readonly all: number;
  readonly archived: number;
  readonly P0: number;
  readonly P1: number;
  readonly P2: number;
  readonly P3: number;
}

export type DirectoryLifecycleFilter =
  | "all"
  | "retired"
  | "active"
  | "weights_archived";

export interface DirectoryFilterState {
  readonly lifecycle: DirectoryLifecycleFilter;
  readonly eraFilter: string;
  readonly providerFilter: string;
  readonly priorityFilter: LineagePriorityFilter;
}

export interface ModelsDirectorySearch {
  readonly view?: "grid" | "tree" | undefined;
  readonly scope?: "archived" | "chronicle" | undefined;
  readonly provider?: string | undefined;
}

/**
 * Merges a partial search patch while respecting explicit `undefined` clears
 * (`"key" in patch`), ensuring scope/provider resets drop stale URL params.
 */
export function mergeModelsDirectorySearch(
  current: ModelsDirectorySearch,
  patch: Partial<ModelsDirectorySearch>,
): ModelsDirectorySearch {
  const nextView = "view" in patch ? patch.view : current.view;
  const nextScope =
    nextView === "tree"
      ? "scope" in patch
        ? patch.scope
        : current.scope
      : undefined;
  const nextProvider = "provider" in patch ? patch.provider : current.provider;
  return {
    view: nextView === "tree" ? "tree" : undefined,
    scope: nextScope === "chronicle" ? "chronicle" : undefined,
    provider: nextProvider && nextProvider !== "all" ? nextProvider : undefined,
  };
}

/**
 * Degrades chronicle-only filters (weights_archived, pre-dawn, priorityFilter, or
 * chronicle-only providers) back to "all" whenever Archived/Grid mode is active so
 * users can never get stranded on an empty 0/39 view behind invisible controls.
 */
export function resolveEffectiveDirectoryFilters(
  state: DirectoryFilterState,
  effectiveChronicleMode: boolean,
  availableProviderSlugs: ReadonlySet<string>,
): DirectoryFilterState {
  return {
    lifecycle:
      !effectiveChronicleMode && state.lifecycle === "weights_archived"
        ? "all"
        : state.lifecycle,
    eraFilter:
      !effectiveChronicleMode && state.eraFilter === "pre-dawn"
        ? "all"
        : state.eraFilter,
    providerFilter:
      state.providerFilter !== "all" &&
      !availableProviderSlugs.has(state.providerFilter)
        ? "all"
        : state.providerFilter,
    priorityFilter: effectiveChronicleMode ? state.priorityFilter : "all",
  };
}

/**
 * Computes scrollTop for swimlane quick-jump: aligns tall lanes (>= viewport height)
 * near their top header so the lane label and upper rows remain visible, and centers
 * shorter lanes inside the viewport.
 */
export function computeLaneScrollTop(
  laneY: number,
  laneHeight: number,
  zoom: number,
  viewportHeight: number,
): number {
  if (laneHeight * zoom >= viewportHeight) {
    return Math.max(0, Math.round(laneY * zoom) - 12);
  }
  return Math.max(
    0,
    Math.round((laneY + laneHeight / 2) * zoom - viewportHeight / 2),
  );
}

interface NormalizedGraphInput {
  readonly slug: string;
  readonly name: string;
  readonly provider: {
    readonly slug: string;
    readonly name: string;
  };
  readonly family: string;
  readonly eraSlug: ChronicleEraSlug | string;
  readonly releasedAt: string;
  readonly retiredAt: string | null;
  readonly status: ChronicleLifecycleStatus;
  readonly openWeights: boolean;
  readonly archiveState: "archived" | "unarchived";
  readonly model: ModelDirectoryModelDTO | null;
  readonly chronicle: ChronicleModelEntry | null;
  readonly eraPeriod: string | null;
  readonly specimenCount: number;
  readonly laneId: SwimlaneId;
  readonly lineage: readonly ChronicleLineageEdge[];
}

const SWIMLANE_DEFS: readonly {
  readonly id: SwimlaneId;
  readonly label: LocalizedText;
}[] = [
  {
    id: "precursors",
    label: { zh: "前夜奠基谱系", en: "Foundational Precursors" },
  },
  { id: "openai", label: { zh: "OpenAI 谱系", en: "OpenAI Lineage" } },
  {
    id: "anthropic",
    label: { zh: "Anthropic Claude", en: "Anthropic Claude" },
  },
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
  {
    id: "global-frontier",
    label: { zh: "海外闭源前沿系", en: "Global Closed Frontier" },
  },
];

const VALID_SWIMLANE_SET = new Set<string>(SWIMLANE_DEFS.map((def) => def.id));

const CHINA_PROVIDER_KEYWORDS = [
  "qwen", "alibaba", "zhipu", "tsinghua", "thudm", "z.ai",
  "moonshot", "kimi", "01.ai", "01-ai", "bytedance", "doubao",
  "seed", "minimax", "baidu", "ernie", "tencent", "hunyuan",
  "baichuan", "internlm", "shanghai ai", "stepfun", "xiaomi", "mimo",
  "inclusionai", "ant group", "meituan", "longcat",
] as const;

export function resolveSwimlaneId(
  model: Pick<ModelDirectoryModelDTO, "provider"> & {
    readonly swimlane?: SwimlaneId | undefined;
  },
): SwimlaneId {
  if (model.swimlane && VALID_SWIMLANE_SET.has(model.swimlane)) {
    return model.swimlane;
  }

  const provider =
    `${model.provider.name} ${model.provider.slug}`.toLowerCase();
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
  for (const keyword of CHINA_PROVIDER_KEYWORDS) {
    if (provider.includes(keyword)) {
      return "china-open";
    }
  }
  return "global-open";
}

/**
 * Maps release ISO dates into chronologically sortable time columns.
 * Early models expand cleanly into 2017–2019 / 2020–2021 / 2022 H1 while
 * preserving identical "2022 H2" onward columns for the 39 archived monuments.
 */
export function getTimeBucketKey(releasedAt: string): string {
  const year = releasedAt.slice(0, 4);
  const month = Number(releasedAt.slice(5, 7)) || 1;
  if (year <= "2019") {
    return "2017–2019";
  }
  if (year <= "2021") {
    return "2020–2021";
  }
  if (year === "2022") {
    return month <= 6 ? "2022 H1" : "2022 H2";
  }
  return month <= 6 ? `${year} H1` : `${year} H2`;
}

function aggregateProviders(
  providers: Iterable<{ readonly slug: string; readonly name: string }>,
): readonly ProviderFilterOption[] {
  const counts = new Map<string, { slug: string; name: string; count: number }>();
  for (const provider of providers) {
    const existing = counts.get(provider.slug);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(provider.slug, {
        slug: provider.slug,
        name: provider.name,
        count: 1,
      });
    }
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
}

export function getProviderFilterOptions(
  rows: readonly ModelDirectoryRow[],
): readonly ProviderFilterOption[] {
  return aggregateProviders(rows.map((row) => row.model.provider));
}

export function getChronicleProviderFilterOptions(
  entries: readonly Pick<ChronicleModelEntry, "provider">[],
): readonly ProviderFilterOption[] {
  return aggregateProviders(entries.map((entry) => entry.provider));
}

export function countChroniclePriorities(
  archivedSlugs: ReadonlySet<string>,
  entries: readonly ChronicleModelEntry[],
): ChroniclePriorityCounts {
  let archived = 0;
  let P0 = 0;
  let P1 = 0;
  let P2 = 0;
  let P3 = 0;

  for (const entry of entries) {
    if (archivedSlugs.has(entry.slug)) {
      archived += 1;
    }
    if (entry.preservation.priority === "P0") P0 += 1;
    else if (entry.preservation.priority === "P1") P1 += 1;
    else if (entry.preservation.priority === "P2") P2 += 1;
    else if (entry.preservation.priority === "P3") P3 += 1;
  }

  return {
    all: entries.length,
    archived,
    P0,
    P1,
    P2,
    P3,
  };
}

function layoutNormalizedGraph(
  entries: readonly NormalizedGraphInput[],
  matchingSlugs?: ReadonlySet<string>,
): LineageGraphLayout {
  const bucketSet = new Set<string>();
  for (const entry of entries) {
    bucketSet.add(getTimeBucketKey(entry.releasedAt));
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

  const entriesByLane = new Map<SwimlaneId, NormalizedGraphInput[]>();
  for (const def of SWIMLANE_DEFS) {
    entriesByLane.set(def.id, []);
  }
  for (const entry of entries) {
    entriesByLane.get(entry.laneId)?.push(entry);
  }

  const lanes: SwimlaneMeta[] = [];
  const nodes: LineageGraphNode[] = [];
  let cursorY = TOP_HEADER;

  for (const def of SWIMLANE_DEFS) {
    const laneEntries = entriesByLane.get(def.id) ?? [];
    if (laneEntries.length === 0) {
      continue;
    }

    // Cluster sibling families consistently across columns to minimize crossings.
    const familyFirstSeen = new Map<string, string>();
    for (const item of laneEntries) {
      const existing = familyFirstSeen.get(item.family);
      if (!existing || item.releasedAt < existing) {
        familyFirstSeen.set(item.family, item.releasedAt);
      }
    }

    laneEntries.sort((a, b) => {
      const colA = bucketToCol.get(getTimeBucketKey(a.releasedAt)) ?? 0;
      const colB = bucketToCol.get(getTimeBucketKey(b.releasedAt)) ?? 0;
      if (colA !== colB) {
        return colA - colB;
      }
      const famDateA = familyFirstSeen.get(a.family) ?? a.releasedAt;
      const famDateB = familyFirstSeen.get(b.family) ?? b.releasedAt;
      return (
        famDateA.localeCompare(famDateB) ||
        a.family.localeCompare(b.family) ||
        a.releasedAt.localeCompare(b.releasedAt) ||
        a.slug.localeCompare(b.slug)
      );
    });

    const colSlots = new Map<number, number>();
    const placed: {
      entry: NormalizedGraphInput;
      colIndex: number;
      subRow: number;
    }[] = [];
    let maxSubRows = 1;

    for (const entry of laneEntries) {
      const colIndex = bucketToCol.get(getTimeBucketKey(entry.releasedAt)) ?? 0;
      const subRow = colSlots.get(colIndex) ?? 0;
      colSlots.set(colIndex, subRow + 1);
      if (subRow + 1 > maxSubRows) {
        maxSubRows = subRow + 1;
      }
      placed.push({ entry, colIndex, subRow });
    }

    const laneHeight =
      LANE_PAD_Y * 2 + (maxSubRows - 1) * ROW_STEP_Y + DAG_NODE_HEIGHT;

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
        slug: item.entry.slug,
        name: item.entry.name,
        provider: item.entry.provider,
        family: item.entry.family,
        eraSlug: item.entry.eraSlug,
        releasedAt: item.entry.releasedAt,
        retiredAt: item.entry.retiredAt,
        status: item.entry.status,
        openWeights: item.entry.openWeights,
        archiveState: item.entry.archiveState,
        model: item.entry.model,
        chronicle: item.entry.chronicle,
        eraPeriod: item.entry.eraPeriod,
        specimenCount: item.entry.specimenCount,
        laneId: def.id,
        colIndex: item.colIndex,
        x,
        y,
        cx: x + DAG_NODE_WIDTH / 2,
        cy: y + DAG_NODE_HEIGHT / 2,
        matchesFilter: matchingSlugs
          ? matchingSlugs.has(item.entry.slug)
          : true,
      });
    }

    cursorY += laneHeight;
  }

  const nodesBySlug: Record<string, LineageGraphNode> = {};
  for (const node of nodes) {
    nodesBySlug[node.slug] = node;
  }

  const lineageBySlug = new Map<string, readonly ChronicleLineageEdge[]>(
    entries.map((entry) => [entry.slug, entry.lineage]),
  );

  const evolutionEdges: LineageGraphEdge[] = [];
  const peerEdges: LineageGraphEdge[] = [];
  const seenPeerPairs = new Set<string>();
  const seenEvoKeys = new Set<string>();

  for (const node of nodes) {
    const edges = lineageBySlug.get(node.slug) ?? [];
    for (const edge of edges) {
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
        // Child lineage points to ancestor targetSlug; orient chronologically ancestor -> child.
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
 * Computes a collision-free, chronological swimlane DAG layout for archived museum monuments.
 * Directed evolutionary edges run chronologically from ancestor (targetSlug) -> descendant (model.slug).
 */
export function buildLineageGraph(
  allRows: readonly ModelDirectoryRow[],
  matchingSlugs?: ReadonlySet<string>,
): LineageGraphLayout {
  const normalized: NormalizedGraphInput[] = allRows.map((row) => ({
    slug: row.model.slug,
    name: row.model.name,
    provider: row.model.provider,
    family: "",
    eraSlug: row.model.eraSlug,
    releasedAt: row.model.releasedAt,
    retiredAt: row.model.retiredAt,
    status: row.model.status,
    openWeights: row.model.openWeights,
    archiveState: "archived",
    model: row.model,
    chronicle: null,
    eraPeriod: row.eraPeriod,
    specimenCount: row.specimenCount,
    laneId: resolveSwimlaneId(row.model),
    lineage: row.model.lineage,
  }));

  return layoutNormalizedGraph(normalized, matchingSlugs);
}

/**
 * Merges archived museum monuments with the full AI Model Chronicle manifest into
 * a single unbroken evolutionary DAG. Archived models retain their monument link,
 * epitaph, and specimen count while inheriting full chronicle lineage connectivity.
 */
export function buildChronicleLineageGraph(
  archivedRows: readonly ModelDirectoryRow[],
  chronicleEntries: readonly ChronicleModelEntry[],
  matchingSlugs?: ReadonlySet<string>,
): LineageGraphLayout {
  const archivedBySlug = new Map<string, ModelDirectoryRow>(
    archivedRows.map((row) => [row.model.slug, row]),
  );
  const seenSlugs = new Set<string>();
  const normalized: NormalizedGraphInput[] = [];

  for (const entry of chronicleEntries) {
    if (seenSlugs.has(entry.slug)) {
      continue;
    }
    seenSlugs.add(entry.slug);
    const archived = archivedBySlug.get(entry.slug) ?? null;
    const canonicalLineage =
      entry.lineage.length > 0
        ? entry.lineage
        : (archived?.model.lineage ?? []);

    normalized.push({
      slug: entry.slug,
      name: archived ? archived.model.name : entry.name,
      provider: entry.provider,
      family: entry.family,
      eraSlug: entry.eraSlug,
      releasedAt: entry.releasedAt,
      retiredAt: entry.retiredAt,
      status: entry.status,
      openWeights: entry.openWeights,
      archiveState: archived ? "archived" : "unarchived",
      model: archived ? archived.model : null,
      chronicle: entry,
      eraPeriod: archived ? archived.eraPeriod : null,
      specimenCount: archived ? archived.specimenCount : 0,
      laneId: resolveSwimlaneId(entry),
      lineage: canonicalLineage,
    });
  }

  // Defensive fallback: never hide an archived monument even if absent from chronicle JSON.
  for (const row of archivedRows) {
    if (seenSlugs.has(row.model.slug)) {
      continue;
    }
    normalized.push({
      slug: row.model.slug,
      name: row.model.name,
      provider: row.model.provider,
      family: row.model.provider.name,
      eraSlug: row.model.eraSlug,
      releasedAt: row.model.releasedAt,
      retiredAt: row.model.retiredAt,
      status: row.model.status,
      openWeights: row.model.openWeights,
      archiveState: "archived",
      model: row.model,
      chronicle: null,
      eraPeriod: row.eraPeriod,
      specimenCount: row.specimenCount,
      laneId: resolveSwimlaneId(row.model),
      lineage: row.model.lineage,
    });
  }

  return layoutNormalizedGraph(normalized, matchingSlugs);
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
