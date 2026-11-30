/**
 * [INPUT]: 依赖 @modelapse/domain 的 MuseumExhibit 与 ./museum-types 的 ModelBrief
 * [OUTPUT]: 导出客户端按需拉取 /data/templates/:slug.json 静态分片的函数与进程级内存缓存工具
 * [POS]: apps/web/src/lib 的按需分片加载层，服务首页 EvolutionStage 与 /compare 跨代对决台，避免首包携带全馆 36 件展品正文
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { MuseumExhibit } from "@modelapse/domain";
import type { ModelBrief } from "./museum-types";

interface TemplateShardPayload {
  readonly exhibits?: readonly MuseumExhibit[];
}

const templateShardCache = new Map<string, readonly MuseumExhibit[]>();

export function sortExhibitsChronologically(
  exhibits: readonly MuseumExhibit[],
  modelsBySlug: Readonly<Record<string, ModelBrief>>,
): readonly MuseumExhibit[] {
  return [...exhibits].sort((a, b) => {
    const dateA = modelsBySlug[a.modelSlug]?.releasedAt ?? a.capturedAt;
    const dateB = modelsBySlug[b.modelSlug]?.releasedAt ?? b.capturedAt;
    return dateA.localeCompare(dateB);
  });
}

export function seedTemplateShardCache(
  templateSlug: string,
  exhibits: readonly MuseumExhibit[],
): void {
  if (!templateSlug) {
    return;
  }
  templateShardCache.set(templateSlug, exhibits);
}

export function getCachedTemplateExhibits(
  templateSlug: string,
): readonly MuseumExhibit[] | undefined {
  return templateShardCache.get(templateSlug);
}

export async function fetchTemplateExhibits(
  templateSlug: string,
  modelsBySlug: Readonly<Record<string, ModelBrief>>,
  fetcher: typeof fetch = fetch,
): Promise<readonly MuseumExhibit[]> {
  const cached = templateShardCache.get(templateSlug);
  if (cached) {
    return cached;
  }

  const encodedSlug = encodeURIComponent(templateSlug);
  const response = await fetcher(`/data/templates/${encodedSlug}.json`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch template shard "${templateSlug}" (${response.status})`,
    );
  }

  const payload = (await response.json()) as TemplateShardPayload;
  const rawExhibits = Array.isArray(payload.exhibits) ? payload.exhibits : [];
  const sorted = sortExhibitsChronologically(rawExhibits, modelsBySlug);
  templateShardCache.set(templateSlug, sorted);
  return sorted;
}
