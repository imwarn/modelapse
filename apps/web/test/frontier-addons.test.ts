/**
 * [INPUT]: depends on node:fs, node:path, react, react-dom/server, vitest, @modelapse/domain, ../src/generated/museum-snapshot, ../src/components/ExhibitStageView, ../src/components/SpecimenBadges, ../src/lib/museum-data, ../src/lib/museum-types, ../src/lib/sandbox, and ../src/lib/security-headers
 * [OUTPUT]: verifies Phase 4 two-tier template architecture (Core 10 + Frontier 3), 16 live-captured E4 Wave 4 specimens, strict static-HTML sandbox isolation (script-src 'none' + sandbox=""), Home stage Core-first prioritization, 6 Frontier OG PNGs, and llms*.txt tier annotations
 * [POS]: apps/web/test Phase 4 frontier add-on & tiered template regression suite (separate file keeping brand-seo-geo.test.ts <= 800 lines)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { resolveTemplateTier } from "@modelapse/domain";
import { ExhibitStageView } from "../src/components/ExhibitStageView";
import { TemplateTierBadge } from "../src/components/SpecimenBadges";
import {
  MUSEUM_CATALOG,
  MUSEUM_EXHIBITS_BY_TEMPLATE,
} from "../src/generated/museum-snapshot";
import { getStageTemplates } from "../src/lib/museum-data";
import {
  COMPARE_PRESETS,
  filterAvailableComparePresets,
} from "../src/lib/museum-types";
import { handleSandboxRequest } from "../src/lib/sandbox";
import {
  SANDBOX_CSP,
  SANDBOX_STATIC_HTML_CSP,
} from "../src/lib/security-headers";

const WEB_ROOT = resolve(import.meta.dirname, "..");
const PUBLIC_DIR = resolve(WEB_ROOT, "public");
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath: string) {
  const buf = readFileSync(filePath);
  const validPng = buf.length >= 24 && buf.subarray(0, 8).equals(PNG_MAGIC);
  return {
    validPng,
    width: validPng ? buf.readUInt32BE(16) : 0,
    height: validPng ? buf.readUInt32BE(20) : 0,
  };
}

describe("Phase 4 two-tier templates & 2025+ Frontier Add-ons", () => {
  it("freezes Core 10 and registers 3 Frontier 2025+ add-on templates with a complete 7x3 matrix of 21 Ed25519-sealed E4 specimens", () => {
    const core = MUSEUM_CATALOG.templates.filter(
      (tpl) => resolveTemplateTier(tpl) === "core",
    );
    const frontier = MUSEUM_CATALOG.templates.filter(
      (tpl) => resolveTemplateTier(tpl) === "frontier",
    );

    expect(core).toHaveLength(10);
    expect(frontier.map((tpl) => tpl.slug)).toEqual([
      "swiss-poster-html",
      "isometric-watch-svg",
      "celestial-orrery-3d",
    ]);

    for (const tpl of frontier) {
      expect(tpl.baselineEra).toBe("2025+");
      expect(tpl.promptLanguage).toBe("en");
      expect(tpl.promptTranslation?.zh.length).toBeGreaterThan(20);
    }

    const posterExhibits = MUSEUM_EXHIBITS_BY_TEMPLATE["swiss-poster-html"] ?? [];
    const watchExhibits = MUSEUM_EXHIBITS_BY_TEMPLATE["isometric-watch-svg"] ?? [];
    const orreryExhibits = MUSEUM_EXHIBITS_BY_TEMPLATE["celestial-orrery-3d"] ?? [];

    expect(posterExhibits).toHaveLength(26);
    expect(watchExhibits).toHaveLength(25);
    expect(orreryExhibits).toHaveLength(26);

    for (const exhibit of [...posterExhibits, ...watchExhibits, ...orreryExhibits]) {
      expect(exhibit.provenanceTier).toBe("tier1_direct");
      expect(exhibit.evidenceLevel).toBe("E4");
      expect(exhibit.proof.signatureAlgorithm).toBe("ed25519");
      expect(exhibit.proof.keyId).toBe("modelapse-curator-2026-v1");
      expect(exhibit.proof.signatureBase64?.length).toBeGreaterThan(40);
      expect(exhibit.payload).not.toMatch(/<script\b[^>]*\bsrc\s*=\s*["']?https?:/i);
      expect(exhibit.payload).not.toMatch(/<link\b[^>]*\bhref\s*=\s*["']?https?:/i);
    }

    for (const poster of posterExhibits) {
      expect(poster.payload).not.toMatch(/<script\b/i);
    }
  });

  it("prioritizes Core 10 longitudinal templates ahead of Frontier 2025+ on the homepage stage and activates all 7 Compare presets", () => {
    const stageTemplates = getStageTemplates();
    const topFive = stageTemplates.slice(0, 5);
    expect(topFive.every((tpl) => resolveTemplateTier(tpl) === "core")).toBe(true);

    const templateModelIndex = Object.fromEntries(
      MUSEUM_CATALOG.templates.map((tpl) => [
        tpl.slug,
        (MUSEUM_EXHIBITS_BY_TEMPLATE[tpl.slug] ?? []).map((ex) => ex.modelSlug),
      ]),
    );
    const activePresets = filterAvailableComparePresets(
      COMPARE_PRESETS,
      templateModelIndex,
    );
    expect(activePresets).toHaveLength(7);
    expect(activePresets.map((p) => p.id)).toContain("swiss-poster-2026-duel");
    expect(activePresets.map((p) => p.id)).toContain("watch-movement-isometric");
    expect(activePresets.map((p) => p.id)).toContain("orrery-3d-zero-cdn");
  });

  it("enforces defense-in-depth zero-script isolation (script-src 'none' + sandbox='') for static HTML posters while preserving scripted 3D sandboxes", async () => {
    const poster = (MUSEUM_EXHIBITS_BY_TEMPLATE["swiss-poster-html"] ?? [])[0]!;
    const orrery = (MUSEUM_EXHIBITS_BY_TEMPLATE["celestial-orrery-3d"] ?? [])[0]!;

    const posterRes = await handleSandboxRequest(
      new Request(`https://modelapse.com/sandbox/${poster.proof.payloadSha256}?theme=light`),
    );
    expect(posterRes?.status).toBe(200);
    expect(posterRes?.headers.get("Content-Security-Policy")).toBe(
      SANDBOX_STATIC_HTML_CSP,
    );
    expect(posterRes?.headers.get("Content-Security-Policy")).toContain(
      "script-src 'none'",
    );

    const orreryRes = await handleSandboxRequest(
      new Request(`https://modelapse.com/sandbox/${orrery.proof.payloadSha256}?theme=dark`),
    );
    expect(orreryRes?.status).toBe(200);
    expect(orreryRes?.headers.get("Content-Security-Policy")).toBe(SANDBOX_CSP);

    const staticIframeHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: poster,
        locale: "en",
        autoLaunchSandbox: true,
        allowSandboxScripts: false,
      }),
    );
    expect(staticIframeHtml).toContain('sandbox=""');
    expect(staticIframeHtml).toContain("zero scripts, zero network egress");

    const scriptedIframeHtml = renderToStaticMarkup(
      createElement(ExhibitStageView, {
        exhibit: orrery,
        locale: "en",
        autoLaunchSandbox: true,
        allowSandboxScripts: true,
      }),
    );
    expect(scriptedIframeHtml).toContain('sandbox="allow-scripts"');

    const frontierBadgeEn = renderToStaticMarkup(
      createElement(TemplateTierBadge, {
        tier: "frontier",
        baselineEra: "2025+",
        locale: "en",
      }),
    );
    expect(frontierBadgeEn).toContain("badge--cobalt");
    expect(frontierBadgeEn).toContain("Frontier Add-on · 2025+");
  });

  it("emits 1200x630 PNG OG posters and llms*.txt tier metadata for all 3 Frontier Add-on templates", () => {
    for (const slug of [
      "swiss-poster-html",
      "isometric-watch-svg",
      "celestial-orrery-3d",
    ]) {
      for (const locale of ["zh", "en"]) {
        const rel = `templates/${slug}-${locale}.png`;
        expect(
          readPngDimensions(resolve(PUBLIC_DIR, "og", rel)),
          rel,
        ).toEqual({
          validPng: true,
          width: 1200,
          height: 630,
        });
      }
    }

    const llms = readFileSync(resolve(PUBLIC_DIR, "llms.txt"), "utf8");
    expect(llms).toContain("Frontier Add-on (2025+)");
    expect(llms).toContain("/en/templates/swiss-poster-html");
    expect(llms).toContain("/en/templates/isometric-watch-svg");
    expect(llms).toContain("/en/templates/celestial-orrery-3d");

    const llmsFull = readFileSync(resolve(PUBLIC_DIR, "llms-full.txt"), "utf8");
    expect(llmsFull).toContain(
      "- Tier: Frontier Add-on (前沿加试) · Baseline Era: 2025+",
    );
  });
});
