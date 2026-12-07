/**
 * [INPUT]: depends on node:fs/promises, node:path, @modelapse/attestation sha256Utf8, @modelapse/domain SourceArchiveEntry & SourcesArchiveManifest, ./compiler.js loadRawMuseumContent, and ./schema.js
 * [OUTPUT]: exports discoverExternalSourceUrls and archiveMuseumSources for offline anti-link-rot verification, SHA-256 snapshotting, optional Wayback lookup, and non-destructive content/sources.json updates
 * [POS]: apps/cli external-notice preservation engine powering `modelapse sources archive` so official deprecation notices and relic citations survive upstream 404s
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { sha256Utf8 } from "@modelapse/attestation";
import {
  compareCodePoint,
  type SourceArchiveEntry,
  type SourceArchiveHealth,
  type SourcesArchiveManifest,
} from "@modelapse/domain";
import { loadRawMuseumContent } from "./compiler.js";
import {
  assertValidMuseumContent,
  sourcesArchiveManifestSchema,
} from "./schema.js";

export interface DiscoveredSourceRef {
  readonly url: string;
  readonly locations: readonly string[];
}

export interface ArchiveSourcesOptions {
  readonly repoRoot: string;
  readonly dryRun?: boolean;
  readonly saveWayback?: boolean;
  readonly timeoutMs?: number;
  readonly now?: () => string;
  readonly fetchImpl?: typeof fetch;
}

export interface ArchiveSourcesResult {
  readonly sourcesPath: string;
  readonly manifest: SourcesArchiveManifest;
  readonly discoveredCount: number;
  readonly checkedCount: number;
  readonly liveCount: number;
  readonly movedCount: number;
  readonly deadUrls: readonly string[];
  readonly wroteFile: boolean;
}

function addRef(map: Map<string, Set<string>>, url: string | null | undefined, where: string): void {
  if (!url) {
    return;
  }
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return;
  }
  let bucket = map.get(trimmed);
  if (!bucket) {
    bucket = new Set<string>();
    map.set(trimmed, bucket);
  }
  bucket.add(where);
}

/**
 * Discovers every curated external reference URL from structured fields in
 * content/{sunset-watch,templates,exhibits} (ignoring SVG namespaces or sandbox code).
 */
export async function discoverExternalSourceUrls(
  repoRoot: string,
): Promise<readonly DiscoveredSourceRef[]> {
  const raw = await loadRawMuseumContent(repoRoot);
  const bundle = assertValidMuseumContent(raw);
  const map = new Map<string, Set<string>>();

  for (const entry of bundle.sunsetWatch ?? []) {
    addRef(map, entry.sourceUrl, `sunset-watch:${entry.id}`);
  }
  for (const template of bundle.templates) {
    addRef(map, template.origin.sourceUrl, `template:${template.slug}`);
  }
  for (const exhibit of bundle.exhibits) {
    addRef(map, exhibit.sourceUrl, `exhibit:${exhibit.id}`);
  }

  return [...map.entries()]
    .sort(([a], [b]) => compareCodePoint(a, b))
    .map(([url, locs]) => ({
      url,
      locations: [...locs].sort(compareCodePoint),
    }));
}

function inferPublisherFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("openai.com")) return "OpenAI";
    if (host.includes("anthropic.com")) return "Anthropic";
    if (host.includes("ai.google.dev")) return "Google AI for Developers";
    if (host.includes("huggingface.co")) return "Hugging Face";
    if (host.includes("github.com")) return "GitHub";
    if (host.includes("wikipedia.org")) return "Wikipedia";
    if (host.includes("simonwillison.net")) return "Simon Willison";
    if (host.includes("brianmoore.com")) return "Brian Moore";
    return host;
  } catch {
    return "External Source";
  }
}

function extractTitleFromHtml(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) {
    return null;
  }
  const cleaned = match[1].replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 140) : null;
}

function normalizeTextForHash(body: string): string {
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function readExistingSourcesManifest(
  sourcesPath: string,
): Promise<SourcesArchiveManifest | null> {
  try {
    const raw = await readFile(sourcesPath, "utf8");
    return sourcesArchiveManifestSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function lookupWaybackSnapshot(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(
      `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": "Modelapse-Archiver/1.0" },
      },
    );
    if (!res.ok) {
      return null;
    }
    const payload = (await res.json()) as {
      archived_snapshots?: { closest?: { available?: boolean; url?: string } };
    };
    const closest = payload.archived_snapshots?.closest;
    if (closest?.available && typeof closest.url === "string") {
      return closest.url.replace(/^http:\/\//i, "https://");
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function archiveMuseumSources(
  options: ArchiveSourcesOptions,
): Promise<ArchiveSourcesResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 12_000;
  const nowIso = (options.now ?? (() => new Date().toISOString()))();
  const sourcesPath = join(options.repoRoot, "content", "sources.json");

  const discovered = await discoverExternalSourceUrls(options.repoRoot);
  const existing = await readExistingSourcesManifest(sourcesPath);
  const existingByUrl = new Map<string, SourceArchiveEntry>(
    (existing?.sources ?? []).map((entry) => [entry.url, entry]),
  );

  const archivedEntries: SourceArchiveEntry[] = [];
  const deadUrls: string[] = [];
  let liveCount = 0;
  let movedCount = 0;

  for (const ref of discovered) {
    const prev = existingByUrl.get(ref.url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let httpStatus: number | null = prev?.httpStatus ?? null;
    let contentSha256: string | null = prev?.contentSha256 ?? null;
    let health: SourceArchiveHealth = prev?.health ?? "archived_only";
    let fetchedTitle: string | null = null;

    try {
      const response = await fetchImpl(ref.url, {
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent": "Modelapse-Archiver/1.0 (+https://modelapse.com)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        },
      });
      httpStatus = response.status;
      if (response.ok) {
        const body = await response.text();
        const normalized = normalizeTextForHash(body);
        if (normalized.length > 0) {
          contentSha256 = sha256Utf8(normalized);
        }
        fetchedTitle = extractTitleFromHtml(body);
        const redirected =
          response.redirected &&
          response.url.replace(/\/+$/, "") !== ref.url.replace(/\/+$/, "");
        health = redirected ? "moved" : "live";
        if (health === "moved") {
          movedCount += 1;
        } else {
          liveCount += 1;
        }
      } else {
        health = "dead";
        deadUrls.push(ref.url);
      }
    } catch {
      httpStatus = null;
      health = "dead";
      deadUrls.push(ref.url);
    } finally {
      clearTimeout(timer);
    }

    let waybackUrl =
      prev?.waybackUrl ?? `https://web.archive.org/web/*/${ref.url}`;
    if (options.saveWayback) {
      const snapshot = await lookupWaybackSnapshot(
        ref.url,
        fetchImpl,
        timeoutMs,
      );
      if (snapshot) {
        waybackUrl = snapshot;
      }
    }

    const publisher = prev?.publisher ?? inferPublisherFromUrl(ref.url);
    const fallbackTitle = fetchedTitle ?? `${publisher} Reference`;

    archivedEntries.push({
      url: ref.url,
      title: prev?.title ?? { zh: fallbackTitle, en: fallbackTitle },
      publisher,
      capturedAt:
        health === "live" || health === "moved"
          ? nowIso
          : (prev?.capturedAt ?? nowIso),
      httpStatus,
      contentSha256,
      health,
      waybackUrl,
      quote: prev?.quote ?? {
        zh: `已于 ${nowIso.slice(0, 10)} 登记并留存该外部出处快照索引，以防原页面下线或变更。`,
        en: `Reference URL logged on ${nowIso.slice(0, 10)} with archival digest and Wayback fallback against upstream link rot.`,
      },
    });
  }

  // Keep any manually curated entries not currently referenced so historical evidence is never lost.
  for (const prev of existing?.sources ?? []) {
    if (!archivedEntries.some((item) => item.url === prev.url)) {
      archivedEntries.push(prev);
    }
  }

  archivedEntries.sort((a, b) => compareCodePoint(a.url, b.url));

  const manifest: SourcesArchiveManifest = {
    schemaVersion: "1",
    updatedAt: nowIso,
    sources: archivedEntries,
  };

  let wroteFile = false;
  if (!options.dryRun) {
    await mkdir(dirname(sourcesPath), { recursive: true });
    await writeFile(
      sourcesPath,
      JSON.stringify(manifest, null, 2) + "\n",
      "utf8",
    );
    wroteFile = true;
  }

  return {
    sourcesPath,
    manifest,
    discoveredCount: discovered.length,
    checkedCount: discovered.length,
    liveCount,
    movedCount,
    deadUrls,
    wroteFile,
  };
}
