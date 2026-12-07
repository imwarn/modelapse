/**
 * [INPUT]: depends on node:fs/promises, node:os, node:path, vitest, and ../../../scripts/lint-architecture.mjs
 * [OUTPUT]: verifies repository architectural linter passes on the live repo and catches synthetic violations (transport in adapter, client museum-snapshot import, retired route import, external CDN, legacy dep)
 * [POS]: apps/web/test regression suite guaranteeing executable architectural rules stay enforced
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runArchitectureLint } from "../../../scripts/lint-architecture.mjs";

const REPO_ROOT = resolve(import.meta.dirname, "../../..");
const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

describe("architecture lint", () => {
  it("passes cleanly on the current repository", () => {
    const result = runArchitectureLint(REPO_ROOT);
    expect(result.violations).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it("catches transport calls in adapters, client snapshot imports, retired imports, external CDNs, and wrangler/node drift", async () => {
    const dir = await mkdtemp(join(tmpdir(), "modelapse-lint-test-"));
    tempDirs.push(dir);

    await Promise.all([
      mkdir(join(dir, "packages/provider-openai/src"), { recursive: true }),
      mkdir(join(dir, "apps/web/src/components"), { recursive: true }),
      mkdir(join(dir, "apps/web/src/pages"), { recursive: true }),
      mkdir(join(dir, "apps/cli/src"), { recursive: true }),
    ]);

    await Promise.all([
      writeFile(
        join(dir, "packages/provider-openai/src/bad.ts"),
        'import https from "node:https";\nexport async function run() { return fetch("https://example.com"); }\nvoid https;\n',
        "utf8",
      ),
      writeFile(
        join(dir, "apps/web/src/components/BadCard.tsx"),
        'import { MUSEUM_CATALOG } from "../generated/museum-snapshot";\nimport { oldFn } from "../routes/legacy";\nexport const url = "https://fonts.googleapis.com/css2";\nexport { MUSEUM_CATALOG, oldFn };\n',
        "utf8",
      ),
      writeFile(
        join(dir, "apps/web/src/pages/__root.tsx"),
        'import "../styles/a.css?url";\nimport "../styles/b.css?url";\n',
        "utf8",
      ),
      writeFile(
        join(dir, "apps/cli/src/og-png.ts"),
        'export const opts = { font: { loadSystemFonts: true } };\nexport const sorted = (xs: string[]) => xs.sort((a, b) => a.localeCompare(b));\n',
        "utf8",
      ),
      writeFile(join(dir, "GEMINI.md"), "x".repeat(3000), "utf8"),
      writeFile(join(dir, "apps/web/GEMINI.md"), "# nested\n", "utf8"),
      writeFile(
        join(dir, "wrangler.jsonc"),
        '{"name":"wrong","workers_dev":true,"assets":{"html_handling":"auto-trailing-slash"}}\n',
        "utf8",
      ),
      writeFile(join(dir, ".node-version"), "22\n", "utf8"),
      writeFile(
        join(dir, "package.json"),
        JSON.stringify({
          engines: { node: ">=20" },
          workspaces: ["apps/web"],
        }),
        "utf8",
      ),
      writeFile(
        join(dir, "apps/web/package.json"),
        JSON.stringify({
          dependencies: { "@modelapse/database": "*" },
        }),
        "utf8",
      ),
    ]);

    const result = runArchitectureLint(dir);
    expect(result.ok).toBe(false);
    const rules = new Set(result.violations.map((v) => v.rule));
    expect(rules.has("provider-adapter-no-transport")).toBe(true);
    expect(rules.has("web-snapshot-server-only")).toBe(true);
    expect(rules.has("web-no-retired-imports")).toBe(true);
    expect(rules.has("web-no-external-cdn")).toBe(true);
    expect(rules.has("web-single-css-entrypoint")).toBe(true);
    expect(rules.has("og-png-no-system-fonts")).toBe(true);
    expect(rules.has("wrangler-config-invariant")).toBe(true);
    expect(rules.has("node-version-alignment")).toBe(true);
    expect(rules.has("active-workspace-no-legacy-deps")).toBe(true);
    expect(rules.has("no-locale-compare-in-cli")).toBe(true);
    expect(rules.has("root-instruction-byte-budget")).toBe(true);
    expect(rules.has("no-nested-agent-instruction-files")).toBe(true);
  });
});
