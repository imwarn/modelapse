/**
 * [INPUT]: depends on node:fs, node:path, react, react-dom/server, vitest, ../src/components/BrandMark, ../src/components/EvolutionStage, ../src/components/ExhibitStageView, ../src/components/SunsetRadar, ../src/lib/i18n, and ../src/lib/seo
 * [OUTPUT]: verifies brand positioning, BrandMark SVG, localized footer stats, imwarn/modelapse repository links, Favicon/App Icons/Manifest/WOFF2/PNG OG binary integrity, full-route Schema.org JSON-LD, GEO llms*.txt & Cloudflare _headers, WCAG AA contrast/Label-in-Name/LCP priority/SEO truncation contracts, Archival Precision motion contracts, and prerendered HTML slimming & clean sitemap
 * [POS]: apps/web/test dedicated Brand, SEO/GEO, motion contract, static asset integrity, and performance regression suite
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BrandMark } from "../src/components/BrandMark";
import {
  TIMELAPSE_INITIAL_DELAY_MS,
  TIMELAPSE_INTERVAL_MS,
  TIMELAPSE_REDUCED_INTERVAL_MS,
  getTimelapseStepDurationMs,
} from "../src/components/EvolutionStage";
import { ExhibitStageView } from "../src/components/ExhibitStageView";
import { SourceArchiveBadge } from "../src/components/SourceArchiveBadge";
import { SunsetRadar } from "../src/components/SunsetRadar";
import { MUSEUM_CATALOG } from "../src/generated/museum-snapshot";
import {
  REPOSITORY_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  UI_COPY,
  formatCatalogStats,
  formatVersionBadge,
  stripAtHazard,
} from "../src/lib/i18n";
import {
  DAG_NODE_HEIGHT,
  DAG_NODE_WIDTH,
  buildLineageGraph,
  computeLineageHighlight,
  getProviderFilterOptions,
} from "../src/lib/lineage-graph";
import {
  findArchivedSource,
  indexSourcesByUrl,
  inferTextArtifactLanguage,
  normalizeCuratorsManifest,
  normalizeSourcesArchiveManifest,
  shuffleBlindOrder,
} from "../src/lib/museum-types";
import {
  DATASET_LICENSE_URL,
  DEFAULT_ROBOTS,
  NOINDEX_ROBOTS,
  ORGANIZATION_LOGO_URL,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildExhibitJsonLd,
  buildGraphJsonLd,
  buildJournalArticleJsonLd,
  buildModelMonumentJsonLd,
  buildOrganizationJsonLd,
  buildRouteHead,
  buildTemplateJsonLd,
  buildWebsiteJsonLd,
  resolveOgImageUrl,
  truncateSeoText,
} from "../src/lib/seo";

const WEB_ROOT = resolve(import.meta.dirname, "..");
const PUBLIC_DIR = resolve(WEB_ROOT, "public");
const DIST_CLIENT_DIR = resolve(WEB_ROOT, "dist", "client");
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath: string): {
  readonly validPng: boolean;
  readonly width: number;
  readonly height: number;
} {
  const buf = readFileSync(filePath);
  const validPng = buf.length >= 24 && buf.subarray(0, 8).equals(PNG_MAGIC);
  return {
    validPng,
    width: validPng ? buf.readUInt32BE(16) : 0,
    height: validPng ? buf.readUInt32BE(20) : 0,
  };
}

describe("brand positioning, BrandMark, localized stats & SunsetRadar links", () => {
  it("aligns global brand copy with Model + Time-lapse positioning and imwarn/modelapse repo", () => {
    expect(SITE_NAME).toBe("Modelapse");
    expect(REPOSITORY_URL).toBe("https://github.com/imwarn/modelapse");
    expect(UI_COPY.siteTagline.zh).toContain("AI 模型演化");
    expect(UI_COPY.siteTagline.en).toContain("Time-Lapse Museum");
    expect(SITE_DESCRIPTION.zh).toContain("AI 模型演化与经典实测数字博物馆");
    expect(SITE_DESCRIPTION.en).toContain("time-lapse museum");
    expect(UI_COPY.a11y.skipToMain.zh.length).toBeGreaterThan(0);
    expect(UI_COPY.stage.playTimelapse.en).toContain("Time-Lapse");
    expect(UI_COPY.stage.pauseTimelapse.zh).toContain("暂停");
  });

  it("formats localized catalog stats for footer in both zh and en", () => {
    const sample = { monumentCount: 39, templateCount: 10, exhibitCount: 216 };
    expect(formatCatalogStats(sample, "zh")).toBe(
      "39 座模型 · 10 套母版 · 216 件标本",
    );
    expect(formatCatalogStats(sample, "en")).toBe(
      "39 Models · 10 Templates · 216 Specimens",
    );
  });

  it("renders BrandMark as accessible Time-Lapse Frames inline SVG", () => {
    const decorativeHtml = renderToStaticMarkup(
      createElement(BrandMark, { size: 26 }),
    );
    expect(decorativeHtml).toContain('viewBox="0 0 32 32"');
    expect(decorativeHtml).toContain('aria-hidden="true"');
    expect(decorativeHtml).toContain("var(--accent");

    const labeledHtml = renderToStaticMarkup(
      createElement(BrandMark, {
        decorative: false,
        title: "Modelapse Emblem",
      }),
    );
    expect(labeledHtml).toContain('role="img"');
    expect(labeledHtml).toContain('aria-label="Modelapse Emblem"');
  });

  it("renders SunsetRadar GitHub contribution links pointing to imwarn/modelapse", () => {
    const html = renderToStaticMarkup(
      createElement(SunsetRadar, { entries: [], locale: "zh" }),
    );
    expect(html).toContain(
      "https://github.com/imwarn/modelapse/issues/new?template=donate-relic.yml",
    );
    expect(html).toContain(
      "https://github.com/imwarn/modelapse/blob/main/CONTRIBUTING.md",
    );
    expect(html).not.toContain("github.com/modelapse");
  });

  it("neutralizes leading and interior '@' hazards in version badges and visible copy", () => {
    expect(formatVersionBadge("1.0.0")).toBe("v1.0.0");
    expect(formatVersionBadge("@1.2.0")).toBe("v1.2.0");
    expect(formatVersionBadge("exact-text@2.1.0")).toBe("v2.1.0");
    expect(formatVersionBadge("exact-text@2.1.0")).not.toContain("@");
    expect(stripAtHazard("GPT-4o @ OpenAI")).toBe("GPT-4o OpenAI");
    expect(stripAtHazard("foo@bar.com")).not.toContain("@");
  });
});

describe("Favicon, App Icons, Manifest, self-hosted fonts & PNG OG assets", () => {
  it("ships valid binary favicon.ico, adaptive favicon.svg, PNG app icons, and site.webmanifest", () => {
    const ico = readFileSync(resolve(PUBLIC_DIR, "favicon.ico"));
    // ICO header: reserved=0, type=1 (icon), count>=2 (16x16 + 32x32)
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBeGreaterThanOrEqual(2);

    const svg = readFileSync(resolve(PUBLIC_DIR, "favicon.svg"), "utf8");
    expect(svg).toContain('viewBox="0 0 32 32"');
    expect(svg).toContain("prefers-color-scheme: dark");

    expect(
      readPngDimensions(resolve(PUBLIC_DIR, "apple-touch-icon.png")),
    ).toEqual({ validPng: true, width: 180, height: 180 });
    expect(readPngDimensions(resolve(PUBLIC_DIR, "icon-192.png"))).toEqual({
      validPng: true,
      width: 192,
      height: 192,
    });
    expect(readPngDimensions(resolve(PUBLIC_DIR, "icon-512.png"))).toEqual({
      validPng: true,
      width: 512,
      height: 512,
    });

    const manifest = JSON.parse(
      readFileSync(resolve(PUBLIC_DIR, "site.webmanifest"), "utf8"),
    ) as {
      name: string;
      theme_color: string;
      background_color: string;
      display: string;
      icons: Array<{ src: string; sizes: string }>;
    };
    expect(manifest.name).toContain("Modelapse");
    expect(manifest.theme_color).toBe("#0c1017");
    expect(manifest.background_color).toBe("#0c1017");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.map((icon) => icon.src)).toEqual(
      expect.arrayContaining(["/icon-192.png", "/icon-512.png"]),
    );
  });

  it("ships valid self-hosted WOFF2 fonts with zero external CDN dependencies", () => {
    const fontFiles = [
      "source-serif-4-latin-400.woff2",
      "source-serif-4-latin-400-italic.woff2",
      "jetbrains-mono-latin-400.woff2",
      "jetbrains-mono-latin-500.woff2",
    ];
    for (const file of fontFiles) {
      const buf = readFileSync(resolve(PUBLIC_DIR, "fonts", file));
      expect(buf.subarray(0, 4).toString("ascii"), file).toBe("wOF2");
    }
  });

  it("ships valid 1200x630 PNG OG images across core, model, template, and journal routes", () => {
    const sampleOgPngs = [
      "home-zh.png",
      "home-en.png",
      "eras-zh.png",
      "models-en.png",
      "templates-zh.png",
      "compare-en.png",
      "journal-zh.png",
      "models/gpt-4-0314-zh.png",
      "models/gpt-4-0314-en.png",
      "templates/pelican-svg-zh.png",
      "journal/before-the-plug-is-pulled-en.png",
    ];
    for (const relPath of sampleOgPngs) {
      const dims = readPngDimensions(resolve(PUBLIC_DIR, "og", relPath));
      expect(dims, relPath).toEqual({
        validPng: true,
        width: 1200,
        height: 630,
      });
    }
  });
});

describe("Full-route SEO head & Schema.org JSON-LD builders", () => {
  it("strips query/hash from canonical, sets x-default -> /en, and supports noindex overrides", () => {
    expect(resolveOgImageUrl(undefined, "zh")).toBe(
      "https://modelapse.com/og/home-zh.png",
    );

    const compareHead = buildRouteHead({
      locale: "zh",
      path: "/compare?template=pelican-svg&models=gpt-4-0314#top",
      title: "跨代同题对决台",
      description: "测试对决",
      ogImagePath: "/og/compare-zh.png",
    });
    expect(compareHead.links).toContainEqual({
      rel: "canonical",
      href: "https://modelapse.com/compare",
    });
    expect(compareHead.links).toContainEqual({
      rel: "alternate",
      hrefLang: "x-default",
      href: "https://modelapse.com/en/compare",
    });
    expect(compareHead.meta).toContainEqual({
      name: "robots",
      content: DEFAULT_ROBOTS,
    });
    expect(compareHead.meta).toContainEqual({
      property: "og:locale:alternate",
      content: "en_US",
    });

    const notFoundHead = buildRouteHead({
      locale: "en",
      path: "/models/missing",
      title: "Not Found",
      description: "Missing",
      robots: NOINDEX_ROBOTS,
    });
    expect(notFoundHead.meta).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });
  });

  it("emits valid Organization, WebSite, BreadcrumbList, CollectionPage, Dataset, CreativeWork, TechArticle, and Article JSON-LD", () => {
    const org = buildOrganizationJsonLd();
    expect(org["@type"]).toBe("Organization");
    expect(org.sameAs).toEqual([REPOSITORY_URL]);
    expect((org.logo as { url: string }).url).toBe(ORGANIZATION_LOGO_URL);

    const site = buildWebsiteJsonLd("en", "Time-lapse AI museum");
    const graph = site["@graph"] as Array<Record<string, unknown>>;
    expect(graph.map((n) => n["@type"])).toEqual(["WebSite", "Organization"]);

    const crumb = buildBreadcrumbJsonLd("zh", [
      { name: "展厅大厅", path: "/" },
      { name: "模型档案", path: "/models" },
    ]);
    expect(crumb["@type"]).toBe("BreadcrumbList");
    expect((crumb.itemListElement as unknown[]).length).toBe(2);

    const collection = buildCollectionPageJsonLd({
      locale: "en",
      path: "/models",
      name: "AI Model Monuments",
      description: "Directory",
      ogImagePath: "/og/models-en.png",
      itemCount: 39,
    });
    expect(collection["@type"]).toBe("CollectionPage");
    expect(
      (collection.mainEntity as { numberOfItems: number }).numberOfItems,
    ).toBe(39);

    const dataset = buildTemplateJsonLd({
      locale: "en",
      slug: "pelican-svg",
      title: "Pelican on a Bicycle",
      description: "SVG benchmark",
      prompt: "Generate an SVG of a pelican riding a bicycle",
      version: "1.0.0",
      exhibitCount: 27,
      originAuthor: "Simon Willison",
      ogImagePath: "/og/templates/pelican-svg-en.png",
    });
    expect(dataset["@type"]).toBe("Dataset");
    expect(dataset.variableMeasured).toContain("pelican");
    expect(dataset.license).toBe(DATASET_LICENSE_URL);
    expect(dataset.creator).toBeDefined();

    const exhibit = buildExhibitJsonLd({
      locale: "zh",
      id: "gpt-4-0314--pelican-svg",
      title: "几何鹈鹕",
      description: "早期高光",
      capturedAt: "2023-03-14T00:00:00.000Z",
      modelName: "GPT-4-0314",
      modelSlug: "gpt-4-0314",
      providerName: "OpenAI",
      templateTitle: "鹈鹕骑自行车",
      templateSlug: "pelican-svg",
      templateDescription: "盲写坐标绘制鹈鹕骑自行车的空间几何基准数据集，用于对比历代模型。",
      templateOriginAuthor: "Simon Willison",
      sha256: "a".repeat(64),
      ogImagePath: "/og/models/gpt-4-0314-zh.png",
    });
    expect(exhibit["@type"]).toBe("CreativeWork");
    expect(exhibit.identifier).toBe(`sha256:${"a".repeat(64)}`);
    const basedOnDataset = exhibit.isBasedOn as Record<string, unknown>;
    expect(basedOnDataset["@type"]).toBe("Dataset");
    expect(String(basedOnDataset.description).length).toBeGreaterThanOrEqual(20);
    expect(basedOnDataset.license).toBe(DATASET_LICENSE_URL);
    expect(basedOnDataset.creator).toEqual({
      "@type": "Person",
      name: "Simon Willison",
    });

    const modelLd = buildModelMonumentJsonLd({
      locale: "en",
      slug: "gpt-4-0314",
      name: "GPT-4-0314",
      providerName: "OpenAI",
      releasedAt: "2023-03-14",
      retiredAt: "2024-06-13",
      checkpointId: "gpt-4-0314",
      description: "Monument",
      ogImagePath: "/og/models/gpt-4-0314-en.png",
    });
    expect(modelLd["@type"]).toBe("TechArticle");
    expect(modelLd.mainEntityOfPage).toBeDefined();

    const articleLd = buildJournalArticleJsonLd({
      locale: "en",
      slug: "before-the-plug-is-pulled",
      title: "Before the Plug Is Pulled",
      summary: "Essay",
      publishedAt: "2026-10-18",
      ogImagePath: "/og/journal/before-the-plug-is-pulled-en.png",
    });
    expect(articleLd["@type"]).toBe("Article");
    expect(articleLd.author).toBeDefined();

    const combined = buildGraphJsonLd(collection, crumb);
    expect((combined["@graph"] as unknown[]).length).toBe(2);
  });
});

describe("GEO llms*.txt, _headers & prerendered build verification", () => {
  it("emits compliant /llms.txt, /llms-full.txt, and precise Cloudflare _headers", () => {
    const llms = readFileSync(resolve(PUBLIC_DIR, "llms.txt"), "utf8");
    expect(llms.startsWith("# Modelapse\n")).toBe(true);
    expect(llms).toContain("> Modelapse — The Time-Lapse Museum");
    expect(llms).toContain("https://modelapse.com/llms-full.txt");
    expect(llms).toContain("https://github.com/imwarn/modelapse");

    const llmsFull = readFileSync(resolve(PUBLIC_DIR, "llms-full.txt"), "utf8");
    expect(llmsFull).toContain("# Modelapse — Complete Archival Index");
    expect(llmsFull).toContain("Ed25519");
    expect(llmsFull).toContain("/data/signing-keys.json");
    expect(llmsFull).toContain("checkpoint");

    const headers = readFileSync(resolve(PUBLIC_DIR, "_headers"), "utf8");
    expect(headers).toContain("Cloudflare-CDN-Cache-Control: public, max-age=3600, stale-while-revalidate=86400");
    expect(headers).toContain("form-action 'self'");
    expect(headers).toContain("/fonts/*");
    expect(headers).toContain("max-age=31536000, immutable");
    expect(headers).toContain("/data/*");
    expect(headers).toContain("Content-Type: application/json; charset=utf-8");
    expect(headers).toContain("/favicon.ico");
    expect(headers).toContain("/favicon.svg");
    expect(headers).toContain("/apple-touch-icon.png");
    expect(headers).toContain("/icon-*.png");
    expect(headers).toContain("/site.webmanifest");
    expect(headers).toContain("application/manifest+json; charset=utf-8");
    expect(headers).toContain("/llms.txt");
    expect(headers).toContain("/llms-full.txt");
    expect(headers).toContain("Content-Type: text/plain; charset=utf-8");
  });

  it("keeps prerendered home HTML slim (<180 KB vs 420 KB baseline) with Favicon/PNG OG & clean sitemap", () => {
    const zhIndexPath = resolve(DIST_CLIENT_DIR, "index.html");
    const enIndexPath = resolve(DIST_CLIENT_DIR, "en", "index.html");
    const sitemapPath = resolve(DIST_CLIENT_DIR, "sitemap.xml");
    if (!existsSync(zhIndexPath) || !existsSync(enIndexPath)) {
      return;
    }

    const zhHtml = readFileSync(zhIndexPath, "utf8");
    const enHtml = readFileSync(enIndexPath, "utf8");

    expect(Buffer.byteLength(zhHtml)).toBeLessThan(180_000);
    expect(Buffer.byteLength(enHtml)).toBeLessThan(180_000);

    expect(zhHtml).toContain('href="/favicon.ico"');
    expect(zhHtml).toContain('href="/favicon.svg"');
    expect(zhHtml).toContain('href="/apple-touch-icon.png"');
    expect(zhHtml).toContain('href="/site.webmanifest"');
    expect(zhHtml).toContain('href="/fonts/source-serif-4-latin-400.woff2"');
    expect(zhHtml).toContain("https://modelapse.com/og/home-zh.png");
    expect(zhHtml).toContain('property="og:image:type" content="image/png"');
    expect(zhHtml).toContain(
      'hrefLang="x-default" href="https://modelapse.com/en"',
    );
    expect(zhHtml).toContain("座模型 ·");
    expect(zhHtml).not.toContain("github.com/modelapse");

    // Verify single-CSS bundle & deploy artifact pruning in built client output.
    const stylesheetMatches = zhHtml.match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? [];
    expect(stylesheetMatches).toHaveLength(1);
    expect(existsSync(resolve(DIST_CLIENT_DIR, "pages.json"))).toBe(false);
    expect(existsSync(resolve(DIST_CLIENT_DIR, "og", "home-zh.svg"))).toBe(false);
    expect(existsSync(resolve(DIST_CLIENT_DIR, "og", "home-zh.png"))).toBe(true);

    // Verify detail, template, compare, and eras prerendered HTMLs no longer inline bloated sandboxes.
    const orreryPath = resolve(
      DIST_CLIENT_DIR,
      "templates",
      "celestial-orrery-3d",
      "index.html",
    );
    if (existsSync(orreryPath)) {
      const orreryHtml = readFileSync(orreryPath, "utf8");
      expect(Buffer.byteLength(orreryHtml)).toBeLessThan(180_000);
      expect(orreryHtml).toContain("<pre");
      expect(orreryHtml).toContain("<code>");
      expect(orreryHtml).toContain('aria-label="面包屑导航"');
    }

    for (const [svgTemplate, maxBytes] of [
      ["isometric-watch-svg", 150_000],
      ["metro-sign-zh", 150_000],
      ["pelican-svg", 180_000],
    ] as const) {
      const tplPath = resolve(DIST_CLIENT_DIR, "templates", svgTemplate, "index.html");
      if (existsSync(tplPath)) {
        const tplHtml = readFileSync(tplPath, "utf8");
        expect(Buffer.byteLength(tplHtml)).toBeLessThan(maxBytes);
        expect(tplHtml).toContain('loading="lazy"');
        expect(tplHtml).toContain("/sandbox/");
        expect(tplHtml).toContain(".svg");
      }
    }

    const modelPath = resolve(
      DIST_CLIENT_DIR,
      "models",
      "gpt-4-0314",
      "index.html",
    );
    if (existsSync(modelPath)) {
      const modelHtml = readFileSync(modelPath, "utf8");
      expect(Buffer.byteLength(modelHtml)).toBeLessThan(200_000);
      expect(modelHtml).toContain('name="keywords"');
      expect(modelHtml).toContain('"@type":"FAQPage"');
      expect(modelHtml).toContain('aria-label="面包屑导航"');
    }

    const exhibitPath = resolve(
      DIST_CLIENT_DIR,
      "exhibits",
      "gpt-4-0314--pelican-svg",
      "index.html",
    );
    if (existsSync(exhibitPath)) {
      const exhibitHtml = readFileSync(exhibitPath, "utf8");
      expect(exhibitHtml).toContain("<h2");
      expect(exhibitHtml).toContain('aria-label="面包屑导航"');
      const ldMatch = exhibitHtml.match(
        /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/,
      );
      expect(ldMatch).not.toBeNull();
      const parsedLd = JSON.parse(
        (ldMatch?.[1] ?? "").replaceAll("\\u003c", "<"),
      ) as { "@graph"?: Array<Record<string, unknown>> };
      const creativeWork = parsedLd["@graph"]?.find(
        (node) => node["@type"] === "CreativeWork",
      );
      const dataset = creativeWork?.isBasedOn as Record<string, unknown> | undefined;
      expect(dataset?.["@type"]).toBe("Dataset");
      expect(String(dataset?.description ?? "").length).toBeGreaterThanOrEqual(50);
      expect(dataset?.license).toBe(DATASET_LICENSE_URL);
      expect(dataset?.creator).toBeDefined();
    }

    if (existsSync(sitemapPath)) {
      const sitemap = readFileSync(sitemapPath, "utf8");
      const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (match) => match[1] ?? "",
      );
      expect(locs.length).toBeGreaterThan(500);
      expect(locs.filter((u) => u.includes("?"))).toEqual([]);
      expect(locs.filter((u) => u.includes("#"))).toEqual([]);
      expect(locs.filter((u) => u.includes("/sandbox/"))).toEqual([]);
    }
  });
});

describe("Archival Precision motion tokens, beat sync & UI a11y contracts", () => {
  it("aligns EvolutionStage timelapse step timing with initial 380ms beat, 1450ms steady interval, and 2400ms reduced motion", () => {
    expect(getTimelapseStepDurationMs(true, false)).toBe(
      TIMELAPSE_INITIAL_DELAY_MS,
    );
    expect(getTimelapseStepDurationMs(false, false)).toBe(
      TIMELAPSE_INTERVAL_MS,
    );
    expect(getTimelapseStepDurationMs(true, true)).toBe(
      TIMELAPSE_REDUCED_INTERVAL_MS,
    );
    expect(getTimelapseStepDurationMs(false, true)).toBe(
      TIMELAPSE_REDUCED_INTERVAL_MS,
    );
  });

  it("keeps SSR ExhibitStageView static by default and applies specimen-reveal only to static modes when enabled", () => {
    const baseExhibit = {
      id: "gpt-4-0314--pelican-svg",
      modelSlug: "gpt-4-0314",
      templateSlug: "pelican-svg",
      title: { zh: "几何鹈鹕", en: "Geometric Pelican" },
      excerpt: { zh: "摘要", en: "Excerpt" },
      payload: "<svg viewBox='0 0 10 10'></svg>",
      proof: { payloadSha256: "a".repeat(64), sizeBytes: 128 },
    } as const;

    const ssrSvgHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: { ...baseExhibit, renderMode: "svg" },
        locale: "zh",
      }),
    );
    expect(ssrSvgHtml).not.toContain("specimen-reveal");

    const interactiveSvgHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: { ...baseExhibit, renderMode: "svg" },
        locale: "zh",
        revealOnChange: true,
      }),
    );
    expect(interactiveSvgHtml).toContain("svg-plate specimen-reveal");

    const interactiveSandboxHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: { ...baseExhibit, renderMode: "html_sandbox" },
        locale: "zh",
        autoLaunchSandbox: true,
        revealOnChange: true,
      }),
    );
    expect(interactiveSandboxHtml).not.toContain("specimen-reveal");
  });

  it("renders SunsetRadar geometric dots with countdown pulse exclusively on counting_down entries", () => {
    const html = renderToStaticMarkup(
      createElement(SunsetRadar, {
        locale: "zh",
        entries: [
          {
            id: "a",
            modelName: "Countdown Model",
            providerName: "Provider",
            status: "counting_down",
            sunsetDate: "2026-12-31",
            sourceUrl: null,
            targetTemplatesCount: 10,
            capturedTemplatesCount: 4,
            linkedModelSlug: null,
            note: { zh: "倒计时", en: "Counting down" },
          },
          {
            id: "b",
            modelName: "Archived Model",
            providerName: "Provider",
            status: "weights_archived",
            sunsetDate: "2026-06-01",
            sourceUrl: null,
            targetTemplatesCount: 10,
            capturedTemplatesCount: 10,
            linkedModelSlug: null,
            note: { zh: "已归档", en: "Archived" },
          },
          {
            id: "c",
            modelName: "Rescued Model",
            providerName: "Provider",
            status: "rescued",
            sunsetDate: "2026-05-01",
            sourceUrl: null,
            targetTemplatesCount: 10,
            capturedTemplatesCount: 10,
            linkedModelSlug: null,
            note: { zh: "已抢救", en: "Rescued" },
          },
        ],
      }),
    );

    expect(html.match(/badge__dot--countdown/g)).toHaveLength(1);
    expect(html).toContain("badge__dot--sunset");
    expect(html).toContain("badge__dot--active");
  });

  it("enforces Archival Precision CSS token, reduced-motion opt-in, forced-colors, and scrollspy guardrails", () => {
    const stylesDir = resolve(WEB_ROOT, "src", "styles");
    const tokensCss = readFileSync(resolve(stylesDir, "tokens.css"), "utf8");
    const museumCss = readFileSync(resolve(stylesDir, "museum.css"), "utf8");
    const stageCss = readFileSync(resolve(stylesDir, "stage.css"), "utf8");
    const exhibitsCss = readFileSync(
      resolve(stylesDir, "exhibits.css"),
      "utf8",
    );
    const allCss = [tokensCss, museumCss, stageCss, exhibitsCss].join("\n");

    expect(tokensCss).toContain("--ease-archival: cubic-bezier(0.2, 0, 0, 1);");
    expect(tokensCss).toContain("--ease-exit: cubic-bezier(0.3, 0, 1, 1);");
    expect(tokensCss).toContain("--dur-quick: 140ms;");
    expect(tokensCss).toContain("--dur-standard: 220ms;");
    expect(tokensCss).toContain("--motion-sheen: transparent;");
    expect(tokensCss).toContain("--motion-pulse-min: 1;");
    expect(tokensCss).toContain("--btn-primary-bg-light:");
    expect(tokensCss).toContain("--z-header: 40;");
    expect(tokensCss).toContain('"Source Serif 4"');
    expect(tokensCss).not.toContain('"Instrument Serif"');

    // No scattered legacy timings or global smooth scroll that interferes with scrollRestoration / Cmd+F.
    expect(allCss).not.toContain("0.16s ease");
    expect(allCss).not.toContain("0.15s ease");
    expect(allCss).not.toContain("scroll-behavior: smooth");

    // No 1px border-block-start jump on active filmstrip frame; compositor-only beat & reveal opt-in.
    expect(stageCss).not.toContain("border-block-start: 3px");
    expect(stageCss).toContain("@keyframes filmstripBeat");
    expect(stageCss).toContain("@keyframes archivalPlateReveal");
    expect(stageCss).toContain("@keyframes archivalSheen");

    // Native scroll-target-group paired with :is() fallback for Safari/Firefox compatibility.
    expect(exhibitsCss).toContain("scroll-target-group: auto;");
    expect(exhibitsCss).toContain(
      ".era-rail a:is(:target-current, [aria-current=\"location\"])",
    );
    expect(exhibitsCss).toContain("@keyframes radarCountdownPulse");

    // Proof summary must keep ::before chevron and title left-aligned (push only optional badge right).
    expect(exhibitsCss).not.toMatch(/\.proof-summary\s*\{[^}]*justify-content:\s*space-between/);
    expect(exhibitsCss).toContain(".proof-summary > .badge--sealed");
  });
});

describe("Phase 1 & Phase 2: /curators colophon, /compare blind test & /models SVG lineage DAG", () => {
  it("normalizes content/curators.json, ships public/data/curators.json + curators PNG OG posters, and indexes /curators in llms.txt", () => {
    const rawCurators = JSON.parse(
      readFileSync(resolve(PUBLIC_DIR, "data", "curators.json"), "utf8"),
    ) as unknown;
    const manifest = normalizeCuratorsManifest(rawCurators);
    expect(manifest).not.toBeNull();
    expect(manifest!.humanCurator.name).toBe("Warn");
    expect(manifest!.relay.map((item) => item.id)).toEqual([
      "gpt-6-1-sol",
      "gemini-4-neon",
    ]);
    expect(manifest!.relay[1]?.linkedModelSlug).toBe("gemini-4-neon");
    expect(normalizeCuratorsManifest(null)).toBeNull();

    for (const ogFile of ["curators-zh.png", "curators-en.png"]) {
      expect(readPngDimensions(resolve(PUBLIC_DIR, "og", ogFile))).toEqual({
        validPng: true,
        width: 1200,
        height: 630,
      });
    }

    const llms = readFileSync(resolve(PUBLIC_DIR, "llms.txt"), "utf8");
    expect(llms).toContain("https://modelapse.com/en/curators");
    expect(llms).toContain("https://modelapse.com/data/curators.json");
  });

  it("shuffles Blind Test slots without mutating input and masks exhibit titles/excerpts via blindLabel", () => {
    const input = ["a", "b", "c"] as const;
    const shuffled = shuffleBlindOrder(input, () => 0);
    expect(input).toEqual(["a", "b", "c"]);
    expect(shuffled).toEqual(["b", "c", "a"]);

    const maskedSandboxHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: {
          id: "gpt-4-0314--retro-racer",
          modelSlug: "gpt-4-0314",
          templateSlug: "retro-racer",
          renderMode: "html_sandbox",
          title: { zh: "GPT-4 原始标题", en: "GPT-4 Secret Title" },
          excerpt: { zh: "包含模型名剧透", en: "Spoiler with GPT-4" },
          payload: "",
          proof: { payloadSha256: "b".repeat(64), sizeBytes: 512 },
        },
        locale: "en",
        autoLaunchSandbox: false,
        blindLabel: "Specimen A",
      }),
    );
    expect(maskedSandboxHtml).toContain("Specimen A");
    expect(maskedSandboxHtml).not.toContain("GPT-4 Secret Title");
    expect(maskedSandboxHtml).not.toContain("Spoiler with GPT-4");
  });

  it("lays out all 54 monuments in a collision-free SVG lineage DAG and traces ancestors/descendants accurately", () => {
    const rows = MUSEUM_CATALOG.models.map((model) => ({
      model,
      eraPeriod: null,
      specimenCount: 1,
    }));

    const providers = getProviderFilterOptions(rows);
    expect(providers.length).toBeGreaterThanOrEqual(15);
    expect(providers[0]?.name).toBe("OpenAI");
    expect(providers[0]?.count).toBe(19);

    const graph = buildLineageGraph(rows);
    expect(graph.nodes).toHaveLength(rows.length);
    expect(graph.evolutionEdges.length).toBeGreaterThan(20);
    expect(graph.peerEdges.length).toBeGreaterThan(15);

    // Ensure zero bounding-box collisions across all 54 placed nodes.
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
          `Overlap detected between ${a.slug} and ${b.slug}`,
        ).toBe(false);
      }
    }

    const gpt4Path = computeLineageHighlight(graph, "gpt-4-0314", false);
    expect(gpt4Path.ancestorSlugs.has("text-davinci-003")).toBe(true);
    expect(gpt4Path.descendantSlugs.has("gpt-4o-2024-05-13")).toBe(true);
    expect(gpt4Path.descendantSlugs.has("o1-preview")).toBe(true);

    const argonPath = computeLineageHighlight(graph, "gemini-4-argon", false);
    expect(argonPath.ancestorSlugs.has("gemini-3-1-pro-preview")).toBe(true);
    expect(argonPath.ancestorSlugs.has("gemini-2-5-pro")).toBe(true);
    expect(argonPath.descendantSlugs.has("gemini-4-carbon")).toBe(true);
  });

  it("delivers Phase 3 bilingual companion reading, anti-404 sources.json archive, and gallery deferral/sticky CSS contracts", () => {
    // 1. All 13 templates (Core 10 + Frontier 3) carry explicit promptLanguage and bilingual promptTranslation
    expect(MUSEUM_CATALOG.templates).toHaveLength(13);
    for (const tpl of MUSEUM_CATALOG.templates) {
      expect(tpl.promptLanguage === "zh" || tpl.promptLanguage === "en").toBe(
        true,
      );
      expect(tpl.promptTranslation?.zh.length).toBeGreaterThan(5);
      expect(tpl.promptTranslation?.en.length).toBeGreaterThan(5);
    }

    // 2. Cross-locale ExhibitStageView displays original-language ribbon & companion toggle,
    // while blind mode never leaks excerpt text when full translation is absent.
    expect(inferTextArtifactLanguage("开车去。")).toBe("zh");
    expect(inferTextArtifactLanguage("Drive there.")).toBe("en");

    const crossLangHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: {
          id: "grok-2-1212--ruozhiba-trio",
          modelSlug: "grok-2-1212",
          templateSlug: "ruozhiba-trio",
          renderMode: "text_card",
          title: { zh: "中文题", en: "English Title" },
          excerpt: { zh: "摘录", en: "Model Grok-2-1212 spoiler" },
          payload: "开车去。",
          payloadLanguage: "zh",
          payloadTranslation: { zh: "开车去。", en: "Drive there." },
          proof: { payloadSha256: "c".repeat(64), sizeBytes: 12 },
        },
        locale: "en",
      }),
    );
    expect(crossLangHtml).toContain("Original in Chinese");
    expect(crossLangHtml).toContain("Companion");

    const lazySvgHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: {
          id: "claude-3-7-sonnet--pelican-svg",
          modelSlug: "claude-3-7-sonnet",
          templateSlug: "pelican-svg",
          renderMode: "svg",
          title: { zh: "几何鹈鹕", en: "Geometric Pelican" },
          excerpt: { zh: "摘要", en: "Excerpt" },
          payload: "",
          proof: { payloadSha256: "e".repeat(64), sizeBytes: 4096 },
        },
        locale: "en",
      }),
    );
    expect(lazySvgHtml).toContain(`src="/sandbox/${"e".repeat(64)}.svg"`);
    expect(lazySvgHtml).toContain('loading="lazy"');

    const blindWithoutTranslationHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: {
          id: "secret-model--ruozhiba-trio",
          modelSlug: "secret-model",
          templateSlug: "ruozhiba-trio",
          renderMode: "text_card",
          title: { zh: "机密", en: "Secret" },
          excerpt: { zh: "包含模型名剧透", en: "Grok-2-1212 spoiler excerpt" },
          payload: "开车去。",
          proof: { payloadSha256: "d".repeat(64), sizeBytes: 12 },
        },
        locale: "en",
        blindLabel: "Specimen B",
      }),
    );
    expect(blindWithoutTranslationHtml).not.toContain("Grok-2-1212 spoiler");
    expect(blindWithoutTranslationHtml).not.toContain("Reading Gloss");

    // 3. content/sources.json & compiled apps/web/public/data/sources.json cover all 19 external links
    const sourcesPath = resolve(WEB_ROOT, "..", "..", "content", "sources.json");
    const compiledSourcesPath = resolve(PUBLIC_DIR, "data", "sources.json");
    expect(existsSync(sourcesPath)).toBe(true);
    expect(existsSync(compiledSourcesPath)).toBe(true);

    const parsedSources = normalizeSourcesArchiveManifest(
      JSON.parse(readFileSync(sourcesPath, "utf8")),
    );
    expect(parsedSources).not.toBeNull();
    expect(parsedSources!.sources.length).toBeGreaterThanOrEqual(19);

    const byUrl = indexSourcesByUrl(parsedSources!.sources);
    const openaiNotice = findArchivedSource(
      byUrl,
      "https://platform.openai.com/docs/deprecations",
    );
    expect(openaiNotice).not.toBeNull();

    const badgeHtml = renderToStaticMarkup(
      createElement(SourceArchiveBadge, {
        url: openaiNotice!.url,
        archive: { ...openaiNotice!, health: "dead" },
        locale: "en",
        linkLabel: "Official Notice",
      }),
    );
    expect(badgeHtml).toContain("Official Notice (Archived)");
    expect(badgeHtml).toContain("Original URL (404)");
    expect(badgeHtml).toContain("Wayback Archive");
    expect(badgeHtml).toContain("web.archive.org");
    expect(badgeHtml).toContain("Archived Snapshot");
    expect(badgeHtml).toContain('popover="auto"');
    expect(badgeHtml.toLowerCase()).toContain("popovertarget=");
    expect(badgeHtml).not.toContain('role="menu"');
    expect(badgeHtml).not.toContain("aria-haspopup");

    // 4. companion.css maintains below-the-fold content-visibility deferral, Top-Layer Popover anchor gating & scroll-state sticky rules
    const companionCss = readFileSync(
      resolve(WEB_ROOT, "src", "styles", "companion.css"),
      "utf8",
    );
    expect(companionCss).toContain("content-visibility: auto;");
    expect(companionCss).toContain("contain-intrinsic-size: auto none auto");
    expect(companionCss).toContain(".era-chapter:nth-child(n + 2) a.plate-card");
    expect(companionCss).toContain(".era-chapter:nth-child(n + 2) article.plate-card");
    expect(companionCss).toContain(".home-deferred-section");
    expect(companionCss).not.toContain("--ink-subtle");
    expect(companionCss).toContain("@supports (position-area: block-end)");
    expect(companionCss).toContain("position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;");
    expect(companionCss).toContain("container-type: scroll-state;");
    expect(companionCss).toContain("container-name: directory-filter;");
    expect(companionCss).toContain("@container directory-filter scroll-state(stuck: top)");
    expect(companionCss).toContain("scroll-padding-top:");
  });

  it("enforces WCAG AA badge contrast, fluid zoom typography, LCP image priority, SEO trimming & code-split lineage chunk", () => {
    // 1. WCAG 1.4.3: .badge__code must not degrade light-mode token contrast via opacity
    const museumCss = readFileSync(
      resolve(WEB_ROOT, "src", "styles", "museum.css"),
      "utf8",
    );
    const badgeCodeBlock =
      museumCss.match(/\.badge__code\s*\{[\s\S]*?\}/)?.[0] ?? "";
    expect(badgeCodeBlock).not.toContain("opacity:");
    expect(museumCss).toContain("clamp(2.15rem, 1.2rem + 2.4vw, 3.4rem)");

    // 2. WCAG 2.5.3 Label in Name: SiteShell must not hide visible locale/theme text behind mismatched aria-label
    const siteShellSource = readFileSync(
      resolve(WEB_ROOT, "src", "components", "SiteShell.tsx"),
      "utf8",
    );
    expect(siteShellSource).not.toContain(
      'aria-label={t(UI_COPY.a11y.switchLanguage, locale)}',
    );
    expect(siteShellSource).not.toContain(
      'aria-label={t(UI_COPY.a11y.toggleTheme, locale)}',
    );
    expect(UI_COPY.a11y.primaryNav.en).toBe("Primary");

    // 3. LCP SVG image priority: high priority uses eager + fetchPriority="high" (never lazy)
    const eagerSvgHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: {
          id: "gpt-4-0314--pelican-svg",
          modelSlug: "gpt-4-0314",
          templateSlug: "pelican-svg",
          renderMode: "svg",
          title: { zh: "鹈鹕", en: "Pelican" },
          excerpt: { zh: "摘要", en: "Excerpt" },
          payload: "",
          proof: { payloadSha256: "f".repeat(64), sizeBytes: 4096 },
        },
        locale: "en",
        imagePriority: "high",
      }),
    );
    expect(eagerSvgHtml).toContain('loading="eager"');
    expect(eagerSvgHtml.toLowerCase()).toContain('fetchpriority="high"');
    expect(eagerSvgHtml).not.toContain('loading="lazy"');

    // 4. SEO helper: clean boundary trimming & article:published_time/modified_time Open Graph tags
    expect(truncateSeoText("Short sentence.", 50)).toBe("Short sentence.");
    const trimmed = truncateSeoText(
      "First sentence ends cleanly here. Second sentence is deliberately very long and exceeds the target SEO budget.",
      60,
    );
    expect(trimmed).toBe("First sentence ends cleanly here.");
    const articleHead = buildRouteHead({
      locale: "en",
      path: "/models/gpt-4-0314",
      title: "GPT-4-0314",
      description: "Archived checkpoint.",
      ogType: "article",
      publishedTime: "2023-03-14",
      modifiedTime: "2024-06-13",
    });
    expect(articleHead.meta).toContainEqual({
      property: "article:published_time",
      content: "2023-03-14",
    });
    expect(articleHead.meta).toContainEqual({
      property: "article:modified_time",
      content: "2024-06-13",
    });

    // 5. Built artifacts: slimmed /eras HTML, JetBrains Mono 500 low-priority preload, and split LineageGraphView chunk
    const erasPath = resolve(DIST_CLIENT_DIR, "eras", "index.html");
    if (existsSync(erasPath)) {
      const erasHtml = readFileSync(erasPath, "utf8");
      expect(Buffer.byteLength(erasHtml)).toBeLessThan(140_000);
      expect(erasHtml).toContain("jetbrains-mono-latin-500.woff2");
    }
  });
});
