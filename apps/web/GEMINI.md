# apps/web/
> L2 | Parent: ../../GEMINI.md

中英双语边缘博物馆前端、零外联隔离沙盒与 Cloudflare Workers 预渲染应用（通过 `routesDirectory: "./src/pages"` 非破坏性退役历史 `src/routes` 与 `src/modelapse.ts`）。

## 配置文件
- `package.json`: `@modelapse/web` 工作区依赖与 `generate-routes`/`prebuild`（幂等执行根目录 `content:compile`，支持 `MODELAPSE_SKIP_PREBUILD=1` 避免 CI 重复编译）/`build`（预渲染后调用 `scripts/prune-dist-client.mjs` 裁剪部署产物）/`typecheck`/`test`/`deploy` 脚本
- `tsconfig.json`: TypeScript 编译配置，显式排除退役的 `src/routes` 与 `src/modelapse.ts`
- `tsr.config.json`: TanStack Router CLI 路由扫描配置（`./src/pages` -> `./src/routeTree.gen.ts`）
- `vite.config.ts`: `cloudflareWorkersClientShim` + `cloudflare` + `tanstackStart`（预渲染与纯净 Sitemap，过滤 `?`/`#`/非页面资产并注入双语 `zh-CN`/`en`/`x-default` `alternateRefs`）+ `viteReact` 构建管线
- `scripts/prune-dist-client.mjs`: 预渲染结束后清理 `dist/client/pages.json` 与冗余 `dist/client/og/**/*.svg`，把 139 张 SVG 展品实体化为不可变静态 `dist/client/sandbox/<sha256>.svg`（零 Worker CPU 直出），并将 `pages.json` 写入 `dist/client/.assetsignore`
- `vitest.config.ts`: 独立 Node 单元测试配置，避免加载 Cloudflare Vite 插件
- `wrangler.jsonc`: Cloudflare Workers 边缘入口配置（`src/server.ts`，关闭 `workers_dev: false` 防止预览域重复收录、开启 `assets.html_handling: "drop-trailing-slash"`、启用日志与全量追踪 `traces`，零线上 D1 绑定，预留 `EXHIBIT_VAULT` R2 扩展位）
- `public/_headers`: Cloudflare Workers Static Assets 静态资产响应头规则（零 Worker CPU 附加 `X-Frame-Options: DENY`、含 `form-action 'self'` 的 CSP、`COOP`/`CORP`、`Cloudflare-CDN-Cache-Control` 边缘分层缓存，覆盖 `/assets/*`/`/vault/*`/`/fonts/*`/`/sandbox/*.svg` 一年不可变缓存、`/data/*` `application/json; charset=utf-8` 跨域数据集缓存、`/og/*` 与 `/llms*.txt` 精准响应头）

## 入口与运行时 (`src/`)
- `src/server.ts`: Workers `fetch` 入口与可测 `handleEdgeRequest`，串联扫描 403 拦截、HTTPS 308 跳转、旧版退役路径 410 Gone 与字面量 `$param` 404 防 307 守卫、`/sandbox/:sha256` 交付、公开页面安全/缓存响应头及非规范预览域 `X-Robots-Tag: noindex, nofollow` 保护
- `src/router.tsx`: TanStack Router 工厂与全局类型注册，在客户端启动阶段幂等挂载 DOM 变异容错守卫
- `src/routeTree.gen.ts`: `tsr generate` 自动生成的路由树（禁止手改）
- `src/generated/museum-snapshot.ts`: 预编译馆藏数据快照（`MUSEUM_CATALOG`、`MUSEUM_EXHIBITS_BY_ID`、`MUSEUM_EXHIBITS_BY_MODEL`、`MUSEUM_EXHIBITS_BY_TEMPLATE`），由 `npm run content:compile` 覆盖更新，仅在服务端模块引用

## 边缘安全与领域工具 (`src/lib/`)
- `src/lib/dom-mutation-guard.ts`: 客户端 `Node.prototype.removeChild`/`insertBefore` 幂等容错守卫与可测核心，防止浏览器翻译 `<font>` 包裹或扩展节点改写触发 React 路由崩溃
- `src/lib/request-guard.ts`: 敏感路径扫描 403 拦截器、旧版 v0.28 退役路径 `410 Gone` 拦截器（`getLegacyGoneResponse`）、字面量 `$param` 路径 404 防 `307 -> /undefined` 守卫（`getLiteralParamNotFoundResponse`）、非本地 HTTP->HTTPS 308 重定向与非规范预览域判断（`isNonCanonicalPublicHost`）
- `src/lib/security-headers.ts`: 零外联沙盒双层 CSP 策略（脚本沙盒 `SANDBOX_CSP` 与纯静态 HTML 无脚本 `SANDBOX_STATIC_HTML_CSP`）、公开页面安全/缓存头与 HTML 沙盒主题 `<meta>` 注入
- `src/lib/sandbox.ts`: `/sandbox/:sha256` O(1) 内存映射（可选 R2 覆盖）、按母版 `runtimePolicy` 动态收紧静态 HTML `script-src 'none'` 与不可变边缘缓存响应处理器
- `src/lib/i18n.ts`: 双语前缀解析（默认中文根路径与 `/en`）、路径无缝切换、日期/存续刻度格式化、无 `@` 版本徽章与全站双语文案字典
- `src/lib/museum-types.ts`: 客户端安全的轻量 DTO 类型（含首页精简契约 `StageCheckpointBrief`/`ExhibitPreviewDTO`/`StageExhibitDTO`/`HomeTemplateBrief`/`HomeEraBrief`）、经典对决预设清单、展品纯函数筛选器、盲测洗牌器（`shuffleBlindOrder`）、文本原语推断（`inferTextArtifactLanguage`）及 `sunset-watch.json`/`curators.json`/`sources.json` 校验解析器（零快照导入）
- `src/lib/content-json-server.ts`: 服务端静态内容 JSON 读取层（Node `fs` + Vite eager `import.meta.glob` Workers 回退），统一封装 `sunset-watch.json`、`curators.json`、`sources.json` 读取与按路由 URL 裁剪（`pickSourcesForUrls`）
- `src/lib/lineage-graph.ts`: 零第三方依赖的确定性模型血缘 DAG 布局引擎（`buildLineageGraph` 与融合 39 座馆藏及 384 座全量编年史节点的 `buildChronicleLineageGraph`）、前夜至 2026 分桶器（`getTimeBucketKey`）、作用域安全筛选降级器（`resolveEffectiveDirectoryFilters`）、支持显式 `undefined` 清除的 URL 查询参数合并器（`mergeModelsDirectorySearch`）、泳道跳转定位器（`computeLaneScrollTop`）、上游祖先/下游后代/同代对照路径遍历器（`computeLineageHighlight`）及厂商/优先级聚合器
- `src/lib/chronicle-client.ts`: 按需拉取 `/data/chronicle.json` 全量模型编年史的客户端函数与进程级单飞去重缓存，保障 `/models` 预渲染零首包膨胀
- `src/lib/template-shard-client.ts`: 按需拉取 `/data/templates/:slug.json` 静态分片的客户端函数与进程级内存缓存
- `src/lib/museum-data.ts`: 服务端纯内存馆藏索引选择器与对决台默认配对逻辑（仅由服务端与测试调用）
- `src/lib/museum-server.ts`: 基于 `createServerFn({ method: "GET" })` 的全路由服务端最小 DTO 数据隔离层（全部详情与列表路由按请求语言 `locale` 单语投影并交付精简 DTO：`ErasPageData` 按 `modelSlugsByEra` 去重、`ModelsIndexData` 使用 `ModelDirectoryModelDTO`、`ExhibitDetailData` 使用 `ExhibitDetailModelDTO`/`ExhibitDetailTemplateDTO`、首屏下 SVG 走离屏 `/sandbox/:sha256.svg`，剔除跨页 `html_sandbox` 原码与冗余水合膨胀）
- `src/lib/model-seo.ts`: 单模型长尾 SEO 与结构化问答工厂（`buildModelSeoProfile`、`buildModelSeoTitle`、`buildModelSeoDescription`、`buildModelSeoKeywords`、`buildModelFaqItems`），生成 SERP 友好定长标题与摘要、高信息密度关键词矩阵及纯事实 Q&A
- `src/lib/seo.ts`: 路由级 `head()` SEO（含 `truncateSeoText` 边界截断、`keywords`、`article:published_time`/`modified_time`）、1200×630 PNG `og:image`（含 `og:image:type`/`alt`/`og:locale:alternate`/`robots`）、`twitter:card`、canonical、`x-default` 指向 `/en` 的 hreflang 与全套 Schema.org `JSON-LD`（`WebSite`+`Organization`/`BreadcrumbList`/`CollectionPage`/`Dataset`/`CreativeWork`/`TechArticle`/`FAQPage`/`Article`）生成器
- `src/lib/theme.ts`: 遵循 `modern-web-guidance` 的双态 `color-scheme` 切换、防闪烁内联脚本与多标签/系统主题订阅

## 博物馆视觉样式 (`src/styles/` & `public/`)
- `public/favicon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `public/site.webmanifest`: 延时叠影切片（Time-Lapse Frames）全套 Favicon、App Icons 与 Web App Manifest 资产
- `public/llms.txt`, `public/llms-full.txt`: 编译期生成的 llmstxt.org GEO 索引与全量结构化 Markdown 馆藏档案
- `public/fonts/`: 零追踪自托管 OFL 拉丁展示与等宽字体子集（`source-serif-4-latin-400{,-italic}.woff2`、`jetbrains-mono-latin-{400,500}.woff2`）
- `src/styles/tokens.css`: 自托管 `@font-face` 声明（`Source Serif 4` + `JetBrains Mono`）、WCAG AA 校准暗夜天文台（`#0c1017`）× 美术馆石灰白（`#f7f7f5`）双主题令牌、高对比实心主 CTA 令牌（`--btn-primary-*`）、SVG 展板卡纸衬底（`--mat-board`）、集中 `z-index` 层级令牌（`--z-*`）、`Archival Precision` 精简动效令牌、`light-dark()` + `prefers-color-scheme` + `forced-colors` 回退及 CSS 驱动的主题切换分支
- `src/styles/museum.css`: 全局重置、无障碍 `skip-link`、桌面单行（7 项顶栏 `<960px` 收折）与移动端无布局合成层平滑抽屉顶栏（含三杠变叉与按压触感）、三栏馆藏页脚、中英混排排版层级（含 `.display-title--hero`）、非纯色几何状态徽章与等宽 `tabular-nums` 首页精密统计铭牌样式
- `src/styles/stage.css`: `EvolutionStage` 单行紧凑工具栏与延时胶片时间轴（`scroll-snap` 胶片齿孔轨道、同步 GPU `scaleX` 节拍条）、锁高异步骨架微光、`ExhibitStageView` 标本画框（含暗夜 SVG 卡纸衬底 `.svg-plate--mat` 与固定机位轻显影）及实心主 CTA / 次级描边操作按钮样式，由 `exhibits.css` 顶部 `@import` 串联
- `src/styles/features.css`: `/curators` 建馆模型接力档案、`/compare` 紧凑首屏对决工作台（单行预设条、分组模板下拉、可折叠模型/Prompt 抽屉与纯前端盲测模式）与 `/models` 原生 2D 滚动交互式 SVG 进化大图谱及泳道直达条样式，由 `exhibits.css` 顶部 `@import` 串联
- `src/styles/app.css`: 统一样式入口（导入 `tokens.css`、`museum.css` 与 `exhibits.css`），让 `__root.tsx` 仅发起单次样式请求消除渲染阻塞瀑布流
- `src/styles/companion.css`: 展品展签标题比例、跨语种原件/双语伴读切换栏、防 404 外链 Top-Layer 锚定 Popover 浮层（统一复用 `--shadow-popover` 与 `--z-popover-fallback`）、首屏以下 `content-visibility: auto` 延后渲染、桌面单行吸顶筛选栏（`@container directory-filter scroll-state(stuck: top)`）、`font-size-adjust: from-font`、`text-wrap` 排版、无障碍面包屑、模型规格表/档案 Q&A 网格及全站子页排版工具类，由 `exhibits.css` 顶部 `@import` 串联
- `src/styles/home.css`: 首页非重复策展版式模块（`SunsetRadar` 不对称焦点与双栏归档列表、精选母版 2 栏编辑索引、无卡片断代时间带、非对称杂志策展志版式与移动端单列收折），由 `exhibits.css` 顶部 `@import` 串联
- `src/styles/exhibits.css`: 串联 `./stage.css`、`./features.css`、`./companion.css` 与 `./home.css`，提供网格展板卡、经典母版账本、断代粘性导航（含原生 `scroll-target-group` + `:is(:target-current, [aria-current="location"])` Scroll-Spy 高亮）、纪念碑生命条与快照流、原生可检索 `<details>` 抽屉、对决预设胶囊与锁高加载骨架及响应式断点

## UI 组件 (`src/components/`)
- `src/components/BrandMark.tsx`: 3 层对角“延时叠影切片”内联 SVG 品牌徽标组件，通过 CSS 变量自适应暗夜/纸本双主题
- `src/components/Icons.tsx`: 零依赖统一 20×20 栅格与 `strokeWidth="1.5"` 矢量图标原语集（`SunIcon`、`MoonIcon`、`MenuIcon`、`PrevIcon`、`NextIcon`、`PlayIcon`、`PauseIcon`、`LinkIcon`、`CheckIcon`），供顶栏、延时舞台与对决台共享
- `src/components/SiteShell.tsx`: 全站共享外壳，含 `skip-link`、`<BrandMark />` 锁合、单 `<nav aria-label="Primary">` 7 项桌面单行/移动端（`<960px`）合成层平滑抽屉（`>=44px` 热区 + 客户端 `inert` 焦点防穿透守卫）、符合 WCAG 2.5.3 Label-in-Name 的双语与 SVG 主题切换控件及本地化三栏页脚
- `src/components/JsonLdScript.tsx`: 确定性 `key` 的正文内 Schema.org `application/ld+json` 脚本组件，消除 `<HeadContent />` 动态增删 `<head>` 脚本风险
- `src/components/EvolutionStage.tsx`: “一题观四年”延时胶片时间轴与一键延时播放主舞台（兼容首页瘦身 DTO `initialCheckpoints` + 单件 `initialExhibit` 按需拉取静态分片与母版页全量 `initialExhibits`，首屏主标本启用 `imagePriority="high"`，含 `380ms`/`1450ms` 步进与 GPU 节拍条 1:1 同步、锁高骨架加载态，尊重 `prefers-reduced-motion` 并支持切标签页/手动操作自动暂停与纯水平 `scrollLeft` 对齐）
- `src/components/ExhibitStageView.tsx`: 通用展品画框（消费 `ExhibitPreviewDTO`），支持带确定性 `key` 与 `translate="no"` 的内联 SVG 或优先级感知（`imagePriority: "high" | "lazy"`）的 `/sandbox/:sha256.svg` `<img>`（自动保留 `currentColor` 标本内联）、零外联隔离 `iframe` 沙盒、文学/对话跨语种原件与双语伴读切换（盲测态防泄密隔离）、代码 Diff 渲染，并支持交互后静态标本的固定机位轻显影（`revealOnChange`）与盲测无障碍标题遮罩（`blindLabel`）
- `src/components/LineageToolbar.tsx`: 从 `LineageGraphView.tsx` 拆分的顶栏控制条组件（馆藏碑林/完整编年史切换、加载/回退提示、P0–P3 留痕优先级筛选栏、缩放/适应/同代开关与边/节点图例）
- `src/components/LineageGraphView.tsx`: 零第三方依赖交互式 SVG 模型血缘进化大图谱（支持馆藏碑林 39 座与完整编年史 384 座双模式、P0–P3 优先级幽灵节点、原生 2D 惯性滚动 + 鼠标抓手拖拽 + 光标锚定缩放 + 高泳道顶部对齐快捷直达 + 点击高亮完整祖先/后代路径 + 蒸馏/分叉/同代边渲染）
- `src/components/LineageInspector.tsx`: 从 `LineageGraphView.tsx` 拆分的聚焦模型血缘详情检视栏（兼容馆藏纪念碑详情直链与未入馆编年史节点的 P0–P3 抢救理由/采集通道/倒计时/Checkpoint IDs/防 404 贡献引导）与零 404 移动端原生 `<details>` 按品牌折叠速览组件
- `src/components/SourceArchiveBadge.tsx`: 外层单一「官方公告 / 出处」按钮 + Top-Layer 原生 Popover 浮层组件（零卡片撑高与英文底栏拥挤，浮层内并列提供原始官方链接、防 404 留档摘录与 Wayback 镜像双入口，支持 `@supports (position-area)` 锚定与旧浏览器居中回退）
- `src/components/ExhibitCard.tsx`: 网格展品标本陈列卡（消费轻量 `ModelBrief`/`HomeTemplateBrief` DTO，零内联样式与零静态快照导入）
- `src/components/BreadcrumbNav.tsx`: 遵循无障碍面包屑规范（`<nav aria-label><ol><li><Link aria-current="page">`）的可见层级导航组件，配合页面 `BreadcrumbList` JSON-LD
- `src/components/ProofDrawer.tsx`: 原生 `<details>` 存证验真抽屉（含 `<h2>` 区块标题、`<pre><code>` + `tabIndex={0}` + `role="region"` 语义代码框、SHA-256、请求别名 vs 返回快照对比、厂商追踪/响应 ID、Ed25519 Cryptographic Seal 徽章、Prompt 与跨语种伴读译文、外部出处防 404 留档、原始源码与 `<think>` 推理流）
- `src/components/SpecimenBadges.tsx`: 溯源火漆、评判、带几何形态区分的生命周期（含 `weights_archived`）、留痕抢救分级（`PreservationPriorityBadge`）、原型、母版分层（`TemplateTierBadge`）与无 `@` 版本号徽章
- `src/components/SunsetRadar.tsx`: 烟花抢救雷达展栏与社区考古遗物捐赠入口（展示 WCAG 非纯色几何状态点、倒计时纯透明度低频呼吸、倒计时/封存进度、官方公告防 404 留档与 GitHub `imwarn/modelapse` 捐赠引导）

## 双语公开路由 (`src/pages/`)
- `src/pages/__root.tsx`: HTML 根外壳、Favicon/App Icons/Manifest/自托管字体 preload（含 `fetchPriority="low"` 的 `jetbrains-mono-latin-500.woff2`）、`theme-color`（`#f6f4ee`/`#0c1017`）、静态 `<meta name="color-scheme">` + 置于 `<HeadContent />` 之前的防闪烁内联脚本、单文件 `app.css` 样式入口与 404 视图
- `src/pages/{-$locale}.tsx`: 双语前缀守卫（通过 `localeParamFor` 规范化可选参数）与 `SiteShell` 布局容器（`loader` 拉取轻量馆藏统计）
- `src/pages/{-$locale}.index.tsx`: 博物馆大厅首页（精简水合 DTO、主舞台、已谢幕烟花墙、首屏以下 `home-deferred-section` 延后渲染带、拔电抢救雷达、母版走廊、断代导览、策展志入口、PNG OG 与正文内 `WebSite`+`Organization` JSON-LD）
- `src/pages/{-$locale}.eras.tsx`: AI 六章断代史时间长廊（去重 `modelSlugsByEra` 水合、第 2–6 章卡片级 `content-visibility: auto` 延后渲染、粘性年代锚点配原生 `scroll-target-group` / `IntersectionObserver` Scroll-Spy 与 `tabIndex={-1}` 可聚焦章节、`/og/eras-{locale}.png` 与 `CollectionPage`+`BreadcrumbList` JSON-LD）
- `src/pages/{-$locale}.models.index.tsx`: AI 模型档案名录与交互式进化大图谱（`<search>` 语义筛选栏、按需 `React.lazy` 代码拆分的 `LineageGraphView` SVG 血缘图谱与 `/data/chronicle.json` 懒加载、`?view=tree&scope=chronicle&provider=...` 查询同步、`/og/models-{locale}.png` 与 `CollectionPage`+`BreadcrumbList` JSON-LD）
- `src/pages/{-$locale}.models.$modelSlug.tsx`: 模型数字纪念碑详情页（可见面包屑、状态/开源权重长尾 `<title>`+`description`+`keywords`、生命刻度条、内联规格参数网格、同题实测索引条、底层快照锚点与浮动 API 别名档案栏、双声道墓志铭、标本墙、双向血脉谱系、档案 Q&A 与正文内 `TechArticle`+`FAQPage`+`BreadcrumbList` JSON-LD 及模型专属 PNG OG 海报）
- `src/pages/{-$locale}.templates.index.tsx`: 经典测试母版展厅（经典 10 题 / 2025+ 前沿加试层级筛选 + 五厅选择器配桌面端单行吸顶筛选栏、首屏下延后渲染、`/og/templates-{locale}.png` 与 `CollectionPage`+`BreadcrumbList` JSON-LD）
- `src/pages/{-$locale}.templates.$templateSlug.tsx`: 母版专题一题跨代画廊（含 `TemplateTierBadge`、2025+ 前沿加试范围说明、母版专属 PNG OG 海报与 `Dataset`+`BreadcrumbList` JSON-LD）
- `src/pages/{-$locale}.exhibits.$exhibitId.tsx`: 单件展品沉浸鉴赏与存证页（复用对应模型 PNG OG 海报与 `CreativeWork`+`BreadcrumbList` JSON-LD）
- `src/pages/{-$locale}.compare.tsx`: 跨代同题双栏/三栏对决台（7 组经典与 2025+ 前沿对决预设、分层母版选择器、纯前端随机洗牌盲测与揭晓模式、按需静态分片缓存与锁高骨架加载态、永久分享链接一键复制图标与状态确认、规范 canonical `/compare`、PNG OG 与 `CollectionPage`+`BreadcrumbList` JSON-LD）
- `src/pages/{-$locale}.journal.index.tsx`: 双语策展志与悼念特展目录（按专栏筛选配桌面端单行吸顶筛选栏、三栏编辑账本 `.ledger-row--journal` 配语义色专栏徽章、`/og/journal-{locale}.png` 与 `CollectionPage`+`BreadcrumbList` JSON-LD）
- `src/pages/{-$locale}.journal.$slug.tsx`: 策展文章正文（内嵌标本卡、正文内 `Article`+`BreadcrumbList` JSON-LD 与文章专属 PNG OG 海报）
- `src/pages/{-$locale}.curators.tsx`: 策展人与建馆模型接力档案页（人类馆长 Warn 与历代 AI 建筑师 GPT-6.1-Sol、Gemini 4 Neon 接力履历、馆内纪念碑直链、`/og/curators-{locale}.png` 与 `CollectionPage`+`BreadcrumbList` JSON-LD）
- `src/pages/robots[.]txt.ts`: 按请求主机区分策略，正式域 `modelapse.com` 输出规范 Sitemap、`/llms.txt` GEO 附注与 `Allow: /sandbox/*.svg`（允许搜索引擎渲染离屏 SVG 标本）同时 `Disallow: /sandbox/` 屏蔽交互沙盒，非规范预览域（如 `*.workers.dev`）输出 `Disallow: /` 与 `X-Robots-Tag: noindex, nofollow` 防止重复收录

## 测试 (`test/`)
- `test/web.test.ts`: 扫描拦截 403、旧版退役路由 410 Gone 与 `$param` 防 307 守卫、HTTPS 跳转、零外联沙盒 CSP/主题注入/缓存头、双语工具与可选参数、PNG OG/Twitter/x-default/JSON-LD、`JsonLdScript`、DOM 变异守卫、`robots.txt` 规范 Sitemap 与 GEO 附注、对决预设、分片缓存与抢救雷达解析单元测试
- `test/brand-seo-geo.test.ts`: 品牌定位与 `BrandMark`、本地化页脚统计、`imwarn/modelapse` 仓库链接、Favicon/App Icons/Manifest/WOFF2/PNG OG 二进制尺寸校验、全套 Schema.org JSON-LD、`llms*.txt`/`_headers` 校验、Archival Precision 动效令牌/节拍同步/无障碍契约与预渲染首页体积瘦身及纯净 Sitemap 回归测试
- `test/frontier-addons.test.ts`: 覆盖 Phase 4 两层母版（Core 10 + Frontier 3）、21 件 Wave 4 E4 Ed25519 密签标本（7×3 完整矩阵）、纯静态 HTML 双层零脚本隔离（`script-src 'none'` + `sandbox=""`）、首页舞台核心优先排序、6 张前沿母版 1200×630 PNG OG 与 `llms*.txt` 校验的回归测试套件
- `test/lineage-chronicle.test.ts`: 覆盖全量编年史 DAG 合并（馆藏+幽灵节点）、前夜至 2026 分桶、150 节点压力与真实 384 节点多泳道零碰撞回归、跨馆藏/待采节点完整上下游高亮、作用域安全筛选降级、高泳道滚动对齐、`chronicle-client` 缓存与回退，以及 `LineageInspector`（防退役/仅公告日误报倒计时）与 `LineageMobileSummary` 零 404 SSR 标记的独立回归套件

[PROTOCOL]: Update this header on change, then check GEMINI.md
