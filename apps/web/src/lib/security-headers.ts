/**
 * [INPUT]: 依赖标准 Fetch Request/Response/Headers API
 * [OUTPUT]: 导出 SANDBOX_CSP、SANDBOX_STATIC_HTML_CSP、buildSandboxHeaders、injectSandboxTheme、applyPublicSecurityHeaders（含 X-Frame-Options/CSP/COOP/CORP）与 applyPublicCacheControl
 * [POS]: apps/web/src/lib 的响应头与零外联沙盒安全策略模块，为脚本沙盒与纯静态 HTML 海报分别提供最小权限 CSP，被 server.ts 与 sandbox.ts 共同调用
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export const SANDBOX_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "media-src data: blob:",
  "font-src data:",
  "connect-src 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
].join("; ");

export const SANDBOX_STATIC_HTML_CSP = [
  "default-src 'none'",
  "script-src 'none'",
  "style-src 'unsafe-inline'",
  "img-src data:",
  "font-src data:",
  "connect-src 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
].join("; ");

export const PUBLIC_CACHE_CONTROL =
  "public, max-age=300, stale-while-revalidate=86400";
export const PUBLIC_EDGE_CACHE_CONTROL =
  "public, max-age=3600, stale-while-revalidate=86400";
export const SANDBOX_IMMUTABLE_CACHE_CONTROL =
  "public, max-age=31536000, immutable";

export function buildSandboxHeaders(
  mimeType: string,
  options?: { readonly allowScripts?: boolean | undefined },
): Headers {
  const contentType = mimeType.includes("charset=")
    ? mimeType
    : `${mimeType}; charset=utf-8`;
  const csp =
    options?.allowScripts === false ? SANDBOX_STATIC_HTML_CSP : SANDBOX_CSP;

  return new Headers({
    "Content-Type": contentType,
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": SANDBOX_IMMUTABLE_CACHE_CONTROL,
    "Cloudflare-CDN-Cache-Control": SANDBOX_IMMUTABLE_CACHE_CONTROL,
  });
}

export function injectSandboxTheme(
  html: string,
  theme: "dark" | "light" | null,
): string {
  if (!theme) {
    return html;
  }

  const snippet = `<meta name="color-scheme" content="${theme}" /><style>:root{color-scheme:${theme};}</style>`;

  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (match) => `${match}\n${snippet}`);
  }

  return `${snippet}\n${html}`;
}

export function applyPublicSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
  headers.set("X-Frame-Options", "DENY");
  if (!headers.has("Content-Security-Policy")) {
    headers.set(
      "Content-Security-Policy",
      "frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
    );
  }
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function applyPublicCacheControl(
  request: Request,
  response: Response,
): Response {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return response;
  }

  if (response.headers.has("Cache-Control")) {
    return response;
  }

  const headers = new Headers(response.headers);
  if (response.status === 200) {
    headers.set("Cache-Control", PUBLIC_CACHE_CONTROL);
    headers.set("Cloudflare-CDN-Cache-Control", PUBLIC_EDGE_CACHE_CONTROL);
  } else if (response.status === 404 || response.status === 410) {
    headers.set("Cache-Control", "public, max-age=300, s-maxage=600");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
