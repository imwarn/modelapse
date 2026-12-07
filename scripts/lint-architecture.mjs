/**
 * [INPUT]: depends on node:fs, node:path, node:url, and typescript (Compiler AST API)
 * [OUTPUT]: exports runArchitectureLint(repoRoot) and runs as CLI entrypoint for `npm run lint`
 * [POS]: repository-wide executable architectural & config invariant linter replacing prose rules across docs/ and GEMINI.md
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  ".output",
  ".wrangler",
  ".vite",
  "coverage",
  ".tanstack",
]);

const TRANSPORT_FORBIDDEN_MODULES = new Set([
  "http",
  "https",
  "http2",
  "net",
  "tls",
  "node:http",
  "node:https",
  "node:http2",
  "node:net",
  "node:tls",
  "undici",
  "axios",
  "got",
  "node-fetch",
]);

const RETIRED_LEGACY_PACKAGES = new Set([
  "@modelapse/database",
  "@modelapse/persistence",
  "@modelapse/control-plane",
  "@modelapse/catalog-admin",
  "@modelapse/api",
  "@modelapse/runner-app",
]);

const SNAPSHOT_ALLOWED_FILES = new Set([
  "apps/web/src/lib/museum-data.ts",
  "apps/web/src/lib/museum-server.ts",
  "apps/web/src/lib/sandbox.ts",
]);

const EXTERNAL_CDN_RE =
  /https?:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|www\.googletagmanager\.com|www\.google-analytics\.com|plausible\.io)/i;

const LOCAL_MACHINE_PATH_RE =
  /(?:\/Users\/[A-Za-z0-9._-]+\/|[A-Z]:\\Users\\[A-Za-z0-9._-]+\\)/;

const RAW_SECRET_RE =
  /(?:sk-ant-[A-Za-z0-9_-]{20,}|sk-proj-[A-Za-z0-9_-]{20,}|AIzaSy[A-Za-z0-9_-]{25,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;

const ROOT_INSTRUCTION_MAX_BYTES = 2_500;
const AGENT_INSTRUCTION_BASENAMES = new Set([
  "GEMINI.md",
  "AGENTS.md",
  "CLAUDE.md",
  ".cursorrules",
]);

function walkFiles(dir, predicate) {
  if (!existsSync(dir)) return [];
  const results = [];
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const fullPath = join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile() && predicate(fullPath)) {
        results.push(fullPath);
      }
    }
  }
  return results.sort();
}

function toPosixRel(repoRoot, filePath) {
  return relative(repoRoot, filePath).split("\\").join("/");
}

function parseTsFile(filePath, sourceText) {
  const ext = extname(filePath).toLowerCase();
  const scriptKind =
    ext === ".tsx"
      ? ts.ScriptKind.TSX
      : ext === ".jsx"
        ? ts.ScriptKind.JSX
        : ext === ".js" || ext === ".mjs" || ext === ".cjs"
          ? ts.ScriptKind.JS
          : ts.ScriptKind.TS;
  return ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.ES2022,
    true,
    scriptKind,
  );
}

function collectModuleSpecifiers(sourceFile) {
  const specifiers = [];
  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text);
    } else if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "require" &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return specifiers;
}

function hasDirectFetchCall(sourceFile) {
  let found = false;
  const visit = (node) => {
    if (found) return;
    if (ts.isCallExpression(node)) {
      const expr = node.expression;
      if (ts.isIdentifier(expr) && expr.text === "fetch") {
        found = true;
        return;
      }
      if (
        ts.isPropertyAccessExpression(expr) &&
        expr.name.text === "fetch" &&
        ts.isIdentifier(expr.expression) &&
        (expr.expression.text === "globalThis" || expr.expression.text === "window")
      ) {
        found = true;
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

function stripJsonComments(text) {
  let out = "";
  let inString = false;
  let escape = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (inString) {
      out += ch;
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === '"') {
        inString = false;
      }
      i += 1;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out.replace(/,\s*([}\]])/g, "$1");
}

function parseJsonc(filePath) {
  if (!existsSync(filePath)) return null;
  const raw = readFileSync(filePath, "utf8");
  return JSON.parse(stripJsonComments(raw));
}

function isTsLike(filePath) {
  const ext = extname(filePath).toLowerCase();
  return ext === ".ts" || ext === ".tsx" || ext === ".mts" || ext === ".js" || ext === ".mjs";
}

function isRetiredWebFile(rel) {
  return (
    rel.startsWith("apps/web/src/routes/") ||
    rel === "apps/web/src/modelapse.ts"
  );
}

/**
 * @param {string} repoRoot
 * @returns {{ ok: boolean, violations: Array<{ rule: string, file: string, message: string }> }}
 */
export function runArchitectureLint(repoRoot) {
  const violations = [];
  const root = resolve(repoRoot);

  // Rule 1: ADR-0002 — Provider adapters must remain transport-free (AST)
  const providerTargets = [
    ...walkFiles(join(root, "packages/provider-adapter/src"), isTsLike),
    ...walkFiles(join(root, "packages/provider-openai/src"), isTsLike),
    ...walkFiles(join(root, "packages/provider-deepseek/src"), isTsLike),
    ...walkFiles(join(root, "packages/provider-anthropic/src"), isTsLike),
  ];
  const compatAdapter = join(root, "apps/cli/src/openai-compatible.ts");
  if (existsSync(compatAdapter)) providerTargets.push(compatAdapter);

  for (const filePath of providerTargets) {
    const rel = toPosixRel(root, filePath);
    const sf = parseTsFile(filePath, readFileSync(filePath, "utf8"));
    for (const spec of collectModuleSpecifiers(sf)) {
      if (TRANSPORT_FORBIDDEN_MODULES.has(spec)) {
        violations.push({
          rule: "provider-adapter-no-transport",
          file: rel,
          message: `Provider adapter imports network transport module "${spec}" (violates transport-free adapter boundary)`,
        });
      }
    }
    if (hasDirectFetchCall(sf)) {
      violations.push({
        rule: "provider-adapter-no-transport",
        file: rel,
        message: "Provider adapter calls fetch() directly; route all network IO through EvidenceTransport",
      });
    }
  }

  // Rule 2 & 3 & 5: Active apps/web/src boundary checks (AST + CDN check)
  const webSrcFiles = walkFiles(join(root, "apps/web/src"), (f) => {
    const ext = extname(f).toLowerCase();
    return isTsLike(f) || ext === ".css";
  });

  for (const filePath of webSrcFiles) {
    const rel = toPosixRel(root, filePath);
    if (isRetiredWebFile(rel)) continue;
    const text = readFileSync(filePath, "utf8");

    // Rule 5: No external CDNs or third-party trackers in active web source
    if (rel !== "apps/web/src/generated/museum-snapshot.ts") {
      const cdnMatch = EXTERNAL_CDN_RE.exec(text);
      if (cdnMatch) {
        violations.push({
          rule: "web-no-external-cdn",
          file: rel,
          message: `Active web source references forbidden external CDN/tracker URL "${cdnMatch[0]}"`,
        });
      }
    }

    if (!isTsLike(filePath)) continue;
    const sf = parseTsFile(filePath, text);
    for (const spec of collectModuleSpecifiers(sf)) {
      // Rule 2: museum-snapshot.ts is server-only
      if (
        spec.includes("museum-snapshot") &&
        !SNAPSHOT_ALLOWED_FILES.has(rel)
      ) {
        violations.push({
          rule: "web-snapshot-server-only",
          file: rel,
          message: `Client-reachable module imports "${spec}"; museum-snapshot.ts must only be imported by server modules (${[...SNAPSHOT_ALLOWED_FILES].join(", ")})`,
        });
      }

      // Rule 3: Active web code must never import retired v0.28 src/routes or src/modelapse
      if (/(?:^|\/)(?:routes\/|modelapse(?:\.[cm]?[jt]s)?$)/.test(spec)) {
        violations.push({
          rule: "web-no-retired-imports",
          file: rel,
          message: `Active web file imports retired legacy module "${spec}"`,
        });
      }
    }
  }

  // Rule 3b: apps/web/tsconfig.json must exclude retired src/routes and src/modelapse.ts
  const webTsconfigPath = join(root, "apps/web/tsconfig.json");
  if (existsSync(webTsconfigPath)) {
    const webTsconfig = parseJsonc(webTsconfigPath);
    const excludes = Array.isArray(webTsconfig?.exclude)
      ? webTsconfig.exclude
      : [];
    for (const requiredExclude of ["src/routes", "src/modelapse.ts"]) {
      if (!excludes.includes(requiredExclude)) {
        violations.push({
          rule: "web-tsconfig-excludes-retired",
          file: "apps/web/tsconfig.json",
          message: `apps/web/tsconfig.json exclude list must contain "${requiredExclude}"`,
        });
      }
    }
  }

  // Rule 4: Active workspaces must not depend on or import retired legacy packages
  const rootPkgPath = join(root, "package.json");
  if (existsSync(rootPkgPath)) {
    const rootPkg = JSON.parse(readFileSync(rootPkgPath, "utf8"));
    const workspaces = Array.isArray(rootPkg.workspaces)
      ? rootPkg.workspaces
      : [];

    for (const ws of workspaces) {
      const wsPkgPath = join(root, ws, "package.json");
      if (existsSync(wsPkgPath)) {
        const wsPkg = JSON.parse(readFileSync(wsPkgPath, "utf8"));
        for (const depField of ["dependencies", "devDependencies", "peerDependencies"]) {
          const deps = wsPkg[depField];
          if (!deps || typeof deps !== "object") continue;
          for (const depName of Object.keys(deps)) {
            if (RETIRED_LEGACY_PACKAGES.has(depName)) {
              violations.push({
                rule: "active-workspace-no-legacy-deps",
                file: `${ws}/package.json`,
                message: `Active workspace depends on retired legacy package "${depName}"`,
              });
            }
          }
        }
      }

      const wsSrcFiles = walkFiles(join(root, ws, "src"), isTsLike);
      for (const filePath of wsSrcFiles) {
        const rel = toPosixRel(root, filePath);
        if (isRetiredWebFile(rel)) continue;
        const sf = parseTsFile(filePath, readFileSync(filePath, "utf8"));
        for (const spec of collectModuleSpecifiers(sf)) {
          if (RETIRED_LEGACY_PACKAGES.has(spec)) {
            violations.push({
              rule: "active-workspace-no-legacy-imports",
              file: rel,
              message: `Active workspace source imports retired legacy package "${spec}"`,
            });
          }
        }
      }
    }

    // Rule 7a: Node version alignment across .node-version, package.json, and CI
    const nodeVersionPath = join(root, ".node-version");
    if (existsSync(nodeVersionPath)) {
      const pinnedMajor = readFileSync(nodeVersionPath, "utf8").trim();
      const enginesNode = rootPkg.engines?.node ?? "";
      if (!enginesNode.includes(pinnedMajor)) {
        violations.push({
          rule: "node-version-alignment",
          file: "package.json",
          message: `package.json engines.node ("${enginesNode}") does not align with .node-version ("${pinnedMajor}")`,
        });
      }
      const ciPath = join(root, ".github/workflows/ci.yml");
      if (existsSync(ciPath)) {
        const ciText = readFileSync(ciPath, "utf8");
        const match = /node-version:\s*["']?(\d+)["']?/.exec(ciText);
        if (!match || match[1] !== pinnedMajor) {
          violations.push({
            rule: "node-version-alignment",
            file: ".github/workflows/ci.yml",
            message: `CI node-version (${match?.[1] ?? "missing"}) does not match .node-version ("${pinnedMajor}")`,
          });
        }
      }
    }
  }

  // Rule 6: Single CSS entrypoint in __root.tsx & Vite plugin ordering
  const rootPagePath = join(root, "apps/web/src/pages/__root.tsx");
  if (existsSync(rootPagePath)) {
    const sf = parseTsFile(rootPagePath, readFileSync(rootPagePath, "utf8"));
    const cssImports = collectModuleSpecifiers(sf).filter((spec) =>
      spec.includes(".css"),
    );
    if (cssImports.length !== 1 || !cssImports[0]?.endsWith("app.css?url")) {
      violations.push({
        rule: "web-single-css-entrypoint",
        file: "apps/web/src/pages/__root.tsx",
        message: `__root.tsx must import exactly one stylesheet ("../styles/app.css?url"), found: ${JSON.stringify(cssImports)}`,
      });
    }
  }

  const viteConfigPath = join(root, "apps/web/vite.config.ts");
  if (existsSync(viteConfigPath)) {
    const viteText = readFileSync(viteConfigPath, "utf8");
    if (!/routesDirectory:\s*["']pages["']/.test(viteText)) {
      violations.push({
        rule: "web-vite-routes-directory",
        file: "apps/web/vite.config.ts",
        message: 'vite.config.ts must configure routesDirectory: "pages"',
      });
    }
    const tsIdx = viteText.indexOf("tanstackStart(");
    const reactIdx = viteText.indexOf("viteReact(");
    if (tsIdx === -1 || reactIdx === -1 || tsIdx > reactIdx) {
      violations.push({
        rule: "web-vite-plugin-order",
        file: "apps/web/vite.config.ts",
        message: "vite.config.ts must register tanstackStart() before viteReact()",
      });
    }
  }

  // Rule 7b: Cloudflare wrangler.jsonc parity (root & apps/web)
  for (const relWrangler of ["wrangler.jsonc", "apps/web/wrangler.jsonc"]) {
    const full = join(root, relWrangler);
    if (!existsSync(full)) continue;
    const cfg = parseJsonc(full);
    if (cfg?.name !== "modelapse") {
      violations.push({
        rule: "wrangler-config-invariant",
        file: relWrangler,
        message: `Expected worker name "modelapse", got ${JSON.stringify(cfg?.name)}`,
      });
    }
    if (cfg?.workers_dev !== false) {
      violations.push({
        rule: "wrangler-config-invariant",
        file: relWrangler,
        message: "workers_dev must be false to prevent duplicate preview domain indexing",
      });
    }
    const assets = cfg?.assets;
    if (assets?.html_handling !== "drop-trailing-slash") {
      violations.push({
        rule: "wrangler-config-invariant",
        file: relWrangler,
        message: 'assets.html_handling must be "drop-trailing-slash"',
      });
    }
  }

  // Rule 7c: Static asset _headers security & immutable cache invariants
  const headersPath = join(root, "apps/web/public/_headers");
  if (existsSync(headersPath)) {
    const headersText = readFileSync(headersPath, "utf8");
    const requiredSnippets = [
      "X-Frame-Options: DENY",
      "X-Content-Type-Options: nosniff",
      "/sandbox/*.svg",
      "Content-Security-Policy: default-src 'none'",
      "Cache-Control: public, max-age=31536000, immutable",
    ];
    for (const snippet of requiredSnippets) {
      if (!headersText.includes(snippet)) {
        violations.push({
          rule: "web-headers-invariant",
          file: "apps/web/public/_headers",
          message: `apps/web/public/_headers is missing required security/cache rule: ${snippet}`,
        });
      }
    }
  }

  // Rule 8: Deterministic OG PNG rasterization must disable system fonts
  const ogPngPath = join(root, "apps/cli/src/og-png.ts");
  if (existsSync(ogPngPath)) {
    const ogPngText = readFileSync(ogPngPath, "utf8");
    if (!/loadSystemFonts:\s*false/.test(ogPngText)) {
      violations.push({
        rule: "og-png-no-system-fonts",
        file: "apps/cli/src/og-png.ts",
        message: "og-png.ts must set loadSystemFonts: false for deterministic cross-OS rendering",
      });
    }
  }

  // Rule 9 & 10: No hardcoded local machine paths & no raw secret leaks
  const scanRoots = [
    join(root, "apps/cli/src"),
    join(root, "apps/web/src"),
    join(root, "apps/web/scripts"),
    join(root, "scripts"),
    join(root, "content"),
    join(root, "docs"),
    join(root, ".github"),
  ];
  const scanFiles = [
    ...scanRoots.flatMap((dir) =>
      walkFiles(dir, (f) => {
        const ext = extname(f).toLowerCase();
        return [".ts", ".tsx", ".js", ".mjs", ".json", ".yml", ".yaml", ".md", ".css"].includes(ext);
      }),
    ),
    ...["GEMINI.md", "README.md", "CONTRIBUTING.md"]
      .map((f) => join(root, f))
      .filter((f) => existsSync(f)),
  ];

  for (const filePath of scanFiles) {
    const rel = toPosixRel(root, filePath);
    if (
      rel === "scripts/lint-architecture.mjs" ||
      rel === "apps/web/src/generated/museum-snapshot.ts" ||
      isRetiredWebFile(rel)
    ) {
      continue;
    }
    const text = readFileSync(filePath, "utf8");
    if (!rel.startsWith("content/") && LOCAL_MACHINE_PATH_RE.test(text)) {
      violations.push({
        rule: "no-hardcoded-local-paths",
        file: rel,
        message: "File contains hardcoded local user home directory path",
      });
    }
    if (RAW_SECRET_RE.test(text)) {
      violations.push({
        rule: "no-committed-secrets",
        file: rel,
        message: "File appears to contain a raw API key or private key PEM block",
      });
    }
  }

  // Rule 11 (from ablation failure mode #3): Deterministic code-point sorting in apps/cli/src (no localeCompare)
  const cliSrcFiles = walkFiles(join(root, "apps/cli/src"), isTsLike);
  for (const filePath of cliSrcFiles) {
    const rel = toPosixRel(root, filePath);
    const sf = parseTsFile(filePath, readFileSync(filePath, "utf8"));
    let usesLocaleCompare = false;
    const visitLc = (node) => {
      if (usesLocaleCompare) return;
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === "localeCompare"
      ) {
        usesLocaleCompare = true;
        return;
      }
      ts.forEachChild(node, visitLc);
    };
    visitLc(sf);
    if (usesLocaleCompare) {
      violations.push({
        rule: "no-locale-compare-in-cli",
        file: rel,
        message: "Use deterministic compareCodePoint from @modelapse/domain instead of locale-sensitive localeCompare()",
      });
    }
  }

  // Rule 12 (from ablation failure mode #4): Forbid nested agent-instruction files & bound root GEMINI.md size
  const allAgentDocs = walkFiles(root, (f) => {
    const base = f.split(/[\\/]/).pop() ?? "";
    return AGENT_INSTRUCTION_BASENAMES.has(base) || base.toLowerCase().endsWith(".mdc");
  });
  for (const filePath of allAgentDocs) {
    const rel = toPosixRel(root, filePath);
    if (rel === "GEMINI.md") {
      const sizeBytes = Buffer.byteLength(readFileSync(filePath, "utf8"), "utf8");
      if (sizeBytes > ROOT_INSTRUCTION_MAX_BYTES) {
        violations.push({
          rule: "root-instruction-byte-budget",
          file: rel,
          message: `Root GEMINI.md is ${sizeBytes} bytes (budget <= ${ROOT_INSTRUCTION_MAX_BYTES} bytes); move enforceable rules into lint/tests`,
        });
      }
    } else {
      violations.push({
        rule: "no-nested-agent-instruction-files",
        file: rel,
        message: "Nested agent instruction/rule files cause doc churn without quality gain; enforce invariants in code/tests instead",
      });
    }
  }

  return {
    ok: violations.length === 0,
    violations,
  };
}

const isMain =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const repoRoot = resolve(fileURLToPath(import.meta.url), "..", "..");
  const result = runArchitectureLint(repoRoot);
  if (!result.ok) {
    console.error(
      `Architecture lint failed (${result.violations.length} violation(s)):\n` +
        result.violations
          .map((v) => `  [${v.rule}] ${v.file}: ${v.message}`)
          .join("\n"),
    );
    process.exit(1);
  }
  console.log("Architecture lint passed (0 violations).");
}
