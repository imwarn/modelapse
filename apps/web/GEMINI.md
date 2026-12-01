# apps/web/
> L2 | Parent: ../../GEMINI.md

中英双语边缘博物馆前端、零外联隔离沙盒与 Cloudflare Workers 预渲染应用（通过 `routesDirectory: "./src/pages"` 非破坏性退役历史 `src/routes` 与 `src/modelapse.ts`）。

## 配置文件
- `package.json`: `@modelapse/web` 工作区依赖与 `generate-routes`/`prebuild`（幂等执行根目录 `content:compile`，确保 Workers Builds 在 `apps/web` 下自动重编译策展内容）/`build`/`typecheck`/`test`/`deploy` 脚本
- `tsconfig.json`: TypeScript 编译配置，显式排除退役的 `src/routes` 与 `src/modelapse.ts`
- `tsr.config.json`: TanStack Router CLI 路由扫描配置（`./src/pages` -> `./src/routeTree.gen.ts`）
- `vite.config.ts`: `cloudflareWorkersClientShim` + `cloudflare` + `tanstackStart`（预渲染与 Sitemap）+ `viteReact` 构建管线
- `vitest.config.ts`: 独立 Node 单元测试配置，避免加载 Cloudflare Vite 插件
- `wrangler.jsonc`: Cloudflare Workers 边缘入口配置（`src/server.ts`，开启 `workers_dev: true` 与 `assets.html_handling: "drop-trailing-slash"`，关闭 `invocation_logs`，零线上 D1 绑定，预留 `EXHIBIT_VAULT` R2 扩展位）
- `public/_headers`: Cloudflare Workers Static Assets 静态资产响应头规则（零 Worker CPU 附加安全头与分层 `Cache-Control` 缓存策略）

## 入口与运行时 (`src/`)
- `src/server.ts`: Workers `fetch` 入口与可测 `handleEdgeRequest`，串联扫描 403 拦截、HTTPS 308 跳转、`/sandbox/:sha256` 交付与公开页面安全/缓存响应头
- `src/router.tsx`: TanStack Router 工厂与全局类型注册，在客户端启动阶段幂等挂载 DOM 变异容错守卫
- `src/routeTree.gen.ts`: `tsr generate` 自动生成的路由树（禁止手改）
- `src/generated/museum-snapshot.ts`: 预编译馆藏数据快照（`MUSEUM_CATALOG`、`MUSEUM_EXHIBITS_BY_ID`、`MUSEUM_EXHIBITS_BY_MODEL`、`MUSEUM_EXHIBITS_BY_TEMPLATE`），由 `npm run content:compile` 覆盖更新，仅在服务端模块引用

## 边缘安全与领域工具 (`src/lib/`)
- `src/lib/dom-mutation-guard.ts`: 客户端 `Node.prototype.removeChild`/`insertBefore` 幂等容错守卫与可测核心，防止浏览器翻译 `<font>` 包裹或扩展节点改写触发 React 路由崩溃
- `src/lib/request-guard.ts`: 敏感路径扫描 403 拦截器与非本地 HTTP->HTTPS 308 重定向判断
- `src/lib/security-headers.ts`: 零外联沙盒 CSP 策略、公开页面安全/缓存头与 HTML 沙盒主题 `<meta>` 注入
- `src/lib/sandbox.ts`: `/sandbox/:sha256` O(1) 内存映射（可选 R2 覆盖）与不可变边缘缓存响应处理器
- `src/lib/i18n.ts`: 双语前缀解析（默认中文根路径与 `/en`）、路径无缝切换、日期/存续刻度格式化、无 `@` 版本徽章与全站双语文案字典
- `src/lib/museum-types.ts`: 客户端安全的轻量 DTO 类型、经典对决预设清单、展品纯函数筛选器与 `sunset-watch.json` 校验解析器（零快照导入）
- `src/lib/template-shard-client.ts`: 按需拉取 `/data/templates/:slug.json` 静态分片的客户端函数与进程级内存缓存
- `src/lib/museum-data.ts`: 服务端纯内存馆藏索引选择器与对决台默认配对逻辑（仅由服务端与测试调用）
- `src/lib/museum-server.ts`: 基于 `createServerFn({ method: "GET" })` 的全路由服务端最小 DTO 数据隔离层及 `content/sunset-watch.json` 安全读取器
- `src/lib/seo.ts`: 路由级 `head()` SEO、1200×630 `og:image`、`twitter:card`、canonical/hreflang 与 Schema.org `JSON-LD` 生成器
- `src/lib/theme.ts`: 遵循 `modern-web-guidance` 的双态 `color-scheme` 切换、防闪烁内联脚本与多标签/系统主题订阅

## 博物馆视觉样式 (`src/styles/`)
- `src/styles/tokens.css`: 暗夜天文台 × 档案纸双主题令牌、`light-dark()` + `prefers-color-scheme` 回退、`scrollbar-color` 与 `accent-color` 渐进回退
- `src/styles/museum.css`: 博物馆外壳顶栏、排版层级、铭牌徽章、主舞台与标本画框样式
- `src/styles/exhibits.css`: 网格、名录账本、断代粘性导航、纪念碑生命条、原生可检索 `<details>` 抽屉、对决预设胶囊、拔电抢救雷达与响应式断点

## UI 组件 (`src/components/`)
- `src/components/SiteShell.tsx`: 全站共享顶栏、双语切换（含 `translate="no"` 保护）、双主题切换与博物馆版权页脚（消费轻量 `SiteStatsDTO`，零快照导入与零 Operator 入口）
- `src/components/JsonLdScript.tsx`: 确定性 `key` 的正文内 Schema.org `application/ld+json` 脚本组件，消除 `<HeadContent />` 动态增删 `<head>` 脚本风险
- `src/components/EvolutionStage.tsx`: “一题观四年”交互式演化时间轴主舞台（首屏直用 loader 初始展品，切题按需拉取静态分片）
- `src/components/ExhibitStageView.tsx`: 通用展品画框，支持带确定性 `key` 的内联 SVG、零外联隔离 `iframe` 沙盒、文学/对话与代码 Diff 渲染
- `src/components/ExhibitCard.tsx`: 网格展品标本陈列卡（仅消费父级传入的轻量模型/母版 DTO）
- `src/components/ProofDrawer.tsx`: 原生 `<details>` 存证验真抽屉（SHA-256、请求别名 vs 返回快照对比、厂商追踪/响应 ID、Ed25519 Cryptographic Seal 徽章、Prompt、原始源码与 `<think>` 推理流）
- `src/components/SpecimenBadges.tsx`: 溯源火漆、评判、生命周期、原型与无 `@` 版本号徽章
- `src/components/SunsetRadar.tsx`: 烟花抢救雷达展栏与社区考古遗物捐赠入口（展示倒计时/封存进度与 GitHub 捐赠引导）

## 双语公开路由 (`src/pages/`)
- `src/pages/__root.tsx`: HTML 根外壳、静态 `<meta name="color-scheme">` + 置于 `<HeadContent />` 之前的防闪烁内联脚本与 404 视图
- `src/pages/{-$locale}.tsx`: 双语前缀守卫（通过 `localeParamFor` 规范化可选参数）与 `SiteShell` 布局容器（`loader` 拉取轻量馆藏统计）
- `src/pages/{-$locale}.index.tsx`: 博物馆大厅首页（主舞台、已谢幕烟花墙、拔电抢救雷达、母版走廊、断代导览、策展志入口与正文内 `WebSite` JSON-LD）
- `src/pages/{-$locale}.eras.tsx`: AI 六章断代史时间长廊（粘性年代锚点与 `/og/eras-{locale}.svg`）
- `src/pages/{-$locale}.models.index.tsx`: 烟花模型名录（生命周期/权重/断代筛选与 `/og/models-{locale}.svg`）
- `src/pages/{-$locale}.models.$modelSlug.tsx`: 模型数字纪念碑详情页（生命刻度条、底层快照锚点与浮动 API 别名档案栏、双声道墓志铭、标本墙、谱系、正文内 `TechArticle` JSON-LD 与模型专属 OG 海报）
- `src/pages/{-$locale}.templates.index.tsx`: 经典测试母版展厅（五厅筛选与 `/og/templates-{locale}.svg`）
- `src/pages/{-$locale}.templates.$templateSlug.tsx`: 母版专题一题跨代画廊（母版专属 OG 海报）
- `src/pages/{-$locale}.exhibits.$exhibitId.tsx`: 单件展品沉浸鉴赏与存证页（复用对应模型 OG 海报）
- `src/pages/{-$locale}.compare.tsx`: 跨代同题双栏/三栏对决台（4 组经典对决预设、按需静态分片缓存与永久分享链接一键复制）
- `src/pages/{-$locale}.journal.index.tsx`: 双语策展志与悼念特展目录（`/og/journal-{locale}.svg`）
- `src/pages/{-$locale}.journal.$slug.tsx`: 策展文章正文（内嵌标本卡、正文内 `Article` JSON-LD 与文章专属 OG 海报）
- `src/pages/robots[.]txt.ts`: 固定输出 `https://modelapse.com/sitemap.xml` 的公开爬虫策略，禁止 `/sandbox/`，避免边缘缓存跨域名串味

## 测试 (`test/`)
- `test/web.test.ts`: 扫描拦截、HTTPS 跳转、零外联沙盒 CSP/主题注入/缓存头、双语工具与可选参数、OG/Twitter/JSON-LD、`JsonLdScript`、DOM 变异守卫、`robots.txt` 规范 Sitemap、对决预设、分片缓存与抢救雷达解析单元测试

[PROTOCOL]: Update this header on change, then check GEMINI.md
