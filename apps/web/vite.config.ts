/**
 * [INPUT]: 依赖 vite、@cloudflare/vite-plugin、@tanstack/react-start/plugin/vite 与 @vitejs/plugin-react
 * [OUTPUT]: 导出 Modelapse 边缘预渲染与 Cloudflare Workers SSR 的 Vite 构建配置
 * [POS]: apps/web 构建入口，通过 routesDirectory="pages" 非破坏性绕开历史 src/routes 并保持 tanstackStart 在 viteReact 之前
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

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
        filter: ({ path }) =>
          !path.includes("?") &&
          !path.includes("#") &&
          !path.startsWith("/sandbox/"),
      },
      sitemap: {
        enabled: true,
        host: "https://modelapse.com",
      },
    }),
    viteReact(),
  ],
});
