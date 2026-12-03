# apps/cli/
> L2 | Parent: /GEMINI.md

Member list
src/chronicle-schema.ts: 使用 Zod 校验可选全量模型编年史 content/chronicle/index.json（唯一 slug、合法 eraSlug/swimlane/status/relation/priority 枚举、禁止自连边、全量 targetSlug 闭环与全部馆藏纪念碑 slug 完整性守卫）
src/schema.ts: 使用 Zod 严格校验时代章节、测试母版（含分层 tier/baselineEra、html-static-no-network 运行时策略与可选 promptLanguage/promptTranslation）、模型纪念碑（含可选 checkpointId/apiAliases/aliasDriftNote）、展品源文件、策展志、可选 sunset-watch 雷达、可选 signing-keys.json 公钥注册表、可选 sources.json 外链防 404 留档与可选 chronicle/index.json 全量编年史，并执行跨表外键与双语非空完整性校验
src/openai-compatible.ts: 基于 @modelapse/provider-adapter 实现通用 OpenAI-Compatible 厂商适配器及内置预设（OpenAI/DeepSeek/OpenRouter/Qwen/Gemini/本地 Ollama），支持 OpenAI/Azure 推理模型 max_completion_tokens 与温度豁免、经典 Azure api-key/api-version 认证、x-ds-trace-id/eo-log-uuid/server-timing 头采集、Gemini 思考摘要配置与 SSE 流式保活聚合（parseOpenAiSseTranscript，保留原始线速 SSE 报文做 SHA-256 + Ed25519 存证）
src/capture-guard.ts: 提供 <think>/<thought> 与围栏提取、SVG XML 与 HTML 闭合完整性校验、零外联 CDN 拦截与静态 HTML 禁 `<script>` 校验、防静默重定向与日期快照漂移守卫（checkReturnedModelConsistency）、HTTP 429/5xx 瞬态分类、Gemini 思考参数 400 兼容回退与防截断升档配置纯函数
src/capture.ts: 串联 @modelapse/runner、NodeEvidenceTransport 与 Ed25519 签名（支持 MODELAPSE_SIGNING_KEY_PEM_B64 环境变量解析 resolvePrivateKeyPemFromEnv）实现实时展品采编封存（含防截断/防坏包/限流自动重试、fail-closed 静默重定向拦截与厂商追踪 ID 留痕），并提供 Tier 3/4 考古原件封存辅助函数
src/og-svg.ts: 提供暗夜天文台配色与排版常量、光栅版本指纹 OG_RASTER_VERSION、严格 XML 转义器 escapeXml、支持中文标点优先断行的 wrapDisplayLines、延时叠影切片品牌徽标 renderBrandMark 及零外联 1200×630 SVG 标本框原语
src/og-cards-overview.ts: 提供首页、断代史、对决台、模型目录、母版目录、策展志目录与策展人建馆录 7 套双语总览 OG SVG 海报渲染函数
src/og-cards.ts: 编译期编排全站中英双语 1200×630 SVG 社交分享海报（复用 og-cards-overview.ts 总览渲染器并渲染模型/母版/文章详情海报）并按字节比对跳过未变写入至 apps/web/public/og/
src/og-png.ts: 基于 @resvg/resvg-js 与内嵌 OFL 构建期字体（assets/fonts/，强制 loadSystemFonts=false）将 OG SVG 确定性光栅化为 1200×630 真 PNG，并校验磁盘现有合法 PNG 实现未变卡片增量跳过，保证 macOS 与 Linux Cloudflare Workers Builds 零豆腐块一致输出
src/llms-txt.ts: 编译期生成符合 llmstxt.org 规范的 apps/web/public/llms.txt 与全量结构化馆藏档案 apps/web/public/llms-full.txt（含锁定快照 checkpointId、API 别名漂移考据、经典母版原文、建馆接力、外链防 404 留档索引、可选 /data/chronicle.json 入口与 Ed25519 公钥验真入口）
src/sources.ts: 扫描 content/ 全馆外部公告与开源权重引用链接，执行 HTTP 状态检测、正文 SHA-256 指纹计算、可选 Wayback Machine 快照解析与非破坏性 content/sources.json 留档合并
assets/fonts/: 构建期专用 SIL OFL 1.1 / Apache 2.0 字体子集（NotoSerifSC-Bold.otf、NotoSansSC-Regular/Bold.otf、JetBrainsMono-Regular/Bold.ttf 及 NOTICE.txt），仅用于编译期 OG PNG 光栅化，不部署至公开静态资源
src/compiler.ts: 将 content/ 策展源编译为 CAS 展品库（apps/web/public/vault）、静态 JSON 分片（含可选 sunset-watch.json、signing-keys.json、curators.json、sources.json 与按发布时间排序的 chronicle.json 透传）、双语 OG SVG+PNG 海报（apps/web/public/og/）、GEO 索引（llms.txt / llms-full.txt）与 TypeScript 静态快照（apps/web/src/generated/museum-snapshot.ts）
src/bin.ts: 提供 modelapse 命令行入口（validate、build-site、capture（支持 --api-mode chat|responses 自动切换、--reasoning-effort、MODELAPSE_SIGNING_KEY_PEM_B64 自动加载与 --strict-model-match 守卫）、import-relic、sources archive、--help）与可测试的 runCli 调度函数
src/index.ts: 聚合导出 @modelapse/cli 的编年史与馆藏 Schema 校验、适配器、采编封存、外链留档抓证、OG SVG/PNG 海报生成、GEO llms.txt 生成与离线编译公开接口
test/fixtures.ts: 构造隔离临时目录的博物馆测试夹具数据与落盘工具，避免污染仓库真实 content/ 目录
test/cli.test.ts: 覆盖跨表引用完整性校验、OpenAI-Compatible 适配器（含 Ollama 环回）、临时目录全链路静态编译、OG 海报路径与 XML 转义、sunset-watch 透传、实时采编签名验真与 CLI 子命令的 Vitest 测试套件
test/chronicle.test.ts: 覆盖可选 content/chronicle/index.json 校验、孤儿目标/自连边/重复 slug/遗漏馆藏 slug 拦截、排序输出 apps/web/public/data/chronicle.json 与 llms*.txt 索引的独立 Vitest 测试套件
test/capture-resilience.test.ts: 覆盖 DeepSeek 追踪头采集、Gemini/Gemma 思考配置与 400 回退、<thought> 提取、防截断与 429/5xx 重试、以及 checkpointId/apiAliases/signing-keys.json 编译透传的测试套件
test/rescue-capture.test.ts: 覆盖 Dec-11 抢救加固契约（o3/gpt-5 max_completion_tokens 与温度豁免、o3-pro/gpt-5-pro /v1/responses 路由与 SSE 聚合、MODELAPSE_SIGNING_KEY_PEM_B64 解析、经典/Foundry Azure OpenAI URL 与 api-key 认证、以及 fail-closed 静默重定向拦截）的独立 Vitest 测试套件
test/og-png-llms.test.ts: 覆盖内嵌 OFL 字体 1200×630 PNG OG 确定性光栅化、延时叠影切片 SVG 徽标、以及编译期 /llms.txt 与 /llms-full.txt 完整性的回归测试套件
test/frontier-tiering.test.ts: 覆盖 Phase 4 母版分层契约（core/frontier）、零外联 CDN 与静态 HTML 无脚本校验守卫、OG 分层海报与 llms*.txt 分层标注的测试套件

[PROTOCOL]: Update this header on change, then check GEMINI.md
