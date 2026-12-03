/**
 * [INPUT]: depends on @modelapse/provider-adapter ProviderAdapter, PreparedHttpRequest, HttpExchangeCapture, NormalizedProviderResponse, and ProviderAdapterDescriptor
 * [OUTPUT]: exports OpenAIResponsesAdapter (JSON + SSE streaming, custom baseUrl/Azure api-version & header auth, reasoning summary extraction) and parseOpenAIResponsesSseTranscript
 * [POS]: packages/provider-openai official OpenAI Responses API (/v1/responses) adapter used by @modelapse/runner and @modelapse/cli for responses-only models such as o3-pro and gpt-5-pro
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  CanonicalModelRequest,
  HttpExchangeCapture,
  NormalizedProviderResponse,
  PreparedHttpRequest,
  ProviderAdapter,
  ProviderAdapterDescriptor,
  ProviderAuthSpec,
  ProviderContentPart,
} from "@modelapse/provider-adapter";

export interface OpenAIResponsesAdapterOptions {
  readonly baseUrl?: string | undefined;
  readonly responsesPath?: string | undefined;
  readonly providerSlug?: string | undefined;
  readonly executionPath?: ProviderAdapterDescriptor["executionPath"] | undefined;
  readonly credentialName?: string | null | undefined;
  readonly authHeader?: string | undefined;
  readonly apiVersion?: string | undefined;
  readonly stream?: boolean | undefined;
}

export interface AggregatedResponsesSsePayload {
  readonly id?: string | undefined;
  readonly model?: string | undefined;
  readonly status?: string | undefined;
  readonly serviceTier?: unknown;
  readonly text: string;
  readonly reasoningSummary?: string | undefined;
  readonly usage?: Record<string, unknown> | undefined;
}

function stripModelNamespace(model: string): string {
  const slashIdx = model.lastIndexOf("/");
  return (slashIdx === -1 ? model : model.slice(slashIdx + 1)).trim();
}

function isReasoningModel(model: string): boolean {
  const bare = stripModelNamespace(model);
  return /^(?:o1|o3|o4|gpt-5|gpt-6)(?:$|[-._])/i.test(bare);
}

function buildResponsesUrl(
  baseUrl: string,
  responsesPath: string,
  apiVersion?: string,
): string {
  const parsed = new URL(baseUrl);
  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  const cleanSuffix = responsesPath.startsWith("/")
    ? responsesPath
    : `/${responsesPath}`;
  if (!cleanPath.endsWith(cleanSuffix)) {
    parsed.pathname = `${cleanPath}${cleanSuffix}`;
  }
  if (apiVersion && !parsed.searchParams.has("api-version")) {
    parsed.searchParams.set("api-version", apiVersion);
  }
  return parsed.toString();
}

function textOnly(parts: readonly ProviderContentPart[]): string {
  if (parts.some((part) => part.type !== "text")) {
    throw new Error(
      "OpenAI Responses adapter v0.1 currently supports text inputs only",
    );
  }
  return parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("\n");
}

function outputText(body: Record<string, unknown>): string {
  if (typeof body.output_text === "string") return body.output_text;
  const output = Array.isArray(body.output) ? body.output : [];
  const chunks: string[] = [];
  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const content = Array.isArray((item as Record<string, unknown>).content)
      ? ((item as Record<string, unknown>).content as unknown[])
      : [];
    for (const part of content) {
      if (!part || typeof part !== "object") continue;
      const record = part as Record<string, unknown>;
      if (record.type === "output_text" && typeof record.text === "string") {
        chunks.push(record.text);
      }
    }
  }
  return chunks.join("\n");
}

function extractReasoningSummary(body: Record<string, unknown>): string | undefined {
  const output = Array.isArray(body.output) ? body.output : [];
  const chunks: string[] = [];
  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if (rec.type !== "reasoning") continue;
    const summaryList = Array.isArray(rec.summary) ? rec.summary : [];
    for (const part of summaryList) {
      if (part && typeof part === "object") {
        const text = (part as Record<string, unknown>).text;
        if (typeof text === "string" && text.trim()) {
          chunks.push(text.trim());
        }
      }
    }
    const contentList = Array.isArray(rec.content) ? rec.content : [];
    for (const part of contentList) {
      if (part && typeof part === "object") {
        const text = (part as Record<string, unknown>).text;
        if (typeof text === "string" && text.trim()) {
          chunks.push(text.trim());
        }
      }
    }
  }
  const joined = chunks.join("\n").trim();
  return joined.length > 0 ? joined : undefined;
}

function isSseResponse(
  responseBody: string,
  contentType: string | undefined,
): boolean {
  if (contentType && contentType.toLowerCase().includes("text/event-stream")) {
    return true;
  }
  const trimmed = responseBody.trimStart();
  return trimmed.startsWith("event:") || trimmed.startsWith("data:");
}

export function parseOpenAIResponsesSseTranscript(
  responseBody: string,
): AggregatedResponsesSsePayload {
  let id: string | undefined;
  let model: string | undefined;
  let status: string | undefined;
  let serviceTier: unknown;
  let usage: Record<string, unknown> | undefined;
  let fallbackText = "";
  let fallbackReasoning: string | undefined;
  const textDeltas: string[] = [];
  const reasoningDeltas: string[] = [];
  let parsedEvents = 0;

  for (const rawLine of responseBody.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(":") || line.startsWith("event:")) {
      continue;
    }
    if (!line.startsWith("data:")) {
      continue;
    }
    const rawData = line.slice(5).trim();
    if (!rawData || rawData === "[DONE]") {
      continue;
    }

    const payload = JSON.parse(rawData) as Record<string, unknown>;
    parsedEvents += 1;
    const eventType = typeof payload.type === "string" ? payload.type : "";

    if (eventType === "error" || eventType === "response.failed") {
      const errObj =
        (payload.error && typeof payload.error === "object"
          ? (payload.error as Record<string, unknown>)
          : undefined) ??
        (payload.response && typeof payload.response === "object"
          ? ((payload.response as Record<string, unknown>).error as
              | Record<string, unknown>
              | undefined)
          : undefined);
      const message =
        typeof errObj?.message === "string"
          ? errObj.message
          : JSON.stringify(errObj ?? payload);
      throw new Error(`OpenAI Responses SSE error: ${message}`);
    }

    if (
      eventType === "response.output_text.delta" &&
      typeof payload.delta === "string"
    ) {
      textDeltas.push(payload.delta);
    } else if (
      (eventType === "response.reasoning_summary_text.delta" ||
        eventType === "response.reasoning_text.delta") &&
      typeof payload.delta === "string"
    ) {
      reasoningDeltas.push(payload.delta);
    }

    const responseObj =
      payload.response && typeof payload.response === "object"
        ? (payload.response as Record<string, unknown>)
        : undefined;
    if (responseObj) {
      if (typeof responseObj.id === "string" && responseObj.id) {
        id = responseObj.id;
      }
      if (typeof responseObj.model === "string" && responseObj.model) {
        model = responseObj.model;
      }
      if (typeof responseObj.status === "string" && responseObj.status) {
        status = responseObj.status;
      }
      if (responseObj.service_tier !== undefined) {
        serviceTier = responseObj.service_tier;
      }
      if (responseObj.usage && typeof responseObj.usage === "object") {
        usage = responseObj.usage as Record<string, unknown>;
      }
      const extractedText = outputText(responseObj);
      if (extractedText) {
        fallbackText = extractedText;
      }
      const extractedReasoning = extractReasoningSummary(responseObj);
      if (extractedReasoning) {
        fallbackReasoning = extractedReasoning;
      }
    }
  }

  if (parsedEvents === 0) {
    throw new Error("OpenAI Responses SSE stream contained zero data events");
  }

  const text = textDeltas.length > 0 ? textDeltas.join("") : fallbackText;
  const reasoningJoined = reasoningDeltas.join("").trim() || fallbackReasoning;

  return {
    ...(id ? { id } : {}),
    ...(model ? { model } : {}),
    ...(status ? { status } : {}),
    ...(serviceTier !== undefined ? { serviceTier } : {}),
    text,
    ...(reasoningJoined ? { reasoningSummary: reasoningJoined } : {}),
    ...(usage ? { usage } : {}),
  };
}

function normalizeUsage(
  usage: Record<string, unknown> | undefined,
): NormalizedProviderResponse["usage"] | undefined {
  if (!usage) return undefined;
  return {
    ...(typeof usage.input_tokens === "number"
      ? { inputTokens: usage.input_tokens }
      : {}),
    ...(typeof usage.output_tokens === "number"
      ? { outputTokens: usage.output_tokens }
      : {}),
    ...(typeof usage.total_tokens === "number"
      ? { totalTokens: usage.total_tokens }
      : {}),
    providerRaw: usage,
  };
}

export class OpenAIResponsesAdapter implements ProviderAdapter {
  readonly #url: string;
  readonly #auth: ProviderAuthSpec | undefined;
  readonly #stream: boolean;
  readonly descriptor: ProviderAdapterDescriptor;

  constructor(options: OpenAIResponsesAdapterOptions = {}) {
    const baseUrl = options.baseUrl ?? "https://api.openai.com/v1";
    const parsedBase = new URL(baseUrl);
    if (parsedBase.protocol !== "https:") {
      throw new Error(
        `OpenAIResponsesAdapter requires HTTPS baseUrl (got ${baseUrl})`,
      );
    }

    this.#url = buildResponsesUrl(
      baseUrl,
      options.responsesPath ?? "/responses",
      options.apiVersion,
    );
    this.#stream = options.stream === true;

    const credentialName =
      options.credentialName !== undefined
        ? options.credentialName
        : "OPENAI_API_KEY";
    const normalizedHost = parsedBase.hostname.toLowerCase();
    const isAzureHost =
      options.providerSlug === "azure-openai" ||
      normalizedHost.endsWith(".openai.azure.com") ||
      normalizedHost.endsWith(".cognitiveservices.azure.com") ||
      normalizedHost.endsWith(".services.ai.azure.com");
    const usesApiKeyHeader =
      options.authHeader !== undefined ||
      (isAzureHost &&
        (parsedBase.searchParams.has("api-version") ||
          options.apiVersion !== undefined));

    this.#auth = credentialName
      ? usesApiKeyHeader
        ? {
            kind: "header",
            header: options.authHeader ?? "api-key",
            credentialName,
          }
        : { kind: "bearer", credentialName }
      : undefined;

    this.descriptor = {
      id: "openai-responses-direct-v1",
      providerSlug: options.providerSlug ?? "openai",
      executionPath: options.executionPath ?? "first_party_direct",
      allowedHosts: [parsedBase.hostname.toLowerCase()],
      apiVersion: options.apiVersion ?? "responses-v1",
      capabilities: {
        returned_model_metadata: "supported",
        model_version_metadata: "unsupported",
        provider_request_id: "supported",
        provider_response_id: "supported",
        service_tier_metadata: "supported",
        token_usage: "supported",
      },
    };
  }

  prepare(request: CanonicalModelRequest): PreparedHttpRequest {
    const instructions = request.messages
      .filter((message) => message.role === "system")
      .map((message) => textOnly(message.content))
      .join("\n\n");

    const input = request.messages
      .filter((message) => message.role !== "system")
      .map((message) => ({
        role: message.role,
        content: textOnly(message.content),
      }));

    const reasoningModel = isReasoningModel(request.model);
    const body: Record<string, unknown> = {
      model: request.model,
      input,
      store: false,
    };

    if (instructions) body.instructions = instructions;
    if (request.config?.maxOutputTokens !== undefined) {
      body.max_output_tokens = request.config.maxOutputTokens;
    }
    if (!reasoningModel && request.config?.temperature !== undefined) {
      body.temperature = request.config.temperature;
    }
    if (!reasoningModel && request.config?.topP !== undefined) {
      body.top_p = request.config.topP;
    }
    if (request.config?.serviceTier !== undefined) {
      body.service_tier = request.config.serviceTier;
    }
    if (request.config?.reasoningEffort !== undefined) {
      body.reasoning = { effort: request.config.reasoningEffort };
    }
    if (this.#stream) {
      body.stream = true;
    }
    if (request.metadata) body.metadata = request.metadata;

    return {
      url: this.#url,
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(this.#stream ? { accept: "text/event-stream" } : {}),
      },
      ...(this.#auth ? { auth: this.#auth } : {}),
      body: JSON.stringify(body),
      capture: {
        responseHeaderAllowlist: [
          "content-type",
          "x-request-id",
          "apim-request-id",
          "openai-processing-ms",
          "openai-version",
        ],
      },
    };
  }

  parse(
    capture: HttpExchangeCapture,
    request: CanonicalModelRequest,
  ): NormalizedProviderResponse {
    if (capture.status < 200 || capture.status >= 300) {
      throw new Error(`OpenAI API returned HTTP ${capture.status}`);
    }

    const providerRequestId =
      capture.responseHeaders["x-request-id"] ??
      capture.responseHeaders["apim-request-id"];

    if (isSseResponse(capture.responseBody, capture.responseHeaders["content-type"])) {
      const sse = parseOpenAIResponsesSseTranscript(capture.responseBody);
      const usage = normalizeUsage(sse.usage);
      const finishReason =
        sse.status === "incomplete"
          ? "length"
          : sse.status === "completed"
            ? "stop"
            : undefined;
      return {
        requestedModel: request.model,
        ...(sse.model ? { returnedModel: sse.model } : {}),
        ...(sse.id ? { providerResponseId: sse.id } : {}),
        ...(providerRequestId ? { providerRequestId } : {}),
        content: [{ type: "text", text: sse.text }],
        ...(usage ? { usage } : {}),
        providerMetadata: {
          streamed: true,
          ...(sse.serviceTier !== undefined ? { serviceTier: sse.serviceTier } : {}),
          ...(sse.status !== undefined ? { status: sse.status } : {}),
          ...(finishReason ? { finishReason } : {}),
          ...(sse.reasoningSummary !== undefined
            ? { reasoningContent: sse.reasoningSummary }
            : {}),
        },
      };
    }

    const body = JSON.parse(capture.responseBody) as Record<string, unknown>;
    const usage = normalizeUsage(
      body.usage && typeof body.usage === "object"
        ? (body.usage as Record<string, unknown>)
        : undefined,
    );
    const reasoningSummary = extractReasoningSummary(body);
    const finishReason =
      body.status === "incomplete"
        ? "length"
        : body.status === "completed"
          ? "stop"
          : undefined;

    return {
      requestedModel: request.model,
      ...(typeof body.model === "string" ? { returnedModel: body.model } : {}),
      ...(typeof body.id === "string" ? { providerResponseId: body.id } : {}),
      ...(providerRequestId ? { providerRequestId } : {}),
      content: [{ type: "text", text: outputText(body) }],
      ...(usage ? { usage } : {}),
      providerMetadata: {
        ...(body.service_tier !== undefined
          ? { serviceTier: body.service_tier }
          : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(finishReason ? { finishReason } : {}),
        ...(reasoningSummary !== undefined
          ? { reasoningContent: reasoningSummary }
          : {}),
      },
    };
  }
}
