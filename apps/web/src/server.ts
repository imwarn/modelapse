/**
 * [INPUT]: 依赖 @tanstack/react-start/server 的 createStartHandler 与 defaultStreamHandler，依赖 ./lib/request-guard、./lib/sandbox 与 ./lib/security-headers
 * [OUTPUT]: 导出 handleEdgeRequest（供测试复用）与默认 Cloudflare Workers fetch 入口
 * [POS]: apps/web 的 Cloudflare Workers 服务器入口，依次执行扫描拦截（403）、HTTPS 308 重定向、旧版退役路由 410 Gone 与字面量 $param 404 防 307 守卫、/sandbox/:sha256 零外联交付、双语边缘 SSR 及非规范预览域 noindex 保护
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  createStartHandler,
  defaultStreamHandler,
} from "@tanstack/react-start/server";
import {
  getHttpsRedirectUrl,
  getLegacyGoneResponse,
  getLiteralParamNotFoundResponse,
  getScanBlockResponse,
  isNonCanonicalPublicHost,
} from "./lib/request-guard";
import { handleSandboxRequest, type SandboxEnv } from "./lib/sandbox";
import {
  applyPublicCacheControl,
  applyPublicSecurityHeaders,
} from "./lib/security-headers";

const startHandler = createStartHandler(defaultStreamHandler);

export async function handleEdgeRequest(
  request: Request,
  env?: SandboxEnv,
  ssrHandler: (req: Request) => Response | Promise<Response> = startHandler,
): Promise<Response> {
  const scanBlockResponse = getScanBlockResponse(request);
  if (scanBlockResponse) {
    return applyPublicSecurityHeaders(scanBlockResponse);
  }

  const httpsRedirectUrl = getHttpsRedirectUrl(request);
  if (httpsRedirectUrl) {
    return applyPublicSecurityHeaders(Response.redirect(httpsRedirectUrl, 308));
  }

  const legacyGoneResponse = getLegacyGoneResponse(request);
  if (legacyGoneResponse) {
    return applyPublicSecurityHeaders(legacyGoneResponse);
  }

  const literalParamNotFound = getLiteralParamNotFoundResponse(request);
  if (literalParamNotFound) {
    return applyPublicSecurityHeaders(literalParamNotFound);
  }

  const sandboxResponse = await handleSandboxRequest(request, env);
  if (sandboxResponse) {
    return sandboxResponse;
  }

  const response = await ssrHandler(request);
  const secured = applyPublicSecurityHeaders(
    applyPublicCacheControl(request, response),
  );
  if (isNonCanonicalPublicHost(new URL(request.url).hostname)) {
    const headers = new Headers(secured.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(secured.body, {
      status: secured.status,
      statusText: secured.statusText,
      headers,
    });
  }
  return secured;
}

export default {
  async fetch(request: Request, env?: SandboxEnv): Promise<Response> {
    return handleEdgeRequest(request, env, startHandler);
  },
};
