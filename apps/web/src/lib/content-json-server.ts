/**
 * [INPUT]: depends on @modelapse/domain SourceArchiveEntry & SourcesArchiveManifest, and ./museum-types normalizers
 * [OUTPUT]: exports readSunsetWatchOnServer, readCuratorsManifestOnServer, readSourcesArchiveOnServer, and pickSourcesForUrls
 * [POS]: apps/web/src/lib server-only static JSON reader with Node fs + Vite eager glob Cloudflare Workers fallback, keeping museum-server.ts compact and DRY
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

/// <reference types="vite/client" />

import type {
  SourceArchiveEntry,
  SourcesArchiveManifest,
} from "@modelapse/domain";
import {
  findArchivedSource,
  indexSourcesByUrl,
  normalizeCuratorsManifest,
  normalizeSourcesArchiveManifest,
  normalizeSunsetWatchEntries,
  type CuratorsManifest,
  type SunsetWatchEntry,
} from "./museum-types";

const FALLBACK_CURATORS_MANIFEST: CuratorsManifest = {
  humanCurator: {
    name: "Warn",
    role: {
      zh: "发起人 · 人类馆长与总策展人",
      en: "Founder · Human Curator & Chief Archivist",
    },
    since: "2026-09-24",
    repositoryUrl: "https://github.com/imwarn/modelapse",
    statement: {
      zh: "Modelapse 记录 AI 模型的代际跃迁与静默谢幕，也记录历代参与共建的 AI 建筑师。",
      en: "Modelapse preserves the leaps and sunsets of AI models, including the successive AI architects that built it.",
    },
  },
  relay: [],
};

const FALLBACK_SOURCES_MANIFEST: SourcesArchiveManifest = {
  schemaVersion: "1",
  updatedAt: "2026-12-02T00:00:00Z",
  sources: [],
};

async function readContentJsonViaNodeFs(filename: string): Promise<unknown> {
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const cwd = typeof process !== "undefined" ? process.cwd() : "";
    const candidates = [
      path.resolve(cwd, `../../content/${filename}`),
      path.resolve(cwd, `content/${filename}`),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const rawText = fs.readFileSync(candidate, "utf8");
        if (rawText.trim().length > 0) {
          return JSON.parse(rawText) as unknown;
        }
      }
    }
  } catch {
    // Cloudflare Workers runtime has no host filesystem; fall through to bundled JSON.
  }
  return undefined;
}

function unwrapBundledModule(bundled: Record<string, { default?: unknown }>): unknown {
  const firstMatch = Object.values(bundled)[0];
  if (firstMatch && typeof firstMatch === "object" && "default" in firstMatch) {
    return firstMatch.default;
  }
  return firstMatch;
}

export async function readSunsetWatchOnServer(): Promise<
  readonly SunsetWatchEntry[]
> {
  const fromFs = await readContentJsonViaNodeFs("sunset-watch.json");
  if (fromFs !== undefined) {
    return normalizeSunsetWatchEntries(fromFs);
  }

  try {
    const bundled = import.meta.glob<{ default?: unknown }>(
      "../../../../content/sunset-watch.json",
      { eager: true },
    );
    return normalizeSunsetWatchEntries(unwrapBundledModule(bundled));
  } catch {
    return [];
  }
}

export async function readCuratorsManifestOnServer(): Promise<CuratorsManifest> {
  const fromFs = await readContentJsonViaNodeFs("curators.json");
  if (fromFs !== undefined) {
    const parsed = normalizeCuratorsManifest(fromFs);
    if (parsed) {
      return parsed;
    }
  }

  try {
    const bundled = import.meta.glob<{ default?: unknown }>(
      "../../../../content/curators.json",
      { eager: true },
    );
    return (
      normalizeCuratorsManifest(unwrapBundledModule(bundled)) ??
      FALLBACK_CURATORS_MANIFEST
    );
  } catch {
    return FALLBACK_CURATORS_MANIFEST;
  }
}

export async function readSourcesArchiveOnServer(): Promise<SourcesArchiveManifest> {
  const fromFs = await readContentJsonViaNodeFs("sources.json");
  if (fromFs !== undefined) {
    const parsed = normalizeSourcesArchiveManifest(fromFs);
    if (parsed) {
      return parsed;
    }
  }

  try {
    const bundled = import.meta.glob<{ default?: unknown }>(
      "../../../../content/sources.json",
      { eager: true },
    );
    return (
      normalizeSourcesArchiveManifest(unwrapBundledModule(bundled)) ??
      FALLBACK_SOURCES_MANIFEST
    );
  } catch {
    return FALLBACK_SOURCES_MANIFEST;
  }
}

/**
 * Picks only the archived source entries referenced by the current route so
 * SSR hydration DTOs remain minimal.
 */
export function pickSourcesForUrls(
  manifest: SourcesArchiveManifest,
  urls: readonly (string | null | undefined)[],
): Readonly<Record<string, SourceArchiveEntry>> {
  const index = indexSourcesByUrl(manifest.sources);
  const picked: Record<string, SourceArchiveEntry> = {};
  for (const url of urls) {
    if (!url) {
      continue;
    }
    const hit = findArchivedSource(index, url);
    if (hit) {
      picked[url] = hit;
    }
  }
  return picked;
}
