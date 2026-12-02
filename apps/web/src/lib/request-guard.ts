/**
 * [INPUT]: 依赖标准 Fetch Request/Response 与 URL API
 * [OUTPUT]: 导出 getScanBlockResponse、getHttpsRedirectUrl 与 isNonCanonicalPublicHost 边缘请求前置守卫函数
 * [POS]: apps/web/src/lib 的边缘入口拦截层，在 React SSR 执行前零开销阻断扫描路径、执行 HTTPS 规范重定向并识别预览域（如 *.workers.dev）防重复索引
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

const SENSITIVE_PATH_SEGMENT =
  /(?:^|\/)(?:\.env(?:[._-][^/]*)?|\.git|\.svn|\.hg|\.aws|\.s3cfg|docker-compose(?:\.[^/]+)?\.ya?ml)(?:\/|$)/;
const ADMIN_CONFIG_PATH =
  /^\/(?:en\/|zh\/|zh-cn\/|ja\/)?admin\/config(?:\/|$)/;
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const CANONICAL_HOSTNAME = "modelapse.com";

export function isNonCanonicalPublicHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  if (!normalized || LOCAL_HOSTNAMES.has(normalized)) {
    return false;
  }
  return normalized !== CANONICAL_HOSTNAME;
}

export function getScanBlockResponse(request: Request): Response | null {
  let pathname = new URL(request.url).pathname;

  for (let pass = 0; pass < 3; pass += 1) {
    const decoded = pathname.replace(/%([0-7][0-9a-f])/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
    if (decoded === pathname) {
      break;
    }
    pathname = decoded;
  }

  pathname = pathname.replace(/\\/g, "/").replace(/\/+/g, "/").toLowerCase();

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

export function getHttpsRedirectUrl(request: Request): string | null {
  const url = new URL(request.url);
  if (url.protocol !== "http:" || LOCAL_HOSTNAMES.has(url.hostname)) {
    return null;
  }
  url.protocol = "https:";
  return url.toString();
}
