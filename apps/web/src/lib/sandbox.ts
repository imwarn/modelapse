/**
 * [INPUT]: 依赖 @modelapse/domain 的 MuseumExhibit，依赖 ../generated/museum-snapshot.ts 的 MUSEUM_EXHIBITS_BY_ID，依赖 ./security-headers.ts
 * [OUTPUT]: 导出 SandboxEnv、findExhibitBySha256 与 handleSandboxRequest 零外联沙盒请求处理器
 * [POS]: apps/web/src/lib 的 /sandbox/:sha256 O(1) 内存/R2 展品交付层，确保交互式 HTML/SVG 展品零外联安全执行
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExhibitTemplate, MuseumExhibit } from "@modelapse/domain";
import {
  MUSEUM_CATALOG,
  MUSEUM_EXHIBITS_BY_ID,
} from "../generated/museum-snapshot";
import { buildSandboxHeaders, injectSandboxTheme } from "./security-headers";

export interface SandboxR2Object {
  text(): Promise<string>;
}

export interface SandboxR2Bucket {
  get(key: string): Promise<SandboxR2Object | null>;
}

export interface SandboxEnv {
  readonly EXHIBIT_VAULT?: SandboxR2Bucket | undefined;
}

const SANDBOX_PATH_REGEX = /^\/sandbox\/([a-f0-9]{64})(?:\.svg)?\/?$/i;

const EXHIBITS_BY_SHA256 = new Map<string, MuseumExhibit>();
for (const exhibit of Object.values(MUSEUM_EXHIBITS_BY_ID)) {
  const hash = exhibit.proof.payloadSha256.toLowerCase();
  if (!EXHIBITS_BY_SHA256.has(hash)) {
    EXHIBITS_BY_SHA256.set(hash, exhibit);
  }
}

const TEMPLATES_BY_SLUG = new Map<string, ExhibitTemplate>(
  MUSEUM_CATALOG.templates.map((template) => [template.slug, template]),
);

export function findExhibitBySha256(sha256: string): MuseumExhibit | null {
  return EXHIBITS_BY_SHA256.get(sha256.toLowerCase()) ?? null;
}

export async function handleSandboxRequest(
  request: Request,
  env?: SandboxEnv,
): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/sandbox/")) {
    return null;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: {
        Allow: "GET, HEAD",
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const match = url.pathname.match(SANDBOX_PATH_REGEX);
  const sha256 = match?.[1]?.toLowerCase();
  if (!sha256) {
    return new Response("Invalid sandbox digest", {
      status: 400,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const exhibit = findExhibitBySha256(sha256);
  if (!exhibit) {
    return new Response("Sandbox specimen not found", {
      status: 404,
      headers: {
        "Cache-Control": "public, max-age=60",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  let payload = exhibit.payload;
  if (env?.EXHIBIT_VAULT) {
    try {
      const object = await env.EXHIBIT_VAULT.get(exhibit.proof.vaultObjectKey);
      if (object) {
        payload = await object.text();
      }
    } catch {
      // Fall back to compiled in-memory payload if R2 lookup is unavailable.
    }
  }

  const rawTheme = url.searchParams.get("theme");
  const theme = rawTheme === "dark" || rawTheme === "light" ? rawTheme : null;
  const isHtml = exhibit.proof.mimeType.toLowerCase().includes("text/html");
  const body = isHtml ? injectSandboxTheme(payload, theme) : payload;
  const template = TEMPLATES_BY_SLUG.get(exhibit.templateSlug);
  const allowScripts = template?.runtimePolicy !== "html-static-no-network";
  const headers = buildSandboxHeaders(exhibit.proof.mimeType, { allowScripts });

  return new Response(request.method === "HEAD" ? null : body, {
    status: 200,
    headers,
  });
}
