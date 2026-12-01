/**
 * [INPUT]: 依赖 @tanstack/react-router 的 createRouter、./routeTree.gen 的自动生成路由树与 ./lib/dom-mutation-guard
 * [OUTPUT]: 导出 getRouter 工厂函数与全局 TanStack Router 类型注册声明，并在客户端启动阶段幂等安装 DOM 变异容错守卫
 * [POS]: apps/web/src 的客户端与 SSR 共享路由实例入口
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { createRouter } from "@tanstack/react-router";
import { installDomMutationGuard } from "./lib/dom-mutation-guard";
import { routeTree } from "./routeTree.gen";

if (typeof window !== "undefined") {
  installDomMutationGuard();
}

export function getRouter() {
  if (typeof window !== "undefined") {
    installDomMutationGuard();
  }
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
