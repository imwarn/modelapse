/**
 * [INPUT]: depends on node:fs, node:path, react, react-dom/server, vitest, @modelapse/domain chronicle types, ../public/data/chronicle.json, ../src/generated/museum-snapshot, ../src/lib/chronicle-client, ../src/lib/lineage-graph, ../src/components/LineageInspector, ../src/components/LineageToolbar, and ../src/components/SpecimenBadges
 * [OUTPUT]: verifies archived-mode backward compatibility, Chronicle DAG merging, pre-2022 time bucketing, collision-free 150-node stress & real 384-model compiled dataset layout, mixed archived+ghost multi-hop lineage traversal, priority/provider aggregation, chronicle-client caching & fallback, and zero-404 SSR markup for all 335 unarchived nodes
 * [POS]: apps/web/test dedicated Full Chronicle Lineage Graph regression suite (separate file keeping brand-seo-geo.test.ts <= 800 lines)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type {
  ChronicleManifest,
  ChronicleModelEntry,
  ChronicleSwimlaneId,
  PreservationPriority,
} from "@modelapse/domain";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import {
  LineageInspector,
  LineageMobileSummary,
} from "../src/components/LineageInspector";
import { LineageToolbar } from "../src/components/LineageToolbar";
import {
  LifecycleBadge,
  PreservationPriorityBadge,
} from "../src/components/SpecimenBadges";
import { MUSEUM_CATALOG } from "../src/generated/museum-snapshot";
import {
  fetchChronicleCatalog,
  getCachedChronicleCatalog,
  resetChronicleCatalogCache,
} from "../src/lib/chronicle-client";
import {
  DAG_NODE_HEIGHT,
  DAG_NODE_WIDTH,
  buildChronicleLineageGraph,
  buildLineageGraph,
  computeLaneScrollTop,
  computeLineageHighlight,
  countChroniclePriorities,
  getChronicleProviderFilterOptions,
  getTimeBucketKey,
  mergeModelsDirectorySearch,
  resolveEffectiveDirectoryFilters,
  resolveSwimlaneId,
} from "../src/lib/lineage-graph";

afterEach(() => {
  resetChronicleCatalogCache();
});

function makeChronicleEntry(
  overrides: Partial<ChronicleModelEntry> &
    Pick<ChronicleModelEntry, "slug" | "name" | "releasedAt">,
): ChronicleModelEntry {
  return {
    provider: { slug: "openai", name: "OpenAI" },
    swimlane: "openai",
    family: "GPT",
    eraSlug: "cambrian-fireworks",
    datePrecision: "day",
    status: "active",
    retiredAt: null,
    openWeights: false,
    parameterScale: "Undisclosed",
    contextWindow: "128K",
    modalities: ["text"],
    checkpointIds: [],
    lineage: [],
    significance: { zh: "测试历史坐标", en: "Test historical landmark" },
    preservation: {
      priority: "P1",
      reason: { zh: "优先采集快照", en: "Priority snapshot capture" },
      captureChannel: "e4_direct_api",
    },
    sources: ["https://platform.openai.com/docs/models"],
    confidence: "verified",
    ...overrides,
  };
}

describe("Chronicle time bucketing, swimlane routing & 150-node collision-free DAG", () => {
  it("expands pre-2022 time buckets chronologically while keeping archived-mode 2022 H2+ buckets identical", () => {
    expect(getTimeBucketKey("2017-06-12")).toBe("2017–2019");
    expect(getTimeBucketKey("2019-10-23")).toBe("2017–2019");
    expect(getTimeBucketKey("2020-06-11")).toBe("2020–2021");
    expect(getTimeBucketKey("2021-08-10")).toBe("2020–2021");
    expect(getTimeBucketKey("2022-03-29")).toBe("2022 H1");
    expect(getTimeBucketKey("2022-11-28")).toBe("2022 H2");
    expect(getTimeBucketKey("2026-10-17")).toBe("2026 H2");

    const rows = MUSEUM_CATALOG.models.map((model) => ({
      model,
      eraPeriod: null,
      specimenCount: 1,
    }));
    const archivedGraph = buildLineageGraph(rows);
    expect(archivedGraph.columns[0]?.key).toBe("2022 H2");
    expect(archivedGraph.nodes.every((n) => n.archiveState === "archived")).toBe(
      true,
    );
    expect(archivedGraph.lanes.map((l) => l.id)).toEqual([
      "openai",
      "anthropic",
      "google-deepmind",
      "deepseek",
      "china-open",
      "global-open",
    ]);
  });

  it("honors explicit swimlane and routes Chinese frontier labs into china-open fallback", () => {
    expect(
      resolveSwimlaneId({
        provider: { slug: "bytedance-seed", name: "ByteDance Seed" },
      }),
    ).toBe("china-open");
    expect(
      resolveSwimlaneId({
        provider: { slug: "minimax", name: "MiniMax" },
      }),
    ).toBe("china-open");
    expect(
      resolveSwimlaneId({
        provider: { slug: "xiaomi", name: "Xiaomi MiMo" },
      }),
    ).toBe("china-open");
    expect(
      resolveSwimlaneId({
        provider: { slug: "xai", name: "xAI" },
        swimlane: "global-frontier",
      }),
    ).toBe("global-frontier");
    expect(
      resolveSwimlaneId({
        provider: { slug: "google-research", name: "Google Research" },
        swimlane: "precursors",
      }),
    ).toBe("precursors");
  });

  it("merges archived monuments with ghost chronicle nodes, traces unbroken chains, and aggregates provider/priority counts", () => {
    const gpt4Row = {
      model: MUSEUM_CATALOG.models.find((m) => m.slug === "gpt-4-0314")!,
      eraPeriod: "2023.02 — 2023.12",
      specimenCount: 5,
    };
    const r1ZeroRow = {
      model: MUSEUM_CATALOG.models.find((m) => m.slug === "deepseek-r1-zero")!,
      eraPeriod: "2024.09 — 2025.03",
      specimenCount: 7,
    };

    const chronicleEntries: ChronicleModelEntry[] = [
      makeChronicleEntry({
        slug: "transformer-2017",
        name: "Transformer",
        provider: { slug: "google-research", name: "Google Research" },
        swimlane: "precursors",
        family: "Transformer",
        eraSlug: "pre-dawn",
        releasedAt: "2017-06-12",
        status: "retired",
        preservation: {
          priority: "P3",
          reason: { zh: "架构根系", en: "Architectural root" },
          captureChannel: "tier4_witness",
        },
      }),
      makeChronicleEntry({
        slug: "gpt-3-davinci",
        name: "GPT-3 (davinci)",
        releasedAt: "2020-06-11",
        eraSlug: "dawn-sparks",
        status: "retired",
        retiredAt: "2024-01-04",
        lineage: [{ targetSlug: "transformer-2017", relation: "successor_of" }],
        preservation: {
          priority: "P3",
          reason: { zh: "已永久停服", en: "Permanently retired" },
          captureChannel: "tier3_archival_relic",
        },
      }),
      makeChronicleEntry({
        slug: "gpt-4-0314",
        name: "GPT-4 (0314)",
        releasedAt: "2023-03-14",
        status: "retired",
        retiredAt: "2024-06-13",
        lineage: [{ targetSlug: "gpt-3-davinci", relation: "successor_of" }],
        preservation: {
          priority: "P3",
          reason: { zh: "馆内已收藏 5 件展品", en: "5 specimens archived" },
          captureChannel: "archived_complete",
        },
      }),
      makeChronicleEntry({
        slug: "o3-2025-04-16",
        name: "o3 (2025-04-16)",
        releasedAt: "2025-04-16",
        eraSlug: "edge-agent-wave",
        status: "sunset_announced",
        checkpointIds: ["o3-2025-04-16"],
        lineage: [{ targetSlug: "gpt-4-0314", relation: "successor_of" }],
        preservation: {
          priority: "P0",
          reason: { zh: "即将停服，紧急抢救", en: "Imminent shutdown" },
          captureChannel: "e4_direct_api",
          sunsetDeadline: "2026-12-11",
        },
      }),
      makeChronicleEntry({
        slug: "deepseek-r1-zero",
        name: "DeepSeek-R1-Zero",
        provider: { slug: "deepseek", name: "DeepSeek" },
        swimlane: "deepseek",
        family: "DeepSeek",
        eraSlug: "reasoning-awakening",
        releasedAt: "2025-01-20",
        status: "weights_archived",
        openWeights: true,
        lineage: [{ targetSlug: "transformer-2017", relation: "forked_from" }],
        preservation: {
          priority: "P2",
          reason: { zh: "权重永存", en: "Open weights preserved" },
          captureChannel: "tier2_open_weights",
        },
      }),
      makeChronicleEntry({
        slug: "deepseek-r1-distill-qwen-32b",
        name: "DeepSeek-R1-Distill-Qwen-32B",
        provider: { slug: "deepseek", name: "DeepSeek" },
        swimlane: "deepseek",
        family: "DeepSeek",
        eraSlug: "reasoning-awakening",
        releasedAt: "2025-01-20",
        status: "weights_archived",
        openWeights: true,
        lineage: [
          { targetSlug: "deepseek-r1-zero", relation: "distilled_from" },
        ],
        preservation: {
          priority: "P2",
          reason: { zh: "蒸馏开源里程碑", en: "Distilled open milestone" },
          captureChannel: "tier2_open_weights",
        },
      }),
    ];

    const matching = new Set(["gpt-4-0314", "o3-2025-04-16"]);
    const graph = buildChronicleLineageGraph(
      [gpt4Row, r1ZeroRow],
      chronicleEntries,
      matching,
    );

    expect(graph.nodes).toHaveLength(6);
    expect(graph.nodesBySlug["gpt-4-0314"]?.archiveState).toBe("archived");
    expect(graph.nodesBySlug["gpt-4-0314"]?.specimenCount).toBe(5);
    expect(graph.nodesBySlug["o3-2025-04-16"]?.archiveState).toBe("unarchived");
    expect(graph.nodesBySlug["o3-2025-04-16"]?.matchesFilter).toBe(true);
    expect(graph.nodesBySlug["transformer-2017"]?.matchesFilter).toBe(false);

    // Unbroken chain spans ghost precursor -> ghost GPT-3 -> archived GPT-4 -> ghost P0 o3!
    const highlight = computeLineageHighlight(graph, "gpt-4-0314", false);
    expect(highlight.ancestorSlugs.has("gpt-3-davinci")).toBe(true);
    expect(highlight.ancestorSlugs.has("transformer-2017")).toBe(true);
    expect(highlight.descendantSlugs.has("o3-2025-04-16")).toBe(true);

    // Distilled & forked relations exist as evolution edges.
    expect(
      graph.evolutionEdges.some((e) => e.relation === "distilled_from"),
    ).toBe(true);
    expect(
      graph.evolutionEdges.some((e) => e.relation === "forked_from"),
    ).toBe(true);

    const providerOpts = getChronicleProviderFilterOptions(chronicleEntries);
    expect(providerOpts[0]?.slug).toBe("openai");
    expect(providerOpts[0]?.count).toBe(3);

    const priorityCounts = countChroniclePriorities(
      new Set(["gpt-4-0314", "deepseek-r1-zero"]),
      chronicleEntries,
    );
    expect(priorityCounts).toEqual({
      all: 6,
      archived: 2,
      P0: 1,
      P1: 0,
      P2: 2,
      P3: 3,
    });
  });

  it("lays out a 150-node multi-lane chronicle DAG with zero bounding-box collisions", () => {
    const lanes: readonly ChronicleSwimlaneId[] = [
      "precursors",
      "openai",
      "anthropic",
      "google-deepmind",
      "deepseek",
      "china-open",
      "global-open",
      "global-frontier",
    ];
    const priorities: readonly PreservationPriority[] = ["P0", "P1", "P2", "P3"];
    const dates = [
      "2017-06-12",
      "2019-02-14",
      "2020-06-11",
      "2022-04-04",
      "2022-11-28",
      "2023-03-14",
      "2023-11-06",
      "2024-03-04",
      "2024-09-12",
      "2025-01-20",
      "2025-08-07",
      "2026-03-15",
      "2026-09-10",
    ];

    const entries: ChronicleModelEntry[] = [];
    for (let i = 0; i < 150; i += 1) {
      const lane = lanes[i % lanes.length]!;
      const date = dates[i % dates.length]!;
      const priority = priorities[i % priorities.length]!;
      entries.push(
        makeChronicleEntry({
          slug: `synthetic-model-${i}`,
          name: `Model ${i}`,
          provider: { slug: `lab-${i % 12}`, name: `Lab ${i % 12}` },
          swimlane: lane,
          family: `Family-${i % 5}`,
          releasedAt: date,
          lineage:
            i >= lanes.length
              ? [
                  {
                    targetSlug: `synthetic-model-${i - lanes.length}`,
                    relation: "successor_of",
                  },
                ]
              : [],
          preservation: {
            priority,
            reason: { zh: "测试", en: "Test" },
            captureChannel: "e4_direct_api",
          },
        }),
      );
    }

    const graph = buildChronicleLineageGraph([], entries);
    expect(graph.nodes).toHaveLength(150);
    expect(graph.lanes).toHaveLength(8);
    expect(graph.evolutionEdges).toHaveLength(150 - lanes.length);

    for (let i = 0; i < graph.nodes.length; i += 1) {
      for (let j = i + 1; j < graph.nodes.length; j += 1) {
        const a = graph.nodes[i]!;
        const b = graph.nodes[j]!;
        const overlapsX =
          a.x < b.x + DAG_NODE_WIDTH && a.x + DAG_NODE_WIDTH > b.x;
        const overlapsY =
          a.y < b.y + DAG_NODE_HEIGHT && a.y + DAG_NODE_HEIGHT > b.y;
        expect(
          overlapsX && overlapsY,
          `Collision between ${a.slug} and ${b.slug}`,
        ).toBe(false);
      }
    }
  });
});

describe("chronicle-client caching & error handling", () => {
  it("fetches /data/chronicle.json once, caches it in memory, and rejects non-OK or malformed responses cleanly", async () => {
    const manifest: ChronicleManifest = {
      schemaVersion: "1",
      generatedAt: "2026-12-02",
      models: [
        makeChronicleEntry({
          slug: "gpt-4-0314",
          name: "GPT-4 (0314)",
          releasedAt: "2023-03-14",
        }),
      ],
    };

    let calls = 0;
    const okFetcher: typeof fetch = async (input) => {
      calls += 1;
      expect(String(input)).toBe("/data/chronicle.json");
      return new Response(JSON.stringify(manifest), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    expect(getCachedChronicleCatalog()).toBeNull();
    const first = await fetchChronicleCatalog(okFetcher);
    const second = await fetchChronicleCatalog(okFetcher);
    expect(calls).toBe(1);
    expect(first).toBe(second);
    expect(getCachedChronicleCatalog()?.models).toHaveLength(1);

    resetChronicleCatalogCache();
    await expect(
      fetchChronicleCatalog(async () => new Response("Not Found", { status: 404 })),
    ).rejects.toThrow("Failed to fetch chronicle catalog (404)");
    expect(getCachedChronicleCatalog()).toBeNull();

    await expect(
      fetchChronicleCatalog(
        async () =>
          new Response(JSON.stringify({ schemaVersion: "2" }), { status: 200 }),
      ),
    ).rejects.toThrow("Invalid chronicle catalog payload");
  });
});

describe("Chronicle UI components: zero-404 SSR markup, priority badges & toolbar", () => {
  it("renders rich Chronicle metadata without broken /models/:slug links for unarchived ghost nodes in LineageInspector and LineageMobileSummary", () => {
    const ghostEntry = makeChronicleEntry({
      slug: "o3-2025-04-16",
      name: "o3 (2025-04-16)",
      releasedAt: "2025-04-16",
      status: "sunset_announced",
      architecture: "RL Reasoning Transformer",
      parameterScale: "Undisclosed",
      contextWindow: "200K",
      license: "Proprietary",
      checkpointIds: ["o3-2025-04-16"],
      significance: {
        zh: "推理规模化代表作。",
        en: "Landmark reasoning scaling checkpoint.",
      },
      preservation: {
        priority: "P0",
        reason: {
          zh: "OpenAI 宣布 2026-12-11 下线，剩余 9 天。",
          en: "OpenAI shutting down on 2026-12-11 (9 days left).",
        },
        captureChannel: "e4_direct_api",
        sunsetDeadline: "2026-12-11",
      },
      sources: ["https://platform.openai.com/docs/deprecations"],
    });

    const graph = buildChronicleLineageGraph([], [ghostEntry]);
    const focused = graph.nodesBySlug["o3-2025-04-16"]!;

    const inspectorHtml = renderToStaticMarkup(
      createElement(LineageInspector, {
        locale: "en",
        focusedNode: focused,
        ancestorNodes: [],
        descendantNodes: [],
        peerNodes: [],
        onSelectNode: () => {},
      }),
    );

    expect(inspectorHtml).toContain("o3 (2025-04-16)");
    expect(inspectorHtml).toContain("P0");
    expect(inspectorHtml).toContain("Imminent Extinction");
    expect(inspectorHtml).toContain("9d left");
    expect(inspectorHtml).toContain("First-Party Direct API (E4)");
    expect(inspectorHtml).toContain("RL Reasoning Transformer");
    expect(inspectorHtml).toContain("CONTRIBUTING.md");
    // Unarchived node must NEVER link to a non-existent /models/o3-2025-04-16 route!
    expect(inspectorHtml).not.toContain("/models/o3-2025-04-16");

    const mobileHtml = renderToStaticMarkup(
      createElement(LineageMobileSummary, {
        locale: "zh",
        graph,
      }),
    );
    expect(mobileHtml).toContain("o3 (2025-04-16)");
    expect(mobileHtml).toContain("P0");
    expect(mobileHtml).not.toContain('href="/models/o3-2025-04-16"');
    expect(mobileHtml).toContain("<button");
  });

  it("renders PreservationPriorityBadge, weights_archived LifecycleBadge, and LineageToolbar scope/priority controls", () => {
    const p0Badge = renderToStaticMarkup(
      createElement(PreservationPriorityBadge, { priority: "P0", locale: "zh" }),
    );
    expect(p0Badge).toContain("badge--priority-p0");
    expect(p0Badge).toContain("P0");
    expect(p0Badge).toContain("紧急抢救");

    const weightsBadge = renderToStaticMarkup(
      createElement(LifecycleBadge, { status: "weights_archived", locale: "en" }),
    );
    expect(weightsBadge).toContain("badge__dot--weights-archived");
    expect(weightsBadge).toContain("Weights Archived");

    const toolbarHtml = renderToStaticMarkup(
      createElement(LineageToolbar, {
        locale: "zh",
        scope: "chronicle",
        effectiveScope: "chronicle",
        chronicleLoadState: "ready",
        archivedCount: 39,
        chronicleCount: 156,
        zoom: 0.76,
        showPeers: false,
        hasFocusedNode: false,
        priorityFilter: "P0",
        priorityCounts: { all: 156, archived: 39, P0: 24, P1: 18, P2: 64, P3: 50 },
        onChangeScope: () => {},
        onChangePriorityFilter: () => {},
        onZoomOut: () => {},
        onZoomIn: () => {},
        onFitGraph: () => {},
        onTogglePeers: () => {},
        onClearFocus: () => {},
      }),
    );
    expect(toolbarHtml).toContain("馆藏碑林");
    expect(toolbarHtml).toContain("完整编年史");
    expect(toolbarHtml).toContain("(156)");
    expect(toolbarHtml).toContain("P0 紧急抢救");
    expect(toolbarHtml).toContain("蒸馏自");
    expect(toolbarHtml).toContain("分叉自");
  });
});

describe("Real compiled 384-model chronicle.json end-to-end integration", () => {
  it("lays out all 384 compiled chronicle models across 8 swimlanes with zero overlaps, 49/335 archive split, 522 resolved edges, unbroken multi-hop chains, and zero unarchived /models links", () => {
    const chroniclePath = resolve(
      import.meta.dirname,
      "..",
      "public",
      "data",
      "chronicle.json",
    );
    const compiledChronicle = JSON.parse(
      readFileSync(chroniclePath, "utf8"),
    ) as ChronicleManifest;

    const archivedRows = MUSEUM_CATALOG.models.map((model) => ({
      model,
      eraPeriod: null,
      specimenCount: 1,
    }));

    expect(compiledChronicle.schemaVersion).toBe("1");
    expect(compiledChronicle.models).toHaveLength(384);
    expect(archivedRows).toHaveLength(49);

    const graph = buildChronicleLineageGraph(
      archivedRows,
      compiledChronicle.models,
    );

    expect(graph.nodes).toHaveLength(384);
    expect(graph.lanes.map((lane) => lane.id)).toEqual([
      "precursors",
      "openai",
      "anthropic",
      "google-deepmind",
      "deepseek",
      "china-open",
      "global-open",
      "global-frontier",
    ]);

    const archivedNodes = graph.nodes.filter(
      (node) => node.archiveState === "archived",
    );
    const unarchivedNodes = graph.nodes.filter(
      (node) => node.archiveState === "unarchived",
    );
    expect(archivedNodes).toHaveLength(49);
    expect(unarchivedNodes).toHaveLength(335);

    const archivedModelSlugs = new Set(MUSEUM_CATALOG.models.map((m) => m.slug));
    for (const slug of archivedModelSlugs) {
      expect(graph.nodesBySlug[slug]?.archiveState).toBe("archived");
    }

    // Verify zero bounding-box overlaps across all 384 placed nodes.
    for (let i = 0; i < graph.nodes.length; i += 1) {
      for (let j = i + 1; j < graph.nodes.length; j += 1) {
        const a = graph.nodes[i]!;
        const b = graph.nodes[j]!;
        const overlapsX =
          a.x < b.x + DAG_NODE_WIDTH && a.x + DAG_NODE_WIDTH > b.x;
        const overlapsY =
          a.y < b.y + DAG_NODE_HEIGHT && a.y + DAG_NODE_HEIGHT > b.y;
        expect(
          overlapsX && overlapsY,
          `Collision between ${a.slug} and ${b.slug}`,
        ).toBe(false);
      }
    }

    // All 522 lineage edges (446 evolution + 76 peer) resolve cleanly to existing nodes.
    expect(graph.evolutionEdges.length + graph.peerEdges.length).toBe(522);
    for (const edge of [...graph.evolutionEdges, ...graph.peerEdges]) {
      expect(graph.nodesBySlug[edge.fromSlug]).toBeDefined();
      expect(graph.nodesBySlug[edge.toSlug]).toBeDefined();
    }

    // Verify real multi-hop evolutionary traversal across archived + ghost nodes.
    const rootHighlight = computeLineageHighlight(
      graph,
      "transformer-2017",
      false,
    );
    expect(rootHighlight.ancestorSlugs.size).toBe(0);
    expect(rootHighlight.descendantSlugs.size).toBeGreaterThan(200);
    expect(rootHighlight.descendantSlugs.has("gpt-4-0314")).toBe(true);
    expect(rootHighlight.descendantSlugs.has("deepseek-r1-zero")).toBe(true);
    expect(rootHighlight.descendantSlugs.has("gemini-4-neon")).toBe(true);

    const gpt4Highlight = computeLineageHighlight(graph, "gpt-4-0314", false);
    expect(gpt4Highlight.ancestorSlugs.has("transformer-2017")).toBe(true);
    expect(gpt4Highlight.ancestorSlugs.has("text-davinci-003")).toBe(true);
    expect(gpt4Highlight.descendantSlugs.has("gpt-4o-2024-05-13")).toBe(true);

    const r1ZeroHighlight = computeLineageHighlight(
      graph,
      "deepseek-r1-zero",
      false,
    );
    expect(r1ZeroHighlight.ancestorSlugs.has("transformer-2017")).toBe(true);
    expect(r1ZeroHighlight.ancestorSlugs.has("deepseek-v2")).toBe(true);
    expect(r1ZeroHighlight.descendantSlugs.has("deepseek-v4-pro-0813")).toBe(
      true,
    );

    const gemini4NeonHighlight = computeLineageHighlight(
      graph,
      "gemini-4-neon",
      true,
    );
    expect(gemini4NeonHighlight.ancestorSlugs.has("transformer-2017")).toBe(
      true,
    );
    expect(gemini4NeonHighlight.ancestorSlugs.has("gemini-2-5-pro")).toBe(true);
    expect(gemini4NeonHighlight.ancestorSlugs.has("gemini-3-8-flash")).toBe(
      true,
    );
    expect(gemini4NeonHighlight.peerSlugs.has("gemini-4-carbon")).toBe(true);

    const gemini4ArgonHighlight = computeLineageHighlight(
      graph,
      "gemini-4-argon",
      false,
    );
    expect(gemini4ArgonHighlight.descendantSlugs.has("gemini-4-carbon")).toBe(
      true,
    );
    expect(gemini4ArgonHighlight.descendantSlugs.has("gemini-4-hydrogen")).toBe(
      true,
    );

    // Every previously evolution-isolated monument now has real lineage neighbors.
    for (const slug of [
      "yi-34b-chat",
      "mixtral-8x7b",
      "gemini-1-5-pro-001",
      "kimi-moonshot-v1",
      "grok-2-1212",
      "phi-4-14b",
      "gemma-4-31b",
    ]) {
      const h = computeLineageHighlight(graph, slug, false);
      expect(
        h.ancestorSlugs.size + h.descendantSlugs.size,
        `Expected ${slug} to have evolutionary ancestors/descendants in full chronicle`,
      ).toBeGreaterThan(0);
    }

    // Render LineageMobileSummary across all 335 unarchived nodes and verify zero /models/:slug links!
    const unarchivedSlugSet = new Set(unarchivedNodes.map((n) => n.slug));
    const unarchivedGraph = buildChronicleLineageGraph(
      archivedRows,
      compiledChronicle.models,
      unarchivedSlugSet,
    );
    const mobileHtml = renderToStaticMarkup(
      createElement(LineageMobileSummary, {
        locale: "zh",
        graph: unarchivedGraph,
      }),
    );
    expect(mobileHtml).not.toContain("/models/");
    expect(mobileHtml.match(/lineage-mobile-lane__btn/g)).toHaveLength(335);
  });

  it("degrades chronicle-only filters safely in Archived/Grid mode, aligns tall swimlane jumps to lane top, and suppresses false sunset countdown badges on retired or announcement-only models", () => {
    const archivedProviders = new Set(["openai", "anthropic", "deepseek"]);
    expect(
      resolveEffectiveDirectoryFilters(
        { lifecycle: "weights_archived", eraFilter: "pre-dawn", providerFilter: "cohere", priorityFilter: "P0" },
        false,
        archivedProviders,
      ),
    ).toEqual({ lifecycle: "all", eraFilter: "all", providerFilter: "all", priorityFilter: "all" });

    expect(
      resolveEffectiveDirectoryFilters(
        { lifecycle: "active", eraFilter: "living-sky", providerFilter: "openai", priorityFilter: "P1" },
        false,
        archivedProviders,
      ),
    ).toEqual({ lifecycle: "active", eraFilter: "living-sky", providerFilter: "openai", priorityFilter: "all" });

    expect(
      resolveEffectiveDirectoryFilters(
        { lifecycle: "weights_archived", eraFilter: "pre-dawn", providerFilter: "cohere", priorityFilter: "P0" },
        true,
        new Set(["openai", "cohere", "minimax"]),
      ),
    ).toEqual({ lifecycle: "weights_archived", eraFilter: "pre-dawn", providerFilter: "cohere", priorityFilter: "P0" });

    // Tall swimlane (2076px * 0.76 >= 680px) aligns to lane top; compact lane centers vertically.
    expect(computeLaneScrollTop(2400, 2076, 0.76, 680)).toBe(Math.round(2400 * 0.76) - 12);
    expect(computeLaneScrollTop(500, 220, 0.76, 680)).toBe(Math.round((500 + 110) * 0.76 - 340));

    // LineageInspector suppresses sunset countdown on retired or sunsetAnnouncedAt-only models.
    const testGraph = buildChronicleLineageGraph([], [
      makeChronicleEntry({
        slug: "claude-1-retired-test",
        name: "Claude 1 (Retired)",
        releasedAt: "2023-03-14",
        status: "retired",
        retiredAt: "2024-11-06",
        sunsetAnnouncedAt: "2024-09-04",
        preservation: {
          priority: "P3",
          reason: { zh: "已永久停服", en: "Retired permanently" },
          captureChannel: "tier3_archival_relic",
          sunsetDeadline: null,
        },
      }),
      makeChronicleEntry({
        slug: "gpt-5-6-terra-test",
        name: "GPT-5.6 Terra",
        releasedAt: "2026-08-01",
        status: "active",
        sunsetAnnouncedAt: "2026-11-17",
        preservation: {
          priority: "P1",
          reason: { zh: "现役主力旗舰", en: "Active flagship" },
          captureChannel: "e4_direct_api",
          sunsetDeadline: null,
        },
      }),
    ]);

    const retiredHtml = renderToStaticMarkup(
      createElement(LineageInspector, {
        locale: "zh",
        focusedNode: testGraph.nodesBySlug["claude-1-retired-test"]!,
        ancestorNodes: [],
        descendantNodes: [],
        peerNodes: [],
        onSelectNode: () => {},
      }),
    );
    expect(retiredHtml).not.toContain("停服倒计时窗口");
    expect(retiredHtml).not.toContain("截止 2024.09.04");

    const activeAnnouncedHtml = renderToStaticMarkup(
      createElement(LineageInspector, {
        locale: "zh",
        focusedNode: testGraph.nodesBySlug["gpt-5-6-terra-test"]!,
        ancestorNodes: [],
        descendantNodes: [],
        peerNodes: [],
        onSelectNode: () => {},
      }),
    );
    expect(activeAnnouncedHtml).not.toContain("停服倒计时窗口");
    expect(activeAnnouncedHtml).not.toContain("截止 2026.11.17");

    // mergeModelsDirectorySearch honors explicit `undefined` clears for scope & provider.
    const chronicleCohere = { view: "tree", scope: "chronicle", provider: "cohere" } as const;
    expect(mergeModelsDirectorySearch(chronicleCohere, { view: "tree", scope: undefined, provider: undefined })).toEqual({ view: "tree", scope: undefined, provider: undefined });
    expect(mergeModelsDirectorySearch(chronicleCohere, { provider: undefined })).toEqual({ view: "tree", scope: "chronicle", provider: undefined });
    expect(mergeModelsDirectorySearch(chronicleCohere, { view: "grid", scope: undefined, provider: undefined })).toEqual({ view: undefined, scope: undefined, provider: undefined });
    expect(mergeModelsDirectorySearch({ view: "tree", scope: "chronicle", provider: "openai" }, { view: "tree", scope: undefined, provider: "openai" })).toEqual({ view: "tree", scope: undefined, provider: "openai" });
    expect(mergeModelsDirectorySearch({ view: "tree", scope: "chronicle", provider: "cohere" }, { provider: "all" })).toEqual({ view: "tree", scope: "chronicle", provider: undefined });
  });
});
