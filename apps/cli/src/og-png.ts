/**
 * [INPUT]: 依赖 node:fs、node:fs/promises、node:path、node:url 与 @resvg/resvg-js，依赖 ./og-cards.js 的 OgCardArtifact 与 ./og-svg.js 的 OG_WIDTH/OG_HEIGHT，加载 apps/cli/assets/fonts/ 下内嵌 OFL 构建期字体
 * [OUTPUT]: 导出 resolveBundledOgFontFiles、prepareSvgForResvg、rasterizeOgSvgToPng、rasterizeOgSvgToPngAsync、hasValidOgPngOnDisk、writeMuseumOgPngCardsWithStats 与 writeMuseumOgPngCards，输出 1200×630 真 PNG 社交分享海报并支持未变卡片增量跳过
 * [POS]: apps/cli 的跨平台确定性 OG 海报光栅化器，强制 loadSystemFonts=false 保障 macOS 与 Cloudflare Workers Builds（Linux Node 22）中文/西文字形 100% 一致零豆腐块
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { existsSync } from "node:fs";
import { mkdir, open, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compareCodePoint } from "@modelapse/domain";
import { Resvg, renderAsync, type ResvgRenderOptions } from "@resvg/resvg-js";
import type { OgCardArtifact } from "./og-cards.js";
import { OG_HEIGHT, OG_WIDTH } from "./og-svg.js";

/* ========================================================================== */
/* Bundled OFL Font Resolution (macOS & Linux Workers Builds Deterministic)     */
/* ========================================================================== */

const BUNDLED_FONT_FILENAMES = [
  "NotoSerifSC-Bold.otf",
  "NotoSansSC-Regular.otf",
  "NotoSansSC-Bold.otf",
  "JetBrainsMono-Regular.ttf",
  "JetBrainsMono-Bold.ttf",
] as const;

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let cachedFontFiles: readonly string[] | null = null;

/**
 * Resolves the bundled OFL font files from either `apps/cli/src` (Vitest/tsx)
 * or `apps/cli/dist/src` (compiled Node CLI).
 */
export function resolveBundledOgFontFiles(): readonly string[] {
  if (cachedFontFiles) {
    return cachedFontFiles;
  }

  const currentDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    resolve(currentDir, "../assets/fonts"),
    resolve(currentDir, "../../assets/fonts"),
  ];

  const fontsDir = candidates.find((dir) => existsSync(dir));
  if (!fontsDir) {
    throw new Error(
      `Bundled OG font directory not found. Checked: ${candidates.join(", ")}`,
    );
  }

  const resolvedFiles = BUNDLED_FONT_FILENAMES.map((name) => join(fontsDir, name));
  const missing = resolvedFiles.filter((filePath) => !existsSync(filePath));
  if (missing.length > 0) {
    throw new Error(
      `Missing bundled OG font file(s): ${missing.join(", ")}`,
    );
  }

  cachedFontFiles = resolvedFiles;
  return resolvedFiles;
}

/* ========================================================================== */
/* SVG Font Stack Preparation & PNG Rasterization                             */
/* ========================================================================== */

/**
 * Prepends our bundled OpenType family names inside SVG `font-family` attributes
 * strictly in memory before resvg parsing, so serif headlines, sans labels, and
 * monospace telemetry render deterministically with `loadSystemFonts: false`.
 */
export function prepareSvgForResvg(svg: string): string {
  return svg.replace(/font-family="([^"]+)"/g, (_match, family: string) => {
    if (/\bmonospace\b/i.test(family)) {
      return `font-family="'JetBrains Mono NL', 'Noto Sans S Chinese', ${family}"`;
    }
    if (/\bsans-serif\b/i.test(family)) {
      return `font-family="'Noto Sans S Chinese', ${family}"`;
    }
    if (/\bserif\b/i.test(family)) {
      return `font-family="'Noto Serif CJK SC', 'Noto Sans S Chinese', ${family}"`;
    }
    return `font-family="'Noto Sans S Chinese', ${family}"`;
  });
}

function buildResvgOptions(fontFiles: readonly string[]): ResvgRenderOptions {
  return {
    fitTo: { mode: "width", value: OG_WIDTH },
    font: {
      fontFiles: [...fontFiles],
      loadSystemFonts: false,
      defaultFontFamily: "Noto Sans S Chinese",
      sansSerifFamily: "Noto Sans S Chinese",
      serifFamily: "Noto Serif CJK SC",
      monospaceFamily: "JetBrains Mono NL",
    },
  };
}

function assertValidOgPng(png: Buffer, width: number, height: number): void {
  if (png.length < 24 || !png.subarray(0, 8).equals(PNG_MAGIC)) {
    throw new Error("Rasterized OG image is not a valid PNG buffer.");
  }
  if (width !== OG_WIDTH || height !== OG_HEIGHT) {
    throw new Error(
      `Unexpected OG PNG dimensions: expected ${OG_WIDTH}x${OG_HEIGHT}, got ${width}x${height}.`,
    );
  }
}

export function rasterizeOgSvgToPng(
  svg: string,
  fontFiles: readonly string[] = resolveBundledOgFontFiles(),
): Buffer {
  const prepared = prepareSvgForResvg(svg);
  const rendered = new Resvg(prepared, buildResvgOptions(fontFiles)).render();
  const png = rendered.asPng();
  assertValidOgPng(png, rendered.width, rendered.height);
  return png;
}

export async function rasterizeOgSvgToPngAsync(
  svg: string,
  fontFiles: readonly string[] = resolveBundledOgFontFiles(),
): Promise<Buffer> {
  const prepared = prepareSvgForResvg(svg);
  const rendered = await renderAsync(prepared, buildResvgOptions(fontFiles));
  const png = rendered.asPng();
  assertValidOgPng(png, rendered.width, rendered.height);
  return png;
}

export interface WriteOgPngCardsOptions {
  readonly concurrency?: number;
  readonly unchangedRelativePaths?: ReadonlySet<string>;
  readonly force?: boolean;
}

export interface WriteOgPngCardsResult {
  readonly paths: readonly string[];
  readonly rasterizedCount: number;
  readonly skippedCount: number;
}

/**
 * Verifies an existing PNG file on disk has a valid PNG signature and exact
 * 1200x630 IHDR dimensions by reading only its first 24 bytes.
 */
export async function hasValidOgPngOnDisk(filePath: string): Promise<boolean> {
  let handle: Awaited<ReturnType<typeof open>> | null = null;
  try {
    handle = await open(filePath, "r");
    const header = Buffer.alloc(24);
    const { bytesRead } = await handle.read(header, 0, 24, 0);
    if (bytesRead < 24 || !header.subarray(0, 8).equals(PNG_MAGIC)) {
      return false;
    }
    return (
      header.readUInt32BE(16) === OG_WIDTH &&
      header.readUInt32BE(20) === OG_HEIGHT
    );
  } catch {
    return false;
  } finally {
    await handle?.close();
  }
}

export async function writeMuseumOgPngCardsWithStats(
  ogDir: string,
  cards: readonly OgCardArtifact[],
  options: WriteOgPngCardsOptions = {},
): Promise<WriteOgPngCardsResult> {
  const fontFiles = resolveBundledOgFontFiles();
  const concurrency = options.concurrency ?? 4;
  const unchangedSet = options.force ? undefined : options.unchangedRelativePaths;
  const writtenPaths: string[] = [];
  let rasterizedCount = 0;
  let skippedCount = 0;
  const workerCount = Math.max(1, Math.min(concurrency, cards.length || 1));
  let cursor = 0;

  async function runWorker(): Promise<void> {
    while (cursor < cards.length) {
      const idx = cursor;
      cursor += 1;
      const card = cards[idx];
      if (!card) break;

      const pngRelativePath = card.relativePath.replace(/\.svg$/i, ".png");
      const targetPath = join(ogDir, ...pngRelativePath.split("/"));

      if (
        unchangedSet?.has(card.relativePath) &&
        (await hasValidOgPngOnDisk(targetPath))
      ) {
        skippedCount += 1;
        writtenPaths.push(targetPath);
        continue;
      }

      const pngBuffer = await rasterizeOgSvgToPngAsync(card.svg, fontFiles);
      await mkdir(dirname(targetPath), { recursive: true });
      await writeFile(targetPath, pngBuffer);
      rasterizedCount += 1;
      writtenPaths.push(targetPath);
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return {
    paths: writtenPaths.sort(compareCodePoint),
    rasterizedCount,
    skippedCount,
  };
}

export async function writeMuseumOgPngCards(
  ogDir: string,
  cards: readonly OgCardArtifact[],
  optionsOrConcurrency: number | WriteOgPngCardsOptions = 4,
): Promise<readonly string[]> {
  const options: WriteOgPngCardsOptions =
    typeof optionsOrConcurrency === "number"
      ? { concurrency: optionsOrConcurrency }
      : optionsOrConcurrency;
  const { paths } = await writeMuseumOgPngCardsWithStats(ogDir, cards, options);
  return paths;
}
