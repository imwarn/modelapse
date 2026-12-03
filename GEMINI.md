# Modelapse - AI 模型演化与经典实测数字博物馆
React 19.0.0 + TanStack Start 1.168.34 + TanStack Router 1.170.18 + Vite 8.4.0 + TypeScript 5.8.3 + Cloudflare Workers Static Assets + Cloudflare R2 + @resvg/resvg-js + Vitest 4.1.8 + npm

<directory>
apps/ - 应用入口层，承载离线采编 CLI 与双语边缘博物馆门户 (2 subdirectories: cli, web)
content/ - 双语馆藏策展源数据，收纳时代章节、模型纪念碑、测试母版、展品切片、策展志、全量 AI 模型编年史与退役抢救雷达 (6 subdirectories: eras, models, templates, exhibits, journal, chronicle)
docs/ - 架构决策记录、产品策展规范、全量 AI 模型编年史抢救手册与 Cloudflare Workers 生产切流手册 (2 subdirectories: adr, catalog)
examples/ - 原始版本化 TestPack 样例定义 (1 subdirectories: testpacks)
packages/ - 零数据库依赖的核心领域模型、内容寻址、签名取证与模型调用适配器 (11 active subdirectories: domain, attestation, blob-store, provider-adapter, evidence-transport, provider-openai, provider-deepseek, provider-anthropic, testpack-sdk, evaluation, runner)
schemas/ - 测试母版、封存清单与证据契约的 JSON Schema
</directory>

<config>
.node-version - Workers Builds 与本地开发的 Node.js 22 版本锁定文件
wrangler.jsonc - 仓库根级 Cloudflare Workers 部署入口，对齐 apps/web 预渲染产物并支持根目录直接执行 npx wrangler deploy
package.json - 工作区定义、核心包构建、内容编译与全量测试流水线
tsconfig.base.json - 全局严格 TypeScript 编译基线配置
apps/web/vite.config.ts - TanStack Start、Cloudflare Workers 插件与静态预渲染配置
apps/web/wrangler.jsonc - Cloudflare Workers Static Assets、R2 展品库绑定与缓存配置
</config>

[PROTOCOL]: Update this header on change, then check GEMINI.md
