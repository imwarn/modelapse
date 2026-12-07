/**
 * [INPUT]: 依赖 @modelapse/domain 的 ExhibitRenderMode、ExhibitRuntimePolicy 与 RunConfig，依赖 @modelapse/provider-adapter 的 ProviderAdapter
 * [OUTPUT]: 导出 extractExhibitPayload、validateExhibitPayload（含 SVG 完整性、零外联 CDN 守卫与静态 HTML 无脚本校验）、checkReturnedModelConsistency（防静默重定向与日期快照漂移守卫）、isTransientHttpStatus、isGeminiThinkingCompatError、buildCompatFallbackAdapter 与 escalateCaptureRunConfig
 * [POS]: apps/cli 的展品提取、XML/HTML 完整性与零外联 CSP 守卫，供 capture.ts 在真机 E4 批量采编中防截断、防坏包与处理厂商思考参数兼容回退
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  ExhibitRenderMode,
  ExhibitRuntimePolicy,
  RunConfig,
} from "@modelapse/domain";
import type { ProviderAdapter } from "@modelapse/provider-adapter";

/* ========================================================================== */
/* Payload Extraction (<think> / <thought> & Markdown Fence Stripping)        */
/* ========================================================================== */

export interface ExtractedPayload {
  readonly payload: string;
  readonly inlineThinking: string | null;
}

interface CodeFenceBlock {
  readonly language: string;
  readonly content: string;
}

function parseCodeFenceBlocks(text: string): CodeFenceBlock[] {
  const blocks: CodeFenceBlock[] = [];
  const pattern = /```([a-zA-Z0-9_-]*)[ \t]*\r?\n([\s\S]*?)```/g;
  let match = pattern.exec(text);
  while (match !== null) {
    blocks.push({
      language: (match[1] ?? "").trim().toLowerCase(),
      content: (match[2] ?? "").trim(),
    });
    match = pattern.exec(text);
  }
  return blocks;
}

function unwrapSingleFence(text: string): string {
  const trimmed = text.trim();
  const singleFence = /^```[a-zA-Z0-9_-]*[ \t]*\r?\n([\s\S]*?)\r?\n?```$/.exec(
    trimmed,
  );
  if (singleFence && singleFence[1] !== undefined) {
    return singleFence[1].trim();
  }
  return trimmed;
}

export function extractExhibitPayload(
  rawText: string,
  renderMode: ExhibitRenderMode,
): ExtractedPayload {
  let inlineThinking: string | null = null;
  let working = rawText.trim();

  // Strip leading <think>...</think> (DeepSeek/Ollama/Qwen) or <thought>...</thought> (Gemini/Gemma)
  const thinkMatch =
    /^\s*<(think|thought)>([\s\S]*?)<\/\1>\s*/i.exec(working);
  if (thinkMatch && thinkMatch[2] !== undefined) {
    const thought = thinkMatch[2].trim();
    inlineThinking = thought.length > 0 ? thought : null;
    working = working.slice(thinkMatch[0].length).trim();
  }

  const fences = parseCodeFenceBlocks(working);

  if (renderMode === "svg") {
    const svgFence =
      fences.find(
        (block) =>
          (block.language === "svg" || block.language === "xml") &&
          block.content.includes("<svg"),
      ) ?? fences.find((block) => block.content.includes("<svg"));

    const candidate = svgFence ? svgFence.content : unwrapSingleFence(working);
    const svgTag = /<svg[\s\S]*?<\/svg>/i.exec(candidate);
    return {
      payload: (svgTag ? svgTag[0] : candidate).trim(),
      inlineThinking,
    };
  }

  if (renderMode === "html_sandbox") {
    const htmlFence =
      fences.find(
        (block) =>
          block.language === "html" ||
          block.language === "htm" ||
          /<!doctype\s+html|<html[\s>]/i.test(block.content),
      ) ?? fences[0];

    const candidate = htmlFence ? htmlFence.content : unwrapSingleFence(working);
    const docMatch = /<!doctype\s+html[\s\S]*?<\/html>/i.exec(candidate);
    if (docMatch) {
      return { payload: docMatch[0].trim(), inlineThinking };
    }
    const htmlMatch = /<html[\s\S]*?<\/html>/i.exec(candidate);
    if (htmlMatch) {
      return { payload: htmlMatch[0].trim(), inlineThinking };
    }
    return { payload: candidate.trim(), inlineThinking };
  }

  return {
    payload: unwrapSingleFence(working),
    inlineThinking,
  };
}

/* ========================================================================== */
/* Completeness & Structural Validation (SVG XML / HTML Sandbox / Truncation) */
/* ========================================================================== */

export interface PayloadValidationResult {
  readonly ok: boolean;
  readonly reason?: string;
}

function validateSvgWellFormedness(svg: string): PayloadValidationResult {
  const trimmed = svg.trim();
  if (!/^<svg[\s>]/i.test(trimmed)) {
    return { ok: false, reason: "SVG payload does not start with <svg>" };
  }
  if (!/<\/svg>$/i.test(trimmed)) {
    return { ok: false, reason: "SVG payload is missing closing </svg>" };
  }

  const stripped = trimmed
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "")
    .replace(/<\?[\s\S]*?\?>/g, "");

  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(stripped)) {
    return { ok: false, reason: "SVG XML contains unescaped ampersand (&)" };
  }

  const tagRegex = /<\/?([a-zA-Z_][\w:.-]*)(?:\s+(?:"[^"]*"|'[^']*'|[^<>])*?)?\/?>/g;
  const stack: string[] = [];
  let match = tagRegex.exec(stripped);
  while (match !== null) {
    const full = match[0];
    const tagName = match[1] ?? "";
    if (!full.endsWith("/>")) {
      if (full.startsWith("</")) {
        const expected = stack.pop();
        if (expected !== tagName) {
          return {
            ok: false,
            reason: `SVG XML tag mismatch: expected </${expected ?? "none"}>, got </${tagName}>`,
          };
        }
      } else {
        stack.push(tagName);
      }
    }
    match = tagRegex.exec(stripped);
  }

  if (stack.length > 0) {
    return {
      ok: false,
      reason: `SVG XML has unclosed tags: ${stack.join(", ")}`,
    };
  }

  return { ok: true };
}

const EXTERNAL_SCRIPT_SRC_RE = /<script\b[^>]*\bsrc\s*=\s*["']?(?:https?:)?\/\//i;
const EXTERNAL_LINK_HREF_RE = /<link\b[^>]*\bhref\s*=\s*["']?(?:https?:)?\/\//i;
const EXTERNAL_CSS_IMPORT_RE = /@import\s+(?:url\(\s*)?["']?(?:https?:)?\/\//i;
const SCRIPT_TAG_RE = /<script\b/i;

export function validateExhibitPayload(
  payload: string,
  renderMode: ExhibitRenderMode,
  finishReason?: string,
  runtimePolicy?: ExhibitRuntimePolicy,
): PayloadValidationResult {
  if (finishReason === "length") {
    return { ok: false, reason: 'Provider stopped early with finish_reason="length"' };
  }

  const trimmed = payload.trim();
  if (!trimmed) {
    return { ok: false, reason: "Captured model response produced an empty exhibit payload" };
  }

  if (renderMode === "svg") {
    return validateSvgWellFormedness(trimmed);
  }

  if (renderMode === "html_sandbox") {
    if (!/<\/html>/i.test(trimmed)) {
      return { ok: false, reason: "HTML sandbox payload is missing closing </html>" };
    }
    if (
      EXTERNAL_SCRIPT_SRC_RE.test(trimmed) ||
      EXTERNAL_LINK_HREF_RE.test(trimmed) ||
      EXTERNAL_CSS_IMPORT_RE.test(trimmed)
    ) {
      return {
        ok: false,
        reason: "HTML sandbox payload references disallowed external CDN/network resources",
      };
    }
    if (runtimePolicy === "html-static-no-network" && SCRIPT_TAG_RE.test(trimmed)) {
      return {
        ok: false,
        reason: "Static HTML template (html-static-no-network) must not contain <script> tags",
      };
    }
  }

  return { ok: true };
}

/* ========================================================================== */
/* Retry Classification & Compatibility Fallback Helpers                      */
/* ========================================================================== */

export const MAX_RETRY_OUTPUT_TOKENS = 32_768;

export function isTransientHttpStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

export function isGeminiThinkingCompatError(
  status: number,
  responseBody: string,
): boolean {
  return (
    status === 400 &&
    /thinking_config|thinking_level|include_thoughts|reasoning_effort|reasoning\.effort|unsupported parameter[^"]*['"]?reasoning|extra_body/i.test(
      responseBody,
    )
  );
}

export function buildCompatFallbackAdapter(
  adapter: ProviderAdapter,
): ProviderAdapter {
  return {
    descriptor: adapter.descriptor,
    async prepare(request) {
      const prepared = await adapter.prepare(request);
      if (!prepared.body) return prepared;
      try {
        const parsed = JSON.parse(prepared.body) as Record<string, unknown>;
        delete parsed.extra_body;
        delete parsed.reasoning_effort;
        delete parsed.reasoning;
        return {
          ...prepared,
          body: JSON.stringify(parsed),
        };
      } catch {
        return prepared;
      }
    },
    parse(capture, request) {
      return adapter.parse(capture, request);
    },
  };
}

export function escalateCaptureRunConfig(
  current: RunConfig | undefined,
  retryIndex: number,
): RunConfig {
  const baseline = current?.maxOutputTokens ?? 8192;
  const nextMaxOutputTokens =
    retryIndex >= 2
      ? MAX_RETRY_OUTPUT_TOKENS
      : Math.min(MAX_RETRY_OUTPUT_TOKENS, Math.max(baseline * 2, 16_384));

  return {
    ...current,
    maxOutputTokens: nextMaxOutputTokens,
    reasoningEffort: "low",
  };
}

/* ========================================================================== */
/* Silent Alias Reroute & Snapshot Drift Guard                                */
/* ========================================================================== */

export interface ModelIdentityCheckResult {
  readonly ok: boolean;
  readonly reason?: string;
}

function splitModelIdentity(raw: string): {
  readonly normalized: string;
  readonly base: string;
  readonly dateToken: string | null;
} {
  const withoutNamespace = raw
    .trim()
    .toLowerCase()
    .replace(/^.*\//, "")
    .replace(/-latest$/, "");
  const dateMatch = /-(\d{4}-\d{2}-\d{2}|\d{8}|\d{4})$/.exec(withoutNamespace);
  if (dateMatch && dateMatch[1]) {
    return {
      normalized: withoutNamespace,
      base: withoutNamespace.slice(0, -dateMatch[0].length),
      dateToken: dateMatch[1],
    };
  }
  return {
    normalized: withoutNamespace,
    base: withoutNamespace,
    dateToken: null,
  };
}

/**
 * Verifies that a provider's returned model ID matches the requested model family
 * and pinned snapshot date, blocking silent auto-reroutes (e.g. gemini-2.5-pro ->
 * gemini-3.8-flash, grok-4-0709 -> grok-4.3, Azure AutoUpgrade gpt-4o -> gpt-5.1).
 */
export function checkReturnedModelConsistency(
  requestedModel: string,
  returnedModel: string | null | undefined,
): ModelIdentityCheckResult {
  if (!returnedModel || !returnedModel.trim()) {
    return { ok: true };
  }
  const req = splitModelIdentity(requestedModel);
  const ret = splitModelIdentity(returnedModel);

  if (req.normalized === ret.normalized) {
    return { ok: true };
  }
  if (req.base === ret.base) {
    if (req.dateToken && ret.dateToken && req.dateToken !== ret.dateToken) {
      return {
        ok: false,
        reason: `Snapshot date mismatch: requested "${requestedModel}" (${req.dateToken}) but provider returned "${returnedModel}" (${ret.dateToken})`,
      };
    }
    return { ok: true };
  }
  return {
    ok: false,
    reason: `Silent model reroute/mismatch detected: requested "${requestedModel}" but provider returned "${returnedModel}"`,
  };
}

/* ========================================================================== */
/* Known Silent-Reroute Endpoint Trap Registry (Pre-Flight Fail-Closed Guard) */
/* ========================================================================== */

export interface SilentRerouteTrap {
  readonly host: string;
  readonly modelPattern: RegExp;
  readonly reroutesTo: string;
  readonly guidance: string;
}

export const KNOWN_SILENT_REROUTE_TRAPS: readonly SilentRerouteTrap[] = [
  {
    host: "api.x.ai",
    modelPattern:
      /^(?:grok-3|grok-4-0709|grok-4-fast-(?:non-)?reasoning|grok-4-1-fast-(?:non-)?reasoning|grok-code-fast-1)$/i,
    reroutesTo: "grok-4.3",
    guidance:
      "Do not capture retired pre-4.3 Grok IDs on api.x.ai; rescue via Azure AI Foundry (NoAutoUpgrade) with executionPath=cloud_hosted.",
  },
  {
    host: "generativelanguage.googleapis.com",
    modelPattern: /^(?:models\/)?(?:gemini-2\.5-pro|gemini-3\.5-flash|gemini-3\.7-flash)$/i,
    reroutesTo: "newer Gemini 3.6/3.8 snapshot",
    guidance:
      "Direct AI Studio aliases silently reroute or 404; pin an active dated/native snapshot and verify modelVersion.",
  },
];

export function checkKnownSilentRerouteTrap(
  allowedHosts: readonly string[],
  requestedModel: string,
): ModelIdentityCheckResult {
  const normalizedHosts = new Set(
    allowedHosts.map((host) => host.trim().toLowerCase()),
  );
  const trimmedModel = requestedModel.trim();
  for (const trap of KNOWN_SILENT_REROUTE_TRAPS) {
    if (
      normalizedHosts.has(trap.host) &&
      trap.modelPattern.test(trimmedModel)
    ) {
      return {
        ok: false,
        reason: `Blocked known silent-reroute trap on ${trap.host}: "${trimmedModel}" silently reroutes to ${trap.reroutesTo}. ${trap.guidance}`,
      };
    }
  }
  return { ok: true };
}
