/**
 * [INPUT]: 依赖 @tanstack/react-router 的 createFileRoute 与 ../lib/i18n 的 SITE_ORIGIN
 * [OUTPUT]: 导出 buildRobotsTxt 与 /robots.txt 服务端路由，固定输出正式域 Sitemap、附注 GEO llms.txt 入口并禁止抓取 /sandbox/
 * [POS]: apps/web/src/pages 的爬虫与生成式搜索索引策略端点，防止 workers.dev 与正式域共享边缘缓存时 Sitemap 域名串味
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {} from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { SITE_ORIGIN } from "../lib/i18n";

export function buildRobotsTxt(): string {
  return [
    "# Modelapse — Public archival museum; search engines and AI indexers are welcome.",
    `# LLMs / GEO index: ${SITE_ORIGIN}/llms.txt`,
    `# Full archival markdown: ${SITE_ORIGIN}/llms-full.txt`,
    "User-agent: *",
    "Allow: /",
    "Disallow: /sandbox/",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(buildRobotsTxt(), {
          headers: {
            "Cache-Control": "public, max-age=3600, s-maxage=86400",
            "Content-Type": "text/plain; charset=utf-8",
          },
        }),
    },
  },
});
