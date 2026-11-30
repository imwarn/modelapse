# apps/cli/
> L2 | Parent: /GEMINI.md

Member list
src/schema.ts: 使用 Zod 严格校验时代章节、测试母版、模型纪念碑、展品源文件、策展志与可选 sunset-watch 雷达，并执行跨表外键与双语非空完整性校验
src/openai-compatible.ts: 基于 @modelapse/provider-adapter 实现通用 OpenAI-Compatible 厂商适配器及内置预设（OpenAI/DeepSeek/OpenRouter/Qwen/Gemini/本地 Ollama）
src/capture.ts: 串联 @modelapse/runner、NodeEvidenceTransport 与 Ed25519 签名实现实时展品采编封存（含围栏与思考链剥离），并提供 Tier 3/4 考古原件封存辅助函数
src/og-svg.ts: 提供暗夜天文台配色与排版常量、严格 XML 转义器 escapeXml、CJK 感知换行截断 wrapDisplayLines 及零外联 1200×630 SVG 标本框原语
src/og-cards.ts: 编译期生成全站中英双语 1200×630 SVG 社交分享海报（首页/断代史/对决台/模型列表与详情/母版列表与详情/策展志列表与详情）并落盘至 apps/web/public/og/
src/compiler.ts: 将 content/ 策展源编译为 CAS 展品库（apps/web/public/vault）、静态 JSON 分片（含可选 sunset-watch.json 透传）、双语 OG 海报（apps/web/public/og/）与 TypeScript 静态快照（apps/web/src/generated/museum-snapshot.ts）
src/bin.ts: 提供 modelapse 命令行入口（validate、build-site、capture、import-relic、--help）与可测试的 runCli 调度函数
src/index.ts: 聚合导出 @modelapse/cli 的校验、适配器、采编封存、OG 海报生成与离线编译公开接口
test/fixtures.ts: 构造隔离临时目录的博物馆测试夹具数据与落盘工具，避免污染仓库真实 content/ 目录
test/cli.test.ts: 覆盖跨表引用完整性校验、OpenAI-Compatible 适配器（含 Ollama 环回）、临时目录全链路静态编译、OG 海报路径与 XML 转义、sunset-watch 透传、实时采编签名验真与 CLI 子命令的 Vitest 测试套件

[PROTOCOL]: Update this header on change, then check GEMINI.md
