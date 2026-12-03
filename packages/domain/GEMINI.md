# packages/domain/
> L2 | Parent: /GEMINI.md

Member list
src/ids.ts: 定义领域强类型品牌标识符（ProviderId、ModelId、RunId、TestCaseId 等），隔离跨实体字符串混用
src/model.ts: 定义厂商、模型家族、模型轨道、模型快照与谱系 DAG 关系（successor_of、derived_from 等）
src/provenance.ts: 定义执行路径（first_party_direct 至 community_claimed）与 E0-E5 证据等级兼容契约
src/run.ts: 定义不可变采集运行状态机、Token 用量与时间戳契约
src/test.ts: 定义展品产物类型（svg、html、text 等）与测试母版版本结构
src/museum.ts: 定义中英双语博物馆核心契约（四级火漆溯源印章、六大时代章节、模型纪念碑、分层测试母版 TemplateTier/baselineEra 与零脚本静态 HTML 运行时策略、展品切片与双语伴读、外链防 404 留档契约 SourceArchiveEntry/SourcesArchiveManifest 与静态索引 DTO）
src/chronicle.ts: 定义全量 AI 模型编年史与 P0–P3 留痕抢救分级契约（ChronicleRelationType、ChronicleLifecycleStatus、ChronicleSwimlaneId、ChronicleEraSlug、PreservationPriority、CaptureChannel、ChronicleConfidence、ChronicleManifest、ChronicleModelEntry、PRE_DAWN_ERA 与 CHRONICLE_PRIORITY_META）
src/index.ts: 聚合导出 @modelapse/domain 全部领域契约与辅助纯函数

[PROTOCOL]: Update this header on change, then check GEMINI.md
