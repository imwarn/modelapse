/**
 * [INPUT]: 依赖 @modelapse/domain 的 ExecutionPath，依赖 @modelapse/provider-adapter 的 ProviderAdapter 与请求/响应契约
 * [OUTPUT]: 导出 createOpenAiCompatibleAdapter（支持标准 JSON、长思考 SSE 流式聚合、OpenAI/Azure 推理模型 max_completion_tokens 与经典 Azure api-key/api-version 认证）、OPENAI_COMPATIBLE_PRESETS、createPresetOpenAiCompatibleAdapter、parseOpenAiSseTranscript、isOpenAiReasoningModel、isOpenAiResponsesOnlyModel 与 isLoopbackHostname
 * [POS]: apps/cli 的通用 OpenAI-Compatible 厂商适配器层，统一接入 OpenAI/DeepSeek/OpenRouter/Qwen/Gemini 与本地 Ollama（含 SSE 保活流式采编防网关超时）
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExecutionPath } from "@modelapse/domain";
import type {
  CanonicalModelRequest,
  HttpExchangeCapture,
  NormalizedProviderResponse,
  PreparedHttpRequest,
  ProviderAdapter,
  ProviderAdapterDescriptor,
  ProviderContentPart,
} from "@modelapse/provider-adapter";

/* ========================================================================== */
/* Configuration Types & Built-in Provider Presets                            */
/* ========================================================================== */

export interface OpenAiCompatibleAdapterOptions {
  readonly slug: string;
  readonly displayName: string;
  readonly baseUrl: string;
  readonly executionPath: ExecutionPath;
  readonly credentialName?: string | null;
  readonly authHeader?: string;
  readonly extraHeaders?: Readonly<Record<string, string>>;
  readonly chatCompletionsPath?: string;
  readonly apiVersion?: string;
  readonly geminiIncludeThoughts?: boolean;
  readonly stream?: boolean;
  readonly includeStreamUsage?: boolean;
}

export interface OpenAiCompatibleAdapter extends ProviderAdapter {
  readonly displayName: string;
  readonly baseUrl: string;
  readonly isLoopbackHttp: boolean;
  prepare(request: CanonicalModelRequest): PreparedHttpRequest;
  parse(
    capture: HttpExchangeCapture,
    request: CanonicalModelRequest,
  ): NormalizedProviderResponse;
}

export const OPENAI_COMPATIBLE_PRESETS = {
  openai: {
    slug: "openai",
    displayName: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    executionPath: "first_party_direct",
    credentialName: "OPENAI_API_KEY",
  },
  deepseek: {
    slug: "deepseek",
    displayName: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    executionPath: "first_party_direct",
    credentialName: "DEEPSEEK_API_KEY",
  },
  openrouter: {
    slug: "openrouter",
    displayName: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    executionPath: "routed_provider",
    credentialName: "OPENROUTER_API_KEY",
  },
  qwen: {
    slug: "qwen",
    displayName: "Alibaba Qwen (DashScope)",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    executionPath: "first_party_direct",
    credentialName: "DASHSCOPE_API_KEY",
  },
  gemini: {
    slug: "gemini",
    displayName: "Google Gemini (OpenAI Compatible)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    executionPath: "first_party_direct",
    credentialName: "GEMINI_API_KEY",
    geminiIncludeThoughts: true,
  },
  ollama: {
    slug: "ollama",
    displayName: "Ollama Local Runtime",
    baseUrl: "http://127.0.0.1:11434/v1",
    executionPath: "cloud_hosted",
    credentialName: null,
  },
} as const satisfies Record<string, OpenAiCompatibleAdapterOptions>;

export type OpenAiCompatiblePresetName = keyof typeof OPENAI_COMPATIBLE_PRESETS;

/* ========================================================================== */
/* URL & Message Normalization Helpers                                        */
/* ========================================================================== */

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

export function isLoopbackHostname(hostname: string): boolean {
  return LOOPBACK_HOSTS.has(hostname.toLowerCase());
}

function defaultCredentialEnv(slug: string): string {
  return `${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_API_KEY`;
}

function stripModelPrefix(model: string): string {
  const slashIdx = model.lastIndexOf("/");
  return (slashIdx === -1 ? model : model.slice(slashIdx + 1)).trim();
}

export function isOpenAiReasoningModel(model: string): boolean {
  const bare = stripModelPrefix(model);
  return /^(?:o1|o3|o4|gpt-5|gpt-6)(?:$|[-._])/i.test(bare);
}

export function isOpenAiResponsesOnlyModel(model: string): boolean {
  const bare = stripModelPrefix(model);
  return /^(?:o1-pro|o3-pro|o3-deep-research|o4-mini-deep-research|gpt-5(?:\.\d+)?-pro)(?:$|[-._])/i.test(
    bare,
  );
}

function isAzureOpenAiHost(hostname: string): boolean {
  return (
    hostname.endsWith(".openai.azure.com") ||
    hostname.endsWith(".services.ai.azure.com") ||
    hostname.endsWith(".cognitiveservices.azure.com")
  );
}

function usesOpenAiMaxCompletionTokens(
  slug: string,
  hostname: string,
  model: string,
): boolean {
  const isOpenAiSurface =
    slug === "openai" ||
    slug === "azure-openai" ||
    hostname === "api.openai.com" ||
    isAzureOpenAiHost(hostname);
  return isOpenAiSurface && isOpenAiReasoningModel(model);
}

function buildCompletionsUrl(
  baseUrl: string,
  pathSuffix: string,
  apiVersion?: string,
): string {
  const parsed = new URL(baseUrl);
  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  const cleanSuffix = pathSuffix.startsWith("/") ? pathSuffix : `/${pathSuffix}`;
  if (!cleanPath.endsWith(cleanSuffix)) {
    parsed.pathname = `${cleanPath}${cleanSuffix}`;
  }
  if (apiVersion && !parsed.searchParams.has("api-version")) {
    parsed.searchParams.set("api-version", apiVersion);
  }
  return parsed.toString();
}

function formatMessageContent(
  parts: readonly ProviderContentPart[],
): string | readonly Record<string, unknown>[] {
  if (parts.every((part) => part.type === "text")) {
    return parts
      .map((part) => (part.type === "text" ? part.text : ""))
      .join("\n");
  }

  return parts.map((part) =>
    part.type === "text"
      ? { type: "text", text: part.text }
      : {
          type: "image_url",
          image_url: {
            url: `data:${part.mimeType};base64,${part.dataBase64}`,
          },
        },
  );
}

function extractMessageText(rawContent: unknown): string {
  if (typeof rawContent === "string") {
    return rawContent;
  }

  if (Array.isArray(rawContent)) {
    const chunks: string[] = [];
    for (const part of rawContent) {
      if (!part || typeof part !== "object") continue;
      const record = part as Record<string, unknown>;
      if (typeof record.text === "string") {
        chunks.push(record.text);
      }
    }
    return chunks.join("\n");
  }

  return "";
}

function extractReasoningText(message: Record<string, unknown>): string | undefined {
  if (typeof message.reasoning_content === "string" && message.reasoning_content.trim()) {
    return message.reasoning_content;
  }
  if (typeof message.reasoning === "string" && message.reasoning.trim()) {
    return message.reasoning;
  }
  const extraContent =
    message.extra_content && typeof message.extra_content === "object"
      ? (message.extra_content as Record<string, unknown>)
      : undefined;
  const googleExtra =
    extraContent?.google && typeof extraContent.google === "object"
      ? (extraContent.google as Record<string, unknown>)
      : undefined;
  if (typeof googleExtra?.thought === "string" && googleExtra.thought.trim()) {
    return googleExtra.thought;
  }
  return undefined;
}

function extractDeltaReasoningChunk(delta: Record<string, unknown>): string {
  if (typeof delta.reasoning_content === "string") {
    return delta.reasoning_content;
  }
  if (typeof delta.reasoning === "string") {
    return delta.reasoning;
  }
  const extraContent =
    delta.extra_content && typeof delta.extra_content === "object"
      ? (delta.extra_content as Record<string, unknown>)
      : undefined;
  const googleExtra =
    extraContent?.google && typeof extraContent.google === "object"
      ? (extraContent.google as Record<string, unknown>)
      : undefined;
  if (typeof googleExtra?.thought === "string") {
    return googleExtra.thought;
  }
  return "";
}

function isSseTranscript(
  responseBody: string,
  contentType: string | undefined,
): boolean {
  if (contentType && contentType.toLowerCase().includes("text/event-stream")) {
    return true;
  }
  const trimmed = responseBody.trimStart();
  return trimmed.startsWith("data:") || /^:[^\n]*\r?\n/.test(trimmed);
}

export interface AggregatedSsePayload {
  readonly id?: string | undefined;
  readonly model?: string | undefined;
  readonly provider?: string | undefined;
  readonly text: string;
  readonly reasoningContent?: string | undefined;
  readonly finishReason?: string | undefined;
  readonly usage?: Record<string, unknown> | undefined;
}

/**
 * Reassembles a verbatim OpenAI-compatible Server-Sent Events (SSE) chat completion
 * transcript into a single aggregated message while leaving the raw wire responseBody
 * untouched for SHA-256 + Ed25519 attestation.
 */
export function parseOpenAiSseTranscript(
  responseBody: string,
  displayName = "OpenAI-compatible",
): AggregatedSsePayload {
  let id: string | undefined;
  let model: string | undefined;
  let provider: string | undefined;
  let finishReason: string | undefined;
  let usage: Record<string, unknown> | undefined;
  const textParts: string[] = [];
  const reasoningParts: string[] = [];
  let parsedChunkCount = 0;

  for (const rawLine of responseBody.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(":")) {
      continue;
    }
    if (!line.startsWith("data:")) {
      continue;
    }
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") {
      continue;
    }

    const chunk = JSON.parse(data) as Record<string, unknown>;
    if (chunk.error && typeof chunk.error === "object") {
      const errObj = chunk.error as Record<string, unknown>;
      throw new Error(
        `${displayName} SSE stream error: ${typeof errObj.message === "string" ? errObj.message : JSON.stringify(chunk.error)}`,
      );
    }
    parsedChunkCount += 1;

    if (typeof chunk.id === "string" && chunk.id) {
      id = chunk.id;
    }
    if (typeof chunk.model === "string" && chunk.model) {
      model = chunk.model;
    }
    if (typeof chunk.provider === "string" && chunk.provider) {
      provider = chunk.provider;
    }
    if (chunk.usage && typeof chunk.usage === "object") {
      usage = chunk.usage as Record<string, unknown>;
    }

    const choices = Array.isArray(chunk.choices) ? chunk.choices : [];
    const firstChoice =
      choices[0] && typeof choices[0] === "object"
        ? (choices[0] as Record<string, unknown>)
        : undefined;
    if (!firstChoice) {
      continue;
    }

    if (typeof firstChoice.finish_reason === "string" && firstChoice.finish_reason) {
      finishReason = firstChoice.finish_reason;
    }

    const delta =
      firstChoice.delta && typeof firstChoice.delta === "object"
        ? (firstChoice.delta as Record<string, unknown>)
        : firstChoice.message && typeof firstChoice.message === "object"
          ? (firstChoice.message as Record<string, unknown>)
          : undefined;
    if (!delta) {
      continue;
    }

    const contentChunk = extractMessageText(delta.content);
    if (contentChunk) {
      textParts.push(contentChunk);
    }
    const reasoningChunk = extractDeltaReasoningChunk(delta);
    if (reasoningChunk) {
      reasoningParts.push(reasoningChunk);
    }
  }

  if (parsedChunkCount === 0) {
    throw new Error(`${displayName} SSE stream contained zero data chunks`);
  }

  const joinedReasoning = reasoningParts.join("").trim();
  return {
    ...(id ? { id } : {}),
    ...(model ? { model } : {}),
    ...(provider ? { provider } : {}),
    text: textParts.join(""),
    ...(joinedReasoning.length > 0 ? { reasoningContent: joinedReasoning } : {}),
    ...(finishReason ? { finishReason } : {}),
    ...(usage ? { usage } : {}),
  };
}

/* ========================================================================== */
/* Generic OpenAI-Compatible Adapter Factory                                  */
/* ========================================================================== */

export function createOpenAiCompatibleAdapter(
  options: OpenAiCompatibleAdapterOptions,
): OpenAiCompatibleAdapter {
  const parsedBaseUrl = new URL(options.baseUrl);
  const isLoopbackHttp =
    parsedBaseUrl.protocol === "http:" &&
    isLoopbackHostname(parsedBaseUrl.hostname);

  if (parsedBaseUrl.protocol !== "https:" && !isLoopbackHttp) {
    throw new Error(
      `OpenAI-compatible adapter "${options.slug}" requires HTTPS unless targeting loopback (got ${options.baseUrl})`,
    );
  }

  const completionsUrl = buildCompletionsUrl(
    options.baseUrl,
    options.chatCompletionsPath ?? "/chat/completions",
    options.apiVersion,
  );

  const resolvedCredentialName =
    options.credentialName !== undefined
      ? options.credentialName
      : isLoopbackHttp
        ? null
        : defaultCredentialEnv(options.slug);

  const normalizedHost = parsedBaseUrl.hostname.toLowerCase();
  const isClassicAzureEndpoint =
    (options.slug === "azure-openai" || isAzureOpenAiHost(normalizedHost)) &&
    (parsedBaseUrl.searchParams.has("api-version") ||
      options.apiVersion !== undefined ||
      parsedBaseUrl.pathname.includes("/openai/deployments/"));
  const resolvedAuthHeader =
    options.authHeader ?? (isClassicAzureEndpoint ? "api-key" : undefined);

  const descriptor: ProviderAdapterDescriptor = {
    id: `${options.slug}-openai-compat-v1`,
    providerSlug: options.slug,
    executionPath: options.executionPath,
    allowedHosts: [normalizedHost],
    apiVersion: options.apiVersion ?? "chat-completions-v1",
    capabilities: {
      returned_model_metadata: "supported",
      model_version_metadata: "unsupported",
      provider_request_id: "supported",
      provider_response_id: "supported",
      service_tier_metadata: "unsupported",
      token_usage: "supported",
    },
  };

  return {
    descriptor,
    displayName: options.displayName,
    baseUrl: options.baseUrl,
    isLoopbackHttp,

    prepare(request: CanonicalModelRequest): PreparedHttpRequest {
      const body: Record<string, unknown> = {
        model: request.model,
        messages: request.messages.map((message) => ({
          role: message.role,
          content: formatMessageContent(message.content),
        })),
      };

      const useMaxCompletionTokens = usesOpenAiMaxCompletionTokens(
        options.slug,
        normalizedHost,
        request.model,
      );

      if (request.config?.maxOutputTokens !== undefined) {
        if (useMaxCompletionTokens) {
          body.max_completion_tokens = request.config.maxOutputTokens;
        } else {
          body.max_tokens = request.config.maxOutputTokens;
        }
      }
      if (!useMaxCompletionTokens && request.config?.temperature !== undefined) {
        body.temperature = request.config.temperature;
      }
      if (!useMaxCompletionTokens && request.config?.topP !== undefined) {
        body.top_p = request.config.topP;
      }
      if (options.stream === true) {
        body.stream = true;
        const shouldIncludeUsage =
          options.includeStreamUsage ?? options.slug !== "gemini";
        if (shouldIncludeUsage) {
          body.stream_options = { include_usage: true };
        }
      }

      const useGeminiThinkingConfig =
        options.slug === "gemini" && options.geminiIncludeThoughts !== false;
      if (useGeminiThinkingConfig) {
        // Gemini OpenAI-compat rejects sending both reasoning_effort and extra_body.google.thinking_config;
        // Gemma 4 accepts include_thoughts=true but rejects thinking_level.
        const thinkingConfig: Record<string, unknown> = {
          include_thoughts: true,
        };
        const supportsThinkingLevel = !request.model
          .toLowerCase()
          .startsWith("gemma-");
        if (
          supportsThinkingLevel &&
          request.config?.reasoningEffort !== undefined
        ) {
          thinkingConfig.thinking_level = request.config.reasoningEffort;
        }
        body.extra_body = {
          google: {
            thinking_config: thinkingConfig,
          },
        };
      } else if (request.config?.reasoningEffort !== undefined) {
        body.reasoning_effort = request.config.reasoningEffort;
      }

      const headers: Record<string, string> = {
        "content-type": "application/json",
        ...(options.stream === true ? { accept: "text/event-stream" } : {}),
        ...(options.extraHeaders ?? {}),
      };

      return {
        url: completionsUrl,
        method: "POST",
        headers,
        ...(resolvedCredentialName
          ? {
              auth: resolvedAuthHeader
                ? {
                    kind: "header" as const,
                    header: resolvedAuthHeader,
                    credentialName: resolvedCredentialName,
                  }
                : {
                    kind: "bearer" as const,
                    credentialName: resolvedCredentialName,
                  },
            }
          : {}),
        body: JSON.stringify(body),
        capture: {
          responseHeaderAllowlist: [
            "content-type",
            "x-request-id",
            "apim-request-id",
            "x-ds-trace-id",
            "eo-log-uuid",
            "server-timing",
            "openai-processing-ms",
            "openai-version",
            "x-openrouter-provider",
          ],
        },
      };
    },

    parse(
      capture: HttpExchangeCapture,
      request: CanonicalModelRequest,
    ): NormalizedProviderResponse {
      if (capture.status < 200 || capture.status >= 300) {
        throw new Error(
          `${options.displayName} API returned HTTP ${capture.status}`,
        );
      }

      const providerRequestId =
        capture.responseHeaders["x-request-id"] ??
        capture.responseHeaders["apim-request-id"] ??
        capture.responseHeaders["x-ds-trace-id"] ??
        capture.responseHeaders["eo-log-uuid"];

      if (
        isSseTranscript(capture.responseBody, capture.responseHeaders["content-type"])
      ) {
        const sse = parseOpenAiSseTranscript(
          capture.responseBody,
          options.displayName,
        );
        const routedProvider =
          sse.provider ?? capture.responseHeaders["x-openrouter-provider"];

        return {
          requestedModel: request.model,
          ...(sse.model ? { returnedModel: sse.model } : {}),
          ...(sse.id ? { providerResponseId: sse.id } : {}),
          ...(providerRequestId ? { providerRequestId } : {}),
          ...(routedProvider ? { routedProviderName: routedProvider } : {}),
          content: [{ type: "text", text: sse.text }],
          ...(sse.usage
            ? {
                usage: {
                  ...(typeof sse.usage.prompt_tokens === "number"
                    ? { inputTokens: sse.usage.prompt_tokens }
                    : {}),
                  ...(typeof sse.usage.completion_tokens === "number"
                    ? { outputTokens: sse.usage.completion_tokens }
                    : {}),
                  ...(typeof sse.usage.total_tokens === "number"
                    ? { totalTokens: sse.usage.total_tokens }
                    : {}),
                  providerRaw: sse.usage,
                },
              }
            : {}),
          providerMetadata: {
            displayName: options.displayName,
            streamed: true,
            ...(sse.finishReason ? { finishReason: sse.finishReason } : {}),
            ...(sse.reasoningContent !== undefined
              ? { reasoningContent: sse.reasoningContent }
              : {}),
          },
        };
      }

      const body = JSON.parse(capture.responseBody) as Record<string, unknown>;
      const choices = Array.isArray(body.choices) ? body.choices : [];
      const firstChoice =
        choices[0] && typeof choices[0] === "object"
          ? (choices[0] as Record<string, unknown>)
          : undefined;

      const message =
        firstChoice?.message && typeof firstChoice.message === "object"
          ? (firstChoice.message as Record<string, unknown>)
          : undefined;

      if (!message) {
        throw new Error(
          `${options.displayName} response missing choices[0].message`,
        );
      }

      const text = extractMessageText(message.content);
      const reasoningContent = extractReasoningText(message);

      const usage =
        body.usage && typeof body.usage === "object"
          ? (body.usage as Record<string, unknown>)
          : undefined;

      const routedProvider =
        typeof body.provider === "string"
          ? body.provider
          : capture.responseHeaders["x-openrouter-provider"];

      return {
        requestedModel: request.model,
        ...(typeof body.model === "string" ? { returnedModel: body.model } : {}),
        ...(typeof body.id === "string" ? { providerResponseId: body.id } : {}),
        ...(providerRequestId ? { providerRequestId } : {}),
        ...(routedProvider ? { routedProviderName: routedProvider } : {}),
        content: [{ type: "text", text }],
        ...(usage
          ? {
              usage: {
                ...(typeof usage.prompt_tokens === "number"
                  ? { inputTokens: usage.prompt_tokens }
                  : {}),
                ...(typeof usage.completion_tokens === "number"
                  ? { outputTokens: usage.completion_tokens }
                  : {}),
                ...(typeof usage.total_tokens === "number"
                  ? { totalTokens: usage.total_tokens }
                  : {}),
                providerRaw: usage,
              },
            }
          : {}),
        providerMetadata: {
          displayName: options.displayName,
          ...(typeof firstChoice?.finish_reason === "string"
            ? { finishReason: firstChoice.finish_reason }
            : {}),
          ...(reasoningContent !== undefined ? { reasoningContent } : {}),
        },
      };
    },
  };
}

export function createPresetOpenAiCompatibleAdapter(
  preset: OpenAiCompatiblePresetName,
  overrides: Partial<OpenAiCompatibleAdapterOptions> = {},
): OpenAiCompatibleAdapter {
  return createOpenAiCompatibleAdapter({
    ...OPENAI_COMPATIBLE_PRESETS[preset],
    ...overrides,
  });
}
