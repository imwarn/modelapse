/**
 * [INPUT]: 依赖 @tanstack/react-router 的 createFileRoute、../lib/i18n 的 SITE_ORIGIN 与 ../lib/request-guard 的 isNonCanonicalPublicHost
 * [OUTPUT]: 导出 buildRobotsTxt 与 /robots.txt 服务端路由，对正式域输出规范 Sitemap、GEO llms.txt 入口与允许爬取离屏 SVG 标本（Allow: /sandbox/*.svg）同时屏蔽交互沙盒，对非规范预览域（如 *.workers.dev）返回 Disallow: / 防止重复索引
 * [POS]: apps/web/src/pages 的爬虫与生成式搜索索引策略端点，兼顾正式域开放抓取与预览域防重复收录
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {} from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { SITE_ORIGIN } from "../lib/i18n";
import { isNonCanonicalPublicHost } from "../lib/request-guard";

export function buildRobotsTxt(hostname?: string): string {
  if (hostname && isNonCanonicalPublicHost(hostname)) {
    return [
      "# Non-canonical preview deployment — canonical site is https://modelapse.com/",
      "User-agent: *",
      "Disallow: /",
      "",
    ].join("\n");
  }

  return [
    "# Modelapse — Public archival museum; search engines and AI indexers are welcome.",
    `# LLMs / GEO index: ${SITE_ORIGIN}/llms.txt`,
    `# Full archival markdown: ${SITE_ORIGIN}/llms-full.txt`,
    "User-agent: *",
    "Allow: /",
    "Allow: /sandbox/*.svg",
    "Disallow: /sandbox/",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const hostname = new URL(request.url).hostname;
        const isPreview = isNonCanonicalPublicHost(hostname);
        const headers: Record<string, string> = {
          "Cache-Control": "public, max-age=3600, s-maxage=86400",
          "Content-Type": "text/plain; charset=utf-8",
          Vary: "Host",
        };
        if (isPreview) {
          headers["X-Robots-Tag"] = "noindex, nofollow";
        }
        return new Response(buildRobotsTxt(hostname), { headers });
      },
    },
  },
});
