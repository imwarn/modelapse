/**
 * [INPUT]: 依赖 @tanstack/react-start/server 的 createStartHandler 与 defaultStreamHandler，依赖 ./lib/request-guard、./lib/sandbox 与 ./lib/security-headers
 * [OUTPUT]: 导出 handleEdgeRequest（供测试复用）与默认 Cloudflare Workers fetch 入口
 * [POS]: apps/web 的 Cloudflare Workers 服务器入口，依次执行扫描拦截、HTTPS 308 重定向、/sandbox/:sha256 零外联交付与双语边缘 SSR
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  createStartHandler,
  defaultStreamHandler,
} from "@tanstack/react-start/server";
import {
  getHttpsRedirectUrl,
  getScanBlockResponse,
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

  const sandboxResponse = await handleSandboxRequest(request, env);
  if (sandboxResponse) {
    return sandboxResponse;
  }

  const response = await ssrHandler(request);
  return applyPublicSecurityHeaders(applyPublicCacheControl(request, response));
}

export default {
  async fetch(request: Request, env?: SandboxEnv): Promise<Response> {
    return handleEdgeRequest(request, env, startHandler);
  },
};
