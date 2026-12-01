/**
 * [INPUT]: 依赖 vitest，依赖 ../src/lib/request-guard、../src/lib/sandbox、../src/lib/security-headers、../src/lib/i18n、../src/lib/museum-data、../src/lib/museum-types、../src/lib/seo、../src/lib/template-shard-client、../src/pages/robots[.]txt 与 ../src/server
 * [OUTPUT]: 提供扫描拦截 403、HTTPS 308 重定向、/sandbox/:sha256 零外联 CSP 与不可变缓存、主题注入、OG/Twitter/JSON-LD、robots.txt 规范 Sitemap、对决台预设、分片缓存与抢救雷达解析的单元测试套件
 * [POS]: apps/web/test 的边缘安全与前端核心回归测试集
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { describe, expect, it } from "vitest";
import {
  MUSEUM_EXHIBITS_BY_ID,
  MUSEUM_EXHIBITS_BY_TEMPLATE,
} from "../src/generated/museum-snapshot";
import {
  formatLifespanStamp,
  formatVersionBadge,
  localizePath,
  resolveLocale,
  switchLocalePathname,
} from "../src/lib/i18n";
import { getDefaultCompareSelection } from "../src/lib/museum-data";
import {
  COMPARE_PRESETS,
  filterAvailableComparePresets,
  normalizeSunsetWatchEntries,
  selectCompareExhibits,
} from "../src/lib/museum-types";
import {
  getHttpsRedirectUrl,
  getScanBlockResponse,
} from "../src/lib/request-guard";
import { handleSandboxRequest } from "../src/lib/sandbox";
import {
  PUBLIC_CACHE_CONTROL,
  PUBLIC_EDGE_CACHE_CONTROL,
  SANDBOX_CSP,
  SANDBOX_IMMUTABLE_CACHE_CONTROL,
} from "../src/lib/security-headers";
import {
  buildJournalArticleJsonLd,
  buildModelMonumentJsonLd,
  buildRouteHead,
  buildSeoHead,
  buildWebsiteJsonLd,
  serializeJsonLd,
} from "../src/lib/seo";
import { fetchTemplateExhibits } from "../src/lib/template-shard-client";
import { buildRobotsTxt } from "../src/pages/robots[.]txt";
import { handleEdgeRequest } from "../src/server";

describe("request-guard", () => {
  it("blocks sensitive scanner paths with 403", () => {
    const probes = [
      "https://modelapse.com/.env",
      "https://modelapse.com/.env.production",
      "https://modelapse.com/.git/config",
      "https://modelapse.com/docker-compose.yml",
      "https://modelapse.com/admin/config",
      "https://modelapse.com/en/admin/config",
      "https://modelapse.com/%2eenv",
    ];

    for (const url of probes) {
      const response = getScanBlockResponse(new Request(url));
      expect(response, `Expected 403 for ${url}`).not.toBeNull();
      expect(response?.status).toBe(403);
      expect(response?.headers.get("Cache-Control")).toBe("no-store");
      expect(response?.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    }
  });

  it("allows normal museum routes through", () => {
    expect(
      getScanBlockResponse(new Request("https://modelapse.com/models/gpt-4")),
    ).toBeNull();
    expect(
      getScanBlockResponse(new Request("https://modelapse.com/en/compare")),
    ).toBeNull();
  });

  it("redirects public HTTP requests to HTTPS with 308 while keeping localhost untouched", async () => {
    expect(
      getHttpsRedirectUrl(new Request("http://modelapse.com/eras?x=1")),
    ).toBe("https://modelapse.com/eras?x=1");
    expect(
      getHttpsRedirectUrl(new Request("http://localhost:3001/eras")),
    ).toBeNull();
    expect(
      getHttpsRedirectUrl(new Request("http://127.0.0.1:3001/eras")),
    ).toBeNull();

    const edgeRes = await handleEdgeRequest(
      new Request("http://modelapse.com/models"),
      undefined,
      async () => new Response("unexpected"),
    );
    expect(edgeRes.status).toBe(308);
    expect(edgeRes.headers.get("Location")).toBe("https://modelapse.com/models");
  });
});

describe("zero-network /sandbox/:sha256 endpoint", () => {
  const htmlExhibit = Object.values(MUSEUM_EXHIBITS_BY_ID).find((item) =>
    item.proof.mimeType.includes("text/html"),
  );
  const svgExhibit = Object.values(MUSEUM_EXHIBITS_BY_ID).find((item) =>
    item.proof.mimeType.includes("image/svg+xml"),
  );

  it("serves HTML specimen with strict zero-network CSP, immutable cache, and theme injection", async () => {
    expect(htmlExhibit).toBeDefined();
    const sha = htmlExhibit!.proof.payloadSha256;

    const response = await handleSandboxRequest(
      new Request(`https://modelapse.com/sandbox/${sha}?theme=dark`),
    );

    expect(response).not.toBeNull();
    expect(response?.status).toBe(200);
    expect(response?.headers.get("Content-Security-Policy")).toBe(SANDBOX_CSP);
    expect(response?.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response?.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(response?.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response?.headers.get("Cache-Control")).toBe(
      SANDBOX_IMMUTABLE_CACHE_CONTROL,
    );
    expect(response?.headers.get("Cloudflare-CDN-Cache-Control")).toBe(
      SANDBOX_IMMUTABLE_CACHE_CONTROL,
    );

    const body = await response!.text();
    expect(body).toContain('<meta name="color-scheme" content="dark" />');
    expect(body).toContain(":root{color-scheme:dark;}");
  });

  it("serves SVG specimen without HTML head injection", async () => {
    expect(svgExhibit).toBeDefined();
    const sha = svgExhibit!.proof.payloadSha256;

    const response = await handleSandboxRequest(
      new Request(`https://modelapse.com/sandbox/${sha}?theme=light`),
    );

    expect(response?.status).toBe(200);
    expect(response?.headers.get("Content-Type")).toContain("image/svg+xml");
    const body = await response!.text();
    expect(body).not.toContain('<meta name="color-scheme"');
    expect(body).toContain("<svg");
  });

  it("prefers optional R2 EXHIBIT_VAULT binding when present", async () => {
    expect(htmlExhibit).toBeDefined();
    const sha = htmlExhibit!.proof.payloadSha256;

    const response = await handleSandboxRequest(
      new Request(`https://modelapse.com/sandbox/${sha}?theme=light`),
      {
        EXHIBIT_VAULT: {
          async get(key: string) {
            if (key === htmlExhibit!.proof.vaultObjectKey) {
              return {
                async text() {
                  return "<!doctype html><html><head></head><body>r2-copy</body></html>";
                },
              };
            }
            return null;
          },
        },
      },
    );

    const body = await response!.text();
    expect(body).toContain("r2-copy");
    expect(body).toContain('<meta name="color-scheme" content="light" />');
  });

  it("rejects malformed digests, unknown digests, and non-GET methods", async () => {
    const badDigest = await handleSandboxRequest(
      new Request("https://modelapse.com/sandbox/not-a-sha256"),
    );
    expect(badDigest?.status).toBe(400);

    const missing = await handleSandboxRequest(
      new Request(`https://modelapse.com/sandbox/${"f".repeat(64)}`),
    );
    expect(missing?.status).toBe(404);

    const postBlocked = await handleSandboxRequest(
      new Request(`https://modelapse.com/sandbox/${"a".repeat(64)}`, {
        method: "POST",
      }),
    );
    expect(postBlocked?.status).toBe(405);
  });
});

describe("edge public security & cache headers", () => {
  it("applies public security headers and edge cache policy to SSR responses", async () => {
    const response = await handleEdgeRequest(
      new Request("https://modelapse.com/"),
      undefined,
      async () =>
        new Response("<html>ok</html>", {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(response.headers.get("Permissions-Policy")).toBe(
      "camera=(), geolocation=(), microphone=()",
    );
    expect(response.headers.get("Cache-Control")).toBe(PUBLIC_CACHE_CONTROL);
    expect(response.headers.get("Cloudflare-CDN-Cache-Control")).toBe(
      PUBLIC_EDGE_CACHE_CONTROL,
    );
  });
});

describe("bilingual utilities & compare defaults", () => {
  it("resolves locales and switches paths cleanly between zh root and /en prefix", () => {
    expect(resolveLocale(undefined)).toBe("zh");
    expect(resolveLocale("en")).toBe("en");
    expect(localizePath("/", "zh")).toBe("/");
    expect(localizePath("/", "en")).toBe("/en");
    expect(localizePath("/models/gpt-4-0314", "en")).toBe(
      "/en/models/gpt-4-0314",
    );
    expect(switchLocalePathname("/models/gpt-4-0314", "en")).toBe(
      "/en/models/gpt-4-0314",
    );
    expect(switchLocalePathname("/en/models/gpt-4-0314", "zh")).toBe(
      "/models/gpt-4-0314",
    );
    expect(switchLocalePathname("/en", "zh")).toBe("/");
  });

  it("formats lifespan stamps and standalone version badges without @ symbols", () => {
    expect(formatLifespanStamp("2023-03-14", "2024-06-13", "zh")).toBe(
      "2023.03.14 — 2024.06.13 · 457d",
    );
    expect(formatLifespanStamp("2025-05-28", null, "en")).toContain("Active");
    expect(formatVersionBadge("1.0.0")).toBe("v1.0.0");
    expect(formatVersionBadge("1.0.0")).not.toContain("@");
  });

  it("auto-selects earliest and latest models on compare route without deadlocks", () => {
    const selection = getDefaultCompareSelection();
    expect(selection.template).not.toBeNull();
    expect(selection.selectedExhibits.length).toBeGreaterThanOrEqual(2);
  });
});

describe("SEO Open Graph, Twitter Card & Schema.org JSON-LD", () => {
  it("emits og:image 1200x630, twitter:card summary_large_image, and WebSite JSON-LD", () => {
    const head = buildSeoHead({
      locale: "zh",
      path: "/",
      title: "Modelapse — AI 烟花模型博物馆",
      description: "测试摘要",
      ogImagePath: "/og/home-zh.svg",
      jsonLd: buildWebsiteJsonLd("zh", "测试摘要"),
    });

    expect(buildRouteHead).toBe(buildSeoHead);
    expect(head.meta).toContainEqual({
      property: "og:image",
      content: "https://modelapse.com/og/home-zh.svg",
    });
    expect(head.meta).toContainEqual({
      property: "og:image:width",
      content: "1200",
    });
    expect(head.meta).toContainEqual({
      property: "og:image:height",
      content: "630",
    });
    expect(head.meta).toContainEqual({
      name: "twitter:card",
      content: "summary_large_image",
    });
    expect(head.meta).toContainEqual({
      name: "twitter:image",
      content: "https://modelapse.com/og/home-zh.svg",
    });
    expect(head.scripts).toHaveLength(1);
    expect(head.scripts?.[0]?.type).toBe("application/ld+json");
    expect(head.scripts?.[0]?.children).toContain('"@type":"WebSite"');
  });

  it("builds TechArticle and Article JSON-LD and escapes closing script tags safely", () => {
    const modelLd = buildModelMonumentJsonLd({
      locale: "en",
      slug: "gpt-4-0314",
      name: "GPT-4-0314",
      providerName: "OpenAI",
      releasedAt: "2023-03-14",
      description: "Epitaph </script>",
      ogImagePath: "/og/models/gpt-4-0314-en.svg",
    });
    const serialized = serializeJsonLd(modelLd);
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");

    const articleLd = buildJournalArticleJsonLd({
      locale: "zh",
      slug: "before-the-plug-is-pulled",
      title: "在拔掉电源之前",
      summary: "悼词摘要",
      publishedAt: "2026-10-18",
      ogImagePath: "/og/journal/before-the-plug-is-pulled-zh.svg",
    });
    const articleHead = buildRouteHead({
      locale: "zh",
      path: "/journal/before-the-plug-is-pulled",
      title: "在拔掉电源之前",
      description: "悼词摘要",
      ogType: "article",
      ogImagePath: "/og/journal/before-the-plug-is-pulled-zh.svg",
      jsonLd: articleLd,
    });
    expect(articleHead.scripts?.[0]?.children).toContain('"@type":"Article"');
    expect(articleHead.meta).toContainEqual({
      property: "og:image",
      content:
        "https://modelapse.com/og/journal/before-the-plug-is-pulled-zh.svg",
    });
  });
});

describe("compare presets, shard client & sunset radar normalization", () => {
  it("filters compare presets against available template models and handles test stubs gracefully", () => {
    const fullIndex: Record<string, readonly string[]> = {};
    for (const [slug, exhibits] of Object.entries(
      MUSEUM_EXHIBITS_BY_TEMPLATE,
    )) {
      fullIndex[slug] = exhibits.map((item) => item.modelSlug);
    }

    const available = filterAvailableComparePresets(COMPARE_PRESETS, fullIndex);
    expect(available).toHaveLength(4);

    const stubAvailable = filterAvailableComparePresets(COMPARE_PRESETS, {
      "pelican-svg": ["gpt-4-0314"],
    });
    expect(stubAvailable).toHaveLength(0);
  });

  it("fetches and caches /data/templates/:slug.json on demand without duplicate network calls", async () => {
    const sampleExhibits = MUSEUM_EXHIBITS_BY_TEMPLATE["pelican-svg"] ?? [];
    expect(sampleExhibits.length).toBeGreaterThan(0);

    let fetchCount = 0;
    const fakeFetch: typeof fetch = async (input) => {
      fetchCount += 1;
      expect(String(input)).toBe("/data/templates/test-shard-cache.json");
      return new Response(JSON.stringify({ exhibits: sampleExhibits }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const first = await fetchTemplateExhibits(
      "test-shard-cache",
      {},
      fakeFetch,
    );
    const second = await fetchTemplateExhibits(
      "test-shard-cache",
      {},
      fakeFetch,
    );

    expect(fetchCount).toBe(1);
    expect(first.length).toBe(sampleExhibits.length);
    expect(second).toBe(first);
    expect(selectCompareExhibits(first).length).toBeGreaterThanOrEqual(2);
  });

  it("validates and normalizes sunset-watch entries while gracefully ignoring invalid payloads", () => {
    expect(normalizeSunsetWatchEntries(null)).toEqual([]);
    expect(normalizeSunsetWatchEntries({})).toEqual([]);

    const entries = normalizeSunsetWatchEntries([
      {
        id: "gpt-4o-rescue",
        modelName: "GPT-4o (2024-05-13)",
        providerName: "OpenAI",
        status: "counting_down",
        sunsetDate: "2026-12-31",
        sourceUrl: "https://platform.openai.com/docs/deprecations",
        targetTemplatesCount: 10,
        capturedTemplatesCount: 4,
        linkedModelSlug: null,
        note: { zh: "抢救说明", en: "Rescue note" },
      },
      { id: "broken-row", status: "unknown" },
    ]);

    expect(entries).toHaveLength(1);
    expect(entries[0]?.modelName).toBe("GPT-4o (2024-05-13)");
    expect(entries[0]?.capturedTemplatesCount).toBe(4);
  });

  it("emits canonical https://modelapse.com sitemap in robots.txt regardless of request host", () => {
    const robotsTxt = buildRobotsTxt();
    expect(robotsTxt).toContain("Allow: /");
    expect(robotsTxt).toContain("Disallow: /sandbox/");
    expect(robotsTxt).toContain("Sitemap: https://modelapse.com/sitemap.xml");
    expect(robotsTxt).not.toContain("workers.dev");
  });
});
