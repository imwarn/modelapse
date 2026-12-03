# packages/provider-openai/
> L2 | Parent: /GEMINI.md

Member list
src/index.ts: 实现 OpenAI Responses API 适配器 OpenAIResponsesAdapter（支持标准 JSON 与 SSE 流式聚合 parseOpenAIResponsesSseTranscript、reasoning.effort/summary 提取、推理模型温度参数豁免与自定义 baseUrl/Azure api-key 头认证）
test/adapter.test.ts: 覆盖 OpenAIResponsesAdapter 元数据能力声明、请求构建（含流式与推理模型兼容）、JSON 与 SSE 响应解析及 reasoning 摘要提取的 Vitest 单元测试

[PROTOCOL]: Update this header on change, then check GEMINI.md
