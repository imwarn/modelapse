/**
 * [INPUT]: 依赖 @tanstack/react-router 的 createRouter 与 ./routeTree.gen 的自动生成路由树
 * [OUTPUT]: 导出 getRouter 工厂函数与全局 TanStack Router 类型注册声明
 * [POS]: apps/web/src 的客户端与 SSR 共享路由实例入口
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
