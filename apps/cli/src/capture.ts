/**
 * [INPUT]: 依赖 node:crypto、@modelapse/attestation、@modelapse/domain、@modelapse/evidence-transport、@modelapse/provider-adapter、@modelapse/runner、./capture-guard.js、./openai-compatible.js 与 ./schema.js
 * [OUTPUT]: 导出 extractExhibitPayload、validateExhibitPayload、checkReturnedModelConsistency、resolvePrivateKeyPemFromEnv、captureLiveExhibit、createRelicExhibit 及关联输入输出契约
 * [POS]: apps/cli 的展品采编与加密封存核心，串联官方/本地 Ollama 实时推理、防截断/防坏包/限流重试、围栏与思考链剥离、Ed25519 签名与 Tier 3/4 考古原件收录
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
  type KeyObject,
} from "node:crypto";
import {
  canonicalJson,
  sha256Utf8,
  signRunAttestation,
  type SignedRunAttestation,
} from "@modelapse/attestation";
import {
  PROVENANCE_TIER_META,
  isEvidenceCompatible,
  type EvidenceLevel,
  type ExecutionPath,
  type ExhibitRenderMode,
  type ExhibitTemplate,
  type ExhibitVerdict,
  type LocalizedText,
  type MuseumExhibitSource,
  type ProvenanceTier,
  type RunConfig,
} from "@modelapse/domain";
import {
  EnvironmentCredentialResolver,
  NodeEvidenceTransport,
  type FetchLike,
} from "@modelapse/evidence-transport";
import type {
  CanonicalModelRequest,
  CredentialResolver,
  EvidenceTransport,
  HttpExchangeCapture,
  ProviderAdapter,
  ProviderMessage,
} from "@modelapse/provider-adapter";
import { executeProviderRun, type SealedProviderRun } from "@modelapse/runner";
import {
  buildCompatFallbackAdapter,
  checkKnownSilentRerouteTrap,
  checkReturnedModelConsistency,
  escalateCaptureRunConfig,
  extractExhibitPayload,
  isGeminiThinkingCompatError,
  isTransientHttpStatus,
  validateExhibitPayload,
  type ExtractedPayload,
  type ModelIdentityCheckResult,
  type PayloadValidationResult,
} from "./capture-guard.js";
import { isLoopbackHostname } from "./openai-compatible.js";
import { museumExhibitSourceSchema } from "./schema.js";

export {
  checkKnownSilentRerouteTrap,
  checkReturnedModelConsistency,
  extractExhibitPayload,
  validateExhibitPayload,
  type ExtractedPayload,
  type ModelIdentityCheckResult,
  type PayloadValidationResult,
};

/* ========================================================================== */
/* Ed25519 Signer Resolution                                                  */
/* ========================================================================== */

interface ResolvedSigner {
  readonly keyId: string;
  readonly privateKey: KeyObject;
  readonly publicKeyPem: string;
}

export const DEFAULT_SIGNING_KEY_B64_ENV = "MODELAPSE_SIGNING_KEY_PEM_B64";
export const DEFAULT_SIGNING_KEY_PEM_ENV = "MODELAPSE_SIGNING_KEY_PEM";

/**
 * Resolves a curator Ed25519 private key PEM from environment variables
 * (supports raw PEM or base64-encoded PEM such as MODELAPSE_SIGNING_KEY_PEM_B64).
 */
export function resolvePrivateKeyPemFromEnv(options: {
  readonly env?: Readonly<Record<string, string | undefined>> | undefined;
  readonly envVarName?: string | undefined;
} = {}): string | undefined {
  const env = options.env ?? process.env;
  const candidates = options.envVarName
    ? [options.envVarName]
    : [DEFAULT_SIGNING_KEY_B64_ENV, DEFAULT_SIGNING_KEY_PEM_ENV];

  for (const name of candidates) {
    const raw = env[name]?.trim();
    if (!raw) continue;
    if (raw.includes("-----BEGIN")) {
      return raw.replace(/\\n/g, "\n");
    }
    const decoded = Buffer.from(raw, "base64").toString("utf8").trim();
    if (decoded.includes("-----BEGIN")) {
      return decoded;
    }
    throw new Error(
      `Environment variable ${name} does not contain a valid PEM or base64-encoded PEM private key`,
    );
  }
  if (options.envVarName) {
    throw new Error(
      `Explicit signing key environment variable "${options.envVarName}" is not set or empty`,
    );
  }
  return undefined;
}

function resolveSigner(options: {
  readonly privateKeyPem?: string | undefined;
  readonly keyId?: string | undefined;
}): ResolvedSigner {
  if (options.privateKeyPem) {
    const priv = createPrivateKey(options.privateKeyPem);
    const publicKeyPem = createPublicKey(priv)
      .export({ type: "spki", format: "pem" })
      .toString();
    return {
      keyId: options.keyId ?? `ed25519-${sha256Utf8(publicKeyPem).slice(0, 12)}`,
      privateKey: priv,
      publicKeyPem,
    };
  }

  const pair = generateKeyPairSync("ed25519");
  const publicKeyPem = pair.publicKey
    .export({ type: "spki", format: "pem" })
    .toString();
  return {
    keyId: options.keyId ?? `ephemeral-${sha256Utf8(publicKeyPem).slice(0, 12)}`,
    privateKey: pair.privateKey,
    publicKeyPem,
  };
}

/* ========================================================================== */
/* Local Loopback Execution (Tier 2 Open-Weights Revival via Ollama)          */
/* ========================================================================== */

async function executeLoopbackProviderRun(input: {
  readonly runId: string;
  readonly runnerBuild: string;
  readonly adapter: ProviderAdapter;
  readonly request: CanonicalModelRequest;
  readonly credentials: CredentialResolver;
  readonly signer: ResolvedSigner;
  readonly fetchImpl: FetchLike;
  readonly timeoutMs: number;
}): Promise<SealedProviderRun> {
  const prepared = await input.adapter.prepare(input.request);
  const parsedUrl = new URL(prepared.url);
  const hostname = parsedUrl.hostname.toLowerCase();

  if (parsedUrl.protocol !== "http:" || !isLoopbackHostname(hostname)) {
    throw new Error(
      `Loopback runner only permits http:// loopback hosts (got ${prepared.url})`,
    );
  }

  const allowed = input.adapter.descriptor.allowedHosts.some(
    (candidate) => candidate.toLowerCase() === hostname,
  );
  if (!allowed) {
    throw new Error(
      `Provider adapter ${input.adapter.descriptor.id} attempted disallowed host ${hostname}`,
    );
  }

  const headers: Record<string, string> = { ...prepared.headers };
  const redactedHeaders: Record<string, string> = { ...prepared.headers };
  if (prepared.auth) {
    const secret = await input.credentials.resolve(prepared.auth.credentialName);
    if (prepared.auth.kind === "bearer") {
      headers.authorization = `Bearer ${secret}`;
      redactedHeaders.authorization = "[REDACTED]";
    } else if (prepared.auth.kind === "header") {
      headers[prepared.auth.header] = secret;
      redactedHeaders[prepared.auth.header] = "[REDACTED]";
    } else {
      parsedUrl.searchParams.set(prepared.auth.parameter, secret);
    }
  }

  const startedAt = new Date().toISOString();
  const response = await input.fetchImpl(parsedUrl, {
    method: prepared.method,
    headers,
    ...(prepared.body !== undefined ? { body: prepared.body } : {}),
    redirect: "manual",
    signal: AbortSignal.timeout(input.timeoutMs),
  });
  const responseBody = await response.text();
  const completedAt = new Date().toISOString();

  const allowedHeaders = new Set(
    prepared.capture.responseHeaderAllowlist.map((name) => name.toLowerCase()),
  );
  const responseHeaders: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    if (allowedHeaders.has(key.toLowerCase())) {
      responseHeaders[key.toLowerCase()] = value;
    }
  });

  const exchange: HttpExchangeCapture = {
    url: prepared.url,
    method: prepared.method,
    status: response.status,
    requestHeaders: redactedHeaders,
    responseHeaders,
    requestBody: prepared.body ?? "",
    responseBody,
    startedAt,
    completedAt,
  };

  let status: SealedProviderRun["status"];
  let normalized: SealedProviderRun["normalized"];
  let parseError: string | undefined;

  if (exchange.status < 200 || exchange.status >= 300) {
    status = "failed_request";
  } else {
    try {
      normalized = await input.adapter.parse(exchange, input.request);
      status = "completed";
    } catch (error) {
      status = "invalid_output";
      parseError = error instanceof Error ? error.message : String(error);
    }
  }

  const requestSha256 = sha256Utf8(
    canonicalJson({
      url: exchange.url,
      method: exchange.method,
      headers: exchange.requestHeaders,
      body: exchange.requestBody,
    }),
  );
  const responseSha256 = sha256Utf8(exchange.responseBody);
  const sealedAt = new Date().toISOString();

  const attestation = signRunAttestation({
    keyId: input.signer.keyId,
    privateKey: input.signer.privateKey,
    payload: {
      schemaVersion: "1",
      runId: input.runId,
      runnerBuild: input.runnerBuild,
      provider: input.adapter.descriptor.providerSlug,
      executionPath: input.adapter.descriptor.executionPath,
      requestedModel: input.request.model,
      ...(normalized?.returnedModel
        ? { returnedModel: normalized.returnedModel }
        : {}),
      ...(normalized?.providerRequestId
        ? { requestId: normalized.providerRequestId }
        : {}),
      ...(normalized?.providerResponseId
        ? { responseId: normalized.providerResponseId }
        : {}),
      httpStatus: exchange.status,
      requestSha256,
      responseSha256,
      startedAt: exchange.startedAt,
      completedAt: exchange.completedAt,
      sealedAt,
    },
  });

  return {
    runId: input.runId,
    provider: input.adapter.descriptor.providerSlug,
    executionPath: input.adapter.descriptor.executionPath,
    status,
    exchange,
    ...(normalized ? { normalized } : {}),
    requestSha256,
    responseSha256,
    sealedAt,
    attestation,
    ...(parseError ? { parseError } : {}),
  };
}

/* ========================================================================== */
/* Live Exhibit Capture & Cryptographic Sealing                               */
/* ========================================================================== */

export interface CaptureLiveExhibitInput {
  readonly adapter: ProviderAdapter;
  readonly modelSlug: string;
  readonly requestedModel: string;
  readonly template: Pick<ExhibitTemplate, "slug" | "renderMode" | "prompt" | "title"> & {
    readonly runtimePolicy?: ExhibitTemplate["runtimePolicy"] | undefined;
  };
  readonly id?: string;
  readonly systemPrompt?: string;
  readonly runConfig?: RunConfig;
  readonly provenanceTier?: ProvenanceTier;
  readonly evidenceLevel?: EvidenceLevel;
  readonly verdict?: ExhibitVerdict;
  readonly title?: LocalizedText;
  readonly curatorNote?: LocalizedText;
  readonly excerpt?: LocalizedText;
  readonly collector?: string;
  readonly sourceUrl?: string | null;
  readonly weightsRevision?: string | null;
  readonly privateKeyPem?: string;
  readonly keyId?: string;
  readonly runnerBuild?: string;
  readonly credentials?: CredentialResolver;
  readonly apiKey?: string;
  readonly transport?: EvidenceTransport;
  readonly fetch?: FetchLike;
  readonly timeoutMs?: number;
  readonly maxTransientRetries?: number;
  readonly maxCompletenessRetries?: number;
  readonly retryBaseDelayMs?: number;
  readonly strictModelMatch?: boolean;
  readonly expectedModel?: string;
}

export interface CaptureLiveExhibitResult {
  readonly exhibit: MuseumExhibitSource;
  readonly attestation: SignedRunAttestation;
  readonly publicKeyPem: string;
  readonly rawResponseText: string;
  readonly run: SealedProviderRun;
}

function buildCredentialResolver(input: {
  readonly credentials?: CredentialResolver | undefined;
  readonly apiKey?: string | undefined;
}): CredentialResolver {
  if (input.credentials) return input.credentials;
  if (input.apiKey !== undefined) {
    const value = input.apiKey;
    return {
      async resolve(): Promise<string> {
        return value;
      },
    };
  }
  return new EnvironmentCredentialResolver();
}

function defaultEvidenceLevel(
  tier: ProvenanceTier,
  executionPath: ExecutionPath,
): EvidenceLevel {
  const preferred = PROVENANCE_TIER_META[tier].defaultEvidenceLevel;
  if (isEvidenceCompatible(executionPath, preferred)) {
    return preferred;
  }
  if (preferred === "E4") return "E3";
  return "E2";
}

function isAdapterLoopbackHttp(adapter: ProviderAdapter): boolean {
  return (
    "isLoopbackHttp" in adapter &&
    Boolean((adapter as { readonly isLoopbackHttp?: unknown }).isLoopbackHttp)
  );
}

function makeDefaultExcerpt(payload: string, renderMode: ExhibitRenderMode): LocalizedText {
  const singleLine = payload.replace(/\s+/g, " ").trim();
  const preview =
    singleLine.length > 140 ? `${singleLine.slice(0, 137)}...` : singleLine;
  if (renderMode === "svg" || renderMode === "html_sandbox") {
    return {
      zh: `实时封存的 ${renderMode === "svg" ? "SVG 矢量" : "单文件 HTML 沙盒"} 展品（${Buffer.byteLength(payload, "utf8")} 字节）`,
      en: `Live-sealed ${renderMode === "svg" ? "SVG vector" : "single-file HTML sandbox"} exhibit (${Buffer.byteLength(payload, "utf8")} bytes)`,
    };
  }
  return {
    zh: preview || "实时采集文本展品",
    en: preview || "Live-captured text exhibit",
  };
}

export async function captureLiveExhibit(
  input: CaptureLiveExhibitInput,
): Promise<CaptureLiveExhibitResult> {
  if (input.strictModelMatch !== false) {
    const trapCheck = checkKnownSilentRerouteTrap(
      input.adapter.descriptor.allowedHosts,
      input.requestedModel,
    );
    if (!trapCheck.ok) {
      throw new Error(trapCheck.reason);
    }
  }

  const signer = resolveSigner({
    privateKeyPem: input.privateKeyPem,
    keyId: input.keyId,
  });
  const credentials = buildCredentialResolver({
    credentials: input.credentials,
    apiKey: input.apiKey,
  });

  const messages: ProviderMessage[] = [];
  if (input.systemPrompt) {
    messages.push({
      role: "system",
      content: [{ type: "text", text: input.systemPrompt }],
    });
  }
  messages.push({
    role: "user",
    content: [{ type: "text", text: input.template.prompt }],
  });

  const runnerBuild = input.runnerBuild ?? "modelapse-cli@0.1.0";
  const timeoutMs = input.timeoutMs ?? 120_000;
  const maxTransientRetries = input.maxTransientRetries ?? 3;
  const maxCompletenessRetries = input.maxCompletenessRetries ?? 2;
  const retryBaseDelayMs = input.retryBaseDelayMs ?? 1_000;

  const sleep = async (ms: number): Promise<void> => {
    if (ms <= 0) return;
    await new Promise((resolve) => setTimeout(resolve, ms));
  };

  const executeAttempt = async (
    activeAdapter: ProviderAdapter,
    activeConfig: RunConfig | undefined,
  ): Promise<SealedProviderRun> => {
    const request: CanonicalModelRequest = {
      model: input.requestedModel,
      messages,
      ...(activeConfig ? { config: activeConfig } : {}),
    };
    const runId = `run-${randomUUID()}`;
    if (isAdapterLoopbackHttp(input.adapter) && !input.transport) {
      return executeLoopbackProviderRun({
        runId,
        runnerBuild,
        adapter: activeAdapter,
        request,
        credentials,
        signer,
        fetchImpl: input.fetch ?? globalThis.fetch.bind(globalThis),
        timeoutMs,
      });
    }
    const transport =
      input.transport ??
      new NodeEvidenceTransport({
        ...(input.fetch ? { fetch: input.fetch } : {}),
        timeoutMs,
      });
    return executeProviderRun({
      runId,
      runnerBuild,
      adapter: activeAdapter,
      request,
      transport,
      credentials,
      signer: {
        keyId: signer.keyId,
        privateKey: signer.privateKey,
      },
    });
  };

  let activeAdapter: ProviderAdapter = input.adapter;
  let activeConfig: RunConfig | undefined = input.runConfig;
  let usedThinkingFallback = false;
  let transientAttempts = 0;
  let completenessAttempts = 0;

  let run!: SealedProviderRun;
  let rawResponseText = "";
  let extracted!: ExtractedPayload;

  while (true) {
    try {
      run = await executeAttempt(activeAdapter, activeConfig);
    } catch (error) {
      if (transientAttempts < maxTransientRetries) {
        transientAttempts += 1;
        await sleep(retryBaseDelayMs * 2 ** (transientAttempts - 1));
        continue;
      }
      throw error;
    }

    if (run.status === "failed_request") {
      if (
        !usedThinkingFallback &&
        isGeminiThinkingCompatError(
          run.exchange.status,
          run.exchange.responseBody,
        )
      ) {
        usedThinkingFallback = true;
        activeAdapter = buildCompatFallbackAdapter(activeAdapter);
        continue;
      }
      if (
        isTransientHttpStatus(run.exchange.status) &&
        transientAttempts < maxTransientRetries
      ) {
        transientAttempts += 1;
        await sleep(retryBaseDelayMs * 2 ** (transientAttempts - 1));
        continue;
      }
      throw new Error(
        `Live exhibit capture failed with status "${run.status}" (HTTP ${run.exchange.status})${run.parseError ? `: ${run.parseError}` : ""}`,
      );
    }

    if (run.status !== "completed" || !run.normalized) {
      throw new Error(
        `Live exhibit capture failed with status "${run.status}" (HTTP ${run.exchange.status})${run.parseError ? `: ${run.parseError}` : ""}`,
      );
    }

    if (input.strictModelMatch !== false && run.normalized.returnedModel) {
      const identityCheck = checkReturnedModelConsistency(
        input.expectedModel ?? input.requestedModel,
        run.normalized.returnedModel,
      );
      if (!identityCheck.ok) {
        throw new Error(
          identityCheck.reason ??
            `Model identity mismatch: requested "${input.expectedModel ?? input.requestedModel}", returned "${run.normalized.returnedModel}"`,
        );
      }
    }

    rawResponseText = run.normalized.content
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("\n");

    extracted = extractExhibitPayload(rawResponseText, input.template.renderMode);
    const finishReason =
      typeof run.normalized.providerMetadata?.finishReason === "string"
        ? run.normalized.providerMetadata.finishReason
        : undefined;
    const validation = validateExhibitPayload(
      extracted.payload,
      input.template.renderMode,
      finishReason,
      input.template.runtimePolicy,
    );

    if (!validation.ok) {
      if (completenessAttempts < maxCompletenessRetries) {
        completenessAttempts += 1;
        activeConfig = escalateCaptureRunConfig(
          activeConfig,
          completenessAttempts,
        );
        continue;
      }
      throw new Error(
        validation.reason ??
          "Captured model response produced an invalid or truncated exhibit payload",
      );
    }

    break;
  }

  const providerReasoning =
    typeof run.normalized.providerMetadata?.reasoningContent === "string"
      ? run.normalized.providerMetadata.reasoningContent.trim()
      : null;

  const thinkingExcerpt =
    providerReasoning && providerReasoning.length > 0
      ? providerReasoning
      : extracted.inlineThinking;

  const loopback = isAdapterLoopbackHttp(input.adapter);
  const provenanceTier: ProvenanceTier =
    input.provenanceTier ?? (loopback ? "tier2_revival" : "tier1_direct");
  const evidenceLevel: EvidenceLevel =
    input.evidenceLevel ??
    defaultEvidenceLevel(provenanceTier, run.executionPath);

  const startedMs = Date.parse(run.exchange.startedAt);
  const completedMs = Date.parse(run.exchange.completedAt);
  const latencyMs =
    !Number.isNaN(startedMs) && !Number.isNaN(completedMs)
      ? Math.max(0, completedMs - startedMs)
      : null;

  const dateStamp = run.sealedAt.slice(0, 10).replace(/-/g, "");
  const id =
    input.id ?? `${input.modelSlug}--${input.template.slug}--${dateStamp}`;

  const exhibitSource: MuseumExhibitSource = museumExhibitSourceSchema.parse({
    id,
    modelSlug: input.modelSlug,
    templateSlug: input.template.slug,
    provenanceTier,
    evidenceLevel,
    executionPath: run.executionPath,
    capturedAt: run.sealedAt,
    renderMode: input.template.renderMode,
    verdict: input.verdict ?? "highlight",
    title: input.title ?? {
      zh: `${input.modelSlug} × ${input.template.title.zh}`,
      en: `${input.modelSlug} × ${input.template.title.en}`,
    },
    curatorNote: input.curatorNote ?? {
      zh: `由本地 CLI 通过 ${input.adapter.descriptor.providerSlug} 通道实时采集并完成 Ed25519 封存。`,
      en: `Captured live via ${input.adapter.descriptor.providerSlug} using the local CLI and sealed with Ed25519.`,
    },
    excerpt:
      input.excerpt ??
      makeDefaultExcerpt(extracted.payload, input.template.renderMode),
    thinkingExcerpt,
    payload: extracted.payload,
    collector: input.collector ?? runnerBuild,
    requestedModel: input.requestedModel,
    returnedModel: run.normalized.returnedModel ?? null,
    providerRequestId: run.normalized.providerRequestId ?? null,
    providerResponseId: run.normalized.providerResponseId ?? null,
    sourceUrl: input.sourceUrl ?? null,
    weightsRevision: input.weightsRevision ?? null,
    latencyMs,
    signatureAlgorithm: "ed25519",
    keyId: run.attestation.keyId,
    signatureBase64: run.attestation.signatureBase64,
  });

  return {
    exhibit: exhibitSource,
    attestation: run.attestation,
    publicKeyPem: signer.publicKeyPem,
    rawResponseText,
    run,
  };
}

/* ========================================================================== */
/* Tier 3 / Tier 4 Archival Relic & Cultural Witness Sealing Helper           */
/* ========================================================================== */

export interface CreateRelicExhibitInput {
  readonly id: string;
  readonly modelSlug: string;
  readonly templateSlug: string;
  readonly capturedAt: string;
  readonly renderMode: ExhibitRenderMode;
  readonly payload: string;
  readonly title: LocalizedText;
  readonly curatorNote: LocalizedText;
  readonly excerpt: LocalizedText;
  readonly provenanceTier?: Extract<ProvenanceTier, "tier3_relic" | "tier4_witness">;
  readonly evidenceLevel?: EvidenceLevel;
  readonly executionPath?: ExecutionPath;
  readonly verdict?: ExhibitVerdict;
  readonly thinkingExcerpt?: string | null;
  readonly collector?: string;
  readonly requestedModel?: string;
  readonly returnedModel?: string | null;
  readonly sourceUrl?: string | null;
  readonly weightsRevision?: string | null;
  readonly latencyMs?: number | null;
  readonly stripFences?: boolean;
}

export function createRelicExhibit(
  input: CreateRelicExhibitInput,
): MuseumExhibitSource {
  const provenanceTier = input.provenanceTier ?? "tier3_relic";
  const evidenceLevel =
    input.evidenceLevel ??
    PROVENANCE_TIER_META[provenanceTier].defaultEvidenceLevel;
  const executionPath = input.executionPath ?? "community_claimed";

  const shouldStrip =
    input.stripFences ??
    (input.renderMode === "svg" || input.renderMode === "html_sandbox");
  const extracted = shouldStrip
    ? extractExhibitPayload(input.payload, input.renderMode)
    : { payload: input.payload.trim(), inlineThinking: null };

  return museumExhibitSourceSchema.parse({
    id: input.id,
    modelSlug: input.modelSlug,
    templateSlug: input.templateSlug,
    provenanceTier,
    evidenceLevel,
    executionPath,
    capturedAt: input.capturedAt,
    renderMode: input.renderMode,
    verdict: input.verdict ?? "cultural_relic",
    title: input.title,
    curatorNote: input.curatorNote,
    excerpt: input.excerpt,
    thinkingExcerpt: input.thinkingExcerpt ?? extracted.inlineThinking,
    payload: extracted.payload,
    collector: input.collector ?? "modelapse-archive-curator",
    requestedModel: input.requestedModel ?? input.modelSlug,
    returnedModel: input.returnedModel ?? null,
    sourceUrl: input.sourceUrl ?? null,
    weightsRevision: input.weightsRevision ?? null,
    latencyMs: input.latencyMs ?? null,
    signatureAlgorithm: null,
    keyId: null,
    signatureBase64: null,
  });
}
