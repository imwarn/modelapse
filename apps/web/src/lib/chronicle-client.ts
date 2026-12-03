/**
 * [INPUT]: depends on @modelapse/domain ChronicleManifest contract
 * [OUTPUT]: exports fetchChronicleCatalog, getCachedChronicleCatalog, seedChronicleCatalogCache, and resetChronicleCatalogCache for on-demand /data/chronicle.json loading
 * [POS]: apps/web/src/lib lazy client loader mirroring template-shard-client.ts, keeping prerendered /models HTML and initial SSR bundle free of 384 chronicle entries
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ChronicleManifest } from "@modelapse/domain";

let cachedManifest: ChronicleManifest | null = null;
let inflightRequest: Promise<ChronicleManifest> | null = null;

function isChronicleManifestLike(value: unknown): value is ChronicleManifest {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    candidate.schemaVersion === "1" &&
    typeof candidate.generatedAt === "string" &&
    Array.isArray(candidate.models)
  );
}

export function getCachedChronicleCatalog(): ChronicleManifest | null {
  return cachedManifest;
}

export function seedChronicleCatalogCache(manifest: ChronicleManifest): void {
  cachedManifest = manifest;
  inflightRequest = null;
}

export function resetChronicleCatalogCache(): void {
  cachedManifest = null;
  inflightRequest = null;
}

/**
 * Fetches /data/chronicle.json lazily on demand and deduplicates concurrent requests.
 * Accepts an optional custom fetcher for deterministic unit tests.
 */
export async function fetchChronicleCatalog(
  fetcher: typeof fetch = fetch,
): Promise<ChronicleManifest> {
  if (cachedManifest) {
    return cachedManifest;
  }

  if (inflightRequest && fetcher === fetch) {
    return inflightRequest;
  }

  const request = (async () => {
    const response = await fetcher("/data/chronicle.json", {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch chronicle catalog (${response.status})`,
      );
    }

    const payload: unknown = await response.json();
    if (!isChronicleManifestLike(payload)) {
      throw new Error("Invalid chronicle catalog payload");
    }

    cachedManifest = payload;
    return payload;
  })();

  if (fetcher === fetch) {
    inflightRequest = request;
  }

  try {
    return await request;
  } finally {
    if (inflightRequest === request) {
      inflightRequest = null;
    }
  }
}
