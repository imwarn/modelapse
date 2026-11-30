/**
 * [INPUT]: 依赖 @tanstack/react-router 的 createFileRoute
 * [OUTPUT]: 导出 /robots.txt 服务端路由，允许抓取全部公开博物馆页面与 Sitemap 并禁止抓取 /sandbox/
 * [POS]: apps/web/src/pages 的爬虫策略端点
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {} from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = new URL(request.url).origin;
        const body = [
          "User-agent: *",
          "Allow: /",
          "Disallow: /sandbox/",
          `Sitemap: ${origin}/sitemap.xml`,
          "",
        ].join("\n");

        return new Response(body, {
          headers: {
            "Cache-Control": "public, max-age=3600, s-maxage=86400",
            "Content-Type": "text/plain; charset=utf-8",
          },
        });
      },
    },
  },
});
