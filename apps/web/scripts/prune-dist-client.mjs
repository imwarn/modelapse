/**
 * [INPUT]: depends on node:fs/promises and node:path targeting ./public and ./dist/client emitted by Vite + TanStack Start prerendering
 * [OUTPUT]: removes build-only dist/client/pages.json and intermediate dist/client/og/**\/*.svg files, materializes immutable static dist/client/sandbox/<sha256>.svg assets for lazy SVG exhibits, and records pages.json in dist/client/.assetsignore
 * [POS]: apps/web/scripts post-build deploy hygiene script invoked at the end of npm run build so Cloudflare Static Assets serves SVG plates directly with zero Worker CPU and omits unused build manifests
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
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

async function materializeStaticSvgAssets(publicDir, distClientDir) {
  const templatesDir = resolve(publicDir, "data", "templates");
  let files;
  try {
    files = await readdir(templatesDir);
  } catch {
    return;
  }

  const sandboxDir = resolve(distClientDir, "sandbox");
  await mkdir(sandboxDir, { recursive: true });
  const writtenShas = new Set();

  for (const file of files) {
    if (!file.endsWith(".json")) {
      continue;
    }
    const raw = await readFile(resolve(templatesDir, file), "utf8");
    const parsed = JSON.parse(raw);
    const exhibits = Array.isArray(parsed?.exhibits) ? parsed.exhibits : [];
    for (const exhibit of exhibits) {
      if (exhibit?.renderMode !== "svg") {
        continue;
      }
      const sha = exhibit?.proof?.payloadSha256?.toLowerCase();
      if (!sha || writtenShas.has(sha)) {
        continue;
      }
      writtenShas.add(sha);

      const destPath = resolve(sandboxDir, `${sha}.svg`);
      const vaultKey = exhibit?.proof?.vaultObjectKey;
      const vaultSourcePath = vaultKey ? resolve(publicDir, vaultKey) : null;
      if (vaultSourcePath) {
        try {
          await copyFile(vaultSourcePath, destPath);
          continue;
        } catch {
          // Fall back to shard payload if vault file is absent in minimal fixtures.
        }
      }
      if (typeof exhibit.payload === "string" && exhibit.payload.length > 0) {
        await writeFile(destPath, exhibit.payload, "utf8");
      }
    }
  }
}

async function main() {
  const appRoot = process.cwd();
  const publicDir = resolve(appRoot, "public");
  const distClientDir = resolve(appRoot, "dist", "client");

  await rm(resolve(distClientDir, "pages.json"), { force: true });
  await removeSvgFilesRecursively(resolve(distClientDir, "og"));
  await materializeStaticSvgAssets(publicDir, distClientDir);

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
