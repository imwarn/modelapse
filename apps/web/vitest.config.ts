/**
 * [INPUT]: 依赖 vitest/config
 * [OUTPUT]: 导出 apps/web 单元测试配置，隔离 Cloudflare Vite 插件以实现毫秒级 Node 测试
 * [POS]: apps/web 测试运行器配置文件
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
