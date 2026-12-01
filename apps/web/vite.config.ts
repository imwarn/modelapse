/**
 * [INPUT]: 依赖 vite、@cloudflare/vite-plugin、@tanstack/react-start/plugin/vite 与 @vitejs/plugin-react
 * [OUTPUT]: 导出 Modelapse 边缘预渲染与 Cloudflare Workers SSR 的 Vite 构建配置，严格过滤非规范查询/锚点链接出 sitemap.xml 并附带双语 hreflang alternateRefs
 * [POS]: apps/web 构建入口，通过 routesDirectory="pages" 非破坏性绕开历史 src/routes 并保持 tanstackStart 在 viteReact 之前
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const SITE_HOST = "https://modelapse.com";
const NON_PAGE_EXTENSION_RE =
  /\.(?:txt|xml|json|svg|png|ico|webp|jpg|jpeg|woff2|css|js|webmanifest)$/i;

function isExcludedCrawlPath(path: string): boolean {
  return (
    path.includes("?") ||
    path.includes("#") ||
    path.startsWith("/sandbox/") ||
    path.startsWith("/data/") ||
    path.startsWith("/vault/") ||
    path.startsWith("/og/") ||
    path.startsWith("/fonts/") ||
    NON_PAGE_EXTENSION_RE.test(path)
  );
}

function buildSitemapAlternates(path: string) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const basePath = normalized.replace(/^\/en(?=\/|$)/, "") || "/";
  const zhUrl = `${SITE_HOST}${basePath}`;
  const enUrl = basePath === "/" ? `${SITE_HOST}/en` : `${SITE_HOST}/en${basePath}`;
  return [
    { hreflang: "zh-CN", href: zhUrl },
    { hreflang: "en", href: enUrl },
    { hreflang: "x-default", href: enUrl },
  ];
}

function cloudflareWorkersClientShim(): Plugin {
  const moduleId = "\0cloudflare-workers-client-shim";

  return {
    name: "cloudflare-workers-client-shim",
    enforce: "pre",
    resolveId(this: { environment?: { name?: string } }, id: string) {
      if (id === "cloudflare:workers" && this.environment?.name !== "ssr") {
        return moduleId;
      }
      return undefined;
    },
    load(id: string) {
      if (id === moduleId) {
        return "export const env = {};";
      }
      return undefined;
    },
  };
}

export default defineConfig({
  server: {
    port: Number(process.env.PORT) || 3001,
  },
  plugins: [
    cloudflareWorkersClientShim(),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart({
      router: {
        routesDirectory: "pages",
        generatedRouteTree: "routeTree.gen.ts",
      },
      prerender: {
        enabled: true,
        crawlLinks: true,
        autoSubfolderIndex: true,
        filter: (page) => {
          if (isExcludedCrawlPath(page.path)) {
            page.sitemap = { ...page.sitemap, exclude: true };
            return false;
          }
          page.sitemap = {
            ...page.sitemap,
            alternateRefs: buildSitemapAlternates(page.path),
          };
          return true;
        },
      },
      sitemap: {
        enabled: true,
        host: SITE_HOST,
      },
    }),
    viteReact(),
  ],
});
