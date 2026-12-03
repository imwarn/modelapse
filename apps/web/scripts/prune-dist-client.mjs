/**
 * [INPUT]: depends on node:fs/promises and node:path targeting ./dist/client emitted by Vite + TanStack Start prerendering
 * [OUTPUT]: removes build-only dist/client/pages.json, intermediate dist/client/og/**\/*.svg files, and records pages.json in dist/client/.assetsignore after prerendering completes
 * [POS]: apps/web/scripts post-build deploy hygiene script invoked at the end of npm run build so Cloudflare Static Assets never serves unreferenced manifests or intermediate SVG sources
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

async function removeSvgFilesRecursively(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  await Promise.all(
    entries.map(async (entry) => {
      const fullPath = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        await removeSvgFilesRecursively(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".svg")) {
        await rm(fullPath, { force: true });
      }
    }),
  );
}

async function main() {
  const distClientDir = resolve(process.cwd(), "dist", "client");
  await rm(resolve(distClientDir, "pages.json"), { force: true });
  await removeSvgFilesRecursively(resolve(distClientDir, "og"));

  const assetsIgnorePath = resolve(distClientDir, ".assetsignore");
  try {
    const current = await readFile(assetsIgnorePath, "utf8");
    const lines = current
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.includes("pages.json")) {
      lines.push("pages.json");
      await writeFile(assetsIgnorePath, `${lines.join("\n")}\n`, "utf8");
    }
  } catch {
    // Ignore when .assetsignore does not exist.
  }
}

await main();
