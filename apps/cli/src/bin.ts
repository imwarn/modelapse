#!/usr/bin/env node
/**
 * [INPUT]: 依赖 node:crypto、node:fs/promises、node:path、@modelapse/domain、@modelapse/evidence-transport、@modelapse/provider-openai 与本地 ./schema.js、./openai-compatible.js、./capture.js、./sources.js、./compiler.js
 * [OUTPUT]: 提供 modelapse 可执行 CLI（validate、build-site、capture（含 Responses API、--reasoning-effort、环境变量签名密钥自动加载与防静默重定向守卫）、import-relic、sources archive、--help）并导出 runCli 函数便于测试
 * [POS]: apps/cli 的命令行调度入口，负责参数解析、仓库根目录探测与标准输出/退出码控制
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { createPrivateKey, createPublicKey } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type {
  ExecutionPath,
  ExhibitRenderMode,
  ExhibitVerdict,
  ProvenanceTier,
} from "@modelapse/domain";
import {
  EnvironmentCredentialResolver,
  type FetchLike,
} from "@modelapse/evidence-transport";
import { OpenAIResponsesAdapter } from "@modelapse/provider-openai";
import {
  captureLiveExhibit,
  createRelicExhibit,
  resolvePrivateKeyPemFromEnv,
} from "./capture.js";
import { compileMuseumSiteData, validateMuseumRepository } from "./compiler.js";
import {
  OPENAI_COMPATIBLE_PRESETS,
  createOpenAiCompatibleAdapter,
  createPresetOpenAiCompatibleAdapter,
  isOpenAiResponsesOnlyModel,
  type OpenAiCompatiblePresetName,
} from "./openai-compatible.js";
import { signingKeyRegistrySchema, templateListSchema } from "./schema.js";
import { archiveMuseumSources } from "./sources.js";

/* ========================================================================== */
/* Argument Parsing & Default Repo Root Discovery                             */
/* ========================================================================== */

interface ParsedArgs {
  readonly command: string;
  readonly subcommand?: string | undefined;
  readonly flags: ReadonlyMap<string, string | boolean>;
}

function parseCliArgs(argv: readonly string[]): ParsedArgs {
  const command = argv[0] ?? "--help";
  const subcommand =
    argv[1] && !argv[1].startsWith("-") ? argv[1] : undefined;
  const startIdx = subcommand ? 2 : 1;
  const flags = new Map<string, string | boolean>();

  for (let i = startIdx; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token) continue;
    if (token === "-h" || token === "--help") {
      flags.set("help", true);
      continue;
    }
    if (!token.startsWith("--")) continue;

    const eqIndex = token.indexOf("=");
    if (eqIndex !== -1) {
      flags.set(token.slice(2, eqIndex), token.slice(eqIndex + 1));
      continue;
    }

    const key = token.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      flags.set(key, next);
      i += 1;
    } else {
      flags.set(key, true);
    }
  }

  return { command, subcommand, flags };
}

function getStringFlag(
  flags: ReadonlyMap<string, string | boolean>,
  name: string,
): string | undefined {
  const value = flags.get(name);
  return typeof value === "string" ? value : undefined;
}

function requireStringFlag(
  flags: ReadonlyMap<string, string | boolean>,
  name: string,
): string {
  const value = getStringFlag(flags, name);
  if (!value) {
    throw new Error(`Missing required option --${name}`);
  }
  return value;
}

async function exists(targetPath: string): Promise<boolean> {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function resolveRepoRoot(explicitRoot: string | undefined): Promise<string> {
  if (explicitRoot) {
    return resolve(explicitRoot);
  }

  let current = process.cwd();
  for (let depth = 0; depth < 6; depth += 1) {
    if (await exists(resolve(current, "content", "eras", "index.json"))) {
      return current;
    }
    const parent = resolve(current, "..");
    if (parent === current) break;
    current = parent;
  }

  return process.cwd();
}

function isPresetName(value: string): value is OpenAiCompatiblePresetName {
  return Object.prototype.hasOwnProperty.call(OPENAI_COMPATIBLE_PRESETS, value);
}

/* ========================================================================== */
/* Usage Guide                                                                */
/* ========================================================================== */

const HELP_TEXT = `Modelapse Museum CLI (@modelapse/cli)

Usage:
  modelapse validate [--root <dir>]
  modelapse build-site [--root <dir>] [--no-generated-ts]
  modelapse capture --provider <slug> --model <id> --template <slug> [options]
  modelapse import-relic --id <id> --model-slug <slug> --template <slug> --captured-at <iso> [options]
  modelapse sources archive [--root <dir>] [--dry-run] [--wayback] [--timeout-ms <ms>]
  modelapse --help

Subcommands:
  validate         Validate content/{eras,templates,models,exhibits,journal,sources} schemas and cross-references.
  build-site       Compile content/ into apps/web/public/vault CAS, apps/web/public/data/*.json,
                   apps/web/public/og/*.{svg,png} posters, apps/web/public/llms*.txt GEO indexes,
                   and apps/web/src/generated/museum-snapshot.ts.
  capture          Capture a live exhibit via an OpenAI-compatible provider (presets: openai, deepseek,
                   openrouter, qwen, gemini, ollama) and seal with Ed25519 + SHA-256.
  import-relic     Seal a Tier 3 archival relic or Tier 4 cultural witness exhibit JSON entry.
  sources archive  Scan external notice/reference URLs across content/, compute SHA-256 digests,
                   detect 404 link rot, optionally resolve Wayback snapshots, and update content/sources.json.

Common options:
  --root <dir>             Repository root directory (auto-detected if omitted)
  --out <file>             Write JSON output to file instead of stdout
  --stream                 Use SSE streaming aggregation during capture (prevents long-reasoning gateway timeouts)
  --api-mode <mode>        OpenAI API mode: chat | responses (auto-selects responses for o3-pro*/gpt-5-pro*)
  --reasoning-effort <lvl> Reasoning effort for thinking models (low | medium | high | xhigh)
  --key-file <file>        Ed25519 private key PEM file (falls back to MODELAPSE_SIGNING_KEY_PEM_B64 env)
  --key-env <var>          Custom env var holding raw or base64 Ed25519 private key PEM
  --api-version <ver>      Optional query api-version (e.g. classic Azure OpenAI endpoints)
  --auth-header <name>     Use custom auth header (e.g. api-key) instead of Bearer
  --expected-model <id>    Expected returned model ID for silent-reroute guard (defaults to --model)
  --strict-model-match     Fail closed if returned model diverges from requested/expected model (default on)
  --no-strict-model-match  Disable fail-closed returned model identity verification
  --timeout-ms <ms>        Request timeout in milliseconds (capture / sources archive)
  --no-generated-ts        Skip writing apps/web/src/generated/museum-snapshot.ts (build-site)
`;

/* ========================================================================== */
/* Subcommand Handlers                                                        */
/* ========================================================================== */

async function writeOrPrintJson(
  outPath: string | undefined,
  payload: unknown,
  stdout: (line: string) => void,
): Promise<void> {
  const json = JSON.stringify(payload, null, 2);
  if (outPath) {
    const resolved = resolve(outPath);
    await mkdir(dirname(resolved), { recursive: true });
    await writeFile(resolved, json + "\n", "utf8");
    stdout(`Wrote ${resolved}`);
    return;
  }
  stdout(json);
}

async function handleValidate(
  flags: ReadonlyMap<string, string | boolean>,
  stdout: (line: string) => void,
  stderr: (line: string) => void,
): Promise<number> {
  const repoRoot = await resolveRepoRoot(getStringFlag(flags, "root"));
  const result = await validateMuseumRepository(repoRoot);
  if (!result.ok || !result.data) {
    stderr(`Validation failed (${result.errors.length} error(s)):`);
    for (const error of result.errors) {
      stderr(`  - ${error}`);
    }
    return 1;
  }

  stdout(
    `Valid museum content at ${repoRoot}: ` +
      `${result.data.eras.length} eras, ` +
      `${result.data.models.length} models, ` +
      `${result.data.templates.length} templates, ` +
      `${result.data.exhibits.length} exhibits, ` +
      `${result.data.journals.length} journals.`,
  );
  return 0;
}

async function handleBuildSite(
  flags: ReadonlyMap<string, string | boolean>,
  stdout: (line: string) => void,
): Promise<number> {
  const repoRoot = await resolveRepoRoot(getStringFlag(flags, "root"));
  const writeGeneratedTs = flags.get("no-generated-ts") !== true;
  const forceOgPng = flags.get("force-og-png") === true;
  const compiled = await compileMuseumSiteData({
    repoRoot,
    writeGeneratedTs,
    forceOgPng,
  });

  stdout(
    `Compiled museum site at ${repoRoot}: ` +
      `${compiled.catalog.stats.monumentCount} models, ` +
      `${compiled.catalog.stats.templateCount} templates, ` +
      `${compiled.catalog.stats.exhibitCount} exhibits, ` +
      `${compiled.ogCardCount} OG cards (${compiled.ogPngCount} PNG: ${compiled.ogPngRasterizedCount} rasterized, ${compiled.ogPngSkippedCount} cached) + llms.txt -> ` +
      `${compiled.dataDir}, ${compiled.vaultDir} & ${compiled.ogDir}` +
      (compiled.generatedTsPath ? ` & ${compiled.generatedTsPath}` : ""),
  );
  return 0;
}

async function resolveRegisteredKeyId(
  repoRoot: string,
  privateKeyPem: string,
): Promise<string | undefined> {
  try {
    const raw = JSON.parse(
      await readFile(resolve(repoRoot, "content", "signing-keys.json"), "utf8"),
    ) as unknown;
    const registry = signingKeyRegistrySchema.parse(raw);
    const derivedPublicPem = createPublicKey(createPrivateKey(privateKeyPem))
      .export({ type: "spki", format: "pem" })
      .toString()
      .trim();
    return registry.keys.find(
      (entry) => entry.publicKeyPem.trim() === derivedPublicPem,
    )?.keyId;
  } catch {
    return undefined;
  }
}

async function handleCapture(
  flags: ReadonlyMap<string, string | boolean>,
  stdout: (line: string) => void,
  runtime: {
    readonly fetch?: FetchLike | undefined;
    readonly env?: Readonly<Record<string, string | undefined>> | undefined;
  } = {},
): Promise<number> {
  const repoRoot = await resolveRepoRoot(getStringFlag(flags, "root"));
  const providerSlug = requireStringFlag(flags, "provider");
  const requestedModel = requireStringFlag(flags, "model");
  const templateSlug = requireStringFlag(flags, "template");
  const modelSlug =
    getStringFlag(flags, "model-slug") ??
    requestedModel.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const templatesRaw = JSON.parse(
    await readFile(resolve(repoRoot, "content", "templates", "index.json"), "utf8"),
  ) as unknown;
  const templates = templateListSchema.parse(templatesRaw);
  const template = templates.find((item) => item.slug === templateSlug);
  if (!template) {
    throw new Error(`Unknown template slug "${templateSlug}"`);
  }

  const baseUrlOverride = getStringFlag(flags, "base-url");
  const displayNameOverride = getStringFlag(flags, "display-name");
  const executionPathOverride = getStringFlag(flags, "execution-path") as
    | ExecutionPath
    | undefined;
  const credentialEnvOverride = getStringFlag(flags, "api-key-env");
  const apiVersionOverride = getStringFlag(flags, "api-version");
  const authHeaderOverride = getStringFlag(flags, "auth-header");
  const streamEnabled = flags.get("stream") === true;
  const timeoutRaw = getStringFlag(flags, "timeout-ms");
  const timeoutMs =
    timeoutRaw !== undefined && Number.isFinite(Number(timeoutRaw))
      ? Number(timeoutRaw)
      : undefined;

  const apiModeRaw = getStringFlag(flags, "api-mode");
  if (
    apiModeRaw !== undefined &&
    apiModeRaw !== "auto" &&
    apiModeRaw !== "chat" &&
    apiModeRaw !== "responses"
  ) {
    throw new Error(
      `Invalid --api-mode "${apiModeRaw}" (expected "auto", "chat", or "responses")`,
    );
  }
  const isOpenAiFamilyProvider =
    providerSlug === "openai" || providerSlug === "azure-openai";
  const resolvedApiMode: "chat" | "responses" =
    apiModeRaw === "chat" || apiModeRaw === "responses"
      ? apiModeRaw
      : isOpenAiFamilyProvider && isOpenAiResponsesOnlyModel(requestedModel)
        ? "responses"
        : "chat";

  const defaultAzureExecutionPath: ExecutionPath | undefined =
    providerSlug === "azure-openai" ? "cloud_hosted" : undefined;
  const defaultAzureCredentialEnv =
    providerSlug === "azure-openai" ? "AZURE_OPENAI_API_KEY" : undefined;
  const resolvedCredentialEnv =
    credentialEnvOverride ?? defaultAzureCredentialEnv;

  const adapter =
    resolvedApiMode === "responses"
      ? new OpenAIResponsesAdapter({
          ...(providerSlug === "openai"
            ? baseUrlOverride
              ? { baseUrl: baseUrlOverride }
              : {}
            : { baseUrl: requireStringFlag(flags, "base-url") }),
          providerSlug,
          executionPath:
            executionPathOverride ??
            defaultAzureExecutionPath ??
            "first_party_direct",
          credentialName: resolvedCredentialEnv ?? "OPENAI_API_KEY",
          ...(authHeaderOverride ? { authHeader: authHeaderOverride } : {}),
          ...(apiVersionOverride ? { apiVersion: apiVersionOverride } : {}),
          ...(streamEnabled ? { stream: true } : {}),
        })
      : isPresetName(providerSlug)
        ? createPresetOpenAiCompatibleAdapter(providerSlug, {
            ...(baseUrlOverride ? { baseUrl: baseUrlOverride } : {}),
            ...(displayNameOverride ? { displayName: displayNameOverride } : {}),
            ...(executionPathOverride ? { executionPath: executionPathOverride } : {}),
            ...(credentialEnvOverride ? { credentialName: credentialEnvOverride } : {}),
            ...(authHeaderOverride ? { authHeader: authHeaderOverride } : {}),
            ...(apiVersionOverride ? { apiVersion: apiVersionOverride } : {}),
            ...(streamEnabled ? { stream: true } : {}),
          })
        : createOpenAiCompatibleAdapter({
            slug: providerSlug,
            displayName: displayNameOverride ?? providerSlug,
            baseUrl: requireStringFlag(flags, "base-url"),
            executionPath:
              executionPathOverride ??
              defaultAzureExecutionPath ??
              "first_party_direct",
            ...(resolvedCredentialEnv
              ? { credentialName: resolvedCredentialEnv }
              : {}),
            ...(authHeaderOverride ? { authHeader: authHeaderOverride } : {}),
            ...(apiVersionOverride ? { apiVersion: apiVersionOverride } : {}),
            ...(streamEnabled ? { stream: true } : {}),
          });

  const keyFile = getStringFlag(flags, "key-file");
  const keyEnv = getStringFlag(flags, "key-env");
  const privateKeyPem = keyFile
    ? await readFile(resolve(keyFile), "utf8")
    : resolvePrivateKeyPemFromEnv({
        ...(runtime.env ? { env: runtime.env } : {}),
        ...(keyEnv ? { envVarName: keyEnv } : {}),
      });

  const temperatureRaw = getStringFlag(flags, "temperature");
  const maxTokensRaw = getStringFlag(flags, "max-tokens");
  const reasoningEffortRaw = getStringFlag(flags, "reasoning-effort");
  const runConfig =
    temperatureRaw !== undefined ||
    maxTokensRaw !== undefined ||
    reasoningEffortRaw !== undefined
      ? {
          ...(temperatureRaw !== undefined
            ? { temperature: Number(temperatureRaw) }
            : {}),
          ...(maxTokensRaw !== undefined
            ? { maxOutputTokens: Number(maxTokensRaw) }
            : {}),
          ...(reasoningEffortRaw !== undefined
            ? { reasoningEffort: reasoningEffortRaw }
            : {}),
        }
      : undefined;

  const id = getStringFlag(flags, "id");
  const tier = getStringFlag(flags, "tier") as ProvenanceTier | undefined;
  const verdict = getStringFlag(flags, "verdict") as ExhibitVerdict | undefined;
  const collector = getStringFlag(flags, "collector");
  const explicitKeyId = getStringFlag(flags, "key-id");
  const keyId =
    explicitKeyId ??
    (privateKeyPem
      ? await resolveRegisteredKeyId(repoRoot, privateKeyPem)
      : undefined);
  const weightsRevision = getStringFlag(flags, "weights-revision");
  const expectedModel = getStringFlag(flags, "expected-model");
  const strictFlag = flags.get("strict-model-match");
  const strictModelMatch =
    flags.get("no-strict-model-match") === true ||
    strictFlag === "false" ||
    strictFlag === "0"
      ? false
      : true;

  const result = await captureLiveExhibit({
    adapter,
    modelSlug,
    requestedModel,
    template,
    ...(id ? { id } : {}),
    ...(runConfig ? { runConfig } : {}),
    ...(tier ? { provenanceTier: tier } : {}),
    ...(verdict ? { verdict } : {}),
    ...(collector ? { collector } : {}),
    ...(privateKeyPem ? { privateKeyPem } : {}),
    ...(keyId ? { keyId } : {}),
    ...(weightsRevision ? { weightsRevision } : {}),
    ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    ...(runtime.env
      ? { credentials: new EnvironmentCredentialResolver(runtime.env) }
      : {}),
    ...(runtime.fetch ? { fetch: runtime.fetch } : {}),
    strictModelMatch,
    ...(expectedModel ? { expectedModel } : {}),
  });

  await writeOrPrintJson(getStringFlag(flags, "out"), result.exhibit, stdout);
  return 0;
}

async function handleImportRelic(
  flags: ReadonlyMap<string, string | boolean>,
  stdout: (line: string) => void,
): Promise<number> {
  const id = requireStringFlag(flags, "id");
  const modelSlug = requireStringFlag(flags, "model-slug");
  const templateSlug = requireStringFlag(flags, "template");
  const capturedAt = requireStringFlag(flags, "captured-at");

  const payloadFile = getStringFlag(flags, "payload-file");
  const payload = payloadFile
    ? await readFile(resolve(payloadFile), "utf8")
    : requireStringFlag(flags, "payload");

  let renderMode = getStringFlag(flags, "render-mode") as
    | ExhibitRenderMode
    | undefined;
  if (!renderMode) {
    const repoRoot = await resolveRepoRoot(getStringFlag(flags, "root"));
    const templatesRaw = JSON.parse(
      await readFile(resolve(repoRoot, "content", "templates", "index.json"), "utf8"),
    ) as unknown;
    const templates = templateListSchema.parse(templatesRaw);
    const matched = templates.find((item) => item.slug === templateSlug);
    if (!matched) {
      throw new Error(
        `Template "${templateSlug}" not found; specify --render-mode explicitly`,
      );
    }
    renderMode = matched.renderMode;
  }

  const tier = getStringFlag(flags, "tier") as
    | "tier3_relic"
    | "tier4_witness"
    | undefined;
  const verdict = getStringFlag(flags, "verdict") as ExhibitVerdict | undefined;
  const collector = getStringFlag(flags, "collector");
  const requestedModel = getStringFlag(flags, "requested-model");
  const sourceUrl = getStringFlag(flags, "source-url");
  const weightsRevision = getStringFlag(flags, "weights-revision");

  const exhibit = createRelicExhibit({
    id,
    modelSlug,
    templateSlug,
    capturedAt,
    renderMode,
    payload,
    title: {
      zh: getStringFlag(flags, "title-zh") ?? `${modelSlug} 历史原件`,
      en: getStringFlag(flags, "title-en") ?? `${modelSlug} Archival Relic`,
    },
    curatorNote: {
      zh: getStringFlag(flags, "note-zh") ?? "由博物馆考古工作流收录的历史原件。",
      en: getStringFlag(flags, "note-en") ?? "Archival relic sealed via the museum relic workflow.",
    },
    excerpt: {
      zh: getStringFlag(flags, "excerpt-zh") ?? "已退役模型历史原件切片。",
      en: getStringFlag(flags, "excerpt-en") ?? "Preserved primary-source relic from a retired model.",
    },
    ...(tier ? { provenanceTier: tier } : {}),
    ...(verdict ? { verdict } : {}),
    ...(collector ? { collector } : {}),
    ...(requestedModel ? { requestedModel } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(weightsRevision ? { weightsRevision } : {}),
  });

  await writeOrPrintJson(getStringFlag(flags, "out"), exhibit, stdout);
  return 0;
}

async function handleSourcesArchive(
  flags: ReadonlyMap<string, string | boolean>,
  stdout: (line: string) => void,
  stderr: (line: string) => void,
): Promise<number> {
  const repoRoot = await resolveRepoRoot(getStringFlag(flags, "root"));
  const dryRun = flags.get("dry-run") === true;
  const saveWayback = flags.get("wayback") === true;
  const timeoutRaw = getStringFlag(flags, "timeout-ms");
  const timeoutMs = timeoutRaw ? Number(timeoutRaw) : undefined;

  const result = await archiveMuseumSources({
    repoRoot,
    dryRun,
    saveWayback,
    ...(timeoutMs && Number.isFinite(timeoutMs) ? { timeoutMs } : {}),
  });

  stdout(
    `Archived ${result.discoveredCount} external source URL(s): ` +
      `${result.liveCount} live, ${result.movedCount} moved, ${result.deadUrls.length} dead` +
      (result.wroteFile ? ` -> ${result.sourcesPath}` : " (dry-run)"),
  );
  if (result.deadUrls.length > 0) {
    stderr(`Warning: ${result.deadUrls.length} unreachable/404 source URL(s):`);
    for (const deadUrl of result.deadUrls) {
      stderr(`  - ${deadUrl}`);
    }
  }
  return 0;
}

/* ========================================================================== */
/* Public CLI Runner                                                          */
/* ========================================================================== */

export async function runCli(
  argv: readonly string[],
  io: {
    readonly stdout?: (line: string) => void;
    readonly stderr?: (line: string) => void;
    readonly fetch?: FetchLike | undefined;
    readonly env?: Readonly<Record<string, string | undefined>> | undefined;
  } = {},
): Promise<number> {
  const stdout = io.stdout ?? ((line: string) => console.log(line));
  const stderr = io.stderr ?? ((line: string) => console.error(line));
  const { command, subcommand, flags } = parseCliArgs(argv);

  if (
    command === "--help" ||
    command === "-h" ||
    command === "help" ||
    flags.get("help") === true
  ) {
    stdout(HELP_TEXT);
    return 0;
  }

  try {
    switch (command) {
      case "validate":
        return await handleValidate(flags, stdout, stderr);
      case "build-site":
        return await handleBuildSite(flags, stdout);
      case "capture":
        return await handleCapture(flags, stdout, {
          fetch: io.fetch,
          env: io.env,
        });
      case "import-relic":
        return await handleImportRelic(flags, stdout);
      case "archive-sources":
        return await handleSourcesArchive(flags, stdout, stderr);
      case "sources":
        if (subcommand === "archive") {
          return await handleSourcesArchive(flags, stdout, stderr);
        }
        stderr(
          `Unknown sources subcommand "${subcommand ?? ""}". Try "modelapse sources archive".`,
        );
        return 1;
      default:
        stderr(`Unknown command "${command}". Run "modelapse --help" for usage.`);
        return 1;
    }
  } catch (error) {
    stderr(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

const isDirectEntry =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectEntry) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
