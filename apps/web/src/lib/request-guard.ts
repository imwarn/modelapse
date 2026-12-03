/**
 * [INPUT]: 依赖标准 Fetch Request/Response 与 URL API
 * [OUTPUT]: 导出 getScanBlockResponse（403）、getLegacyGoneResponse（旧版 v0.28 退役路径 410 Gone）、getLiteralParamNotFoundResponse（字面量 $param 路径 404 防 307 跳转 /undefined）、getHttpsRedirectUrl（308）与 isNonCanonicalPublicHost 边缘请求前置守卫函数
 * [POS]: apps/web/src/lib 的边缘入口拦截层，在 React SSR 执行前零开销阻断扫描路径、清退旧版退役路由、防止字面量模板路径触发 307 重定向并识别预览域防重复索引
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

const SENSITIVE_PATH_SEGMENT =
  /(?:^|\/)(?:\.env(?:[._-][^/]*)?|\.git|\.svn|\.hg|\.aws|\.s3cfg|docker-compose(?:\.[^/]+)?\.ya?ml)(?:\/|$)/;
const ADMIN_CONFIG_PATH =
  /^\/(?:en\/|zh\/|zh-cn\/|ja\/)?admin\/config(?:\/|$)/;
const RETIRED_LEGACY_PATH =
  /^\/(?:en\/|zh\/|zh-cn\/)?(?:research|history|runs|tests|changes|catalog-coverage|catalog-inbox|catalog-integrity|catalog-presence|catalog-presence-review|catalog-remote-case|identity-cases|identity-review|provider-expansion|provider-testability)(?:\/|$)/;
const LITERAL_PARAM_SEGMENT = /(?:^|\/)\$[^/]*/;
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const CANONICAL_HOSTNAME = "modelapse.com";

function normalizeGuardPathname(rawPathname: string): string {
  let pathname = rawPathname;

  for (let pass = 0; pass < 3; pass += 1) {
    const decoded = pathname.replace(/%([0-7][0-9a-f])/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
    if (decoded === pathname) {
      break;
    }
    pathname = decoded;
  }

  return pathname.replace(/\\/g, "/").replace(/\/+/g, "/").toLowerCase();
}

export function isNonCanonicalPublicHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  if (!normalized || LOCAL_HOSTNAMES.has(normalized)) {
    return false;
  }
  return normalized !== CANONICAL_HOSTNAME;
}

export function getScanBlockResponse(request: Request): Response | null {
  const pathname = normalizeGuardPathname(new URL(request.url).pathname);

  if (
    !SENSITIVE_PATH_SEGMENT.test(pathname) &&
    !ADMIN_CONFIG_PATH.test(pathname)
  ) {
    return null;
  }

  return new Response(request.method === "HEAD" ? null : "Forbidden", {
    status: 403,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/**
 * Returns HTTP 410 Gone for permanently retired v0.28 Archive routes
 * (such as `/research?...` and `/history/*`) so search engines drop stale URLs quickly
 * without invoking React SSR.
 */
export function getLegacyGoneResponse(request: Request): Response | null {
  const pathname = normalizeGuardPathname(new URL(request.url).pathname);
  if (!RETIRED_LEGACY_PATH.test(pathname)) {
    return null;
  }

  return new Response(request.method === "HEAD" ? null : "Gone", {
    status: 410,
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "Cloudflare-CDN-Cache-Control":
        "public, max-age=86400, stale-while-revalidate=604800",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/**
 * Rejects malformed paths containing literal `$param` segments (e.g. `/foo/$bar`)
 * before TanStack Router can rewrite them into `307 -> /foo/undefined`.
 */
export function getLiteralParamNotFoundResponse(
  request: Request,
): Response | null {
  const rawPathname = new URL(request.url).pathname;
  const normalized = normalizeGuardPathname(rawPathname);
  if (
    !LITERAL_PARAM_SEGMENT.test(rawPathname) &&
    !LITERAL_PARAM_SEGMENT.test(normalized)
  ) {
    return null;
  }

  return new Response(request.method === "HEAD" ? null : "Not Found", {
    status: 404,
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=600",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export function getHttpsRedirectUrl(request: Request): string | null {
  const url = new URL(request.url);
  if (url.protocol !== "http:" || LOCAL_HOSTNAMES.has(url.hostname)) {
    return null;
  }
  url.protocol = "https:";
  return url.toString();
}
