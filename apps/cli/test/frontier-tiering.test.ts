/**
 * [INPUT]: 依赖 vitest、@modelapse/domain 的 resolveTemplateTier 及 ../src/capture-guard.js、../src/llms-txt.js、../src/og-cards.js、../src/schema.js 与 ./fixtures.js
 * [OUTPUT]: 验证 Phase 4 母版分层（core vs frontier）、html-static-no-network 无脚本校验、零外联 CDN 拦截、OG 海报与 llms*.txt 分层标注
 * [POS]: apps/cli/test 的 Phase 4 前沿加试与分层契约回归测试套件（独立文件保持 cli.test.ts <= 800 行）
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { resolveTemplateTier } from "@modelapse/domain";
import { describe, expect, it } from "vitest";
import { validateExhibitPayload } from "../src/capture-guard.js";
import { buildLlmsFullTxt, buildLlmsTxt } from "../src/llms-txt.js";
import { buildMuseumOgCards } from "../src/og-cards.js";
import { validateMuseumContentBundle } from "../src/schema.js";
import { createFixtureContent } from "./fixtures.js";

describe("Phase 4 template tiering & zero-CDN capture guards", () => {
  it("defaults omitted template tier to core and accepts frontier baselineEra + html-static-no-network", () => {
    const fixture = createFixtureContent();
    expect(resolveTemplateTier(fixture.templates[0]!)).toBe("core");

    const extended = {
      ...fixture,
      templates: [
        ...fixture.templates.map((tpl) => ({
          ...tpl,
          tier: "core" as const,
          baselineEra: "2022–2026",
        })),
        {
          slug: "swiss-poster-html",
          order: 4,
          tier: "frontier" as const,
          baselineEra: "2025+",
          hall: "chinese_aesthetics" as const,
          renderMode: "html_sandbox" as const,
          artifactType: "html" as const,
          runtimePolicy: "html-static-no-network" as const,
          version: "1.0.0",
          title: { zh: "瑞士网格海报", en: "Swiss Grid Poster" },
          subtitle: { zh: "纯 CSS 网格测试", en: "Pure CSS grid test" },
          prompt: "Create a pure HTML+CSS Swiss grid museum poster.",
          promptLanguage: "en" as const,
          promptTranslation: {
            zh: "请生成纯 HTML+CSS 瑞士网格博物馆海报。",
            en: "Create a pure HTML+CSS Swiss grid museum poster.",
          },
          curatorialNote: { zh: "前沿加试说明", en: "Frontier add-on note" },
          watchFor: { zh: "留意网格对齐", en: "Watch grid alignment" },
          origin: { author: "Modelapse Curatorial Desk", sourceUrl: null },
        },
      ],
    };

    const result = validateMuseumContentBundle(extended);
    expect(result.ok).toBe(true);
    const frontier = result.data?.templates.find(
      (tpl) => tpl.slug === "swiss-poster-html",
    );
    expect(frontier?.tier).toBe("frontier");
    expect(frontier?.baselineEra).toBe("2025+");
    expect(frontier?.runtimePolicy).toBe("html-static-no-network");
  });

  it("blocks external CDN links in html_sandbox and rejects <script> in html-static-no-network", () => {
    const cleanStatic =
      "<!doctype html><html><head><style>body{margin:0}</style></head><body><h1>Poster</h1></body></html>";
    expect(
      validateExhibitPayload(
        cleanStatic,
        "html_sandbox",
        "stop",
        "html-static-no-network",
      ),
    ).toEqual({ ok: true });

    const withCdnScript =
      '<!doctype html><html><head><script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script></head><body></body></html>';
    const cdnCheck = validateExhibitPayload(
      withCdnScript,
      "html_sandbox",
      "stop",
      "browser-scripted-no-network",
    );
    expect(cdnCheck.ok).toBe(false);
    expect(cdnCheck.reason).toContain("external CDN");

    const withGoogleFonts =
      '<!doctype html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"></head><body></body></html>';
    expect(
      validateExhibitPayload(
        withGoogleFonts,
        "html_sandbox",
        "stop",
        "html-static-no-network",
      ).ok,
    ).toBe(false);

    const staticWithInlineScript =
      "<!doctype html><html><body><script>console.log(1)</script></body></html>";
    const staticCheck = validateExhibitPayload(
      staticWithInlineScript,
      "html_sandbox",
      "stop",
      "html-static-no-network",
    );
    expect(staticCheck.ok).toBe(false);
    expect(staticCheck.reason).toContain("must not contain <script>");

    const scriptedInline =
      "<!doctype html><html><body><canvas></canvas><script>const x=1;</script></body></html>";
    expect(
      validateExhibitPayload(
        scriptedInline,
        "html_sandbox",
        "stop",
        "browser-scripted-no-network",
      ),
    ).toEqual({ ok: true });
  });

  it("annotates frontier templates distinctly in OG SVG posters and GEO llms*.txt indexes", () => {
    const fixture = createFixtureContent();
    const frontierTemplate = {
      slug: "swiss-poster-html",
      order: 4,
      tier: "frontier" as const,
      baselineEra: "2025+",
      hall: "chinese_aesthetics" as const,
      renderMode: "html_sandbox" as const,
      artifactType: "html" as const,
      runtimePolicy: "html-static-no-network" as const,
      version: "1.0.0",
      title: { zh: "瑞士网格海报", en: "Swiss Grid Poster" },
      subtitle: { zh: "纯 CSS 网格测试", en: "Pure CSS grid test" },
      prompt: "Create a pure HTML+CSS Swiss grid museum poster.",
      curatorialNote: { zh: "前沿加试说明", en: "Frontier add-on note" },
      watchFor: { zh: "留意网格对齐", en: "Watch grid alignment" },
      origin: { author: "Modelapse Curatorial Desk", sourceUrl: null },
    };

    const catalog = {
      generatedAt: "2026-12-02T00:00:00Z",
      stats: {
        eraCount: fixture.eras.length,
        monumentCount: fixture.models.length,
        retiredMonumentCount: 1,
        templateCount: fixture.templates.length + 1,
        exhibitCount: 0,
        journalCount: fixture.journals.length,
      },
      eras: fixture.eras,
      models: fixture.models,
      templates: [...fixture.templates, frontierTemplate],
      exhibitCards: [],
      journals: fixture.journals,
    };

    const cards = buildMuseumOgCards({
      catalog,
      exhibitsByModel: {},
      exhibitsByTemplate: {},
    });
    const frontierEnCard = cards.find(
      (c) => c.relativePath === "templates/swiss-poster-html-en.svg",
    );
    expect(frontierEnCard?.svg).toContain("FRONTIER ADD-ON TEMPLATE · 2025+");
    expect(frontierEnCard?.svg).toContain("Frontier Add-on · 2025+");

    const templatesOverviewZh = cards.find(
      (c) => c.relativePath === "templates-zh.svg",
    );
    expect(templatesOverviewZh?.svg).toContain("经典 3 题 + 1 道前沿加试");

    const llms = buildLlmsTxt({
      catalog,
      exhibitsByModel: {},
      exhibitsByTemplate: {},
    });
    expect(llms).toContain("Frontier Add-on (2025+)");

    const llmsFull = buildLlmsFullTxt({
      catalog,
      exhibitsByModel: {},
      exhibitsByTemplate: {},
    });
    expect(llmsFull).toContain(
      "- Tier: Frontier Add-on (前沿加试) · Baseline Era: 2025+",
    );
  });
});
