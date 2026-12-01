/**
 * [INPUT]: 依赖 @modelapse/domain 的 ExecutionPath，依赖 @modelapse/provider-adapter 的 ProviderAdapter 与请求/响应契约
 * [OUTPUT]: 导出 createOpenAiCompatibleAdapter、OPENAI_COMPATIBLE_PRESETS、createPresetOpenAiCompatibleAdapter 与 isLoopbackHostname
 * [POS]: apps/cli 的通用 OpenAI-Compatible 厂商适配器层，统一接入 OpenAI/DeepSeek/OpenRouter/Qwen/Gemini 与本地 Ollama（Tier 2 开源权重复活）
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
  readonly extraHeaders?: Readonly<Record<string, string>>;
  readonly chatCompletionsPath?: string;
  readonly apiVersion?: string;
  readonly geminiIncludeThoughts?: boolean;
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

function buildCompletionsUrl(baseUrl: string, pathSuffix: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanSuffix = pathSuffix.startsWith("/") ? pathSuffix : `/${pathSuffix}`;
  return `${cleanBase}${cleanSuffix}`;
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
  );

  const resolvedCredentialName =
    options.credentialName !== undefined
      ? options.credentialName
      : isLoopbackHttp
        ? null
        : defaultCredentialEnv(options.slug);

  const descriptor: ProviderAdapterDescriptor = {
    id: `${options.slug}-openai-compat-v1`,
    providerSlug: options.slug,
    executionPath: options.executionPath,
    allowedHosts: [parsedBaseUrl.hostname.toLowerCase()],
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

      if (request.config?.maxOutputTokens !== undefined) {
        body.max_tokens = request.config.maxOutputTokens;
      }
      if (request.config?.temperature !== undefined) {
        body.temperature = request.config.temperature;
      }
      if (request.config?.topP !== undefined) {
        body.top_p = request.config.topP;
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
        ...(options.extraHeaders ?? {}),
      };

      return {
        url: completionsUrl,
        method: "POST",
        headers,
        ...(resolvedCredentialName
          ? {
              auth: {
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

      const providerRequestId =
        capture.responseHeaders["x-request-id"] ??
        capture.responseHeaders["x-ds-trace-id"] ??
        capture.responseHeaders["eo-log-uuid"];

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
