# AI 模型编年史与留存印记总览（2017–2026.12）

> **Modelapse 全量血缘图谱、停服抢救红灯清单与分级采编作战手册**
>
> - **基准审计日**：`2026-12-03`
> - **同构数据源**：[`content/chronicle/index.json`](../../content/chronicle/index.json)（Schema v1，`npm run validate -w @modelapse/cli` 0 错误，有向图与全图拓扑排序 384/384 无环）
> - **交互式谱系视图**：`/models?view=tree&scope=chronicle`（英文：`/en/models?view=tree&scope=chronicle`）
> - **覆盖规模**：**384** 座代表性 AI 模型（开源 **223** / 闭源 **161**）、**522** 条血缘演化边、**0** 孤立节点，与馆内现存 **54/54** 座纪念碑（**435** 件展品）100% 对齐；OpenAI 现役退役文本/推理模型 **14/14** 已于 2026-12-03 100% 清扫完毕

---

## 总览仪表盘

### 0.1 核心馆藏与编年史指标

| 维度 | 统计数值 | 占比 / 说明 |
| :--- | :--- | :--- |
| **全量编年史收录模型** | **384** 座 | 跨越 `2017-06-12`（Transformer）至 `2026-11-18`（Gemini 4 Neon） |
| **开源权重模型 vs 闭源 API 模型** | 开源 **223** 座 / 闭源 **161** 座 | 开源占比 **58.1%**；闭源占比 **41.9%** |
| **血缘演化边总数** | **522** 条 | 零悬空引用、零自环、零重复边、零拓扑环（仅保留 1 例史实原型特例 `bing-sydney -> gpt-4-0314`） |
| **Modelapse 现存纪念碑对齐率** | **54 / 54**（占全量 **14.1%**） | 含 13/13 全满碑 **25** 座、10–12/13 核心满碑 **2** 座、待补全部分馆藏碑 **27** 座 |
| **现存实测展品与母版基线** | **435** 件展品 / **13** 道母版 | Core 10 纵贯经典母版（2022–2026）+ Wave 4/5/6A/6B 前沿 3 题加试（2025+） |
| **生命周期状态分布** | 在役 **164** / 权重归档 **100** / 已退役 **92** / 停服预警 **28** | 含云端后门延续期的闭源模型标为停服预警并标注最终关停日 |

### 0.2 P0–P3 留存优先级与采编通道分布

| 优先级 | 定位 | 收录数 | 占比 | 馆内已立碑 | 核心行动准则 |
| :--- | :--- | ---: | ---: | ---: | :--- |
| **P0** | P0 紧急抢救 | 38 | 9.9% | 16 | 立即锁定带日期快照 ID 执行 E4 直连（或带明确云端溯源标签的托管抢救），采集前核验响应 model 字段以防静默重定向污染。 |
| **P1** | P1 当下必采 | 51 | 13.3% | 10 | 1–3 个月内排期执行 E4 官方直采与 Ed25519 存证，优先锁定显式日期快照并规避 -latest 浮动别名。 |
| **P2** | P2 权重永生 | 214 | 55.7% | 14 | 按谱系断点优先级排期通过本地 Ollama/vLLM 或明确标注精度与仓库 SHA 的托管推理执行 Tier 2 权重复活补齐。 |
| **P3** | P3 绝版化石 | 81 | 21.1% | 14 | 严禁调用静默重定向死链接；仅通过论文、冻结评测集或社区时间戳原件走 Tier 3/4 考古登记（import-relic）。 |

**采编通道分布**：已满核心封存 (`archived_complete`) **27** 座 · E4 直连 / 云端抢救 (`e4_direct_api`) **65** 座 · Tier 2 权重复活 (`tier2_open_weights`) **212** 座 · Tier 3 遗物考古 (`tier3_archival_relic`) **79** 座 · Tier 4 文化见证 (`tier4_witness`) **1** 座

### 0.3 八大谱系泳道分布与馆藏覆盖率

| 谱系泳道 | 总计 | 开源 | 闭源 | P0 | P1 | P2 | P3 | 馆内已立碑 | 覆盖率 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 架构先驱 (`precursors`) | **11** | 5 | 6 | 0 | 0 | 5 | 6 | 0 | 0.0% |
| OpenAI (`openai`) | **53** | 2 | 51 | 18 | 12 | 2 | 21 | 20 | 37.7% |
| Anthropic (`anthropic`) | **29** | 0 | 29 | 6 | 10 | 0 | 13 | 4 | 13.8% |
| Google DeepMind (`google-deepmind`) | **36** | 11 | 25 | 1 | 8 | 11 | 16 | 14 | 38.9% |
| DeepSeek (`deepseek`) | **21** | 21 | 0 | 0 | 2 | 19 | 0 | 4 | 19.0% |
| 中国开源与前沿 (`china-open`) | **103** | 78 | 25 | 10 | 8 | 73 | 12 | 5 | 4.9% |
| 全球开源权重 (`global-open`) | **104** | 102 | 2 | 1 | 1 | 101 | 1 | 6 | 5.8% |
| 海外闭源前沿 (`global-frontier`) | **27** | 4 | 23 | 2 | 10 | 3 | 12 | 1 | 3.7% |

### 0.4 七大演进时代断代分布

| 序号 | 时代章节 | 时间跨度 | 收录数 | 开源 / 闭源 | 馆内已立碑 | 关键代际转折 |
| :---: | :--- | :--- | ---: | :---: | ---: | :--- |
| 0 | **前夜 · 架构奠基** (`pre-dawn`) | 2017.06 — 2020.05 | **5** | 5 / 0 | 0 | 自注意力机制与大规模无监督预训练范式成形（Transformer / GPT-1 / BERT / GPT-2 / T5） |
| 1 | **序章 · 黎明微光** (`dawn-sparks`) | 2020.06 — 2022.11 | **14** | 7 / 7 | 1 | 从续写文本到听懂指令：Prompt 从几行示例模板变成自然语言对话的前夜。 |
| 2 | **第一章 · 寒武纪大爆发与百模夜空** (`cambrian-fireworks`) | 2023.02 — 2023.12 | **55** | 32 / 23 | 10 | 闭源前沿立起第一道高墙，开源社区在同一周点燃本地推理的篝火。 |
| 3 | **第二章 · 长文本与价格破冰之夏** (`context-price-wars`) | 2024.01 — 2024.08 | **65** | 39 / 26 | 9 | 推理成本断崖式下探，语感、长窗与开源可用性同时跨过临界点。 |
| 4 | **第三章 · 慢思考破晓季** (`reasoning-awakening`) | 2024.09 — 2025.03 | **72** | 42 / 30 | 7 | 从直觉接龙跨入测试时推理：思考链成为可观测、可延展的新维度。 |
| 5 | **第四章 · 开源平权与代理浪潮** (`edge-agent-wave`) | 2025.04 — 2025.12 | **90** | 57 / 33 | 11 | 模型从对话窗口走进真实执行环境，开源权重成为多语种生产底座。 |
| 6 | **第五章 · 仍在绽放的夜空** (`living-sky`) | 2026.01 — 2026.11 | **83** | 41 / 42 | 16 | 多模态、长记忆与深度推理合流，与此同时第一批黄金世代正式入藏。 |

---

## 第一部分：即刻抢救红灯清单（P0 停服倒计时 + 云端后门 + 静默漂移陷阱）

以 **2026-12-02** 为零点，全量编年史中共有 **38** 座模型列为 **P0 紧急抢救**（`gemini-2-5-flash-lite` 实测 404 转入 P3，`gemini-3-6-flash` 已于 2026-12-02 抢救完成 13/13 立碑）。其中 **29** 座拥有明确硬截止日期或支持底线，**9** 座属于即时云端后门探针、12 月初合作节点末班或高危未定日旧快照。

### 1.1 P0 停服倒计时全量清单（按 2026-12-02 起剩余天数排序）

| 紧迫度 | 截止日 / 剩余天数 | 模型名称 (`slug`) | 厂商 | 开/闭源 | 馆内进度 | 锁定快照 / 后门 ID | 抢救要点与风险提示 |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| 已抢救 13/13 | `2026-12-11`（**8 天**） | **GPT-5** (`gpt-5`) | OpenAI | 纯闭源 | **13/13** | `gpt-5-2025-08-07`, `gpt-5` | 【已抢救 13/13 全满碑｜第 42 号纪念碑】2026-12-03 赶在 2026-12-11 停服前直连锁定 `gpt-5-2025-08-07` 完成 Core 10 + Frontier 3 全套 13 件 E4 密签封存。 |
| 已抢救 13/13 | `2026-12-11`（**8 天**） | **GPT-5 mini** (`gpt-5-mini`) | OpenAI | 纯闭源 | **13/13** | `gpt-5-mini-2025-08-07`, `gpt-5-mini` | 【已抢救 13/13 全满碑｜第 43 号纪念碑】2026-12-03 直连锁定 `gpt-5-mini-2025-08-07` 完成全套 13 题 E4 密签封存。 |
| 已抢救 13/13 | `2026-12-11`（**8 天**） | **GPT-5 nano** (`gpt-5-nano`) | OpenAI | 纯闭源 | **13/13** | `gpt-5-nano-2025-08-07`, `gpt-5-nano` | 【已抢救 13/13 全满碑｜第 44 号纪念碑】2026-12-03 直连锁定 `gpt-5-nano-2025-08-07` 完成全套 13 题 E4 密签封存。 |
| 已抢救 2/13 | `2026-12-11`（**8 天**） | **GPT-5 pro** (`gpt-5-pro`) | OpenAI | 纯闭源 | **2/13** | `gpt-5-pro-2025-10-06`, `gpt-5-pro` | 【已抢救 2/13 标志遗珍｜第 45 号纪念碑】2026-12-03 经 Responses API 锁定 `gpt-5-pro-2025-10-06` 封存 `token-traps` 与 `epitaph-interview` 两件 E4 珍本，余下高算力母版视预算择机补采。 |
| 已抢救 13/13 | `2026-12-11`（**8 天**） | **o3** (`o3`) | OpenAI | 纯闭源 | **13/13** | `o3-2025-04-16`, `o3` | 【已抢救 13/13 全满碑｜第 41 号纪念碑】2026-12-03 赶在 2026-12-11 停服前直连锁定 `o3-2025-04-16` 完成 Core 10 + Frontier 3 全套 13 件 E4 密签封存。 |
| 红灯 ≤14 天 | `2026-12-11`（**8 天**） | **o3-pro** (`o3-pro`) | OpenAI | 纯闭源 | 0/13 | `o3-pro-2025-06-10`, `o3-pro` | 【2026-12-03 `/v1/models` 缺席】OpenAI 直连账户模型目录未见 `o3-pro-2025-06-10` / `o3-pro`，须排查权限或转入云端后门/Tier 3 考古。 |
| 已抢救 13/13 | `2026-12-23`（**20 天**） | **GPT-5.6 Sol** (`gpt-5-6-sol`) | OpenAI | 纯闭源 | **13/13** | `gpt-5.6-sol` | 【已抢救 13/13 全满碑｜第 46 号纪念碑】2026-12-03 赶在 2026-12-23 退出通用通道前锁定 `gpt-5.6-sol` 完成全套 13 题 E4 密签封存。 |
| 高危 ≤30 天 | `2026-12-31`（**29 天**） | **Claude Haiku 4.5** (`claude-haiku-4-5`) | Anthropic | 纯闭源 | 0/13 | `claude-haiku-4-5-20251001`, `claude-haiku-4-5` | 【29 天观察窗】已越过最早退役下限（2026-10-15）并在 Haiku 5.5 登场后步入清退期，须立即锁定 claude-haiku-4-5-20251001 经 Anthropic API 或 Bedrock 抢救 13/13 展品。 |
| 高危 ≤30 天 | `2026-12-31`（**29 天**） | **Codestral 25.08** (`codestral-2508`) | Mistral AI | 纯闭源 | 0/13 | `codestral-2508`, `codestral-latest` | 距 2026-12-31 停服仅剩 29 天（2026-11-30 公告弃用），须锁定 codestral-2508（切勿使用浮动别名 codestral-latest）经 Mistral OpenAI 兼容端点完成 E4 直采。 |
| 高危 ≤30 天 | `2026-12-31`（**29 天**） | **GLM-4.7** (`glm-4-7`) | Zhipu AI (Z.ai) | 开源+官服 | 0/13 | `zai-org/GLM-4.7` | 【29 天官服窗口＋MIT 开源永生】智谱旧版 GLM-4.7 托管 API 通道面临 2026-12-31 收官迁移至 GLM-5 系列，欲采一手 E4 直连须在年底前执行；其 MIT 权重永久存于 HuggingFace，无绝对灭绝风险。 |
| 高危 ≤30 天 | `2026-12-31`（**29 天**） | **GLM-4-Plus** (`glm-4-plus`) | Zhipu AI (Z.ai) | 纯闭源 | 0/13 | `glm-4-plus` | 【29 天闭源末班车】智谱 GLM-4 时代闭源旗舰 glm-4-plus 面临 2026-12-31 旧通道清退，无公开权重，须立即探针 BigModel API 抢救或转入 Tier 3 考古。 |
| 高危 ≤30 天 | `2026-12-31`（**29 天**） | **Kimi K2.5** (`kimi-k2-5`) | Moonshot AI | 开源+官服 | 0/13 | `moonshotai/Kimi-K2.5`, `kimi-k2.5` | 【29 天官服窗口＋开源双保险】Moonshot 及合作云端目录正于 2026 年底前关停旧版 kimi-k2.5 托管路由以让位 K3/K3.1 Pro；欲留存原生 E4 证据须在 2026-12-31 前采录，完整权重永久归档于 HuggingFace。 |
| 一月浪潮 / 后门 | `2027-01-08`（**37 天**） | **Claude Opus 4.1** (`claude-opus-4-1`) | Anthropic | 纯闭源 | 0/13 | `claude-opus-4-1-20250805`, `claude-opus-4-1` | 【37 天 AWS Bedrock 时间机器后门】Anthropic 直连已于 2026-08-05 关停，但 Amazon Bedrock（anthropic.claude-opus-4-1-20250805-v1:0）在 Legacy 状态延续至 2027-01-08，须借 Bedrock 抢救全套 13/13 展品。 |
| 已抢救 13/13 | `2027-01-14`（**42 天**） | **GPT-4.1** (`gpt-4-1`) | OpenAI | 纯闭源 | **13/13** | `gpt-4.1-2025-04-14`, `gpt-4.1` | 【已抢救 13/13 全满碑｜第 47 号纪念碑】2026-12-03 直连锁定 `gpt-4.1-2025-04-14` 完成全套 13 题 E4 密签封存。 |
| 已抢救 13/13 | `2027-01-14`（**42 天**） | **GPT-4.1 mini** (`gpt-4-1-mini`) | OpenAI | 纯闭源 | **13/13** | `gpt-4.1-mini-2025-04-14`, `gpt-4.1-mini` | 【已抢救 13/13 全满碑｜第 51 号纪念碑】2026-12-03 Wave-6B 直连锁定 `gpt-4.1-mini-2025-04-14` 完成全套 13 题 E4 密签封存（`/v1/models` 核验 `shutdown_date: 2027-01-14`）。 |
| 一月浪潮 / 后门 | `2027-01-14`（**43 天**） | **GPT-4.1 nano** (`gpt-4-1-nano`) | OpenAI | 纯闭源 | 0/13 | `gpt-4.1-nano-2025-04-14`, `gpt-4.1-nano` | 已公告停服倒计时（截止 2027-01-14），尚未在 Modelapse 完成全量采集，须列为 P0 优先级立即通过 E4 官方接口封存。 |
| 一月浪潮 / 后门 | `2027-01-14`（**43 天**） | **GPT-4o (2024-05-13)** (`gpt-4o-2024-05-13`) | OpenAI | 纯闭源 | **6/13** | `gpt-4o-2024-05-13`, `gpt-4o` | 【43 天 Azure 唯一抢救后门｜馆藏补全 6/13 -> 13/13】OpenAI 直连已于 2026-10-23 关停，但 Azure OpenAI 保留 2024-05-13 快照至 2027-01-14！部署时务必设 versionUpgradeOption=NoAutoUpgrade 防自动升版，立即补齐剩余 7 题（metro-sign-zh 等）。 |
| 已抢救 13/13 | `2027-01-14`（**42 天**） | **GPT-4o (2024-08-06)** (`gpt-4o-2024-08-06`) | OpenAI | 纯闭源 | **13/13** | `gpt-4o-2024-08-06` | 【已抢救 13/13 全满碑｜第 50 号纪念碑】2026-12-03 Wave-6B 直连锁定 `gpt-4o-2024-08-06` 完成全套 13 题 E4 密签封存（`/v1/models` 核验 `shutdown_date: 2027-01-14`）。 |
| 已抢救 13/13 | `2027-01-14`（**42 天**） | **GPT-4o (2024-11-20)** (`gpt-4o-2024-11-20`) | OpenAI | 纯闭源 | **13/13** | `gpt-4o-2024-11-20` | 【已抢救 13/13 全满碑｜第 48 号纪念碑】2026-12-03 直连锁定 `gpt-4o-2024-11-20` 完成全套 13 题 E4 密签封存（等距机械表机芯经 Responses API 零漂移采得）。 |
| 已抢救 13/13 | `2027-01-14`（**42 天**） | **GPT-4o mini** (`gpt-4o-mini`) | OpenAI | 纯闭源 | **13/13** | `gpt-4o-mini-2024-07-18`, `gpt-4o-mini` | 【已抢救 13/13 全满碑｜第 49 号纪念碑】2026-12-03 直连锁定 `gpt-4o-mini-2024-07-18` 完成全套 13 题 E4 密签封存。 |
| 一月浪潮 / 后门 | `2027-01-22`（**51 天**） | **Claude Opus 4.5** (`claude-opus-4-5`) | Anthropic | 纯闭源 | 0/13 | `claude-opus-4-5-20251101`, `claude-opus-4-5` | 【51 天倒计时】已于 2026-11-23 公告弃用并将于 2027-01-22 在 Anthropic API 硬退回 404，系衔接 Claude 3 Opus 与 Claude 5.5 的核心桥梁，须锁定 claude-opus-4-5-20251101 完成 13/13 实采。 |
| 一月浪潮 / 后门 | `2027-01-31`（**60 天**） | **Gemini 3.6 Flash** (`gemini-3-6-flash`) | Google DeepMind | 纯闭源 | **13/13** | `models/gemini-3.6-flash`, `gemini-3.6-flash` | 【已抢救 13/13 全满碑｜第 40 号纪念碑】2026-12-02 趁 Vertex AI 2027-01-31 退役前锁定原生 `gemini-3.6-flash` 完成 Core 10 + Frontier 3 全部 13 件 E4 密签封存。 |
| 一月浪潮 / 后门 | `2027-01-31`（**60 天**） | **Grok-4 (0709 / Heavy)** (`grok-4`) | xAI | 纯闭源 | 0/13 | `grok-4-0709`, `grok-4` | 【60 天 Azure AI Foundry 唯一后门｜严禁调用 xAI 直连】xAI 原生 API 自 2026-05-15 起已将 grok-4-0709 静默重定向至 grok-4.3！须独家经由 Microsoft Azure AI Foundry（设 NoAutoUpgrade 并核验返回 model 字段）在 2027-01-31 前抢救原版 Grok 4 权重指纹。 |
| Legacy 支持底线 | `2027-02-05`（**65 天**） | **Claude Opus 4.6** (`claude-opus-4-6`) | Anthropic | 纯闭源 | 0/13 | `claude-opus-4-6` | 【65 天支持底线预警】已进入 Anthropic Legacy 状态且最早退役下限为 2027-02-05（60 天弃用通知随时可能发出），须趁 Claude 5.5 整合清退前完成 13/13 E4 留痕。 |
| Legacy 支持底线 | `2027-02-17`（**77 天**） | **Claude Sonnet 4.6** (`claude-sonnet-4-6`) | Anthropic | 纯闭源 | 0/13 | `claude-sonnet-4-6` | 【77 天支持底线预警】已进入 Anthropic Legacy 状态且最早退役下限为 2027-02-17，须在正式 60 天弃用通告落下前完成 13/13 E4 封存。 |
| 已抢救 13/13 | `2027-04-01`（**119 天**） | **GPT-5.1** (`gpt-5-1`) | OpenAI | 纯闭源 | **13/13** | `gpt-5.1-2025-11-13`, `gpt-5.1` | 【已抢救 13/13 全满碑｜第 53 号纪念碑】2026-12-03 Wave-6B 直连锁定 `gpt-5.1-2025-11-13` 完成全套 13 题 E4 密签封存（`/v1/models` 核验 `shutdown_date: 2027-04-01`）。 |
| 已抢救 13/13 | `2027-04-01`（**119 天**） | **GPT-5.3 (Codex / Chat)** (`gpt-5-3-codex`) | OpenAI | 纯闭源 | **13/13** | `gpt-5.3-codex`, `gpt-5.3-chat` | 【已抢救 13/13 全满碑｜第 54 号纪念碑】2026-12-03 Wave-6B 直连锁定 `gpt-5.3-codex` 完成全套 13 题 E4 密签封存，标志着 OpenAI 14/14 退役文本/推理模型 100% 清扫完毕。 |
| 已抢救 13/13 | `2027-04-01`（**119 天**） | **GPT-5.4 nano** (`gpt-5-4-nano`) | OpenAI | 纯闭源 | **13/13** | `gpt-5.4-nano`, `gpt-5.4-nano-2026-03-17` | 【已抢救 13/13 全满碑｜第 52 号纪念碑】2026-12-03 Wave-6B 直连锁定 `gpt-5.4-nano-2026-03-17` 完成全套 13 题 E4 密签封存（`/v1/models` 核验 `shutdown_date: 2027-04-01`）。 |
| 2027-04 退潮 | `2027-04-30`（**149 天**） | **Mistral Large 3 (675B-A41B)** (`mistral-large-3`) | Mistral AI | 开源+官服 | 0/13 | `mistralai/Mistral-Large-3-675B-Instruct-2512`, `mistralai/Mistral-Large-3-675B-Base-2512` | 【149 天官服窗口＋Apache-2.0 开源永生】Mistral 托管 API 已于 2026-10-31 公告弃用 mistral-large-3 并将于 2027-04-30 下线（让位 Large 4）；欲留存一手官服 E4 证据须在四月底前完成，其 Apache-2.0 675B-A41B 权重永久存于 HuggingFace。 |
| 即时后门探针 | 直连已停（`2026-11-30`） | **Claude Sonnet 4.5** (`claude-sonnet-4-5`) | Anthropic | 纯闭源 | 0/13 | `claude-sonnet-4-5-20250929`, `claude-sonnet-4-5` | 【紧急云端后门探针】Anthropic 直连 API 已于两天前（2026-11-30）硬退回 404，但 AWS Bedrock（anthropic.claude-sonnet-4-5-20250929-v1:0）与 Google Vertex AI 仍保留独立 Legacy 窗口，须立即探针抢救 13/13 展品并标注云端托管路径。 |
| 即时后门探针 | 直连已停（`2026-11-18`） | **MiniMax-M2.5 (& Highspeed)** (`minimax-m2-5`) | MiniMax | 开源+官服 | 0/13 | `MiniMaxAI/MiniMax-M2.5`, `MiniMax-M2.5-Highspeed` | 【12 月初最后合作节点窗口＋开源双保险】MiniMax 原生 PAYG API 已于 2026-11-18 停服（订阅计划密钥会静默重定向至 M3.1 Flash Preview！），第三方合作节点（如 Novita AI）将于 12 月初收官；即便错失 API 窗口，完整权重仍永久存于 HuggingFace 可走 Tier 2 复现。 |
| P0 高危观察 | 未定硬日（即时） | **GPT-5.6 Terra** (`gpt-5-6-terra`) | OpenAI | 纯闭源 | 0/13 | `gpt-5.6-terra` | 易失性预览快照或濒临退役的代际末班车端点，存在随时关停或静默路由漂移风险，须立即通过 E4 直连封存。 |
| P0 高危观察 | 未定硬日（即时） | **Doubao-1.5-Pro (Seed1.5)** (`doubao-1-5-pro`) | ByteDance Seed (Doubao) | 纯闭源 | 0/13 | `doubao-1-5-pro-32k-250115`, `doubao-1-5-pro-256k-250115` | 闭源 2025 初代快照已被 Seed 1.6/2.0/2.1 连续替代，应趁火山引擎 250115 快照尚在线时优先抢救。 |
| P0 高危观察 | 未定硬日（即时） | **Qwen2.5-Max** (`qwen-2-5-max`) | Alibaba Qwen | 纯闭源 | 0/13 | `qwen-max-2025-01-25`, `qwen2.5-max` | 纯闭源商业 API 且已被 Qwen3-Max 与 Qwen4-Max 连续两代超越，DashScope 旧快照面临高退役/漂移风险，亟需 E4 抢救封存。 |
| P0 高危观察 | 未定硬日（即时） | **Hunyuan-TurboS** (`hunyuan-turbos`) | Tencent | 纯闭源 | 0/13 | `hunyuan-turbos-latest`, `hunyuan-turbos-20250313` | 极具代表性的闭源 Mamba-Transformer 混合架构快照，随着 Hy3/Hy4 重构上线面临清理风险，宜尽早 E4 采集。 |
| P0 高危观察 | 未定硬日（即时） | **ERNIE X1 (& X1 Turbo / X1.1)** (`ernie-x1`) | Baidu | 纯闭源 | 0/13 | `ernie-x1-32k`, `ernie-x1-turbo-32k` | 闭源推理过渡代际，在 ERNIE 5.0/5.5 上线后存在较高下线风险，宜趁千帆端点尚在时 E4 抢救。 |
| P0 高危观察 | 未定硬日（即时） | **Hunyuan-T1** (`hunyuan-t1`) | Tencent | 纯闭源 | 0/13 | `hunyuan-t1-latest`, `hunyuan-t1-20250321` | 独特的闭源 Mamba 推理快照，应趁腾讯云旧快照接口尚可指定日期调用时尽快 E4 封存。 |
| P0 高危观察 | 未定硬日（即时） | **Seed-Thinking-v1.5 (Doubao-1.5-Thinking-Pro)** (`seed-thinking-v1-5`) | ByteDance Seed (Doubao) | 纯闭源 | 0/13 | `doubao-1-5-thinking-pro-250415`, `doubao-1-5-thinking-vision-pro-250428` | 闭源固定日期快照 `250415` 面临随 2.x 世代全面迁移后的清理风险，建议尽早通过火山引擎 E4 封存。 |

### 1.2 三大云端抢救后门（时间机器通道）实操守则

当原厂直连 API 已返回 HTTP 404 或静默重定向后，云厂商托管目录往往保留 1–5 个月的独立 Legacy 缓冲窗。采编时**必须严格标注云端托管溯源（`executionPath: cloud_hosted`）并核验响应体 `model` 字段**，严禁伪装为原厂 E4 直连：

| 云端后门 | 适用抢救模型 | 截止日（自 2026-12-02） | 强制防漂移配置与凭证 |
| :--- | :--- | :--- | :--- |
| **Amazon Bedrock** | `claude-opus-4-1`（`anthropic.claude-opus-4-1-20250805-v1:0`）；`claude-sonnet-4-5`（`anthropic.claude-sonnet-4-5-20250929-v1:0`） | `2027-01-08`（**37 天**）；`sonnet-4-5` 立即探针 `us-east-1` | 使用 AWS SigV4 Converse / InvokeModel API，记录 Region、Model ARN 与 `executionPath: cloud_hosted`；同步探针 `claude-3-7-sonnet` 是否尚有残余区 |
| **Microsoft Azure OpenAI** | `gpt-4o-2024-05-13`（**唯一存活通道，馆藏 6/13 补全**）；`gpt-4o-2024-08-06` / `11-20` / `gpt-4o-mini` / `gpt-4-1` | `2027-01-14`（**43 天**）；其余延至 `2027-04-14`（**133 天**） | 部署时**必须显式设置 `versionUpgradeOption: NoAutoUpgrade`**，采集后校验响应 `response.model` 严格等于目标日期版本 |
| **Microsoft Azure AI Foundry** | `grok-4`（`grok-4-0709` / `grok-code-fast-1`，**唯一未重定向通道**） | `2027-01-31`（**60 天**） | **严禁调用 `api.x.ai`**；在 Foundry 部署独立端点并设 `NoAutoUpgrade`，校验返回模型 ID 为 `grok-4`（绝非 `grok-4.3`） |

### 1.3 静默别名漂移与自动重定向陷阱（四大核心陷阱 + 两项扩展警告）

在 `2026-12-02` 核验中，多家主流厂商在退役旧模型时已放弃返回显式 HTTP 404/410，转而采用**静默路由改写（Silent Auto-Reroute）**。若采集脚本未校验响应头/响应体的真实模型 ID，将直接导致馆藏纪念碑被新权重“借尸还魂”污染：

| 严重度 | 厂商与平台 | 受影响别名 / 模型 ID | 生效日期 | 漂移 / 重定向机制 | Modelapse 防护与规避方案 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **CRITICAL** | **Google Gemini Developer API (AI Studio)** | `gemini-2.5-pro/flash/flash-lite`（404）、`gemini-3-pro-preview`（404）、`gemini-3.5-flash`、`gemini-3.7-flash`、`gemini-3.1-flash-lite-preview`、`gemini-flash-latest` | `2026-12-01` / `2026-12-02` 实测 | `2026-12-02` 实测证实：`gemini-2.5-pro/flash/flash-lite` 与 `gemini-3-pro-preview` 返回 HTTP 404；而 `gemini-3.5-flash` -> `gemini-3.6-flash`、`gemini-3.7-flash` -> `gemini-3.8-flash`、`gemini-3.1-flash-lite-preview` -> `gemini-3.1-flash-lite` 触发静默重定向，且 OpenAI 兼容层甚至伪装回显请求名，仅原生 `modelVersion` 暴露真相。 | 必须通过原生 Gemini REST `modelVersion`（绝不轻信 OpenAI 兼容层回显）并在 `capture-guard.ts` 强制拦截不一致响应；2026-12-02 已中止 3 处污染采集并转而锁定原生 `gemini-3.6-flash` 完成 13/13 立碑。 |
| **CRITICAL** | **xAI API (api.x.ai)** | `grok-3`、`grok-4-0709`、`grok-4-fast-reasoning`、`grok-4-fast-non-reasoning`、`grok-4-1-fast-reasoning`、`grok-4-1-fast-non-reasoning`、`grok-code-fast-1` | `2026-05-15` | xAI 于 2026-05-15 12:00 PM PT 批量退役上述全部 Grok-3 与初代 Grok-4 模型 ID，且不抛 HTTP 410，而是将每次调用自动静默重定向至 `grok-4.3`（按 4.3 计费）。 | 全面屏蔽对 xAI 直连的 4.3 以前旧模型采编；抢救原版 `grok-4`（`grok-4-0709`）须独家经由 Microsoft Azure AI Foundry（`NoAutoUpgrade`）在 `2027-01-31` 前执行。 |
| **HIGH** | **DeepSeek API (api.deepseek.com)** | `deepseek-chat (2026-07-24 停服)`、`deepseek-reasoner (2026-07-24 停服)`、`deepseek-flash (浮动 -> V4.1-Flash-1017)`、`deepseek-v4-pro (浮动 -> V4-Pro-0813)` | `2026-07-24` | `deepseek-chat` 历史上曾静默跨越 V2 -> V2.5 -> V3 -> V3.1 -> V3.2 -> V4-Flash 直至 2026-07-24 停服；当前在役的 `deepseek-flash` 与 `deepseek-v4-pro` 仍为无日期浮动指针，小版本升级会静默切换底层权重。 | 采集时必须记录精确 UTC 时间戳与 DeepSeek 更新日志快照 ID（`DeepSeek-V4.1-Flash-1017`、`DeepSeek-V4-Pro-0813`）；V2/V3/R1/V3.1/V3.2 历史版本改走 HuggingFace Tier 2 开源复现。 |
| **HIGH** | **Microsoft Azure OpenAI / Microsoft Foundry** | `gpt-4o (2024-05-13 / 08-06 / 11-20)`、`gpt-4o-mini (2024-07-18)`、`gpt-4.1 (2025-04-14)` | `2026-12-02` | Azure Standard、Data Zone Standard 与 Global Standard 部署在默认策略下会自动向前滚动升级至新版权重（如 `gpt-5.1`+），除非显式关闭自动升级。 | 在 Azure 部署中强制设置 `versionUpgradeOption: NoAutoUpgrade`（或锁定 PTU），并核验返回 `response.model` 严格等于 `gpt-4o-2024-05-13` 等目标版本。 |
| **MEDIUM** | **Alibaba Cloud DashScope / Model Studio（扩展警告）** | `qwen-max`、`qwen-max-latest`、`qwen-plus`、`qwen-plus-latest`、`qwen-turbo`、`qwq-plus` | `2026-12-02` | Model Studio 鼓励业务使用 `-latest` 或无日期系列名，底层持续滚动切换权重；而带日期闭源快照（`qwen-max-YYYY-MM-DD`）通常在 6–12 个月内执行 30 天 EoM / EoS 下线。 | 闭源 Qwen 变体一律锁定带日期快照 ID 采编；开源系列（`Qwen/Qwen3-*`）永久依托 HuggingFace 仓库复现。 |
| **MEDIUM** | **MiniMax API（扩展警告）** | `MiniMax-M2.5`、`MiniMax-M2.7` | `2026-11-18` | 原生按量付费（PAYG）`M2.5`/`M2.7` 已于 2026-11-18 关停，但订阅套餐密钥会被自动路由至 `M3.1 Flash Preview`。 | 经合作方（如 Novita AI 等 12 月初末班节点）抢救时须严格校验返回模型 ID；若失效则直接转用 HuggingFace 开源权重走 Tier 2。 |

### 1.4 现有 `content/sunset-watch.json` 核验偏差对照表（已于 `2026-12-02` 完成同步核正）

> **`2026-12-02` 核正记录**：下表原审计发现的 `content/sunset-watch.json` 全部 **4 处明确日期/状态偏差**、**4 处核心 10 题 `capturedTemplatesCount` 过时计数**，以及 `gemini-2-5-pro` 静默重定向警告与 `gemini-4-argon`/`gemini-3-flash-preview` 馆方观察期说明均已完成同步修订；并新增 `o3-2025-04-16` 与 `gpt-5-2025-08-07` 两条 `2026-12-11` P0 红灯倒计时监控项（雷达总计 **11** 条，统一采用 Core 10 经典母版进度口径；`content/models/index.json` 仍保持只读未改动）：

| 监控项 ID | 原审计值（状态 / 日期 / 计数） | 仓库实测与 `2026-12-02` 核验真相 | 严重度 | `2026-12-02` 同步状态 |
| :--- | :--- | :--- | :---: | :--- |
| `gpt-4o-2024-05-13` | `counting_down` / `2026-12-31` / `4/10` | OpenAI 直连已于 `2026-10-23` 停服；Azure OpenAI 最终抢救窗至 **`2027-01-14`**；仓库实存 **6 Core / 6/13** | **CRITICAL** | **已同步**：日期 `2027-01-14`、计数 `6/10`，双语 note 注明 OpenAI 关停与 Azure `NoAutoUpgrade` 最终窗口 |
| `claude-3-7-sonnet` | `counting_down` / `2027-02-24` / `4/10` | Anthropic 直连已于 **`2026-02-19`** 停服，Bedrock 多区于 `2026-11-13` EOL；仓库实存 **6 Core / 6/13** | **CRITICAL** | **已同步**：状态改为 `rescued`、日期修正为 `2026-02-19`、计数 `6/10`，双语 note 注明 Bedrock `2026-11-13` 区域 EOL |
| `gemini-2-5-pro` | `rescued` / `2026-10-01` / `5/10` | `2026-10-01` 仅对新调用封锁；**`2026-12-01`** 起 AI Studio 触发静默重定向至 `gemini-3.8-flash`；仓库实存 **5 Core / 5/13** | **HIGH** | **已同步**：保持 `2026-10-01` 与 `5/10`，双语 note 追加 `2026-12-01` 静默重定向至 `gemini-3.8-flash` 防污染警告 |
| `claude-3-opus` | `rescued` / `2025-06-30` / `2/10` | `2025-06-30` 为弃用公告日，官方 API 正式停服日为 **`2026-01-05`**；仓库实存 **3 Core / 3/13** | **MEDIUM** | **已同步**：停服日校准为 `2026-01-05`、计数 `3/10`，双语 note 补齐鹈鹕 SVG 与保存试点说明 |
| `deepseek-r1-zero` | `weights_archived` / `2025-05-28` / `4/10` | 原始开源权重永久归档于 HuggingFace（MIT）；仓库实存 **7 Core / 7/13**（非 `4/10`） | **MEDIUM** | **已同步**：`capturedTemplatesCount` 更新为 `7/10`，双语 note 注明余下 3 道经典母版可走 Tier 2 本地补齐 |
| `gemini-4-argon` | `rescued` / `2027-01-15` / `10/10` | 截至 `2026-12-02` Google 官方尚未公布硬停服日（11 月末仅结束首发优惠价）；仓库实存 **10 Core / 10/13** | **MEDIUM** | **已同步**：双语 note 注明 `2027-01-15` 为馆方观察期而非官方硬日期，另排期补采 3 道 Wave-4 加试 |
| `gemini-3-flash-preview` | `rescued` / `2026-12-31` / `10/10` | 属 Google 两周滚动预览策略（尚无硬截止日）；仓库实存 **10 Core + 3 Frontier = 13/13 满配** | **MEDIUM** | **已同步**：双语 note 注明两周滚动预览观察期及 `10/10 Core + 3/3 Frontier (13/13)` 全满封存 |
| `o3-2025-04-16` / `gpt-5-2025-08-07` | 原清单未收录 | OpenAI 直连将于 **`2026-12-11`** 关停（9 天红灯窗口）；仓库实存 **0/10** | **P0 新增** | **已新增**：以 `counting_down` / `2026-12-11` / `0/10` / `linkedModelSlug: null` 置顶接入抢救雷达 |

> **附注（`content/models/index.json` 同步核验发现，待后续单独修订）**：`claude-3-5-sonnet` 的 `retiredAt` 记为 `2025-10-22`，经核验 Anthropic 官方正式退役日为 `2025-10-28`；`gemini-3-1-flash-lite-preview` 已于 `2026-05-25` 停服（10/10 核心已抢救），建议后续同步改态为 `retired`。

---

## 第二部分：留存印记作战路线图（Batches A–D 优先采集队列）

目前 CLI 已内置 6 组直连预设（`openai`、`deepseek`、`openrouter`、`qwen`、`gemini`、`ollama`）；执行以下队列时请注意：**Anthropic** 可走 `@modelapse/provider-anthropic` 原生适配器或锁定原厂路由的 OpenRouter；**xAI**（`https://api.x.ai/v1`）、**Mistral**（`https://api.mistral.ai/v1`）、**Cohere**（`https://api.cohere.ai/compatibility/v1`）与 **Moonshot**（`https://api.moonshot.cn/v1`）可直接经 `--base-url` 走 OpenAI 兼容通道；**Azure OpenAI** 与 **Amazon Bedrock** 须附带显式云端托管溯源参数。

### Batch A：立即执行 E4 直连 / 云端后门抢救（Top 10 未收录 P0）

| 排序 | 目标模型 (`slug`) | 截止窗口 | 缺失题数 | 抢救理由 | 执行命令 / 可行性 |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | **OpenAI o3 (2025-04-16)** (`o3`) | `2026-12-11`（**仅剩 9 天**） | 13/13 | 定义 2025 年数理/编程/代理测试时 RL 推理范式的核心旗舰；Azure 基础 SKU 已于 2026-11-19 下线，OpenAI 直连是灭绝前最后 9 天窗口。 | `OPENAI_API_KEY=... npx modelapse capture --provider openai --model o3-2025-04-16 --template <slug> --stream --timeout-ms 180000`（锁定日期快照并启用 `--stream` 防超时） |
| 2 | **GPT-5 (2025-08-07) & mini / nano** (`gpt-5`) | `2026-12-11`（**仅剩 9 天**） | 13/13 | 初代 GPT-5 统一路由旗舰，与 `gpt-5-mini`/`gpt-5-nano` 同日硬关停；馆内尚为 0/13 空白。 | `OPENAI_API_KEY=... npx modelapse capture --provider openai --model gpt-5-2025-08-07 --template <slug> --stream`（可顺带低成本并行抢救 `gpt-5-mini-2025-08-07`） |
| 3 | **GPT-5 Pro (2025-10-06) & o3-pro (2025-06-10)** (`gpt-5-pro`) | `2026-12-11`（**仅剩 9 天**） | 13/13 | 极限测试时算力 Pro 档双雄同于 12 月 11 日停服；单价高昂，若预算受限优先封存 `pelican-svg`、`clock-847`、`spinning-hexagon`、`retro-racer`、`celestial-orrery-3d`、`epitaph-interview`。 | 须走 OpenAI Responses API（`/v1/responses` 而非旧版 `/v1/chat/completions`）并拉高 `--timeout-ms 300000`，采后执行 Ed25519 存证。 |
| 4 | **Claude Sonnet 4.5 (20250929) [Bedrock/Vertex 后门]** (`claude-sonnet-4-5`) | **立即探针**（Anthropic 直连 `2026-11-30` 已 404） | 13/13 | 2025 年统治级编程代理主力，Anthropic 直连刚于两天前停服，AWS Bedrock 与 Vertex AI 的独立 Legacy 窗口为最后生机。 | 立即执行 `aws bedrock get-foundation-model --model-identifier anthropic.claude-sonnet-4-5-20250929-v1:0`（`us-east-1`）或 Vertex Publisher 探针，标注 `executionPath: cloud_hosted`。 |
| 5 | **Mistral Codestral 25.08** (`codestral-2508`) | `2026-12-31`（**29 天**） | 13/13 | 2026-11-30 公告弃用并将于年底停服；欧洲闭源低延迟代码专精分支在馆内尚属空白。 | `MISTRAL_API_KEY=... npx modelapse capture --provider mistral --base-url https://api.mistral.ai/v1 --model codestral-2508 --template <slug>`（严禁传 `codestral-latest`） |
| 6 | **Claude Opus 4.1 (20250805) [AWS Bedrock 后门]** (`claude-opus-4-1`) | `2027-01-08`（**37 天｜Bedrock 专属**） | 13/13 | Anthropic 直连已于 2026-08-05 停服，Amazon Bedrock 成为最后 37 天时间机器抢救通道。 | 经 AWS Bedrock Converse/InvokeModel 调用 `anthropic.claude-opus-4-1-20250805-v1:0`（或 OpenRouter 严格锁定 Bedrock 路由），完整记录 Region 与托管溯源。 |
| 7 | **GPT-4.1 (2025-04-14) & GPT-4o (11-20 / mini)** (`gpt-4-1`) | `2027-01-14`（**43 天**；Azure 延至 `2027-04-14`） | 13/13 | OpenAI 百万窗口非推理指令/编程巅峰 `gpt-4.1-2025-04-14`，连同成熟版 `gpt-4o-2024-11-20` 与低价主力 `gpt-4o-mini-2024-07-18` 同日直连关停。 | `OPENAI_API_KEY=... npx modelapse capture --provider openai --model gpt-4.1-2025-04-14 --template <slug>`（对 `gpt-4o-2024-11-20` 与 `gpt-4o-mini-2024-07-18` 重复执行，内置预设原生支持） |
| 8 | **Claude Opus 4.5 (20251101)** (`claude-opus-4-5`) | `2027-01-22`（**51 天**） | 13/13 | 2026-11-23 公告弃用、2027-01-22 硬退回 404，是连接 Claude 3 Opus 文学语感与 Claude 5.5 代理旗舰的唯一 Opus 4.5 桥梁。 | 经 `@modelapse/provider-anthropic` 原生适配器（`ANTHROPIC_API_KEY=...`，锁定 `claude-opus-4-5-20251101`）或 OpenRouter 锁定 Anthropic 原厂路由采编。 |
| 9 | **Grok-4 (grok-4-0709) [Azure AI Foundry 后门]** (`grok-4`) | `2027-01-31`（**60 天｜Foundry 专属**） | 13/13 | xAI 直连已将 `grok-4-0709` 静默重定向至 `grok-4.3`；Azure AI Foundry 是全球最后一座未重定向的原版 Grok 4 端点。 | 在 Azure AI Foundry 部署 `grok-4` 并设 `NoAutoUpgrade`，通过 OpenAI 兼容端点采集并校验响应 `model` 为 `grok-4`（绝非 `grok-4.3`）。 |
| 10 | **Gemini 2.5 Flash-Lite / 3.6 Flash / GPT-5.1 / 5.3-Codex / Mistral Large 3** (`gemini-2-5-flash-lite`) | 2027 Q1–4 月（`2.5-flash-lite` 随时切断；`5.1/5.3-codex` `04-01`；`large-3` `04-30`） | 13/13 | `gemini-2.5-flash-lite` 是 12/1 大重定向后最后幸存的 2.5 活体端点；`claude-opus/sonnet-4-6` 2 月触及支持底线；`gpt-5.3-codex` 与 `mistral-large-3` 4 月收官。 | `GEMINI_API_KEY=... npx modelapse capture --provider gemini --model gemini-2.5-flash-lite --template <slug>`，随后按截止日依次排期 `gemini-3.6-flash`、`claude-opus-4-6`、`gpt-5.3-codex`、`gpt-5.1`、`mistral-large-3`。 |

### Batch B：补全现有 39 座馆藏缺口（优先级由急到缓）

| 排序 | 现有纪念碑 (`slug`) | 优先级 | 截止 / 通道 | 当前进度 | 缺失母版清单 | 补采命令 / 策略 |
| :---: | :--- | :---: | :--- | :---: | :--- | :--- |
| 11 | **GPT-4o (2024-05-13)** (`gpt-4o-2024-05-13`) | **P0** | `2027-01-14`（**43 天｜仅限 Azure OpenAI**） | **6/13** | `metro-sign-zh`, `ruozhiba-trio`, `pixel-lock`, `epitaph-interview`, `swiss-poster-html`, `isometric-watch-svg`, `celestial-orrery-3d` | 在 Azure OpenAI 创建锁定 `gpt-4o` `2024-05-13` 且 `versionUpgradeOption=NoAutoUpgrade` 的部署，补采余下 7 题并核验 `response.model === 'gpt-4o-2024-05-13'`。 |
| 12 | **Gemini 4 Argon & Gemini 4 Carbon** (`gemini-4-argon`) | **P1** | 在役（尚无官方硬停服日；Argon 列入观察） | **10/13** | `swiss-poster-html`, `isometric-watch-svg`, `celestial-orrery-3d` | `GEMINI_API_KEY=... npx modelapse capture --provider gemini --model gemini-4-argon --template <slug> --stream`（对 Argon 与 Carbon 各补 3 题，仅 6 次调用即与 Neon/Hydrogen 达成 13/13 齐平） |
| 13 | **Gemini 3.8 Flash & Gemini 3.5 Flash-Lite** (`gemini-3-8-flash`) | **P1** | 在役 | **10/13** | `swiss-poster-html`, `isometric-watch-svg`, `celestial-orrery-3d` | `GEMINI_API_KEY=... npx modelapse capture --provider gemini --model gemini-3.8-flash --template <slug>`（对 `gemini-3.5-flash-lite` 重复 3 题；严禁使用浮动别名 `gemini-flash-latest`） |
| 14 | **DeepSeek-R1-Zero** (`deepseek-r1-zero`) | **P2** | 开源权重（HuggingFace MIT 永生） | **7/13** | `metro-sign-zh`, `ruozhiba-trio`, `pixel-lock`, `swiss-poster-html`, `isometric-watch-svg`, `celestial-orrery-3d` | 仅缺 3 道 Core 题即可完成 10/10 经典展墙！经 OpenRouter（`deepseek/deepseek-r1-zero`）或云端 FP8 vLLM 复现，启用 `--stream` 保留原始 `<think>` 块。 |
| 15 | **Qwen 2.5 72B & Phi-4 (14B)** (`qwen-2-5-72b`) | **P2** | 开源权重（HF & Ollama 永生） | **4/13** | `clock-847`, `retro-racer`, `token-traps`, `ruozhiba-trio`, `pixel-lock`, `epitaph-interview`, `swiss-poster-html`, `isometric-watch-svg`, `celestial-orrery-3d` | `phi-4-14b` 可在本机 Apple Silicon 零成本补齐（`ollama pull phi4:14b && npx modelapse capture --provider ollama --model phi4:14b --template <slug>`）；`qwen-2-5-72b` 经内置 `qwen` 预设（`qwen2.5-72b-instruct`）补齐。 |
| 16 | **Llama 3 8B / Mixtral 8x7B / QwQ-32B-Preview / Gemma 4 26B-A4B** (`llama-3-8b`) | **P2** | 开源权重（HF & Ollama 永生） | 2–10/13 | `pelican-svg`, `spinning-hexagon`, `retro-racer`, `metro-sign-zh`, `literary-persona`, `ruozhiba-trio`, `pixel-lock`, `epitaph-interview`, `swiss-poster-html`, `isometric-watch-svg`, `celestial-orrery-3d` | 通过内置 `ollama` 预设本机零 API 成本补全（`llama3:8b`、`mixtral:8x7b`、`qwq:32b`、`gemma4:26b`），在执行信封中明确标注 GGUF 量化精度。 |

> **Batch B 速胜提示**：仅需 **15 次 API 调用**（5 座已完 Core 10 碑：`gemini-4-argon`、`gemini-4-carbon`、`gemini-3-8-flash`、`gemini-3-5-flash-lite`、`gemma-4-26b-a4b` 各补 3 道 Wave-4 前沿加试），即可让 Modelapse 的 **13/13 满分碑** 从 **7 座** 瞬间跃升至 **12 座**！

### Batch C：当下活跃闭源旗舰基线留痕（P1）

当前 Modelapse 的 2026 展墙集中在 Google DeepMind 与 DeepSeek，在 OpenAI（最新仅到 `o1-preview` / `gpt-4o-2024-05-13`）、Anthropic（止步 `claude-3-7-sonnet`）与 xAI（止步 `grok-2-1212`）存在明显代际空白。应优先采录以下 6 组现役旗舰：

| 排序 | 目标模型 (`slug`) | 优先级 | 状态与风险 | 战略价值 | 推荐采编路径 |
| :---: | :--- | :---: | :--- | :--- | :--- |
| 17 | **OpenAI GPT-6.2 Sol（及 GPT-6.2 Astra）** (`gpt-6-2-sol`) | **P1** | 现役旗舰（暂无停服公告） | 2026 年末 OpenAI 主力世代（GPT-5 与 o3 官方迁移目标），与馆内已 13/13 封存的 Gemini 4 Neon 及 DeepSeek-V4-Pro 形成年末三巨头横向对照。 | `OPENAI_API_KEY=... npx modelapse capture --provider openai --model gpt-6.2-sol --template <slug> --stream`（先查 `/v1/models` 锁定精确日期 ID） |
| 18 | **Anthropic Claude Opus 5.5** (`claude-opus-5-5`) | **P1** | 现役旗舰（2026-09-22 发布） | Anthropic 2026 秋季编码/代理/文学顶配旗舰，填补馆内 Anthropic 展墙止步于已退役 `claude-3-7-sonnet` 的巨大代差。 | 经 `@modelapse/provider-anthropic`（`ANTHROPIC_API_KEY=...`）或 OpenRouter 锁定原厂路由跑齐 13/13。 |
| 19 | **Anthropic Claude Sonnet 5.5** (`claude-sonnet-5-5`) | **P1** | 现役旗舰（2026-09-28 发布，1M 窗） | 百万上下文均衡工程主力，延续 Sonnet 单文件交互与前端品味谱系（`3.5 Sonnet -> 3.7 Sonnet -> 5.5 Sonnet`）。 | 经 `@modelapse/provider-anthropic` 锁定 `claude-sonnet-5-5` 快照跑齐 13/13。 |
| 20 | **xAI Grok 4.3（及 Grok 4.7）** (`grok-4-3`) | **P1** | 现役旗舰（xAI 历史上常快速静默重定向退役旧版） | 馆内 xAI 展墙止步于 `grok-2-1212`（3/13）；`grok-4.3` 同时是 5 月大重定向落点，须趁其尚未被下一代覆盖尽早锁定原版指纹。 | `XAI_API_KEY=... npx modelapse capture --provider xai --base-url https://api.x.ai/v1 --model grok-4.3 --template <slug> --stream`（并排期 `grok-4.7`） |
| 21 | **Alibaba Qwen3-Max（及 Qwen4-Max）** (`qwen-3-max`) | **P1** | 现役闭源旗舰（DashScope 带日期快照常于 6–12 月滚动退役） | 定格阿里在开源 Qwen3-235B 之上的闭源超大规模前沿，内置 `qwen` 预设开箱即用。 | `DASHSCOPE_API_KEY=... npx modelapse capture --provider qwen --model qwen3-max-2025-09-23 --template <slug>`（先查 `/compatible-mode/v1/models` 确认最新带日期 ID，严禁仅依赖 `-latest`） |
| 22 | **Moonshot Kimi K3.1 Pro & Cohere Command A** (`kimi-k3-1-pro`) | **P1** | 现役主力旗舰 | `kimi-k3-1-pro` 延续馆内已退役 `kimi-moonshot-v1` 的中文长上下文/代理血脉；`cohere-command-a`（`command-a-03-2025`）补齐企业原生 RAG 谱系。 | Moonshot：`--base-url https://api.moonshot.cn/v1 --model kimi-k3.1-pro`；Cohere：`--base-url https://api.cohere.ai/compatibility/v1 --model command-a-03-2025`。 |

### Batch D：开源权重谱系核心断点复刻（P2 Tier 2）

以下 6 座开源巨擘均已永久留存于 HuggingFace，无灭绝风险，但处于 Modelapse 馆藏谱系最显眼的中间断层（如 DeepSeek `V2 -> [缺 V3/R1] -> V4`、Meta `Llama 3 8B -> [缺 Llama 4]`、智谱 `ChatGLM-6B -> [缺 GLM-5]`），适合按计划通过 Tier 2 复刻补全：

| 排序 | 目标模型 (`slug`) | 优先级 | 协议与权重永生 | 谱系填补价值 | 推荐 Tier 2 采编路径 |
| :---: | :--- | :---: | :--- | :--- | :--- |
| 23 | **DeepSeek-V3 (671B MoE / 0324)** (`deepseek-v3`) | **P2** | MIT（HuggingFace 永久归档） | 补齐馆内 DeepSeek 谱系正中央最大的时代缺口（`V2 -> [缺 V3] -> V4-Pro`），记录 2024 岁末 FP8 MoE 震撼弹。 | HF：`deepseek-ai/DeepSeek-V3-0324`；经 `openrouter` 预设（`deepseek/deepseek-chat-v3-0324`）或 Together/Fireworks FP8 端点标注 `executionPath: cloud_hosted` 采集。 |
| 24 | **DeepSeek-R1 (0120 / 0528 · 671B MoE)** (`deepseek-r1`) | **P2** | MIT（HuggingFace 永久归档） | 2025 年最具全球文化冲击力的开源慢思考里程碑（馆内仅有科研标本 `deepseek-r1-zero`，缺少正式版 `DeepSeek-R1`）。 | HF：`deepseek-ai/DeepSeek-R1` / `DeepSeek-R1-0528`；经 `openrouter`（`deepseek/deepseek-r1-0528 --stream`）完整留存 `reasoning_content`。 |
| 25 | **Qwen3 235B-A22B (Instruct-2507 / Thinking)** (`qwen-3-235b-a22b`) | **P2** | Apache-2.0（HuggingFace 永久归档） | 阿里首款单权重双模式切换（思考/非思考）开源 MoE 旗舰，衔接馆内 `qwen-2-5-72b` 与 `qwq-32b-preview`。 | HF：`Qwen/Qwen3-235B-A22B`；经内置 `qwen` 预设（`qwen3-235b-a22b --stream`）或 `openrouter` 采编。 |
| 26 | **Kimi K2 Instruct (1T MoE / 32B Active)** (`kimi-k2`) | **P2** | Modified MIT（HuggingFace 永久归档） | 首款 Muon 优化器训练的万亿参数开源 MoE，以极速直觉式编程代理表现著称，填补 `moonshot-v1` 与 `K3` 中间链环。 | HF：`moonshotai/Kimi-K2-Instruct`；经 `openrouter`（`moonshotai/kimi-k2`）、Groq 或 Moonshot API 执行 Tier 2 复现。 |
| 27 | **Llama 4 Maverick (17B-128E MoE)** (`llama-4-maverick`) | **P2** | Llama 4 Community License（HF 永久归档） | Meta 从稠密 Llama 3（馆内目前仅有 `llama-3-8b`）迈向早期融合原生多模态 128 专家 MoE 的架构分水岭。 | HF：`meta-llama/Llama-4-Maverick-17B-128E-Instruct`；经 `openrouter`（`meta-llama/llama-4-maverick`）、Groq 或 vLLM 采集。 |
| 28 | **Zhipu GLM-5 (zai-org/GLM-5)** (`glm-5`) | **P2** | MIT（HuggingFace 永久归档） | 串联智谱三年开源演进弧线：从 2023 年单卡卧室启蒙碑 `chatglm-6b`（馆内 1/13）直抵 2026 稀疏注意力代理旗舰。 | HF：`zai-org/GLM-5`；经智谱兼容 API（`https://open.bigmodel.cn/api/paas/v4`，`--model glm-5 --stream`）或 OpenRouter/SiliconFlow 采集。 |

### 2.5 P3 已停服绝版化石的 Tier 3/4 社区考古清单

全量编年史中共有 **80** 座已永久退役且无公开权重的闭源化石（其中 **14** 座已在 Modelapse 立碑，包含已 10/10 抢救成功的 `gemini-3-1-flash-lite-preview`）。以下列举最亟需通过 `modelapse import-relic` 向社区定向征集原始时间戳日志、Playground 导出与论文原件的核心化石标的：

| 模型 (`slug`) | 厂商 | 停服日 | 馆内现存 | 历史考古价值与打捞方向 |
| :--- | :--- | :--- | :---: | :--- |
| **text-davinci-003** (`text-davinci-003`) | OpenAI | `2024-01-04` | 已立碑（**2/13**） | 官方闭源 API 已于 2024-01-04 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Bing Sydney** (`bing-sydney`) | Microsoft / OpenAI | `2023-02-17` | 已立碑（**1/13**） | 官方闭源 API 已于 2023-02-17 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **GPT-3.5-Turbo-0301** (`gpt-3-5-turbo-0301`) | OpenAI | `2024-09-13` | 已立碑（**5/13**） | 官方闭源 API 已于 2024-09-13 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **GPT-4-0314** (`gpt-4-0314`) | OpenAI | `2024-06-13` | 已立碑（**5/13**） | 官方闭源 API 已于 2024-06-13 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Claude 2.1** (`claude-2-1`) | Anthropic | `2025-07-21` | 已立碑（**3/13**） | 官方闭源 API 已于 2025-07-21 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Claude 3 Opus** (`claude-3-opus`) | Anthropic | `2026-01-05` | 已立碑（**3/13**） | 【已退役核正｜馆内已封存 3/13】2025-06-30 公告弃用、2026-01-05 正式 API 停服；持续征集 Tier 3 历史切片并关注 Anthropic 退役模型保存试点研究通道。 |
| **Claude 3.5 Sonnet (2024-06-20)** (`claude-3-5-sonnet`) | Anthropic | `2025-10-28` | 已立碑（**2/13**） | 【已退役核正｜馆内已封存 2/13】20240620 与 20241022 两版快照均于 2025-10-28 在 Anthropic API 正式停服；列为高价值 Tier 3 社区编程/Artifacts 遗物征集标的。 |
| **o1-preview** (`o1-preview`) | OpenAI | `2025-07-28` | 已立碑（**3/13**） | 官方闭源 API 已于 2025-07-28 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **o1 (Full)** (`o1`) | OpenAI | `2026-10-23` | 未收录（0/13） | 官方闭源 API 已于 2026-10-23 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **GPT-4.5 (Orion)** (`gpt-4-5-preview`) | OpenAI | `2025-07-14` | 未收录（0/13） | 官方闭源 API 已于 2025-07-14 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Claude 3.7 Sonnet** (`claude-3-7-sonnet`) | Anthropic | `2026-02-19` | 已立碑（**6/13**） | 【已退役核正｜馆内已封存 6/13】Anthropic 直连 API 已于 2026-02-19 关停（修正旧 sunset-watch 2027-02-24 误记），AWS Bedrock 亦于 2026-11-13 在多区触发 EOL；可快速探针剩余区域确认无遗留后将既有 6 件展品永久封板。 |
| **Claude Sonnet 4** (`claude-sonnet-4`) | Anthropic | `2026-06-15` | 未收录（0/13） | 官方闭源 API 已于 2026-06-15 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Claude Opus 4** (`claude-opus-4`) | Anthropic | `2026-06-15` | 未收录（0/13） | 官方闭源 API 已于 2026-06-15 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Gemini 1.5 Pro (001)** (`gemini-1-5-pro-001`) | Google DeepMind | `2025-05-24` | 已立碑（**1/13**） | 官方闭源 API 已于 2025-05-24 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Gemini 2.0 Flash** (`gemini-2-0-flash`) | Google DeepMind | `2026-06-01` | 未收录（0/13） | 官方闭源 API 已于 2026-06-01 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Gemini 2.5 Pro** (`gemini-2-5-pro`) | Google DeepMind | `2026-12-01` | 已立碑（**5/13**） | 【静默重定向陷阱警告｜馆内已封存 5/13】2026-12-01 起 AI Studio 调用 gemini-2.5-pro 不再报错而是静默重定向至 gemini-3.8-flash！严禁在 AI Studio 补采（除非拥有 2026-10-20 前已激活的旧 Vertex AI 项目），现有 5 件封存原件弥足珍贵。 |
| **Gemini 3 Pro Preview** (`gemini-3-pro-preview`) | Google DeepMind | `2026-03-09` | 未收录（0/13） | 【已停服绝版化石】Google Gemini Developer API 已于 2026-03-09 关停 models/gemini-3-pro-preview（由已 13/13 封存的 3.1 Pro Preview 接替），馆内未及直采，转入 Tier 3 历史遗物考古。 |
| **Grok-2-1212** (`grok-2-1212`) | xAI | `2025-09-15` | 已立碑（**3/13**） | 官方闭源 API 已于 2025-09-15 永久退役且无公开权重，需依托历史论文、社区归档或既有馆藏展品走 Tier 3 考古抢救。 |
| **Grok-3 & Grok-3 mini** (`grok-3`) | xAI | `2026-05-15` | 未收录（0/13） | 【静默重定向陷阱警告】xAI API 已于 2026-05-15 退役 grok-3 并将所有请求静默重定向至 grok-4.3（按 4.3 计费）！严禁直接调用 xAI 补采，仅能依托 Tier 3 历史存档。 |
| **Kimi (moonshot-v1)** (`kimi-moonshot-v1`) | Moonshot AI | `2025-06-01` | 已立碑（**4/13**） | Modelapse 已立碑馆藏标本；消费主力早已迁往 K2/K3 架构，如旧 API `moonshot-v1-128k` 仍可访问可做补采校验。 |
| **Yi-Lightning** (`yi-lightning`) | 01.AI | `2026-09-03` | 未收录（0/13） | 已于 2026 年 9 月 3 日 24:00 永久停服（公告日 2026-08-10），是中国“AI 六小虎”时代最具代表性的已灭绝闭源绝唱化石，亟需 Tier 3 社区历史切片征集。 |
| **Yi-Large** (`yi-large`) | 01.AI | `2026-09-03` | 未收录（0/13） | 2026 年 9 月 3 日已随零一万物开放平台永久停服（退款窗口 2026-12-03 关闭），成为不可再直接调用的闭源绝版化石，仅能通过 Tier 3 历史存档补录。 |

---

## 第三部分：完整血缘演化链条图谱

以下 6 张端到端演化图谱均严格对应 [`content/chronicle/index.json`](../../content/chronicle/index.json) 中的真实节点与血缘关系（`★` 表示 Modelapse 现存 39 座纪念碑之一，`[P0]` 表示当前处于停服抢救红灯期）。

### 3.1 架构先驱与 OpenAI（GPT 主线 + o 推理双轨）

```mermaid
flowchart LR
  T17["Transformer (2017)"]
  BERT["BERT (2018)"]
  T5["T5 (2019)"]
  CHIN["Chinchilla 70B (2022)"]
  GPT1["GPT-1 (2018)"]
  GPT2["GPT-2 XL (2019)"]
  GPT3["GPT-3 davinci (2020)"]
  CODEX["OpenAI Codex (2021)"]
  IGPT["InstructGPT (2022.01)"]
  TD003["★ text-davinci-003 (2022.11)"]
  G35["★ GPT-3.5-Turbo-0301 (2023.03)"]
  G35I["GPT-3.5-Turbo-Instruct / 0125"]
  SYD["★ Bing Sydney (2023.02 原型)"]
  G4["★ GPT-4-0314 (2023.03)"]
  G4T["GPT-4-0613 -> Turbo 1106/0409"]
  G4O["★ GPT-4o-2024-05-13 [P0 Azure]"]
  G4OL["GPT-4o 0806/1120 & 4o-mini [P0]"]
  G45["GPT-4.5 Orion (2025.02 绝唱)"]
  G41["GPT-4.1 / mini / nano [P0]"]
  O1P["★ o1-preview & o1-mini (2024.09)"]
  O1["o1 Full & o1-pro (2024.12)"]
  O3M["o3-mini (2025.01)"]
  O3["o3 & o3-pro / o4-mini [P0 9天]"]
  GOSS["gpt-oss-120b / 20b (2025.08 开源)"]
  G5["GPT-5 / Pro / mini / nano [P0 9天]"]
  G51["GPT-5.1 / 5.2 / 5.3-Codex [P0]"]
  G54["GPT-5.4 / 5.6 Sol-Terra-Luna [P0]"]
  G6["GPT-6 Astra / Sol / Luna (2026.09)"]
  G62["GPT-6.1 / 6.2 Sol & Astra (2026.11)"]

  T17 --> BERT
  T17 --> T5
  T17 --> CHIN
  T17 --> GPT1 --> GPT2 --> GPT3
  GPT3 --> CODEX
  GPT3 --> IGPT --> TD003
  TD003 --> G35 --> G35I
  TD003 --> G4
  G4 -. "早期原型专化" .-> SYD
  G4 --> G4T --> G4O --> G4OL
  G4O --> G45 --> G41
  G4 --> O1P --> O1 --> O3M --> O3
  O3 -. "开源蒸馏分叉" .-> GOSS
  G41 --> G5
  O3 --> G5
  G5 --> G51 --> G54 --> G6 --> G62
```

### 3.2 Anthropic Claude（Claude 1 -> 5.5 / Fable 双轨）

```mermaid
flowchart LR
  T17["Transformer (2017)"]
  C1["Claude 1 & Instant 1.2 (2023)"]
  C2["Claude 2 (2023.07)"]
  C21["★ Claude 2.1 (2023.11 200K)"]
  C3O["★ Claude 3 Opus (2024.03)"]
  C3S["Claude 3 Sonnet & Haiku (2024.03)"]
  C35S["★ Claude 3.5 Sonnet 0620/1022 (2024)"]
  C35H["Claude 3.5 Haiku (2024.10)"]
  C37["★ Claude 3.7 Sonnet (2025.02 混合思考)"]
  C4O["Claude Opus 4 (2025.05)"]
  C4S["Claude Sonnet 4 (2025.05)"]
  C41O["Claude Opus 4.1 [P0 Bedrock]"]
  C45S["Claude Sonnet 4.5 [P0 后门探针]"]
  C45H["Claude Haiku 4.5 [P0]"]
  C45O["Claude Opus 4.5 [P0 2027-01-22]"]
  C46O["Claude Opus 4.6 & Sonnet 4.6 [P0]"]
  C48O["Claude Opus 4.7 -> 4.8 (2026.05)"]
  C5O["Claude Opus 5 & Sonnet 5 (2026.07)"]
  CF5["Claude Fable 5 -> 5.1 -> 5.2 (创意线)"]
  C55["Claude Opus 5.5 / Sonnet 5.5 / Haiku 5.5 (2026.09)"]

  T17 --> C1 --> C2 --> C21
  C21 --> C3O
  C21 --> C3S
  C3O --> C35S
  C3S --> C35H
  C35S --> C37
  C37 --> C4S --> C45S --> C46O
  C3O --> C4O --> C41O --> C45O --> C46O --> C48O --> C5O --> C55
  C35H --> C45H --> C55
  C48O --> CF5
```

### 3.3 Google DeepMind（PaLM -> Gemini 1–4 + Gemma 1–4）

```mermaid
flowchart LR
  T17["Transformer (2017)"]
  PALM["LaMDA / PaLM 540B (2022)"]
  PALM2["PaLM 2 (2023.05)"]
  GEM1["Gemini 1.0 Ultra / Pro / Nano (2023.12)"]
  GEM15["★ Gemini 1.5 Pro-001 (2024.02 百万窗)"]
  GEM15F["Gemini 1.5 Flash & Flash-8B (2024)"]
  GEM20["Gemini 2.0 Flash / Thinking / Pro-Exp (2024-25)"]
  GEM25["★ Gemini 2.5 Pro & 2.5 Flash (2025 12/1重定向)"]
  GEM25L["Gemini 2.5 Flash-Lite [P0 末班幸存]"]
  GEM3P["Gemini 3 Pro Preview (2025.11 已停)"]
  GEM3F["★ Gemini 3 Flash Preview (13/13)"]
  GEM31P["★ Gemini 3.1 Pro Preview (13/13)"]
  GEM31L["★ Gemini 3.1 Flash-Lite Preview (10/10 已抢救)"]
  GEM35["★ Gemini 3.5 Flash-Lite & 3.6 Flash [P0]"]
  GEM38["★ Gemini 3.8 Flash (10/13)"]
  GEM4A["★ Gemini 4 Argon & Carbon (10/13)"]
  GEM4N["★ Gemini 4 Neon & Hydrogen (13/13)"]
  GMA1["Gemma 1 (2B/7B) / CodeGemma / PaliGemma (2024)"]
  GMA2["Gemma 2 (2B/9B/27B) (2024.06)"]
  GMA3["Gemma 3 (1B-27B) & Gemma 3n (2025)"]
  GMA4["★ Gemma 4 31B (13/13) & ★ 26B-A4B (10/13) & E4B/12B"]

  T17 --> PALM --> PALM2 --> GEM1 --> GEM15
  GEM15 --> GEM15F --> GEM20 --> GEM25
  GEM25 --> GEM25L
  GEM25 --> GEM3P --> GEM31P
  GEM25 --> GEM3F --> GEM35 --> GEM38
  GEM3F --> GEM31L
  GEM31P --> GEM4A --> GEM4N
  GEM38 --> GEM4N
  GEM1 -. "开源蒸馏" .-> GMA1 --> GMA2 --> GMA3 --> GMA4
  GEM15 -. "知识蒸馏" .-> GMA2
  GEM3F -. "知识蒸馏" .-> GMA4
```

### 3.4 DeepSeek（Coder/LLM -> V2 -> V3/R1 -> V4 + 跨厂商 R1-Distill）

```mermaid
flowchart LR
  T17["Transformer (2017)"]
  DSC1["DeepSeek-Coder v1 (2023.11)"]
  DSL["DeepSeek LLM 67B (2023.11)"]
  DSMOE["DeepSeekMoE 16B (2024.01 细粒度MoE)"]
  DSV2["★ DeepSeek-V2 (2024.05 MLA+价格破冰)"]
  DSC2["DeepSeek-Coder-V2 -> V2.5 (2024)"]
  DSV3["DeepSeek-V3 671B-A37B (2024.12 FP8)"]
  DSR1Z["★ DeepSeek-R1-Zero (2025.01 纯RL)"]
  DSR1["DeepSeek-R1 (2025.01 开源慢思考)"]
  DSDQ["R1-Distill-Qwen-32B (跨谱系蒸馏)"]
  DSDL["R1-Distill-Llama-70B (跨谱系蒸馏)"]
  DSV303["DeepSeek-V3-0324 & Prover-V2 (2025)"]
  DSR105["DeepSeek-R1-0528 (2025.05)"]
  DSV31["DeepSeek-V3.1 -> V3.2-Exp -> V3.2 (2025 稀疏注意力)"]
  DSV4["DeepSeek-V4 & V4-Flash-0731 (2026)"]
  DSV4P["★ DeepSeek-V4-Pro-0813 (13/13)"]
  DSV41F["★ DeepSeek-V4.1-Flash-1017 (13/13)"]

  T17 --> DSC1 --> DSL --> DSMOE --> DSV2
  DSV2 --> DSC2 --> DSV3
  DSV3 --> DSR1Z --> DSR1
  DSR1 -. "跨厂商蒸馏至 Qwen" .-> DSDQ
  DSR1 -. "跨厂商蒸馏至 Llama" .-> DSDL
  DSV3 --> DSV303 --> DSV31
  DSR1 --> DSR105 --> DSV31
  DSV31 --> DSV4 --> DSV4P
  DSV4 --> DSV41F
```

### 3.5 中国开源与前沿大系（Qwen / GLM / Kimi / Yi / Seed / MiniMax / ERNIE / Hunyuan）

```mermaid
flowchart LR
  subgraph QWEN["Alibaba Qwen 谱系"]
    Q1["Qwen 1.0 -> 1.5 -> 2.0 (2023-24)"]
    Q25["★ Qwen 2.5 72B / Coder / VL / Omni"]
    Q25M["Qwen2.5-Max [P0]"]
    QWQ["★ QwQ-32B-Preview -> QwQ-32B"]
    Q3["Qwen3 235B-A22B / Coder-480B / Next"]
    Q3M["Qwen3-Max -> Qwen3.5 / 3.8 -> Qwen4-Max"]
    Q1 --> Q25 --> Q3 --> Q3M
    Q25 --> Q25M --> Q3M
    Q25 --> QWQ --> Q3
  end

  subgraph ZHIPU["Zhipu GLM 谱系"]
    GLM130["GLM-130B (2022)"]
    CGLM["★ ChatGLM-6B -> 2 -> 3 (2023)"]
    GLM4["GLM-4 / 4-9B / 4-Plus [P0] / Z1-32B"]
    GLM45["GLM-4.5 -> 4.6 -> 4.7 [P0 API]"]
    GLM5["GLM-5 -> GLM-5.3 (2026)"]
    GLM130 --> CGLM --> GLM4 --> GLM45 --> GLM5
  end

  subgraph KIMI_YI["Moonshot Kimi 与 01.AI Yi"]
    KV1["★ Kimi moonshot-v1 (2023-24)"]
    K15["Kimi k0-math -> k1.5 (2024-25)"]
    K2["Kimi K2 (1T MoE) -> K2 Thinking -> K2.5 [P0]"]
    K3["Kimi K3 -> K3.1 Pro (2026)"]
    YI34["★ Yi-34B-Chat & Yi-6B (2023)"]
    YI15["Yi-1.5-34B (2024.05)"]
    YIL["Yi-Large -> Yi-Lightning (2026.09 停服)"]
    KV1 --> K15 --> K2 --> K3
    YI34 --> YI15 --> YIL
  end

  subgraph BIGTECH["Doubao/Seed · MiniMax · ERNIE · Hunyuan"]
    S1["Doubao Pro -> 1.5-Pro / Seed-Thinking [P0]"]
    S2["Seed 1.6 / OSS-36B -> Seed 2.0 -> 2.1 Pro"]
    MM1["abab6.5 -> MiniMax-01 -> M1 (线性注意力)"]
    MM2["M2 -> M2.5 [P0] / M2.7 -> MiniMax-M3"]
    E1["ERNIE 3.5 -> 4.0 -> X1 [P0] / 4.5 (开源)"]
    E2["ERNIE 5.0 (2.4T) -> 5.5 Flash"]
    H1["Hunyuan-Large -> TurboS / T1 [P0 Mamba]"]
    H2["Hunyuan-A13B -> Hy3 -> Hy4 Preview"]
    S1 --> S2
    MM1 --> MM2
    E1 --> E2
    H1 --> H2
  end
```

### 3.6 全球开源权重与海外闭源前沿（Llama / Mistral / Phi / Nemotron / OLMo / gpt-oss / Grok / Cohere / Nova）

```mermaid
flowchart LR
  subgraph LLAMA["Meta Llama 与 2023 寒武纪分叉"]
    L1["LLaMA 1 (2023.02)"]
    ALP["★ Alpaca-7B / ★ Vicuna-13B / ★ WizardLM-13B"]
    L2["Llama 2 70B & Code Llama (2023.07)"]
    L3["★ Llama 3 8B & 70B (2024.04)"]
    L31["Llama 3.1 405B -> 3.2 Vision -> 3.3 70B"]
    L4["Llama 4 Scout / Maverick (2025.04 MoE)"]
    MUSE["Muse Glimmer / Spark Open 816B (2026)"]
    L1 --> ALP
    L1 --> L2 --> L3 --> L31 --> L4 --> MUSE
  end

  subgraph EU_OPEN["Mistral · Phi · Nemotron · OLMo · gpt-oss"]
    M7["Mistral 7B -> ★ Mixtral 8x7B -> 8x22B"]
    ML["Mistral Large 1 -> 2 -> 3 [P0 API] -> Large 4 (1T)"]
    MC["Codestral 22B -> Codestral 25.08 [P0] / Devstral 2"]
    P1["Phi-1 / 1.5 / 2 -> Phi-3 / 3.5-MoE"]
    P2["★ Phi-4 14B -> Phi-4 Mini / Multimodal / Reasoning"]
    N1["Nemotron-4 340B -> Llama-Nemotron Super/Ultra"]
    N2["Nemotron-H -> Nemotron 3 Ultra -> 3.5 Super VL"]
    O1["OLMo 7B / Molmo -> OLMo 2 32B / Tulu 3"]
    O2["OLMo 3 32B -> OLMo 3.1 32B (全开放)"]
    GO1["OpenAI o3 血脉"]
    GO2["gpt-oss-120b & gpt-oss-20b (Apache-2.0)"]
    M7 --> ML
    M7 --> MC
    P1 --> P2
    N1 --> N2
    O1 --> O2
    GO1 -. "开源分叉" .-> GO2
  end

  subgraph FRONTIER["xAI Grok · Cohere · Amazon Nova"]
    GK1["Grok-1 (314B 开源) -> Grok-1.5 / 1.5V"]
    GK2["Grok-2 -> ★ Grok-2-1212 -> Grok-3 (已重定向)"]
    GK3["Grok-4 [P0 Foundry] -> 4.20 -> 4.3 -> Grok 4.7"]
    C1["Cohere Command -> Command R (35B) -> R+ (104B)"]
    C2["Command A (111B) -> Command A+ (218B MoE) & Aya"]
    NV1["Amazon Titan Text -> Nova Micro / Lite / Pro / Premier"]
    NV2["Amazon Nova 2 Lite & Nova 2 Pro (2025-26)"]
    GK1 --> GK2 --> GK3
    C1 --> C2
    NV1 --> NV2
  end
```

### 3.7 原 7 座孤立馆藏纪念碑的重连验证

在引入全量 384 座编年史图谱后，Modelapse 原有馆藏中缺乏血缘连线的 7 座孤立纪念碑现已全部无缝接入完整家族演化链（全图孤立节点数 = **0**）：

| 原孤立纪念碑 (`slug`) | 接入父/同代节点（出边） | 衍生子/后继节点（入边） |
| :--- | :--- | :--- |
| **Yi-34B-Chat** (`yi-34b-chat`) | 同代 -> `chatglm-6b`；同代 -> `mixtral-8x7b` | `yi-6b`（同代）；`yi-1-5-34b`（继承）；`yi-large`（继承） |
| **Mixtral 8x7B** (`mixtral-8x7b`) | 继承 -> `mistral-7b-v0-1`；同代 -> `gpt-3-5-turbo-0301` | `yi-34b-chat`（同代）；`nous-hermes-2-mixtral`（分叉）；`mistral-large-1`（继承）；`grok-1`（同代）；`dbrx-instruct`（同代）；`mixtral-8x22b`（继承） |
| **Gemini 1.5 Pro (001)** (`gemini-1-5-pro-001`) | 继承 -> `gemini-1-0-ultra` | `kimi-moonshot-v1`（同代）；`gemini-1-5-flash`（蒸馏）；`gemma-2-27b`（蒸馏）；`gemini-2-0-pro-exp`（继承） |
| **Kimi (moonshot-v1)** (`kimi-moonshot-v1`) | 同代 -> `claude-2-1`；同代 -> `gemini-1-5-pro-001` | `step-1`（同代）；`kimi-k0-math`（专化）；`kimi-k2`（继承） |
| **Grok-2-1212** (`grok-2-1212`) | 继承 -> `grok-2` | `grok-3`（继承）；`grok-2-open`（同代） |
| **Phi-4 (14B)** (`phi-4-14b`) | 继承 -> `phi-3-mini`；同代 -> `phi-3-5-moe` | `phi-4-mini`（蒸馏）；`phi-4-multimodal`（专化）；`phi-4-reasoning`（专化） |
| **Gemma 4 31B** (`gemma-4-31b`) | 继承 -> `gemma-3-27b` | `gemma-4-26b-a4b`（同代）；`gemma-4-12b`（同代） |

---

## 第四部分：全量 AI 模型编年史总表（2017–2026.12，按 7 大时代分组）

本节由 [`content/chronicle/index.json`](../../content/chronicle/index.json) 直接确定性渲染，完整收录全部 **384** 座模型，按 7 大时代与 `(releasedAt, slug)` 升序排列，与 JSON 100% 同构。

### 4.0 前夜 · 架构奠基（`pre-dawn` · 2017.06 — 2020.05｜共 5 座：开源 5 / 闭源 0，已立碑 0）

| 发布日 | 模型 / `slug` | 厂商 | 权重与协议 | 规模 / 架构 / 窗口 | 状态与停服日 | 血缘父节点 | 馆藏状态 | 优先级 | 快照 / HF ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `2017-06-12` | **Transformer (Attention Is All You Need)** (`transformer-2017`) | Google DeepMind | 开源（Apache-2.0 (Tensor2Tensor Reference Implementation)） | 65M (Base) / 213M (Big) · Encoder-Decoder Multi-Head Self-Attention Transformer · 512 | 权重归档 | 源头根节点 | 未收录 | **P2** | `tensor2tensor/transformer_base`, `tensor2tensor/transformer_big` |
| `2018-06-11` | **GPT-1** (`gpt-1`) | OpenAI | 开源（MIT） | 117M Dense · Decoder-Only Causal Transformer (12-layer) · 512 | 权重归档 | 专化 `transformer-2017` | 未收录 | **P2** | `openai-community/openai-gpt` |
| `2018-10-31` | **BERT (Base / Large)** (`bert`) | Google DeepMind | 开源（Apache-2.0） | 110M (Base) / 340M (Large) · Bidirectional Encoder-Only Transformer (Masked LM) · 512 | 权重归档 | 专化 `transformer-2017`；同代 `gpt-1` | 未收录 | **P2** | `google-bert/bert-base-uncased`, `google-bert/bert-large-uncased` |
| `2019-02-14` | **GPT-2 (1.5B XL)** (`gpt-2`) | OpenAI | 开源（Modified MIT） | 1.5B Dense (XL; also 124M / 355M / 774M) · Decoder-Only Causal Transformer (48-layer Pre-LN) · 1K | 权重归档 | 继承 `gpt-1` | 未收录 | **P2** | `openai-community/gpt2-xl`, `openai-community/gpt2` |
| `2019-10-23` | **T5 (Text-to-Text Transfer Transformer)** (`t5`) | Google DeepMind | 开源（Apache-2.0） | 60M to 11B Dense (Small / Base / Large / 3B / 11B) · Encoder-Decoder Transformer (Unified Text-to-Text) · 512 | 权重归档 | 继承 `transformer-2017`；同代 `bert` | 未收录 | **P2** | `google-t5/t5-11b`, `google-t5/t5-base` |

### 4.1 序章 · 黎明微光（`dawn-sparks` · 2020.06 — 2022.11｜共 14 座：开源 7 / 闭源 7，已立碑 1）

| 发布日 | 模型 / `slug` | 厂商 | 权重与协议 | 规模 / 架构 / 窗口 | 状态与停服日 | 血缘父节点 | 馆藏状态 | 优先级 | 快照 / HF ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `2020-06-11` | **GPT-3 (davinci 175B)** (`gpt-3-davinci`) | OpenAI | 闭源（Proprietary） | 175B Dense · Decoder-Only Alternating Dense/Locally-Banded Sparse Transformer (96-layer) · 2K | 已退役（`2024-01-04`） | 继承 `gpt-2` | 未收录 | **P3** | `davinci`, `davinci-002` |
| `2021-03-21` | **GPT-Neo (125M / 1.3B / 2.7B)** (`gpt-neo-2-7b`) | EleutherAI | 开源（MIT） | 2.65B Dense (Suite: 125M / 1.3B / 2.7B) · Dense Transformer (Decoder-Only, Alternating Local & Global Attention) · 2K | 权重归档 | 继承 `gpt-2`；同代 `gpt-3-davinci` | 未收录 | **P2** | `EleutherAI/gpt-neo-2.7B`, `EleutherAI/gpt-neo-1.3B` |
| `2021-06-09` | **GPT-J-6B** (`gpt-j-6b`) | EleutherAI | 开源（Apache-2.0） | 6.05B Dense · Dense Transformer (Parallel Attention+FFN, RoPE, Mesh-Transformer-JAX) · 2K | 权重归档 | 继承 `gpt-neo-2-7b` | 未收录 | **P2** | `EleutherAI/gpt-j-6B` |
| `2021-08-10` | **OpenAI Codex (code-davinci-002)** (`openai-codex`) | OpenAI | 闭源（Proprietary） | 12B (Initial Beta) / ~175B (code-davinci-002) · Decoder-Only Code-Specialized GPT-3 Transformer · 8K | 已退役（`2023-03-23`） | 专化 `gpt-3-davinci` | 未收录 | **P3** | `code-davinci-001`, `code-davinci-002` |
| `2022-01-20` | **LaMDA (137B)** (`lamda`) | Google DeepMind | 闭源（Proprietary） | 137B Dense · Decoder-Only Dialog-Specialized Transformer (64-layer) · 2K | 已退役（`2023-05-10`） | 专化 `transformer-2017` | 未收录 | **P3** | `lamda-137b-internal` |
| `2022-01-27` | **InstructGPT (text-davinci-001 / 002)** (`instructgpt`) | OpenAI | 闭源（Proprietary） | 1.3B / 6B / 175B Dense · Decoder-Only Transformer + SFT & PPO RLHF · 2K / 4K | 已退役（`2024-01-04`） | 专化 `gpt-3-davinci` | 未收录 | **P3** | `text-davinci-001`, `text-davinci-002` |
| `2022-02-09` | **GPT-NeoX-20B** (`gpt-neox-20b`) | EleutherAI | 开源（Apache-2.0） | 20.55B Dense · Dense Transformer (Parallel Attention+FFN, RoPE, DeepSpeed/Megatron) · 2K | 权重归档 | 继承 `gpt-j-6b` | 未收录 | **P2** | `EleutherAI/gpt-neox-20b` |
| `2022-03-29` | **Chinchilla (70B)** (`chinchilla`) | Google DeepMind | 闭源（Proprietary (Research Only)） | 70B Dense (1.4T Tokens) · Compute-Optimal Decoder-Only Transformer · 2K | 已退役（`2023-12-06`） | 继承 `transformer-2017` | 未收录 | **P3** | `deepmind/chinchilla-70b-internal` |
| `2022-04-04` | **PaLM (540B)** (`palm`) | Google DeepMind | 闭源（Proprietary） | 540B Dense (also 8B / 62B) · Pathways Dense Decoder-Only Transformer (SwiGLU, RoPE, Parallel Attention) · 2K | 已退役（`2024-08-15`） | 继承 `transformer-2017`；同代 `chinchilla` | 未收录 | **P3** | `google/palm-540b` |
| `2022-05-03` | **OPT-175B** (`opt-175b`) | Meta AI | 开源（OPT-175B Non-Commercial Research License） | 175B Dense (Suite: 125M to 175B) · Dense Transformer (Decoder-Only, Learned Positional Embeddings, ReLU) · 2K | 权重归档 | 继承 `transformer-2017`；同代 `gpt-3-davinci` | 未收录 | **P2** | `facebook/opt-175b`, `facebook/opt-66b` |
| `2022-07-12` | **BLOOM-176B** (`bloom-176b`) | BigScience Workshop | 开源（BigScience RAIL-M v1.0） | 176.2B Dense (Suite: 560M to 176B) · Dense Transformer (Decoder-Only, ALiBi Positional Embeddings, GeLU) · 2K | 权重归档 | 继承 `transformer-2017`；同代 `opt-175b` | 未收录 | **P2** | `bigscience/bloom`, `bigscience/bloomz` |
| `2022-08-04` | **GLM-130B** (`glm-130b`) | Tsinghua KEG & Zhipu AI | 开源（GLM-130B Model License） | 130B Dense (400B Bilingual Tokens) · General Language Model (Autoregressive Blank Infilling + Bidirectional Attention + INT4) · 2K | 权重归档 | 专化 `transformer-2017` | 未收录 | **P2** | `THUDM/glm-130b` |
| `2022-10-20` | **Flan-T5 (Small to XXL 11B)** (`flan-t5-xxl`) | Google Research | 开源（Apache-2.0） | 11B Dense XXL (Suite: 60M / 250M / 780M / 3B / 11B) · Encoder-Decoder Transformer (Instruction-Tuned on 1,836 Tasks + CoT) · 512 / 2K | 权重归档 | 专化 `t5` | 未收录 | **P2** | `google/flan-t5-xxl`, `google/flan-t5-xl` |
| `2022-11-28` | **text-davinci-003** (`text-davinci-003`) | OpenAI | 闭源（Proprietary） | 175B (GPT-3.5 Instruct) · Decoder-Only GPT-3.5 Transformer + PPO RLHF · 4K | 已退役（`2024-01-04`） | 继承 `instructgpt`；专化 `openai-codex` | ★ 2/13 | **P3** | `text-davinci-003` |

### 4.2 第一章 · 寒武纪大爆发与百模夜空（`cambrian-fireworks` · 2023.02 — 2023.12｜共 55 座：开源 32 / 闭源 23，已立碑 10）

| 发布日 | 模型 / `slug` | 厂商 | 权重与协议 | 规模 / 架构 / 窗口 | 状态与停服日 | 血缘父节点 | 馆藏状态 | 优先级 | 快照 / HF ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `2023-01-31` | **Pythia Scaling Suite (70M–12B)** (`pythia-12b`) | EleutherAI | 开源（Apache-2.0） | 11.8B Dense (8-Model Suite: 70M to 12B, Standard & Deduped) · Dense Transformer (GPT-NeoX Architecture, 154 Training Checkpoints Each) · 2K | 权重归档 | 继承 `gpt-neox-20b` | 未收录 | **P2** | `EleutherAI/pythia-12b`, `EleutherAI/pythia-12b-deduped` |
| `2023-02-07` | **Bing Sydney** (`bing-sydney`) | Microsoft / OpenAI | 闭源（Proprietary） | Undisclosed (Early GPT-4 Prometheus) · Early GPT-4 Prototype + Microsoft Prometheus Live Search Orchestrator · 8K | 已退役（`2023-02-17`） | 专化 `gpt-4-0314` | ★ 1/13 | **P3** | `bing-chat-sydney-2023-02` |
| `2023-02-24` | **LLaMA 1 (7B / 13B / 33B / 65B)** (`llama-1-7b`) | Meta AI | 开源（LLaMA 1 Non-Commercial Research License） | 7B / 13B / 33B / 65B Dense (1T–1.4T Tokens) · Dense Transformer (Pre-Norm RMSNorm, SwiGLU, RoPE) · 2K | 权重归档 | 继承 `opt-175b` | 未收录 | **P2** | `meta-llama/llama-7b`, `meta-llama/llama-13b` |
| `2023-03-01` | **Cohere Command** (`cohere-command`) | Cohere | 闭源（Proprietary） | 52B Dense (Command) / 6B (Command-Light) · Enterprise Instruction-Tuned Decoder-Only Transformer · 4K | 已退役（`2025-09-15`） | 继承 `transformer-2017` | 未收录 | **P3** | `command`, `command-light` |
| `2023-03-01` | **GPT-3.5-Turbo-0301** (`gpt-3-5-turbo-0301`) | OpenAI | 闭源（Proprietary） | Undisclosed (Chat-Tuned GPT-3.5) · Chat-Tuned Decoder-Only GPT-3.5 Transformer (ChatML) · 4K | 已退役（`2024-09-13`） | 继承 `text-davinci-003` | ★ 5/13 | **P3** | `gpt-3.5-turbo-0301`, `gpt-3.5-turbo` |
| `2023-03-13` | **Alpaca-7B** (`alpaca-7b`) | Stanford CRFM | 开源（CC-BY-NC-4.0 (Dataset) / LLaMA-1 Research Terms） | 7B Dense · Dense Transformer (LLaMA-1 7B Full SFT on 52K Self-Instruct) · 2K | 已退役（`2023-03-21`） | 分叉 `llama-1-7b`；蒸馏 `text-davinci-003` | ★ 3/13 | **P2** | `tatsu-lab/alpaca-7b-wdiff` |
| `2023-03-14` | **ChatGLM-6B** (`chatglm-6b`) | Tsinghua KEG & Zhipu AI | 开源（ChatGLM-6B Model License (Academic Free / Commercial Registration)） | 6.2B Dense (GLM Architecture) · GLM Autoregressive Blank Infilling (INT4 Quantizable) · 2K | 已退役（`2024-03-01`） | 蒸馏 `glm-130b`；同代 `vicuna-13b` | ★ 1/13 | **P2** | `THUDM/chatglm-6b` |
| `2023-03-14` | **Claude 1 (1.0 / 1.3)** (`claude-1`) | Anthropic | 闭源（Proprietary） | Undisclosed · Constitutional AI (RLAIF) Decoder-Only Transformer · 9K / 100K (v1.3-100k) | 已退役（`2024-11-06`） | 继承 `transformer-2017`；同代 `gpt-4-0314` | 未收录 | **P3** | `claude-1.0`, `claude-1.2` |
| `2023-03-14` | **GPT-4-0314** (`gpt-4-0314`) | OpenAI | 闭源（Proprietary） | Undisclosed (Frontier Sparse MoE) · Sparse Mixture-of-Experts Transformer (Undisclosed) · 8K | 已退役（`2024-06-13`） | 继承 `text-davinci-003` | ★ 5/13 | **P3** | `gpt-4-0314`, `gpt-4` |
| `2023-03-14` | **GPT-4-32k** (`gpt-4-32k`) | OpenAI | 闭源（Proprietary） | Undisclosed (GPT-4 Frontier) · Sparse MoE Transformer (Extended Context Variant) · 32K | 已退役（`2025-06-06`） | 专化 `gpt-4-0314` | 未收录 | **P3** | `gpt-4-32k`, `gpt-4-32k-0314` |
| `2023-03-30` | **Vicuna-13B** (`vicuna-13b`) | LMSYS Org | 开源（Non-Commercial (LLaMA-1 Delta) / Llama 2 Community License (v1.5)） | 13B Dense (v1.1 / v1.3 / v1.5) · Dense Transformer (LLaMA-1 13B Fine-Tuned on 70K ShareGPT Logs) · 2K | 已退役（`2023-11-01`） | 分叉 `llama-1-7b`；蒸馏 `gpt-3-5-turbo-0301`；同代 `alpaca-7b` | ★ 4/13 | **P2** | `lmsys/vicuna-13b-v1.3`, `lmsys/vicuna-13b-v1.5` |
| `2023-04-12` | **Dolly 2.0 (12B)** (`dolly-2-0-12b`) | Databricks | 开源（MIT (Model) / CC-BY-SA-3.0 (databricks-dolly-15k)） | 12B Dense · Dense Transformer (Pythia-12B Fine-Tuned on 15K Human Employee-Written Instructions) · 2K | 权重归档 | 分叉 `pythia-12b`；同代 `alpaca-7b` | 未收录 | **P2** | `databricks/dolly-v2-12b`, `databricks/dolly-v2-7b` |
| `2023-04-25` | **WizardLM-13B** (`wizardlm-13b`) | WizardLM | 开源（Non-Commercial (LLaMA-1 Terms) / Apache-2.0 (WizardLM-2 Mirror)） | 13B Dense · Dense Transformer (LLaMA-1 13B Evol-Instruct Synthetic Complexity Scaling) · 2K | 已退役（`2024-04-15`） | 分叉 `llama-1-7b`；蒸馏 `alpaca-7b` | ★ 1/13 | **P2** | `WizardLMTeam/WizardLM-13B-V1.2`, `TheBloke/WizardLM-13B-V1.2-GGUF` |
| `2023-05-04` | **StarCoder (15.5B)** (`starcoder-15b`) | BigCode (Hugging Face & ServiceNow) | 开源（BigCode OpenRAIL-M v1） | 15.5B Dense · Dense Transformer (15.5B, Multi-Query Attention, FIM, 8K Context, Trained on 1T The Stack) · 8K | 权重归档 | 继承 `transformer-2017` | 未收录 | **P2** | `bigcode/starcoder`, `bigcode/starcoderbase` |
| `2023-05-10` | **PaLM 2 (Bison / Unicorn)** (`palm-2`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (~340B Unicorn; 4-tier family) · Compute-Optimal Multi-Objective Transformer (Gecko/Otter/Bison/Unicorn) · 8K | 已退役（`2025-04-21`） | 继承 `palm`；专化 `chinchilla` | 未收录 | **P3** | `text-bison-001`, `text-bison@002` |
| `2023-05-22` | **RWKV-4 (169M – 14B)** (`rwkv-4-14b`) | RWKV / BlinkDL (Linux Foundation AI) | 开源（Apache-2.0） | 14B RNN (Suite: 169M / 430M / 1.5B / 3B / 7B / 14B) · Linear-Complexity RNN (Receptance Weighted Key Value, O(1) Inference Memory, Parallelizable Training) · Unlimited (Constant State) | 权重归档 | 继承 `transformer-2017` | 未收录 | **P2** | `BlinkDL/rwkv-4-pile-14b`, `BlinkDL/rwkv-4-world` |
| `2023-05-23` | **Guanaco-65B (QLoRA)** (`guanaco-65b`) | University of Washington (Tim Dettmers) | 开源（MIT (Code & Adapters) / LLaMA-1 Research Terms） | 65B Dense (Suite: 7B / 13B / 33B / 65B) · Dense Transformer + 4-bit NormalFloat (NF4) QLoRA Adapter on LLaMA-65B · 2K | 权重归档 | 分叉 `llama-1-7b`；同代 `vicuna-13b` | 未收录 | **P2** | `timdettmers/guanaco-65b`, `timdettmers/guanaco-33b-merged` |
| `2023-05-25` | **Falcon-40B (7B / 40B)** (`falcon-40b`) | Technology Innovation Institute (TII) | 开源（Apache-2.0） | 40B Dense (Suite: 7B / 40B) · Dense Transformer (Multi-Query Attention MQA, FlashAttention, Trained on 1T RefinedWeb) · 2K | 权重归档 | 继承 `transformer-2017`；同代 `llama-1-7b` | 未收录 | **P2** | `tiiuae/falcon-40b`, `tiiuae/falcon-40b-instruct` |
| `2023-06-01` | **Baichuan-7B / 13B** (`baichuan-13b`) | Baichuan AI | 开源（Baichuan Community License (Free Commercial Registration)） | 7B / 13B Dense (1.2T–1.4T Tokens) · Dense Transformer (RoPE on 7B / ALiBi on 13B) · 4K | 权重归档 | 同代 `chatglm-6b` | 未收录 | **P2** | `baichuan-inc/Baichuan-13B-Chat`, `baichuan-inc/Baichuan-7B` |
| `2023-06-01` | **ERNIE 3.5** (`ernie-3-5`) | Baidu | 闭源（Proprietary） | Undisclosed · Knowledge-Enhanced Commercial Transformer (PaddlePaddle) · 8K | 已退役（`2025-12-01`） | 同代 `chatglm-6b` | 未收录 | **P3** | `ernie-3.5-8k` |
| `2023-06-13` | **GPT-3.5-Turbo-0613 (4K / 16K)** (`gpt-3-5-turbo-0613`) | OpenAI | 闭源（Proprietary） | Undisclosed · Chat-Tuned GPT-3.5 Transformer + Function Calling · 4K / 16K | 已退役（`2024-09-13`） | 继承 `gpt-3-5-turbo-0301` | 未收录 | **P3** | `gpt-3.5-turbo-0613`, `gpt-3.5-turbo-16k-0613` |
| `2023-06-13` | **GPT-4-0613** (`gpt-4-0613`) | OpenAI | 闭源（Proprietary） | Undisclosed (GPT-4 Frontier) · Sparse MoE Transformer + Function Calling · 8K | 已退役（`2026-10-23`） | 继承 `gpt-4-0314` | 未收录 | **P3** | `gpt-4-0613`, `gpt-4` |
| `2023-06-21` | **Phi-1 (1.3B)** (`phi-1`) | Microsoft Research | 开源（MIT） | 1.3B Dense · Dense Transformer (1.3B Python Code Specialist Trained on 7B Synthetic Textbook Tokens) · 2K | 权重归档 | 继承 `transformer-2017` | 未收录 | **P2** | `microsoft/phi-1` |
| `2023-06-22` | **Inflection-1** (`inflection-1`) | Inflection AI | 闭源（Proprietary） | Undisclosed (H100 Mega-Cluster) · EQ-Tuned Conversational Decoder-Only Transformer · 8K | 已退役（`2024-03-07`） | 继承 `transformer-2017` | 未收录 | **P3** | `inflection-1-pi` |
| `2023-06-25` | **ChatGLM2-6B** (`chatglm2-6b`) | Tsinghua KEG & Zhipu AI | 开源（ChatGLM2-6B License (Free Commercial Registration)） | 6.2B Dense (1.4T Tokens) · GLM + Multi-Query Attention (MQA) + FlashAttention · 32K | 权重归档 | 继承 `chatglm-6b` | 未收录 | **P2** | `THUDM/chatglm2-6b`, `THUDM/chatglm2-6b-32k` |
| `2023-07-01` | **InternLM (7B / 20B)** (`internlm-20b`) | Shanghai AI Laboratory | 开源（Apache-2.0 (Code) / InternLM Free Commercial License (Weights)） | 7B / 20B Dense (2.3T Tokens) · Dense Decoder-Only Transformer + Full-Stack Open Toolchain (OpenCompass / LMDeploy / XTuner) · 8K | 权重归档 | 同代 `chatglm-6b` | 未收录 | **P2** | `internlm/internlm-20b`, `internlm/internlm-chat-20b` |
| `2023-07-11` | **Claude 2.0** (`claude-2`) | Anthropic | 闭源（Proprietary） | Undisclosed · Constitutional AI Decoder-Only Transformer · 100K | 已退役（`2025-07-21`） | 继承 `claude-1` | 未收录 | **P3** | `claude-2.0` |
| `2023-07-18` | **Llama 2 (7B / 13B / 70B)** (`llama-2-70b`) | Meta AI | 开源（Llama 2 Community License (700M MAU Cap)） | 70B Dense (Suite: 7B / 13B / 70B) · Dense Transformer (GQA on 70B, RoPE, SwiGLU, 2T Tokens + RLHF Chat) · 4K | 权重归档 | 继承 `llama-1-7b` | 未收录 | **P2** | `meta-llama/Llama-2-70b-chat-hf`, `meta-llama/Llama-2-13b-chat-hf` |
| `2023-08-03` | **Qwen 1.0 (7B / 14B / 72B)** (`qwen-1-0-72b`) | Alibaba Qwen | 开源（Tongyi Qianwen License） | 1.8B / 7B / 14B / 72B Dense (up to 3T Tokens) · Dense Decoder-Only Transformer (RoPE + SwiGLU) · 8K / 32K | 权重归档 | 同代 `chatglm-6b` | 未收录 | **P2** | `Qwen/Qwen-7B-Chat`, `Qwen/Qwen-14B-Chat` |
| `2023-08-09` | **Claude Instant 1.2** (`claude-instant-1-2`) | Anthropic | 闭源（Proprietary） | Undisclosed (Small Fast Tier) · Lightweight Fast Constitutional AI Transformer · 100K | 已退役（`2024-11-06`） | 蒸馏 `claude-1` | 未收录 | **P3** | `claude-instant-1.2`, `claude-instant-1.1` |
| `2023-08-24` | **Code Llama (7B / 13B / 34B / 70B)** (`code-llama-34b`) | Meta AI | 开源（Llama 2 Community License） | 34B Dense (Suite: 7B / 13B / 34B; 70B added 2024-01-29) · Dense Transformer (Llama 2 Continued Code Pretraining, FIM, Extended RoPE) · 100K (16K Trained) | 权重归档 | 专化 `llama-2-70b` | 未收录 | **P2** | `codellama/CodeLlama-34b-Instruct-hf`, `codellama/CodeLlama-70b-Instruct-hf` |
| `2023-09-06` | **Baichuan 2 (7B / 13B)** (`baichuan-2-13b`) | Baichuan AI | 开源（Baichuan 2 Community License） | 7B / 13B Dense · Dense Transformer with NormHead (2.6T Tokens Pretrained) · 4K | 权重归档 | 继承 `baichuan-13b` | 未收录 | **P2** | `baichuan-inc/Baichuan2-13B-Chat`, `baichuan-inc/Baichuan2-7B-Chat` |
| `2023-09-06` | **Falcon-180B** (`falcon-180b`) | Technology Innovation Institute (TII) | 开源（TII Falcon-180B License (Royalty-Free, No Hosting Resale)） | 180B Dense · Dense Transformer (Multi-Query Attention, Parallel Attention+MLP, 3.5T RefinedWeb Tokens) · 2K | 权重归档 | 继承 `falcon-40b` | 未收录 | **P2** | `tiiuae/falcon-180B`, `tiiuae/falcon-180B-chat` |
| `2023-09-11` | **Phi-1.5 (1.3B)** (`phi-1-5`) | Microsoft Research | 开源（MIT (Re-licensed from Research-Only)） | 1.3B Dense · Dense Transformer (1.3B Trained Exclusively on 30B Synthetic Textbook & NLP Data) · 2K | 权重归档 | 继承 `phi-1` | 未收录 | **P2** | `microsoft/phi-1_5` |
| `2023-09-27` | **Mistral 7B (v0.1 / v0.3)** (`mistral-7b-v0-1`) | Mistral AI | 开源（Apache-2.0） | 7.3B Dense · Dense Transformer (GQA + Sliding Window Attention SWA 4K, 8K Native; v0.3 Extended Vocab 32K) · 8K (32K on v0.2/v0.3) | 权重归档 | 继承 `transformer-2017`；同代 `llama-2-70b` | 未收录 | **P2** | `mistralai/Mistral-7B-v0.1`, `mistralai/Mistral-7B-Instruct-v0.1` |
| `2023-09-28` | **Amazon Titan Text (Lite / Express / Premier)** (`amazon-titan-text`) | Amazon Web Services | 闭源（Proprietary (AWS Bedrock)） | Undisclosed (G1 Lite / Express / Premier) · First-Gen AWS Enterprise Decoder-Only Transformer · 8K / 32K (Premier) | 已退役（`2025-08-15`） | 继承 `transformer-2017` | 未收录 | **P3** | `amazon.titan-text-lite-v1`, `amazon.titan-text-express-v1` |
| `2023-09-28` | **GPT-3.5-Turbo-Instruct** (`gpt-3-5-turbo-instruct`) | OpenAI | 闭源（Proprietary） | Undisclosed · Base-Completion Instruction-Tuned GPT-3.5 Transformer · 4K | 已退役（`2026-09-28`） | 继承 `text-davinci-003` | 未收录 | **P3** | `gpt-3.5-turbo-instruct`, `gpt-3.5-turbo-instruct-0914` |
| `2023-10-02` | **Dolphin Mistral (2.0 – 2.8)** (`dolphin-mistral-7b`) | Cognitive Computations (Eric Hartford) | 开源（Apache-2.0） | 7.3B Dense (Later extended to Mixtral 8x7B & Mistral Small 24B) · Dense Transformer (Mistral 7B Uncensored Curated Instruction Fine-Tune) · 32K (v2.8) | 权重归档 | 分叉 `mistral-7b-v0-1` | 未收录 | **P2** | `dphn/dolphin-2.8-mistral-7b-v02`, `ehartford/dolphin-2.0-mistral-7b` |
| `2023-10-17` | **ERNIE 4.0 (& 4.0 Turbo)** (`ernie-4-0`) | Baidu | 闭源（Proprietary） | Undisclosed · Proprietary Flagship Commercial Transformer · 8K / 128K (Turbo) | 已退役（`2026-01-01`） | 继承 `ernie-3-5` | 未收录 | **P3** | `ernie-4.0-8k`, `ernie-4.0-turbo-8k` |
| `2023-10-26` | **Zephyr-7B-beta** (`zephyr-7b-beta`) | Hugging Face H4 | 开源（MIT） | 7.24B Dense · Dense Transformer (Mistral-7B-v0.1 + UltraChat SFT + Distilled DPO on UltraFeedback) · 8K | 权重归档 | 分叉 `mistral-7b-v0-1` | 未收录 | **P2** | `HuggingFaceH4/zephyr-7b-beta`, `HuggingFaceH4/zephyr-7b-alpha` |
| `2023-10-27` | **ChatGLM3-6B** (`chatglm3-6b`) | Tsinghua KEG & Zhipu AI | 开源（ChatGLM3-6B License） | 6.2B Dense · GLM + Native Function Calling & Code Interpreter Prompt Format · 8K / 32K / 128K | 权重归档 | 继承 `chatglm2-6b` | 未收录 | **P2** | `THUDM/chatglm3-6b`, `THUDM/chatglm3-6b-128k` |
| `2023-11-01` | **Yi-6B (& 200K)** (`yi-6b`) | 01.AI | 开源（Apache-2.0 (re-licensed from Yi Model License)） | 6B Dense · Dense GQA Transformer (3.1T Bilingual Tokens) · 4K / 200K | 权重归档 | 同代 `yi-34b-chat` | 未收录 | **P2** | `01-ai/Yi-6B`, `01-ai/Yi-6B-Chat` |
| `2023-11-02` | **DeepSeek-Coder (v1)** (`deepseek-coder-v1`) | DeepSeek | 开源（DeepSeek Model License） | 1.3B / 6.7B / 33B Dense (2T Tokens, 87% Code) · Dense Decoder-Only Transformer (16K repo-level FIM) · 16K | 权重归档 | 专化 `transformer-2017` | 未收录 | **P2** | `deepseek-ai/deepseek-coder-33b-instruct`, `deepseek-ai/deepseek-coder-6.7b-instruct` |
| `2023-11-02` | **OpenHermes 2.5 Mistral 7B** (`openhermes-2-5-mistral-7b`) | Teknium / Nous Research | 开源（Apache-2.0） | 7.24B Dense · Dense Transformer (Mistral-7B-v0.1 Fine-Tuned on 1M GPT-4 Synthetic Instructions + Code) · 8K | 权重归档 | 分叉 `mistral-7b-v0-1`；蒸馏 `gpt-4-0314` | 未收录 | **P2** | `teknium/OpenHermes-2.5-Mistral-7B` |
| `2023-11-06` | **GPT-3.5-Turbo-1106** (`gpt-3-5-turbo-1106`) | OpenAI | 闭源（Proprietary） | Undisclosed · Chat-Tuned GPT-3.5 Transformer (JSON Mode & Parallel Tools) · 16K | 已退役（`2026-09-28`） | 继承 `gpt-3-5-turbo-0613` | 未收录 | **P3** | `gpt-3.5-turbo-1106` |
| `2023-11-06` | **GPT-4 Turbo Preview (1106)** (`gpt-4-1106-preview`) | OpenAI | 闭源（Proprietary） | Undisclosed · Optimized 128K Sparse MoE Transformer · 128K | 已退役（`2026-10-23`） | 继承 `gpt-4-0613` | 未收录 | **P3** | `gpt-4-1106-preview` |
| `2023-11-06` | **GPT-4V (gpt-4-vision-preview)** (`gpt-4-vision-preview`) | OpenAI | 闭源（Proprietary） | Undisclosed · Vision-Language Multimodal GPT-4 Transformer · 128K | 已退役（`2024-12-06`） | 专化 `gpt-4-0613` | 未收录 | **P3** | `gpt-4-vision-preview`, `gpt-4-1106-vision-preview` |
| `2023-11-21` | **Claude 2.1** (`claude-2-1`) | Anthropic | 闭源（Proprietary） | Undisclosed · Constitutional AI Long-Context Transformer · 200K | 已退役（`2025-07-21`） | 继承 `claude-2` | ★ 3/13 | **P3** | `claude-2.1` |
| `2023-11-23` | **Yi-34B-Chat** (`yi-34b-chat`) | 01.AI | 开源（Apache-2.0 (re-licensed from Yi Model License)） | 34B Dense · Dense GQA Transformer (3.1T Bilingual Pretrained) · 4K / 200K | 已退役（`2024-11-30`） | 同代 `chatglm-6b`；同代 `mixtral-8x7b` | ★ 2/13 | **P2** | `01-ai/Yi-34B-Chat`, `01-ai/Yi-34B-200K` |
| `2023-11-29` | **DeepSeek LLM (7B / 67B)** (`deepseek-llm-67b`) | DeepSeek | 开源（DeepSeek Model License） | 7B / 67B Dense (2T Bilingual Tokens) · Dense Decoder-Only Transformer (GQA on 67B) · 4K | 权重归档 | 同代 `deepseek-coder-v1` | 未收录 | **P2** | `deepseek-ai/deepseek-llm-67b-chat`, `deepseek-ai/deepseek-llm-7b-chat` |
| `2023-12-06` | **Gemini 1.0 Nano** (`gemini-1-0-nano`) | Google DeepMind | 闭源（Proprietary (On-Device Android AICore)） | 1.8B (Nano-1) / 3.25B (Nano-2) · 4-Bit Quantized On-Device Distilled Transformer (Nano-1 / Nano-2) · 4K | 已退役（`2025-05-01`） | 蒸馏 `gemini-1-0-pro` | 未收录 | **P3** | `android-aicore/gemini-nano-1`, `android-aicore/gemini-nano-2` |
| `2023-12-06` | **Gemini 1.0 Pro** (`gemini-1-0-pro`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Mid-Tier) · Native Multimodal Decoder-Only Transformer · 32K | 已退役（`2025-02-18`） | 继承 `palm-2` | 未收录 | **P3** | `models/gemini-1.0-pro`, `models/gemini-1.0-pro-001` |
| `2023-12-06` | **Gemini 1.0 Ultra** (`gemini-1-0-ultra`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Ultra Flagship) · Large Native Multimodal Frontier Transformer · 32K | 已退役（`2025-02-18`） | 继承 `palm-2`；同代 `gemini-1-0-pro` | 未收录 | **P3** | `models/gemini-1.0-ultra`, `gemini-1.0-ultra-001` |
| `2023-12-11` | **Mixtral 8x7B** (`mixtral-8x7b`) | Mistral AI | 开源（Apache-2.0） | 46.7B Total / 12.9B Active (Sparse MoE) · Sparse Mixture-of-Experts Transformer (8x7B Experts, Top-2 Routing) · 32K | 已退役（`2025-03-31`） | 继承 `mistral-7b-v0-1`；同代 `gpt-3-5-turbo-0301` | ★ 5/13 | **P2** | `mistralai/Mixtral-8x7B-Instruct-v0.1`, `mistralai/Mixtral-8x7B-v0.1` |
| `2023-12-12` | **Phi-2 (2.7B)** (`phi-2`) | Microsoft Research | 开源（MIT (Re-licensed Jan 2024)） | 2.7B Dense · Dense Transformer (2.7B Trained on 1.4T Curated Synthetic + Filtered Web Tokens) · 2K | 权重归档 | 继承 `phi-1-5` | 未收录 | **P2** | `microsoft/phi-2` |

### 4.3 第二章 · 长文本与价格破冰之夏（`context-price-wars` · 2024.01 — 2024.08｜共 65 座：开源 39 / 闭源 26，已立碑 7）

| 发布日 | 模型 / `slug` | 厂商 | 权重与协议 | 规模 / 架构 / 窗口 | 状态与停服日 | 血缘父节点 | 馆藏状态 | 优先级 | 快照 / HF ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `2023-10-09` | **Kimi (moonshot-v1)** (`kimi-moonshot-v1`) | Moonshot AI | 闭源（Proprietary） | Undisclosed (Long-Context Transformer) · Long-Context Transformer (8K / 32K / 128K API; 2M Hanzi Product Milestone in Mar 2024) · 128K (200K -> 2M Hanzi) | 已退役（`2025-06-01`） | 同代 `claude-2-1`；同代 `gemini-1-5-pro-001` | ★ 4/13 | **P3** | `moonshot-v1-8k`, `moonshot-v1-32k` |
| `2024-01-11` | **DeepSeekMoE 16B** (`deepseek-moe-16b`) | DeepSeek | 开源（DeepSeek Model License） | 16.4B Total / 2.8B Active (MoE) · Fine-Grained Sparse MoE + Shared Experts · 4K | 权重归档 | 继承 `deepseek-llm-67b` | 未收录 | **P2** | `deepseek-ai/deepseek-moe-16b-chat`, `deepseek-ai/deepseek-moe-16b-base` |
| `2024-01-12` | **Nous Hermes 2 Mixtral 8x7B DPO** (`nous-hermes-2-mixtral`) | Nous Research | 开源（Apache-2.0） | 46.7B Total / 12.9B Active (MoE) · Sparse MoE Transformer (Mixtral-8x7B Base + OpenHermes 2.5 SFT + DPO) · 32K | 权重归档 | 分叉 `mixtral-8x7b`；继承 `openhermes-2-5-mistral-7b` | 未收录 | **P2** | `NousResearch/Nous-Hermes-2-Mixtral-8x7B-DPO`, `NousResearch/Nous-Hermes-2-Mistral-7B-DPO` |
| `2024-01-16` | **GLM-4** (`glm-4`) | Zhipu AI (Z.ai) | 闭源（Proprietary） | Undisclosed (Flagship Commercial) · Proprietary Large Foundation Transformer (All-Tools Agentic) · 128K | 已退役（`2025-12-01`） | 继承 `glm-130b`；继承 `chatglm3-6b` | 未收录 | **P3** | `glm-4`, `glm-4-0520` |
| `2024-01-17` | **InternLM2 (1.8B / 7B / 20B)** (`internlm2-20b`) | Shanghai AI Laboratory | 开源（InternLM2 Open License (Free Commercial Registration)） | 1.8B / 7B / 20B Dense · Dense GQA Transformer + COOL RLHF (200K Long Context) · 200K | 权重归档 | 继承 `internlm-20b` | 未收录 | **P2** | `internlm/internlm2-chat-20b`, `internlm/internlm2-chat-7b` |
| `2024-01-25` | **GPT-3.5-Turbo-0125** (`gpt-3-5-turbo-0125`) | OpenAI | 闭源（Proprietary） | Undisclosed · Chat-Tuned GPT-3.5 Transformer · 16K | 已退役（`2026-10-23`） | 继承 `gpt-3-5-turbo-1106` | 未收录 | **P3** | `gpt-3.5-turbo-0125`, `gpt-3.5-turbo` |
| `2024-01-25` | **GPT-4 Turbo Preview (0125)** (`gpt-4-0125-preview`) | OpenAI | 闭源（Proprietary） | Undisclosed · Optimized 128K Sparse MoE Transformer · 128K | 已退役（`2026-03-26`） | 继承 `gpt-4-1106-preview` | 未收录 | **P3** | `gpt-4-0125-preview`, `gpt-4-turbo-preview` |
| `2024-02-01` | **OLMo 1 (1B / 7B)** (`olmo-7b`) | Allen Institute for AI (Ai2) | 开源（Apache-2.0） | 7B Dense (Suite: 1B / 7B, v1.7 refresh Apr 2024) · Dense Transformer (Fully Open Weights + 3T Dolma Corpus + Training Code + Intermediate Checkpoints) · 2K (4K on v1.7) | 权重归档 | 继承 `pythia-12b` | 未收录 | **P2** | `allenai/OLMo-7B`, `allenai/OLMo-7B-Instruct` |
| `2024-02-04` | **Qwen 1.5 (0.5B–110B)** (`qwen-1-5-72b`) | Alibaba Qwen | 开源（Tongyi Qianwen License） | 0.5B / 1.8B / 4B / 7B / 14B / 32B / 72B / 110B Dense & MoE-A2.7B · Dense Transformer + First Qwen MoE (A2.7B) with Native Transformers Support · 32K | 权重归档 | 继承 `qwen-1-0-72b` | 未收录 | **P2** | `Qwen/Qwen1.5-72B-Chat`, `Qwen/Qwen1.5-110B-Chat` |
| `2024-02-15` | **Gemini 1.5 Pro (001)** (`gemini-1-5-pro-001`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Sparse MoE Multimodal) · Sparse Mixture-of-Experts Native Multimodal Long-Context Transformer · 1M / 2M | 已退役（`2025-05-24`） | 继承 `gemini-1-0-ultra` | ★ 1/13 | **P3** | `models/gemini-1.5-pro-001`, `models/gemini-1.5-pro-002` |
| `2024-02-21` | **Gemma 1 (2B / 7B)** (`gemma-1-7b`) | Google DeepMind | 开源（Gemma Terms of Use） | 7B Dense (Suite: 2B / 7B, v1.1 refresh Apr 2024) · Dense Transformer (256K SentencePiece Vocab, RoPE, GeGLU, MQA on 2B / MHA on 7B) · 8K | 权重归档 | 蒸馏 `gemini-1-0-pro` | 未收录 | **P2** | `google/gemma-7b-it`, `google/gemma-2b-it` |
| `2024-02-26` | **Mistral Large (2402)** (`mistral-large-1`) | Mistral AI | 闭源（Proprietary (API-Only)） | Undisclosed (Frontier Closed) · Undisclosed Frontier Transformer (Closed Commercial Flagship) · 32K | 已退役（`2025-03-31`） | 继承 `mixtral-8x7b` | 未收录 | **P3** | `mistral-large-2402` |
| `2024-02-28` | **StarCoder2 (3B / 7B / 15B)** (`starcoder2-15b`) | BigCode (Hugging Face, ServiceNow & NVIDIA) | 开源（BigCode OpenRAIL-M v1） | 15B Dense (Suite: 3B / 7B / 15B) · Dense Transformer (GQA + 4K Sliding Window, 16K Context, Trained on 4.3T The Stack v2, 600+ Languages) · 16K | 权重归档 | 继承 `starcoder-15b` | 未收录 | **P2** | `bigcode/starcoder2-15b`, `bigcode/starcoder2-7b` |
| `2024-03-01` | **Step-1 / Step-1V** (`step-1`) | StepFun | 闭源（Proprietary） | 100B+ Dense · 100B+ Dense Language & Vision-Language Transformer · 8K / 32K / 256K | 已退役（`2026-08-01`） | 同代 `kimi-moonshot-v1` | 未收录 | **P3** | `step-1-8k`, `step-1-32k` |
| `2024-03-01` | **Step-2** (`step-2`) | StepFun | 闭源（Proprietary） | ~1T Total (Closed MoE) · Trillion-Parameter Sparse MoE · 16K | 已退役（`2026-08-01`） | 继承 `step-1` | 未收录 | **P3** | `step-2-16k`, `step-2-mini` |
| `2024-03-04` | **Claude 3 Opus** (`claude-3-opus`) | Anthropic | 闭源（Proprietary） | Undisclosed (Large Frontier Dense) · Large Frontier Multimodal Transformer (Constitutional AI) · 200K | 已退役（`2026-01-05`） | 继承 `claude-2-1` | ★ 3/13 | **P3** | `claude-3-opus-20240229`, `claude-3-opus-latest` |
| `2024-03-04` | **Claude 3 Sonnet** (`claude-3-sonnet`) | Anthropic | 闭源（Proprietary） | Undisclosed (Mid-Tier) · Mid-Tier Multimodal Transformer · 200K | 已退役（`2025-07-21`） | 蒸馏 `claude-3-opus` | 未收录 | **P3** | `claude-3-sonnet-20240229` |
| `2024-03-07` | **Inflection-2.5** (`inflection-2-5`) | Inflection AI | 闭源（Proprietary） | Undisclosed (22K H100 Cluster) · High-EQ Frontier Decoder-Only Transformer (40% GPT-4 Compute) · 32K | 已退役（`2024-10-01`） | 继承 `inflection-1` | 未收录 | **P3** | `inflection-2.5-pi` |
| `2024-03-11` | **Cohere Command R (35B)** (`cohere-command-r`) | Cohere | 开源（CC-BY-NC-4.0 (Research Weights) / Proprietary Commercial API） | 35B Dense (08-2024 refresh released Aug 2024) · Dense Transformer (35B Optimized for Grounded RAG Citations, 10 Languages & Tool Use) · 128K | 在役 | 继承 `cohere-command` | 未收录 | **P2** | `command-r-03-2024`, `command-r-08-2024` |
| `2024-03-13` | **Claude 3 Haiku** (`claude-3-haiku`) | Anthropic | 闭源（Proprietary） | Undisclosed (Small Fast Tier) · Compact High-Speed Multimodal Transformer · 200K | 已退役（`2026-04-20`） | 继承 `claude-instant-1-2`；蒸馏 `claude-3-sonnet` | 未收录 | **P3** | `claude-3-haiku-20240307` |
| `2024-03-17` | **Grok-1 (314B MoE)** (`grok-1`) | xAI | 开源（Apache-2.0） | 314B Total / 86B Active (Sparse MoE) · Sparse Mixture-of-Experts Transformer (8 Experts, Top-2 Routing, JAX/Rust Checkpoint) · 8K | 权重归档 | 继承 `transformer-2017`；同代 `mixtral-8x7b` | 未收录 | **P2** | `xai-org/grok-1` |
| `2024-03-27` | **DBRX (132B MoE)** (`dbrx-instruct`) | Databricks (Mosaic Research) | 开源（Databricks Open Model License (700M MAU Cap)） | 132B Total / 36B Active (Fine-Grained MoE) · Fine-Grained Sparse MoE Transformer (16 Smaller Experts, Top-4 Routing, 12T Tokens) · 32K | 权重归档 | 继承 `dolly-2-0-12b`；同代 `mixtral-8x7b` | 未收录 | **P2** | `databricks/dbrx-instruct`, `databricks/dbrx-base` |
| `2024-03-28` | **Grok-1.5** (`grok-1-5`) | xAI | 闭源（Proprietary） | Undisclosed · Sparse Mixture-of-Experts Long-Context Transformer · 128K | 已退役（`2024-12-12`） | 继承 `grok-1` | 未收录 | **P3** | `grok-1.5` |
| `2024-03-28` | **AI21 Jamba v0.1 (52B-A12B)** (`jamba-v0-1`) | AI21 Labs | 开源（Apache-2.0） | 52B Total / 12B Active (Hybrid Mamba-Transformer MoE) · First Production Hybrid SSM-Transformer MoE (7:1 Mamba-to-Attention Ratio, 16 Experts, Top-2) · 256K | 权重归档 | 继承 `transformer-2017` | 未收录 | **P2** | `ai21labs/Jamba-v0.1` |
| `2024-04-01` | **MiniMax abab6.5 (& 6.5s)** (`minimax-abab6-5`) | MiniMax | 闭源（Proprietary） | ~1T Total (Closed MoE) · Proprietary Trillion-Scale Sparse MoE · 200K | 已退役（`2025-12-01`） | 同代 `deepseek-v2` | 未收录 | **P3** | `abab6.5-chat`, `abab6.5s-chat` |
| `2024-04-04` | **Cohere Command R+ (104B)** (`cohere-command-r-plus`) | Cohere | 开源（CC-BY-NC-4.0 (Research Weights) / Proprietary Commercial API） | 104B Dense (08-2024 refresh released Aug 2024) · Dense Transformer (104B Enterprise RAG, Multi-Step Tool Use, 10 Key Languages) · 128K | 在役 | 继承 `cohere-command-r` | 未收录 | **P2** | `command-r-plus-04-2024`, `command-r-plus-08-2024` |
| `2024-04-08` | **RWKV-5 Eagle (0.46B – 7.5B)** (`rwkv-5-eagle-7b`) | RWKV Foundation (Linux Foundation AI) | 开源（Apache-2.0） | 7.5B RNN (Suite: 0.46B / 1.5B / 3B / 7.5B) · Linear-Complexity Multi-Head Matrix-Valued State RNN (Trained on 1.1T Multilingual Tokens) · Unlimited (Constant State) | 权重归档 | 继承 `rwkv-4-14b` | 未收录 | **P2** | `RWKV/v5-Eagle-7B`, `RWKV/rwkv-5-world` |
| `2024-04-08` | **RWKV-6 Finch (1.6B – 14B)** (`rwkv-6-finch-7b`) | RWKV Foundation (Linux Foundation AI) | 开源（Apache-2.0） | 7B / 14B RNN (Suite: 1.6B / 3.1B / 7B / 14B; 3.1T v3 update Dec 2024) · Data-Dependent Dynamic Recurrence RNN (LoRA-Parameterized Time Decay & Token Shift, Up to 3.1T Tokens) · Unlimited (Constant State) | 权重归档 | 继承 `rwkv-5-eagle-7b` | 未收录 | **P2** | `RWKV/rwkv-6-world`, `RWKV/v6-Finch-7B-HF` |
| `2024-04-09` | **CodeGemma (2B / 7B)** (`codegemma-7b`) | Google DeepMind | 开源（Gemma Terms of Use） | 7B Dense (Suite: 2B FIM / 7B Base & Instruct) · Dense Transformer (Gemma 1 Continued Pretraining on 500B Code Tokens + FIM) · 8K | 权重归档 | 专化 `gemma-1-7b` | 未收录 | **P2** | `google/codegemma-7b-it`, `google/codegemma-7b` |
| `2024-04-09` | **GPT-4 Turbo (2024-04-09)** (`gpt-4-turbo-2024-04-09`) | OpenAI | 闭源（Proprietary） | Undisclosed · Unified Vision + 128K Sparse MoE Transformer · 128K | 已退役（`2026-10-23`） | 继承 `gpt-4-0125-preview`；继承 `gpt-4-vision-preview` | 未收录 | **P3** | `gpt-4-turbo-2024-04-09`, `gpt-4-turbo` |
| `2024-04-10` | **Mixtral 8x22B** (`mixtral-8x22b`) | Mistral AI | 开源（Apache-2.0） | 141B Total / 39B Active (Sparse MoE) · Sparse Mixture-of-Experts Transformer (8x22B Experts, Top-2 Routing) · 64K | 权重归档 | 继承 `mixtral-8x7b` | 未收录 | **P2** | `mistralai/Mixtral-8x22B-Instruct-v0.1`, `mistralai/Mixtral-8x22B-v0.1` |
| `2024-04-12` | **Grok-1.5V (Vision)** (`grok-1-5v`) | xAI | 闭源（Proprietary） | Undisclosed · First-Gen xAI Multimodal Vision-Language Transformer · 128K | 已退役（`2024-12-12`） | 专化 `grok-1-5` | 未收录 | **P3** | `grok-1.5v-preview` |
| `2024-04-15` | **Reka Core** (`reka-core`) | Reka AI | 闭源（Proprietary） | Undisclosed (~67B Estimated) · Native Omni-Modal (Text/Image/Audio/Video) Frontier Transformer · 128K | 已退役（`2025-12-01`） | 继承 `transformer-2017` | 未收录 | **P3** | `reka-core-20240501`, `reka-core` |
| `2024-04-18` | **Llama 3 70B** (`llama-3-70b`) | Meta AI | 开源（Llama 3 Community License） | 70.6B Dense · Dense Transformer (GQA, 128K Vocab, 15T Tokens Pretrained) · 8K | 在役 | 继承 `llama-2-70b` | 未收录 | **P2** | `meta-llama/Meta-Llama-3-70B-Instruct`, `meta-llama/Meta-Llama-3-70B` |
| `2024-04-18` | **Llama 3 8B** (`llama-3-8b`) | Meta AI | 开源（Llama 3 Community License） | 8B Dense · Dense Transformer (GQA, 128K Tiktoken Vocab, 15T Tokens Pretrained) · 8K | 在役 | 继承 `llama-2-70b`；同代 `llama-3-70b` | ★ 2/13 | **P2** | `meta-llama/Meta-Llama-3-8B-Instruct`, `meta-llama/Meta-Llama-3-8B` |
| `2024-04-23` | **Phi-3 (Mini 3.8B / Small 7B / Medium 14B)** (`phi-3-mini`) | Microsoft Research | 开源（MIT） | 3.8B Mini / 7B Small / 14B Medium (Medium released 2024-05-21) · Dense Transformer (LongRoPE 128K Context, SFT+DPO Aligned, ONNX Mobile-Ready) · 128K (4K & 128K Variants) | 权重归档 | 继承 `phi-2` | 未收录 | **P2** | `microsoft/Phi-3-mini-128k-instruct`, `microsoft/Phi-3-mini-4k-instruct` |
| `2024-05-01` | **Doubao-Pro (& 1215)** (`doubao-pro`) | ByteDance Seed (Doubao) | 闭源（Proprietary） | Undisclosed · Proprietary Commercial Transformer (Volcano Engine) · 128K / 256K | 已退役（`2025-12-01`） | 同代 `deepseek-v2` | 未收录 | **P3** | `doubao-pro-32k`, `doubao-pro-128k` |
| `2024-05-06` | **DeepSeek-V2** (`deepseek-v2`) | DeepSeek | 开源（DeepSeek Model License） | 236B Total / 21B Active (MoE + MLA) · Sparse MoE + Multi-head Latent Attention (MLA) · 128K | 已退役（`2025-02-01`） | 继承 `deepseek-moe-16b`；同代 `claude-3-opus` | ★ 1/13 | **P2** | `deepseek-ai/DeepSeek-V2-Chat`, `deepseek-ai/DeepSeek-V2` |
| `2024-05-13` | **Falcon 2 (11B & 11B-VLM)** (`falcon-2-11b`) | Technology Innovation Institute (TII) | 开源（TII Falcon License 2.0 (Apache-2.0 Based)） | 11B Dense (+ 11B VLM) · Dense Transformer + Vision-Language Model (5.5T Tokens Pretrained) · 8K | 权重归档 | 继承 `falcon-180b` | 未收录 | **P2** | `tiiuae/falcon-11B`, `tiiuae/falcon-11B-vlm` |
| `2024-05-13` | **GPT-4o (2024-05-13)** (`gpt-4o-2024-05-13`) | OpenAI | 闭源（Proprietary） | Undisclosed (Native Omni Multimodal) · Native Omni Multimodal End-to-End Transformer · 128K | 停服预警（截止 `2027-01-14`） | 继承 `gpt-4-turbo-2024-04-09` | ★ 6/13 | **P0** | `gpt-4o-2024-05-13`, `gpt-4o` |
| `2024-05-13` | **Yi-1.5 (6B / 9B / 34B)** (`yi-1-5-34b`) | 01.AI | 开源（Apache-2.0） | 6B / 9B / 34B Dense · Dense GQA Transformer (500B Continual Pretraining + 3M SFT) · 4K / 16K / 32K | 权重归档 | 继承 `yi-34b-chat` | 未收录 | **P2** | `01-ai/Yi-1.5-34B-Chat`, `01-ai/Yi-1.5-9B-Chat` |
| `2024-05-13` | **Yi-Large** (`yi-large`) | 01.AI | 闭源（Proprietary） | Undisclosed (Large Closed Flagship) · Proprietary Large Commercial Transformer · 32K | 已退役（`2026-09-03`） | 继承 `yi-34b-chat` | 未收录 | **P3** | `yi-large`, `yi-large-turbo` |
| `2024-05-14` | **Gemini 1.5 Flash** (`gemini-1-5-flash`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Flash Tier) · Distilled 1M-Context High-Velocity Multimodal Transformer · 1M | 已退役（`2025-09-29`） | 蒸馏 `gemini-1-5-pro-001` | 未收录 | **P3** | `models/gemini-1.5-flash-001`, `models/gemini-1.5-flash-002` |
| `2024-05-14` | **PaliGemma (3B) & PaliGemma 2 (3B / 10B / 28B)** (`paligemma-3b`) | Google DeepMind | 开源（Gemma Terms of Use） | 3B (PaliGemma 1); 3B / 10B / 28B (PaliGemma 2, Dec 2024) · Vision-Language Model (SigLIP-So400m Vision Encoder + Gemma 2B / Gemma 2 Decoder) · 8K | 权重归档 | 专化 `gemma-1-7b` | 未收录 | **P2** | `google/paligemma-3b-mix-224`, `google/paligemma2-10b-mix-448` |
| `2024-05-22` | **Cohere Aya 23 (8B / 35B)** (`aya-23-35b`) | Cohere For AI (Cohere Labs) | 开源（CC-BY-NC-4.0） | 35B & 8B Dense · Multilingual Dense Transformer (Command-Series Architecture Covering 23 Languages, ~Half World Population) · 8K | 权重归档 | 专化 `cohere-command-r` | 未收录 | **P2** | `CohereForAI/aya-23-35B`, `CohereForAI/aya-23-8B` |
| `2024-05-29` | **Codestral 22B** (`codestral-22b`) | Mistral AI | 开源（Mistral Non-Production License (MNPL-0.1)） | 22B Dense · Dense Transformer (Code Specialist, 80+ Programming Languages, FIM Support) · 32K | 权重归档 | 专化 `mistral-7b-v0-1` | 未收录 | **P2** | `mistralai/Codestral-22B-v0.1` |
| `2024-06-05` | **GLM-4-9B (& 1M / 4V-9B)** (`glm-4-9b`) | Tsinghua KEG & Zhipu AI | 开源（GLM-4 Open License） | 9B Dense (26 Languages) · Dense GQA Transformer (128K / 1M Context & Vision Variant) · 128K / 1M | 权重归档 | 蒸馏 `glm-4`；继承 `chatglm3-6b` | 未收录 | **P2** | `THUDM/glm-4-9b-chat`, `THUDM/glm-4-9b-chat-1m` |
| `2024-06-06` | **Qwen 2 (72B & 57B-A14B)** (`qwen-2-72b`) | Alibaba Qwen | 开源（Apache-2.0 (0.5B–7B & 57B-A14B) / Qwen License (72B)） | 0.5B / 1.5B / 7B / 72B Dense & 57B/14B Active MoE · Dense GQA Transformer + 57B-A14B Sparse MoE · 128K | 权重归档 | 继承 `qwen-1-5-72b` | 未收录 | **P2** | `Qwen/Qwen2-72B-Instruct`, `Qwen/Qwen2-57B-A14B-Instruct` |
| `2024-06-14` | **NVIDIA Nemotron-4-340B** (`nemotron-4-340b`) | NVIDIA | 开源（NVIDIA Open Model License (Synthetic Data Commercial Allowed)） | 340B Dense · Dense Transformer (340B Base + Instruct + HelpSteer2 Reward Model, 9T Tokens) · 4K | 权重归档 | 继承 `transformer-2017` | 未收录 | **P2** | `nvidia/Nemotron-4-340B-Instruct`, `nvidia/Nemotron-4-340B-Reward` |
| `2024-06-17` | **DeepSeek-Coder-V2** (`deepseek-coder-v2`) | DeepSeek | 开源（DeepSeek Model License） | 236B Total / 21B Active (plus 16B / 2.4B Lite) · Sparse MoE + MLA (Continued Pretraining on 6T Code/Math) · 128K | 权重归档 | 专化 `deepseek-v2`；继承 `deepseek-coder-v1` | 未收录 | **P2** | `deepseek-ai/DeepSeek-Coder-V2-Instruct`, `deepseek-ai/DeepSeek-Coder-V2-Lite-Instruct` |
| `2024-06-20` | **Claude 3.5 Sonnet (2024-06-20)** (`claude-3-5-sonnet`) | Anthropic | 闭源（Proprietary） | Undisclosed (Mid-Tier Flagship) · Mid-Tier Multimodal Engineering Flagship Transformer · 200K | 已退役（`2025-10-28`） | 继承 `claude-3-sonnet`；继承 `claude-3-opus` | ★ 2/13 | **P3** | `claude-3-5-sonnet-20240620`, `claude-3-5-sonnet-latest` |
| `2024-06-27` | **Gemma 2 (2B / 9B / 27B)** (`gemma-2-27b`) | Google DeepMind | 开源（Gemma Terms of Use） | 27B Dense (Suite: 2B / 9B / 27B) · Dense Transformer (Alternating Local 4K Sliding / Global 8K Attention, Logit Soft-Capping, GQA) · 8K | 在役 | 继承 `gemma-1-7b`；蒸馏 `gemini-1-5-pro-001` | 未收录 | **P2** | `google/gemma-2-27b-it`, `google/gemma-2-9b-it` |
| `2024-07-01` | **InternLM2.5 (1.8B / 7B / 20B)** (`internlm2-5-20b`) | Shanghai AI Laboratory | 开源（InternLM2.5 Open License） | 1.8B / 7B / 20B Dense · Dense GQA Transformer with 1M Context Extrapolation & Multi-Source Agentic Search · 1M (7B-1M) / 256K | 权重归档 | 继承 `internlm2-20b` | 未收录 | **P2** | `internlm/internlm2_5-20b-chat`, `internlm/internlm2_5-7b-chat-1m` |
| `2024-07-16` | **SmolLM (135M / 360M / 1.7B)** (`smollm-1-7b`) | Hugging Face | 开源（Apache-2.0） | 1.7B Dense (Suite: 135M / 360M / 1.7B) · Compact Dense Transformer (Trained on Open Cosmopedia v2 + FineWeb-Edu 1T Corpus) · 2K | 权重归档 | 继承 `transformer-2017`；同代 `phi-3-mini` | 未收录 | **P2** | `HuggingFaceTB/SmolLM-1.7B-Instruct`, `HuggingFaceTB/SmolLM-360M-Instruct` |
| `2024-07-18` | **GPT-4o mini** (`gpt-4o-mini`) | OpenAI | 闭源（Proprietary） | Undisclosed (Small Distilled Omni) · Distilled Native Multimodal Transformer · 128K | 停服预警（截止 `2027-01-14`） | 蒸馏 `gpt-4o-2024-05-13`；继承 `gpt-3-5-turbo-0125` | 未收录 | **P0** | `gpt-4o-mini-2024-07-18`, `gpt-4o-mini` |
| `2024-07-18` | **Mistral NeMo 12B** (`mistral-nemo-12b`) | Mistral AI & NVIDIA | 开源（Apache-2.0） | 12.2B Dense · Dense Transformer (128K Context, Tekken 131K BPE Tokenizer, FP8 Inference-Ready) · 128K | 在役 | 继承 `mistral-7b-v0-1` | 未收录 | **P2** | `mistralai/Mistral-Nemo-Instruct-2407`, `mistralai/Mistral-Nemo-Base-2407` |
| `2024-07-23` | **Llama 3.1 (8B / 70B / 405B)** (`llama-3-1-405b`) | Meta AI | 开源（Llama 3.1 Community License (Synthetic Output Allowed)） | 405B Dense (Suite: 8B / 70B / 405B) · Dense Transformer (GQA, 128K Extended RoPE, 15T+ Tokens, 16K H100 Run) · 128K | 在役 | 继承 `llama-3-70b` | 未收录 | **P2** | `meta-llama/Llama-3.1-405B-Instruct`, `meta-llama/Llama-3.1-70B-Instruct` |
| `2024-07-24` | **Mistral Large 2 (2407 / 2411 Large 2.1)** (`mistral-large-2`) | Mistral AI | 开源（Mistral Research License (MRL)） | 123B Dense · Dense Transformer (123B Single-Node Flagship, 128K Context, Native Function Calling) · 128K | 在役 | 继承 `mistral-large-1`；继承 `mixtral-8x22b` | 未收录 | **P2** | `mistralai/Mistral-Large-Instruct-2407`, `mistralai/Mistral-Large-Instruct-2411` |
| `2024-08-01` | **GLM-4-Plus** (`glm-4-plus`) | Zhipu AI (Z.ai) | 闭源（Proprietary） | Undisclosed (Flagship API Tier) · Upgraded Commercial Foundation Transformer · 128K | 停服预警（截止 `2026-12-31`） | 继承 `glm-4` | 未收录 | **P0** | `glm-4-plus` |
| `2024-08-06` | **GPT-4o (2024-08-06)** (`gpt-4o-2024-08-06`) | OpenAI | 闭源（Proprietary） | Undisclosed · Native Omni Multimodal Transformer + Constrained Structured Outputs · 128K | 停服预警（截止 `2027-01-14`） | 继承 `gpt-4o-2024-05-13` | 未收录 | **P0** | `gpt-4o-2024-08-06` |
| `2024-08-12` | **Falcon Mamba 7B** (`falcon-mamba-7b`) | Technology Innovation Institute (TII) | 开源（TII Falcon License 2.0） | 7B Pure SSM · Pure Attention-Free State Space Model (Mamba SSM Trained on 5.8T Tokens, O(1) Memory) · Unlimited (Constant Memory) | 权重归档 | 专化 `falcon-2-11b` | 未收录 | **P2** | `tiiuae/falcon-mamba-7b`, `tiiuae/falcon-mamba-7b-instruct` |
| `2024-08-13` | **Grok-2 & Grok-2 mini** (`grok-2`) | xAI | 闭源（Proprietary） | Undisclosed · Frontier Multimodal Transformer + Flux/Aurora Image Integration · 128K | 已退役（`2025-09-15`） | 继承 `grok-1-5` | 未收录 | **P3** | `grok-2-0813`, `grok-2-mini` |
| `2024-08-14` | **Nous Hermes 3 (8B / 70B / 405B)** (`hermes-3-405b`) | Nous Research | 开源（Llama 3.1 Community License） | 405B Dense (Suite: 3B / 8B / 70B / 405B) · Dense Transformer (Llama 3.1 Full-Parameter Post-Training + Agentic Function Calling) · 128K | 在役 | 分叉 `llama-3-1-405b`；继承 `nous-hermes-2-mixtral` | 未收录 | **P2** | `NousResearch/Hermes-3-Llama-3.1-405B`, `NousResearch/Hermes-3-Llama-3.1-70B` |
| `2024-08-20` | **Phi-3.5 (Mini 3.8B / Vision 4.2B / MoE 42B)** (`phi-3-5-moe`) | Microsoft Research | 开源（MIT） | 41.9B Total / 6.6B Active (MoE); 3.8B Mini; 4.2B Vision · Sparse MoE (16x3.8B, 6.6B Active) + Multilingual Mini (3.8B) & Multi-Frame Vision (4.2B) · 128K | 权重归档 | 继承 `phi-3-mini` | 未收录 | **P2** | `microsoft/Phi-3.5-MoE-instruct`, `microsoft/Phi-3.5-mini-instruct` |
| `2024-08-22` | **AI21 Jamba 1.5 (Mini 52B & Large 398B)** (`jamba-1-5-large`) | AI21 Labs | 开源（Jamba Open Model License (Commercial Free <$50M Revenue)） | 398B/94B Large & 52B/12B Mini (Hybrid MoE) · Hybrid SSM-Transformer MoE (ExpertsInt8 Quantization, 256K Effective Context) · 256K | 权重归档 | 继承 `jamba-v0-1` | 未收录 | **P2** | `ai21labs/AI21-Jamba-1.5-Large`, `ai21labs/AI21-Jamba-1.5-Mini` |

### 4.4 第三章 · 慢思考破晓季（`reasoning-awakening` · 2024.09 — 2025.03｜共 72 座：开源 42 / 闭源 30，已立碑 6）

| 发布日 | 模型 / `slug` | 厂商 | 权重与协议 | 规模 / 架构 / 窗口 | 状态与停服日 | 血缘父节点 | 馆藏状态 | 优先级 | 快照 / HF ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `2024-09-05` | **DeepSeek-V2.5** (`deepseek-v2-5`) | DeepSeek | 开源（DeepSeek Model License） | 236B Total / 21B Active (MoE + MLA) · Unified General + Code Sparse MoE + MLA · 128K | 权重归档 | 继承 `deepseek-v2`；专化 `deepseek-coder-v2` | 未收录 | **P2** | `deepseek-ai/DeepSeek-V2.5`, `deepseek-ai/DeepSeek-V2.5-1210` |
| `2024-09-11` | **Pixtral 12B** (`pixtral-12b`) | Mistral AI | 开源（Apache-2.0） | 12.4B Dense (12B Decoder + 400M Vision Encoder) · Native Multimodal Vision-Language Transformer (400M RoPE-2D Vision Encoder + Mistral NeMo 12B) · 128K | 在役 | 专化 `mistral-nemo-12b` | 未收录 | **P2** | `mistralai/Pixtral-12B-2409` |
| `2024-09-12` | **o1-mini** (`o1-mini`) | OpenAI | 闭源（Proprietary） | Undisclosed (Compact Reasoning) · Compact STEM-Focused Test-Time RL Reasoning Transformer · 128K | 已退役（`2026-10-23`） | 蒸馏 `o1-preview` | 未收录 | **P3** | `o1-mini-2024-09-12`, `o1-mini` |
| `2024-09-12` | **o1-preview** (`o1-preview`) | OpenAI | 闭源（Proprietary） | Undisclosed (Test-Time RL Reasoning) · Test-Time RL Hidden Chain-of-Thought Reasoning Transformer · 128K | 已退役（`2025-07-28`） | 继承 `gpt-4o-2024-05-13` | ★ 3/13 | **P3** | `o1-preview-2024-09-12`, `o1-preview` |
| `2024-09-19` | **Qwen2.5-Math-72B** (`qwen-2-5-math-72b`) | Alibaba Qwen | 开源（Qwen License (72B) / Apache-2.0 (1.5B, 7B)） | 1.5B / 7B / 72B Dense · Dense Transformer with CoT & Tool-Integrated Reasoning (TIR) + RM · 4K | 权重归档 | 专化 `qwen-2-5-72b` | 未收录 | **P2** | `Qwen/Qwen2.5-Math-72B-Instruct`, `Qwen/Qwen2.5-Math-7B-Instruct` |
| `2024-09-25` | **Llama 3.2 (1B / 3B Edge & 11B / 90B Vision)** (`llama-3-2-90b-vision`) | Meta AI | 开源（Llama 3.2 Community License） | 90B Vision / 11B Vision / 3B Edge / 1B Edge · Dense Transformer + Cross-Attention Vision Adapter (11B/90B) & Pruned/Distilled Edge (1B/3B) · 128K | 在役 | 专化 `llama-3-1-405b` | 未收录 | **P2** | `meta-llama/Llama-3.2-90B-Vision-Instruct`, `meta-llama/Llama-3.2-11B-Vision-Instruct` |
| `2024-09-25` | **Molmo (1B-E / 7B / 72B) & Molmo 2** (`molmo-7b`) | Allen Institute for AI (Ai2) | 开源（Apache-2.0） | 7B Dense / 7B-E (1B Active MoE) / 72B Dense; Molmo2-8B (2025–2026) · Open Vision-Language Model (PixMo Speech-Annotated Data, 2D Pointing & Grounding) · 4K / 32K | 在役 | 专化 `olmo-7b` | 未收录 | **P2** | `allenai/Molmo-7B-D-0924`, `allenai/Molmo-72B-0924` |
| `2024-10-03` | **Gemini 1.5 Flash-8B** (`gemini-1-5-flash-8b`) | Google DeepMind | 闭源（Proprietary） | 8B (Flash-8B) · Ultra-Compact 8B 1M-Context Multimodal Transformer · 1M | 已退役（`2025-09-24`） | 蒸馏 `gemini-1-5-flash` | 未收录 | **P3** | `models/gemini-1.5-flash-8b`, `models/gemini-1.5-flash-8b-001` |
| `2024-10-15` | **Llama-3.1-Nemotron-70B-Instruct** (`llama-3-1-nemotron-70b`) | NVIDIA | 开源（Llama 3.1 Community License） | 70B Dense · Dense Transformer (Llama 3.1 70B + HelpSteer2-Preference REINFORCE RLHF) · 128K | 在役 | 分叉 `llama-3-1-405b`；专化 `nemotron-4-340b` | 未收录 | **P2** | `nvidia/Llama-3.1-Nemotron-70B-Instruct` |
| `2024-10-16` | **Ministral 8B (3B / 8B)** (`ministral-8b`) | Mistral AI | 开源（Mistral Research License (MRL)） | 8B Dense (3B sibling API-only) · Dense Edge Transformer (Interleaved Sliding-Window Attention, 128K Context) · 128K | 在役 | 专化 `mistral-nemo-12b` | 未收录 | **P2** | `mistralai/Ministral-8B-Instruct-2410` |
| `2024-10-16` | **Yi-Lightning** (`yi-lightning`) | 01.AI | 闭源（Proprietary） | ~100B Total (Closed MoE) · Proprietary Hybrid-Attention Sparse MoE · 16K | 已退役（`2026-09-03`） | 继承 `yi-large` | 未收录 | **P3** | `yi-lightning` |
| `2024-10-21` | **IBM Granite 3.0 (2B / 8B & MoE)** (`granite-3-0-8b`) | IBM Research | 开源（Apache-2.0） | 8B & 2B Dense; 3B-A800M & 1B-A400M MoE (+ Granite Guardian) · Dense & Sparse MoE Enterprise Transformer (GQA, RoPE, SwiGLU, 12T Curated Enterprise Tokens) · 4K | 权重归档 | 继承 `transformer-2017` | 未收录 | **P2** | `ibm-granite/granite-3.0-8b-instruct`, `ibm-granite/granite-3.0-3b-a800m-instruct` |
| `2024-10-22` | **Claude 3.5 Haiku** (`claude-3-5-haiku`) | Anthropic | 闭源（Proprietary） | Undisclosed (Small) · Compact High-Speed Coding & Instruction Transformer · 200K | 已退役（`2026-02-19`） | 继承 `claude-3-haiku`；蒸馏 `claude-3-5-sonnet` | 未收录 | **P3** | `claude-3-5-haiku-20241022`, `claude-3-5-haiku-latest` |
| `2024-10-22` | **Claude 3.5 Sonnet v2 (2024-10-22)** (`claude-3-5-sonnet-20241022`) | Anthropic | 闭源（Proprietary） | Undisclosed · Agentic Coding & Computer-Use Multimodal Transformer · 200K | 已退役（`2025-10-28`） | 继承 `claude-3-5-sonnet` | 未收录 | **P3** | `claude-3-5-sonnet-20241022` |
| `2024-10-24` | **Cohere Aya Expanse (8B / 32B)** (`aya-expanse-32b`) | Cohere Labs | 开源（CC-BY-NC-4.0） | 32B & 8B Dense · Multilingual Dense Transformer (Multilingual Preference Training, Arbitrage & Model Merging) · 128K | 在役 | 继承 `aya-23-35b` | 未收录 | **P2** | `CohereLabs/aya-expanse-32b`, `CohereLabs/aya-expanse-8b` |
| `2024-11-01` | **SmolLM2 (135M / 360M / 1.7B)** (`smollm2-1-7b`) | Hugging Face | 开源（Apache-2.0） | 1.7B Dense (Suite: 135M / 360M / 1.7B; Tech Report Feb 4, 2025) · Compact Dense Transformer (11T Multi-Stage Open Curriculum: FineWeb-Edu, FineMath, Stack-Edu) · 8K | 在役 | 继承 `smollm-1-7b` | 未收录 | **P2** | `HuggingFaceTB/SmolLM2-1.7B-Instruct`, `HuggingFaceTB/SmolLM2-360M-Instruct` |
| `2024-11-05` | **Hunyuan-Large (389B MoE)** (`hunyuan-large`) | Tencent | 开源（Tencent Hunyuan Community License） | 389B Total / 52B Active (7T Tokens) · Sparse MoE (16 Experts + 1 Shared Expert + KV Cache Compression) · 256K (pretrain) / 128K (instruct) | 权重归档 | 同代 `qwen-2-5-72b` | 未收录 | **P2** | `tencent/Tencent-Hunyuan-Large` |
| `2024-11-12` | **Qwen2.5-Coder-32B** (`qwen-2-5-coder-32b`) | Alibaba Qwen | 开源（Apache-2.0） | 32.8B Dense (Family 0.5B–32B) · Dense GQA Transformer (5.5T Code Tokens Pretrained) · 128K | 权重归档 | 专化 `qwen-2-5-72b` | 未收录 | **P2** | `Qwen/Qwen2.5-Coder-32B-Instruct`, `Qwen/Qwen2.5-Coder-32B` |
| `2024-11-16` | **Kimi k0-math** (`kimi-k0-math`) | Moonshot AI | 闭源（Proprietary） | Undisclosed (Closed RL Reasoning) · First-Generation RL Math Reasoning Model · 128K | 已退役（`2025-03-01`） | 专化 `kimi-moonshot-v1` | 未收录 | **P3** | `kimi-k0-math` |
| `2024-11-18` | **Pixtral Large (124B)** (`pixtral-large-124b`) | Mistral AI | 开源（Mistral Research License (MRL)） | 124B Dense (123B Decoder + 1B Vision Encoder) · Frontier Multimodal Vision-Language Transformer (1B Vision Encoder + Mistral Large 2 123B) · 128K | 在役 | 专化 `mistral-large-2`；继承 `pixtral-12b` | 未收录 | **P2** | `mistralai/Pixtral-Large-Instruct-2411` |
| `2024-11-20` | **GPT-4o (2024-11-20)** (`gpt-4o-2024-11-20`) | OpenAI | 闭源（Proprietary） | Undisclosed · Native Omni Multimodal Transformer · 128K | 停服预警（截止 `2027-01-14`） | 继承 `gpt-4o-2024-08-06` | 未收录 | **P0** | `gpt-4o-2024-11-20` |
| `2024-11-21` | **Tülu 3 (8B / 70B / 405B)** (`tulu-3-405b`) | Allen Institute for AI (Ai2) | 开源（Llama 3.1 Community License (Weights) / Apache-2.0 (RLVR Recipe & Data)） | 405B Dense (Suite: 8B / 70B Nov 2024; 405B Jan 2025) · Dense Transformer (Llama 3.1 Post-Trained via Open SFT + DPO + RLVR Pipeline) · 128K | 在役 | 分叉 `llama-3-1-405b` | 未收录 | **P2** | `allenai/Llama-3.1-Tulu-3-405B`, `allenai/Llama-3.1-Tulu-3-70B` |
| `2024-11-26` | **OLMo 2 (1B / 7B / 13B / 32B)** (`olmo-2-32b`) | Allen Institute for AI (Ai2) | 开源（Apache-2.0） | 32B Dense (7B/13B Nov 2024; 32B Mar 2025; 1B Apr 2025) · Dense Transformer (RMSNorm, QK-Norm, Mid-Training Dolmino Curriculum, Tülu 3 RLVR Post-Training) · 4K / 128K (32B) | 在役 | 继承 `olmo-7b` | 未收录 | **P2** | `allenai/OLMo-2-0325-32B-Instruct`, `allenai/OLMo-2-1124-13B-Instruct` |
| `2024-11-28` | **QwQ-32B-Preview** (`qwq-32b-preview`) | Alibaba Qwen | 开源（Apache-2.0） | 32.5B Dense · Dense Experimental Reasoning Transformer · 32K | 已退役（`2025-03-06`） | 专化 `qwen-2-5-72b`；同代 `o1-preview` | ★ 3/13 | **P2** | `Qwen/QwQ-32B-Preview` |
| `2024-12-03` | **Amazon Nova Lite** (`amazon-nova-lite`) | Amazon Web Services | 闭源（Proprietary (AWS Bedrock)） | Undisclosed (Lite Tier) · 300K Multimodal (Text/Image/Video) Distilled Transformer · 300K | 在役 | 继承 `amazon-titan-text`；蒸馏 `amazon-nova-pro` | 未收录 | **P1** | `amazon.nova-lite-v1:0`, `us.amazon.nova-lite-v1:0` |
| `2024-12-03` | **Amazon Nova Micro** (`amazon-nova-micro`) | Amazon Web Services | 闭源（Proprietary (AWS Bedrock)） | Undisclosed (Micro Tier) · Ultra-Low-Latency Text-Only Distilled Transformer · 128K | 在役 | 继承 `amazon-titan-text`；蒸馏 `amazon-nova-lite` | 未收录 | **P1** | `amazon.nova-micro-v1:0`, `us.amazon.nova-micro-v1:0` |
| `2024-12-03` | **Amazon Nova Pro** (`amazon-nova-pro`) | Amazon Web Services | 闭源（Proprietary (AWS Bedrock)） | Undisclosed (Pro Tier) · 300K Enterprise Multimodal Agentic Transformer · 300K | 在役 | 继承 `amazon-titan-text` | 未收录 | **P1** | `amazon.nova-pro-v1:0`, `us.amazon.nova-pro-v1:0` |
| `2024-12-05` | **o1 (Full)** (`o1`) | OpenAI | 闭源（Proprietary） | Undisclosed · Multimodal Test-Time RL Reasoning Transformer (Adjustable Effort) · 200K | 已退役（`2026-10-23`） | 继承 `o1-preview` | 未收录 | **P3** | `o1-2024-12-17`, `o1` |
| `2024-12-05` | **o1-pro** (`o1-pro`) | OpenAI | 闭源（Proprietary） | Undisclosed (Max Test-Time Compute) · High-Compute Parallel Test-Time RL Reasoning (o1 Pro Mode) · 200K | 已退役（`2026-10-23`） | 专化 `o1` | 未收录 | **P3** | `o1-pro-2025-03-19`, `o1-pro` |
| `2024-12-06` | **Llama 3.3 70B** (`llama-3-3-70b`) | Meta AI | 开源（Llama 3.3 Community License） | 70.6B Dense · Dense Transformer (GQA, 128K Context, Online Preference Optimization + 405B Distillation) · 128K | 在役 | 蒸馏 `llama-3-1-405b`；继承 `llama-3-70b` | 未收录 | **P2** | `meta-llama/Llama-3.3-70B-Instruct` |
| `2024-12-11` | **Gemini 2.0 Flash** (`gemini-2-0-flash`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Flash Gen-2) · Agentic Native Multimodal Input+Output (Audio/Image) Transformer · 1M | 已退役（`2026-06-01`） | 继承 `gemini-1-5-flash` | 未收录 | **P3** | `models/gemini-2.0-flash-exp`, `models/gemini-2.0-flash-001` |
| `2024-12-12` | **Grok-2-1212** (`grok-2-1212`) | xAI | 闭源（Proprietary） | Undisclosed (Colossus Frontier) · Refined Colossus-Era Multimodal Transformer · 128K | 已退役（`2025-09-15`） | 继承 `grok-2` | ★ 3/13 | **P3** | `grok-2-1212`, `grok-2` |
| `2024-12-17` | **Falcon 3 (1B / 3B / 7B / 10B & Mamba-7B)** (`falcon-3-10b`) | Technology Innovation Institute (TII) | 开源（TII Falcon License 2.0） | 10B Dense (Suite: 1B / 3B / 7B / 10B + Mamba-7B) · Dense Transformer + Pure Mamba Track (14T Tokens, Depth Up-Scaling & Knowledge Distillation) · 32K | 在役 | 继承 `falcon-2-11b` | 未收录 | **P2** | `tiiuae/Falcon3-10B-Instruct`, `tiiuae/Falcon3-7B-Instruct` |
| `2024-12-18` | **IBM Granite 3.1 (2B / 8B & MoE 128K)** (`granite-3-1-8b`) | IBM Research | 开源（Apache-2.0） | 8B & 2B Dense; 3B-A800M & 1B-A400M MoE · Dense & Sparse MoE Transformer (128K Long-Context Extension + Docling RAG & Embeddings) · 128K | 权重归档 | 继承 `granite-3-0-8b` | 未收录 | **P2** | `ibm-granite/granite-3.1-8b-instruct`, `ibm-granite/granite-3.1-2b-instruct` |
| `2024-12-19` | **Gemini 2.0 Flash Thinking** (`gemini-2-0-flash-thinking`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Experimental Thinking) · Explicit Chain-of-Thought Reasoning Multimodal Transformer · 1M | 已退役（`2025-06-01`） | 专化 `gemini-2-0-flash` | 未收录 | **P3** | `models/gemini-2.0-flash-thinking-exp-1219`, `models/gemini-2.0-flash-thinking-exp-01-21` |
| `2024-12-26` | **DeepSeek-V3** (`deepseek-v3`) | DeepSeek | 开源（DeepSeek Model License） | 671B Total / 37B Active (14.8T Tokens) · Sparse MoE + MLA + Auxiliary-Loss-Free Load Balancing + Multi-Token Prediction + FP8 Training · 128K | 权重归档 | 继承 `deepseek-v2-5` | 未收录 | **P2** | `deepseek-ai/DeepSeek-V3`, `deepseek-ai/DeepSeek-V3-Base` |
| `2025-01-15` | **InternLM3-8B-Instruct** (`internlm3-8b-instruct`) | Shanghai AI Laboratory | 开源（InternLM3 Open License） | 8B Dense · High-Data-Efficiency 8B Dense Reasoning Transformer (4T High-Density Tokens) · 32K | 在役 | 继承 `internlm2-5-20b` | 未收录 | **P2** | `internlm/internlm3-8b-instruct` |
| `2025-01-15` | **MiniMax-01 (Text-01 & VL-01)** (`minimax-01`) | MiniMax | 开源（MiniMax-01 Open Model License） | 456B Total / 45.9B Active (MoE) · Hybrid Lightning Attention (Linear) + Softmax Attention + Sparse MoE (32 Experts) · 1M (training) / 4M (inference) | 权重归档 | 继承 `minimax-abab6-5` | 未收录 | **P2** | `MiniMaxAI/MiniMax-Text-01`, `MiniMaxAI/MiniMax-VL-01` |
| `2025-01-20` | **DeepSeek-R1** (`deepseek-r1`) | DeepSeek | 开源（MIT） | 671B Total / 37B Active (MoE + MLA) · Cold-Start SFT + Multi-Stage GRPO Reasoning MoE + MLA · 128K | 权重归档 | 继承 `deepseek-r1-zero`；专化 `deepseek-v3` | 未收录 | **P2** | `deepseek-ai/DeepSeek-R1`, `deepseek-reasoner` |
| `2025-01-20` | **DeepSeek-R1-Distill-Llama (8B / 70B)** (`deepseek-r1-distill-llama-70b`) | DeepSeek | 开源（Llama 3.1 / 3.3 Community License + MIT Code） | 8B / 70B Dense · Dense Llama 3.1/3.3 Backbone Fine-Tuned on R1 Reasoning Traces · 128K | 权重归档 | 蒸馏 `deepseek-r1`；专化 `llama-3-3-70b` | 未收录 | **P2** | `deepseek-ai/DeepSeek-R1-Distill-Llama-70B`, `deepseek-ai/DeepSeek-R1-Distill-Llama-8B` |
| `2025-01-20` | **DeepSeek-R1-Distill-Qwen (1.5B–32B)** (`deepseek-r1-distill-qwen-32b`) | DeepSeek | 开源（MIT） | 1.5B / 7B / 14B / 32B Dense · Dense Qwen2.5 Backbone Fine-Tuned on 800K R1 Reasoning Samples · 128K | 权重归档 | 蒸馏 `deepseek-r1`；专化 `qwen-2-5-72b` | 未收录 | **P2** | `deepseek-ai/DeepSeek-R1-Distill-Qwen-32B`, `deepseek-ai/DeepSeek-R1-Distill-Qwen-14B` |
| `2025-01-20` | **DeepSeek-R1-Zero** (`deepseek-r1-zero`) | DeepSeek | 开源（MIT） | 671B Total / 37B Active (Pure RL MoE) · Pure-RL GRPO Reasoning Sparse MoE + MLA · 128K | 已退役（`2025-05-28`） | 专化 `deepseek-v3`；同代 `o1-preview` | ★ 7/13 | **P2** | `deepseek-ai/DeepSeek-R1-Zero` |
| `2025-01-20` | **Kimi k1.5** (`kimi-k1-5`) | Moonshot AI | 闭源（Proprietary） | Undisclosed (Closed Multimodal RL) · Multimodal Long-Context RL Reasoning (Long2Short CoT) · 128K | 已退役（`2025-11-01`） | 继承 `kimi-k0-math`；同代 `deepseek-r1` | 未收录 | **P3** | `kimi-k1.5` |
| `2025-01-21` | **Perplexity Sonar (Sonar / Sonar Pro)** (`perplexity-sonar`) | Perplexity AI | 闭源（Proprietary (Fine-Tuned on Llama 3.3 70B + Live Web Index)） | 70B (Llama 3.3 Base) + Retrieval Pipeline · Search-Grounded Fine-Tuned Llama 3.3 70B + Real-Time Citation Orchestrator · 128K | 已退役（`2026-09-27`） | 专化 `llama-3-3-70b` | 未收录 | **P3** | `sonar`, `sonar-pro` |
| `2025-01-22` | **Doubao-1.5-Pro (Seed1.5)** (`doubao-1-5-pro`) | ByteDance Seed (Doubao) | 闭源（Proprietary） | Undisclosed (Sparse MoE) · High-Sparsity MoE (7x Performance-to-Activation Ratio, Prefill-Decode Disaggregated) · 256K | 在役 | 继承 `doubao-pro` | 未收录 | **P0** | `doubao-1-5-pro-32k-250115`, `doubao-1-5-pro-256k-250115` |
| `2025-01-24` | **Baichuan-M1-14B** (`baichuan-m1-14b`) | Baichuan AI | 开源（Baichuan Community License） | 14B Dense · Evidence-Based Medical Reasoning Dense Transformer (20T Tokens) · 32K | 权重归档 | 继承 `baichuan-2-13b` | 未收录 | **P2** | `baichuan-inc/Baichuan-M1-14B-Instruct`, `baichuan-inc/Baichuan-M1-14B-Base` |
| `2025-01-26` | **Qwen2.5-VL (3B / 7B / 72B)** (`qwen-2-5-vl-72b`) | Alibaba Qwen | 开源（Qwen License (72B) / Apache-2.0 (7B)） | 3B / 7B / 72B Multimodal Dense · Dynamic-Resolution ViT + MRoPE + Qwen2.5 LLM (Native GUI Agent) · 128K (Long Video & Native Dynamic Resolution) | 权重归档 | 专化 `qwen-2-5-72b` | 未收录 | **P2** | `Qwen/Qwen2.5-VL-72B-Instruct`, `Qwen/Qwen2.5-VL-7B-Instruct` |
| `2025-01-29` | **Qwen2.5-Max** (`qwen-2-5-max`) | Alibaba Qwen | 闭源（Proprietary） | Undisclosed (Large MoE Flagship) · Large-Scale Closed Sparse MoE (20T Tokens Pretrained) · 128K | 在役 | 专化 `qwen-2-5-72b` | 未收录 | **P0** | `qwen-max-2025-01-25`, `qwen2.5-max` |
| `2025-01-30` | **Mistral Small 3 (24B)** (`mistral-small-3`) | Mistral AI | 开源（Apache-2.0） | 24B Dense · Dense Transformer (Latency-Optimized 24B, Shallow-Wide Layers, No RL/Synthetic Distill Bias) · 32K | 在役 | 继承 `mistral-nemo-12b` | 未收录 | **P2** | `mistralai/Mistral-Small-24B-Instruct-2501`, `mistralai/Mistral-Small-24B-Base-2501` |
| `2025-01-31` | **o3-mini** (`o3-mini`) | OpenAI | 闭源（Proprietary） | Undisclosed · Compact High-Velocity Test-Time RL Reasoning Transformer · 200K | 已退役（`2026-10-23`） | 继承 `o1-mini` | 未收录 | **P3** | `o3-mini-2025-01-31`, `o3-mini` |
| `2025-02-05` | **Gemini 2.0 Pro Experimental** (`gemini-2-0-pro-exp`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Pro Gen-2) · 2M-Context Non-Thinking Flagship Multimodal Transformer · 2M | 已退役（`2025-06-01`） | 继承 `gemini-1-5-pro-001`；同代 `gemini-2-0-flash` | 未收录 | **P3** | `models/gemini-2.0-pro-exp-02-05`, `models/gemini-2.0-pro-exp` |
| `2025-02-17` | **Grok-3 & Grok-3 mini** (`grok-3`) | xAI | 闭源（Proprietary） | Undisclosed (Colossus 200K H100 Cluster) · Colossus 200K-GPU Pretrained + RL Think-Mode Reasoning Transformer · 131K | 已退役（`2026-05-15`） | 继承 `grok-2-1212` | 未收录 | **P3** | `grok-3`, `grok-3-beta` |
| `2025-02-24` | **Claude 3.7 Sonnet** (`claude-3-7-sonnet`) | Anthropic | 闭源（Proprietary） | Undisclosed (Hybrid Extended Thinking) · First Hybrid Reasoning (Extended Thinking Toggle) Transformer · 200K | 已退役（`2026-02-19`） | 继承 `claude-3-5-sonnet-20241022` | ★ 6/13 | **P3** | `claude-3-7-sonnet-20250219`, `claude-3-7-sonnet-latest` |
| `2025-02-25` | **Gemini 2.0 Flash-Lite** (`gemini-2-0-flash-lite`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Flash-Lite) · Ultra-Cost-Efficient 1M-Context Multimodal Transformer · 1M | 已退役（`2026-06-01`） | 蒸馏 `gemini-2-0-flash`；继承 `gemini-1-5-flash-8b` | 未收录 | **P3** | `models/gemini-2.0-flash-lite-001`, `models/gemini-2.0-flash-lite` |
| `2025-02-26` | **IBM Granite 3.2 (2B / 8B Reasoning & Vision 2B)** (`granite-3-2-8b`) | IBM Research | 开源（Apache-2.0） | 8B & 2B Dense (+ Granite Vision 3.2 2B) · Dense Reasoning Transformer (Toggleable Chain-of-Thought + Document Vision VLM 2B) · 128K | 在役 | 继承 `granite-3-1-8b` | 未收录 | **P2** | `ibm-granite/granite-3.2-8b-instruct`, `ibm-granite/granite-vision-3.2-2b` |
| `2025-02-26` | **Phi-4-mini (3.8B & Mini-Reasoning)** (`phi-4-mini`) | Microsoft Research | 开源（MIT） | 3.8B Dense · Dense Transformer (3.8B, 200K Vocab, GQA, 128K Context, Function Calling & Math) · 128K | 在役 | 蒸馏 `phi-4-14b`；继承 `phi-3-5-moe` | 未收录 | **P2** | `microsoft/Phi-4-mini-instruct`, `microsoft/Phi-4-mini-reasoning` |
| `2025-02-26` | **Phi-4-multimodal (5.6B)** (`phi-4-multimodal`) | Microsoft Research | 开源（MIT） | 5.6B Dense · Unified Modality-Routed LoRA Transformer (Text + SigLIP Vision + Conformer Audio, 128K) · 128K | 在役 | 专化 `phi-4-14b` | 未收录 | **P2** | `microsoft/Phi-4-multimodal-instruct` |
| `2025-02-27` | **GPT-4.5 (Orion)** (`gpt-4-5-preview`) | OpenAI | 闭源（Proprietary） | Undisclosed (Largest Pure-Pretraining GPT) · Massive Unsupervised Pretrained Non-Reasoning Transformer (Orion) · 128K | 已退役（`2025-07-14`） | 继承 `gpt-4o-2024-11-20` | 未收录 | **P3** | `gpt-4.5-preview-2025-02-27`, `gpt-4.5-preview` |
| `2025-03-06` | **AI21 Jamba 1.6 (Mini 52B & Large 398B)** (`jamba-1-6-large`) | AI21 Labs | 开源（Jamba Open Model License） | 398B/94B Large & 52B/12B Mini (plus Jamba 1.7-FP8 mid-2025) · Hybrid SSM-Transformer MoE (Grounded Enterprise RAG, Structured JSON & Tool Calling) · 256K | 在役 | 继承 `jamba-1-5-large` | 未收录 | **P2** | `ai21labs/AI21-Jamba-Large-1.6`, `ai21labs/AI21-Jamba-Mini-1.6` |
| `2025-03-06` | **QwQ-32B** (`qwq-32b`) | Alibaba Qwen | 开源（Apache-2.0） | 32.5B Dense · Dense Transformer with Large-Scale Outcome-Verified RL · 128K | 权重归档 | 继承 `qwq-32b-preview`；同代 `deepseek-r1` | 未收录 | **P2** | `Qwen/QwQ-32B` |
| `2025-03-10` | **Hunyuan-TurboS** (`hunyuan-turbos`) | Tencent | 闭源（Proprietary） | 560B Total / 56B Active (Hybrid Mamba-Transformer MoE) · Hybrid Mamba-2 + Transformer Sparse MoE (128 Layers, Adaptive Long-Short CoT) · 256K | 在役 | 继承 `hunyuan-large` | 未收录 | **P0** | `hunyuan-turbos-latest`, `hunyuan-turbos-20250313` |
| `2025-03-12` | **Gemma 3 (1B / 4B / 12B / 27B)** (`gemma-3-27b`) | Google DeepMind | 开源（Gemma Terms of Use） | 27B Dense (Suite: 270M / 1B / 4B / 12B / 27B) · Native Multimodal Dense Transformer (5:1 Local-to-Global Attention, Pan & Scan SigLIP Vision, QK-Norm) · 128K | 在役 | 继承 `gemma-2-27b`；蒸馏 `gemini-2-0-flash` | 未收录 | **P2** | `google/gemma-3-27b-it`, `google/gemma-3-12b-it` |
| `2025-03-12` | **Reka Flash 3 (21B)** (`reka-flash-3`) | Reka AI | 开源（Apache-2.0） | 21B Dense · 21B Dense RL-Trained General Reasoning Transformer · 64K / 100K | 在役 | 蒸馏 `reka-core` | 未收录 | **P2** | `RekaAI/reka-flash-3` |
| `2025-03-13` | **Cohere Command A (111B & Reasoning)** (`cohere-command-a`) | Cohere | 开源（CC-BY-NC-4.0 (Research Weights) / Proprietary Commercial API） | 111B Dense (+ Command A Reasoning released Aug 2025) · Dense Enterprise Transformer (3:1 Sliding Window + Global NoPE Attention, 256K Context, 2xH100 Fit) · 256K | 在役 | 继承 `cohere-command-r-plus` | 未收录 | **P1** | `command-a-03-2025`, `CohereForAI/c4ai-command-a-03-2025` |
| `2025-03-16` | **ERNIE X1 (& X1 Turbo / X1.1)** (`ernie-x1`) | Baidu | 闭源（Proprietary） | Undisclosed (Closed Reasoning) · Deep-Thinking Multimodal Tool-Using RL Model · 128K | 在役 | 继承 `ernie-4-0`；同代 `deepseek-r1` | 未收录 | **P0** | `ernie-x1-32k`, `ernie-x1-turbo-32k` |
| `2025-03-17` | **Mistral Small 3.1 & 3.2 (24B Vision)** (`mistral-small-3-1`) | Mistral AI | 开源（Apache-2.0） | 24B Dense (3.2 refresh released 2025-06-20) · Native Multimodal Dense Transformer (24B + Vision Encoder, 128K Context) · 128K | 在役 | 继承 `mistral-small-3`；同代 `gemma-3-27b` | 未收录 | **P2** | `mistralai/Mistral-Small-3.1-24B-Instruct-2503`, `mistralai/Mistral-Small-3.2-24B-Instruct-2506` |
| `2025-03-18` | **Llama-3.3-Nemotron-Super-49B** (`llama-nemotron-super-49b`) | NVIDIA | 开源（NVIDIA Open Model License + Llama 3.3 Community License） | 49B Dense (v1 Mar 2025; v1.5 Jul 25, 2025) · NAS-Pruned Hybrid Reasoning Transformer (Puzzle NAS on Llama 3.3 70B -> 49B, Toggleable CoT) · 128K | 在役 | 分叉 `llama-3-3-70b`；继承 `llama-3-1-nemotron-70b` | 未收录 | **P2** | `nvidia/Llama-3.3-Nemotron-Super-49B-v1`, `nvidia/Llama-3.3-Nemotron-Super-49B-v1.5` |
| `2025-03-18` | **RWKV-7 Goose (0.19B – 2.9B)** (`rwkv-7-goose`) | RWKV Foundation (Linux Foundation AI) | 开源（Apache-2.0） | 2.9B RNN (Suite: 0.19B / 0.4B / 1.5B / 2.9B; followed by experimental RWKV-8) · Generalized Delta-Rule RNN (Vector-Valued Gating, In-Context Learning Rate, TC0-Transcending Exact State Tracking) · Unlimited (Constant State) | 在役 | 继承 `rwkv-6-finch-7b` | 未收录 | **P2** | `RWKV/RWKV-7`, `BlinkDL/rwkv-7-world` |
| `2025-03-21` | **Hunyuan-T1** (`hunyuan-t1`) | Tencent | 闭源（Proprietary） | 560B Total / 56B Active (Hybrid Reasoning MoE) · Hybrid Mamba-Transformer Deep Reasoning MoE (Built on TurboS) · 128K | 在役 | 专化 `hunyuan-turbos`；同代 `deepseek-r1` | 未收录 | **P0** | `hunyuan-t1-latest`, `hunyuan-t1-20250321` |
| `2025-03-24` | **DeepSeek-V3-0324** (`deepseek-v3-0324`) | DeepSeek | 开源（MIT） | 685B Total / 37B Active (MoE + MLA) · Sparse MoE + MLA (Post-Trained V3 Refresh) · 128K | 权重归档 | 继承 `deepseek-v3` | 未收录 | **P2** | `deepseek-ai/DeepSeek-V3-0324` |
| `2025-03-25` | **Gemini 2.5 Pro** (`gemini-2-5-pro`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Native Multimodal Thinking) · Native Multimodal Built-in Thinking Frontier Transformer · 1M | 已退役（`2026-12-01`） | 继承 `gemini-2-0-pro-exp`；继承 `gemini-2-0-flash-thinking` | ★ 5/13 | **P3** | `models/gemini-2.5-pro-exp-03-25`, `models/gemini-2.5-pro` |
| `2025-03-26` | **Qwen2.5-Omni-7B** (`qwen-2-5-omni-7b`) | Alibaba Qwen | 开源（Apache-2.0） | 7B Base (~11B Total incl. Vision/Audio/Talker; plus 3B) · Thinker-Talker End-to-End Omnimodal Transformer + TMRoPE · 32K | 权重归档 | 专化 `qwen-2-5-vl-72b` | 未收录 | **P2** | `Qwen/Qwen2.5-Omni-7B`, `Qwen/Qwen2.5-Omni-3B` |

### 4.5 第四章 · 开源平权与代理浪潮（`edge-agent-wave` · 2025.04 — 2025.12｜共 90 座：开源 57 / 闭源 33，已立碑 3）

| 发布日 | 模型 / `slug` | 厂商 | 权重与协议 | 规模 / 架构 / 窗口 | 状态与停服日 | 血缘父节点 | 馆藏状态 | 优先级 | 快照 / HF ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `2024-09-19` | **Qwen 2.5 72B** (`qwen-2-5-72b`) | Alibaba Qwen | 开源（Qwen License (72B) / Apache-2.0 (0.5B–32B excl. 3B)） | 72B Dense (Full Family 0.5B–72B) · Dense GQA Transformer (18T Tokens Pretrained) · 128K | 在役 | 继承 `qwen-2-72b`；同代 `chatglm-6b`；同代 `llama-3-8b` | ★ 4/13 | **P2** | `Qwen/Qwen2.5-72B-Instruct`, `Qwen/Qwen2.5-32B-Instruct` |
| `2024-12-12` | **Phi-4 (14B)** (`phi-4-14b`) | Microsoft Research | 开源（MIT） | 14B Dense · Dense Transformer (14B Trained on 9.8T Heavily Curated Synthetic STEM & Textbook Tokens) · 16K | 在役 | 继承 `phi-3-mini`；同代 `phi-3-5-moe` | ★ 4/13 | **P2** | `microsoft/phi-4` |
| `2025-04-01` | **Kimi-VL (A3B / Thinking)** (`kimi-vl-a3b`) | Moonshot AI | 开源（MIT） | 16B Total / 2.8B Active (MoE VL) · MoonViT Native-Resolution Vision Encoder + Sparse MoE Decoder · 128K | 权重归档 | 专化 `kimi-k1-5` | 未收录 | **P2** | `moonshotai/Kimi-VL-A3B-Instruct`, `moonshotai/Kimi-VL-A3B-Thinking` |
| `2025-04-01` | **NVIDIA Nemotron-H (8B / 47B / 56B Hybrid Mamba-2)** (`nemotron-h-8b`) | NVIDIA | 开源（NVIDIA Open Model License） | 8B / 47B / 56B Dense Hybrid · Hybrid Mamba-2 SSM + Sparse Self-Attention + FFN (Only ~8% Attention Layers, FP8 Pretrained) · 8K / 128K | 在役 | 继承 `nemotron-4-340b` | 未收录 | **P2** | `nvidia/Nemotron-H-8B-Base-8K`, `nvidia/Nemotron-H-56B-Base-8K` |
| `2025-04-05` | **Llama 4 Maverick** (`llama-4-maverick`) | Meta AI | 开源（Llama 4 Community License） | 400B Total / 17B Active (128 Experts) · Native Multimodal Sparse MoE (128 Routed Experts + 1 Shared Expert, Early Fusion) · 1M | 在役 | 继承 `llama-3-1-405b`；同代 `llama-4-scout` | 未收录 | **P2** | `meta-llama/Llama-4-Maverick-17B-128E-Instruct`, `meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8` |
| `2025-04-05` | **Llama 4 Scout** (`llama-4-scout`) | Meta AI | 开源（Llama 4 Community License） | 109B Total / 17B Active (16 Experts) · Native Multimodal Sparse MoE (16 Experts, iRoPE Interleaved NoPE/RoPE, Early Fusion) · 10M | 在役 | 继承 `llama-3-3-70b` | 未收录 | **P2** | `meta-llama/Llama-4-Scout-17B-16E-Instruct`, `meta-llama/Llama-4-Scout-17B-16E` |
| `2025-04-07` | **Llama-3.1-Nemotron-Ultra-253B** (`llama-nemotron-ultra-253b`) | NVIDIA | 开源（NVIDIA Open Model License + Llama 3.1 Community License） | 253B Dense (Pruned from 405B) · NAS-Pruned Hybrid Reasoning Transformer (Puzzle NAS on Llama 3.1 405B -> 253B, Toggleable CoT) · 128K | 在役 | 分叉 `llama-3-1-405b`；同代 `llama-nemotron-super-49b` | 未收录 | **P2** | `nvidia/Llama-3.1-Nemotron-Ultra-253B-v1` |
| `2025-04-14` | **GLM-4-32B-0414** (`glm-4-32b-0414`) | Zhipu AI (Z.ai) | 开源（MIT） | 32B Dense (plus 9B) · Dense Transformer (15T Tokens Pretrained, Local Agent & Frontend Tuned) · 32K / 128K | 权重归档 | 继承 `glm-4-9b`；专化 `glm-4-plus` | 未收录 | **P2** | `THUDM/GLM-4-32B-0414`, `zai-org/GLM-4-32B-0414` |
| `2025-04-14` | **GLM-Z1-32B-0414 (& Rumination)** (`glm-z1-32b`) | Zhipu AI (Z.ai) | 开源（MIT） | 32B Dense (plus 9B) · Dense RL Reasoning + Deep-Research Rumination Mode · 32K | 权重归档 | 专化 `glm-4-32b-0414` | 未收录 | **P2** | `THUDM/GLM-Z1-32B-0414`, `THUDM/GLM-Z1-Rumination-32B-0414` |
| `2025-04-14` | **GPT-4.1** (`gpt-4-1`) | OpenAI | 闭源（Proprietary） | Undisclosed · Long-Context Non-Reasoning Agentic Coding Transformer · 1.05M | 停服预警（截止 `2027-01-14`） | 继承 `gpt-4o-2024-11-20`；同代 `gpt-4-5-preview` | 未收录 | **P0** | `gpt-4.1-2025-04-14`, `gpt-4.1` |
| `2025-04-14` | **GPT-4.1 mini** (`gpt-4-1-mini`) | OpenAI | 闭源（Proprietary） | Undisclosed (Small) · Distilled 1M-Context Multimodal Transformer · 1.05M | 停服预警（截止 `2027-01-14`） | 蒸馏 `gpt-4-1`；继承 `gpt-4o-mini` | 未收录 | **P0** | `gpt-4.1-mini-2025-04-14`, `gpt-4.1-mini` |
| `2025-04-14` | **GPT-4.1 nano** (`gpt-4-1-nano`) | OpenAI | 闭源（Proprietary） | Undisclosed (Ultra-Small Nano) · Ultra-Compact 1M-Context Distilled Transformer · 1.05M | 停服预警（截止 `2027-01-14`） | 蒸馏 `gpt-4-1-mini` | 未收录 | **P0** | `gpt-4.1-nano-2025-04-14`, `gpt-4.1-nano` |
| `2025-04-16` | **o3** (`o3`) | OpenAI | 闭源（Proprietary） | Undisclosed (Frontier Agentic Reasoning) · Agentic Tool-Using Test-Time RL Reasoning Transformer · 200K | 停服预警（截止 `2026-12-11`） | 继承 `o1` | 未收录 | **P0** | `o3-2025-04-16`, `o3` |
| `2025-04-16` | **o4-mini** (`o4-mini`) | OpenAI | 闭源（Proprietary） | Undisclosed (Compact Agentic Reasoning) · Compact Agentic Test-Time RL Reasoning Transformer · 200K | 已退役（`2026-10-23`） | 继承 `o3-mini`；同代 `o3` | 未收录 | **P3** | `o4-mini-2025-04-16`, `o4-mini` |
| `2025-04-17` | **Seed-Thinking-v1.5 (Doubao-1.5-Thinking-Pro)** (`seed-thinking-v1-5`) | ByteDance Seed (Doubao) | 闭源（Proprietary） | 200B Total / 20B Active (MoE) · RL Reasoning Sparse MoE (200B Total / 20B Active) · 128K | 在役 | 专化 `doubao-1-5-pro`；同代 `deepseek-r1` | 未收录 | **P0** | `doubao-1-5-thinking-pro-250415`, `doubao-1-5-thinking-vision-pro-250428` |
| `2025-04-29` | **Qwen3-235B-A22B (& Dense 0.6B–32B)** (`qwen-3-235b-a22b`) | Alibaba Qwen | 开源（Apache-2.0） | 235B Total / 22B Active MoE (36T Tokens, 119 Languages) · Hybrid Thinking/Non-Thinking Sparse MoE (128 Experts, 8 Active) + Dense 0.6B–32B · 128K (256K in 2507 refresh) | 在役 | 继承 `qwen-2-5-72b`；继承 `qwq-32b` | 未收录 | **P2** | `Qwen/Qwen3-235B-A22B`, `Qwen/Qwen3-235B-A22B-Instruct-2507` |
| `2025-04-29` | **Qwen3-30B-A3B** (`qwen-3-30b-a3b`) | Alibaba Qwen | 开源（Apache-2.0） | 30.5B Total / 3.3B Active (MoE) · Ultra-Efficient Edge Sparse MoE (128 Experts, 8 Active) · 128K (256K in 2507 refresh) | 在役 | 同代 `qwen-3-235b-a22b` | 未收录 | **P2** | `Qwen/Qwen3-30B-A3B`, `Qwen/Qwen3-30B-A3B-Instruct-2507` |
| `2025-04-30` | **Amazon Nova Premier** (`amazon-nova-premier`) | Amazon Web Services | 闭源（Proprietary (AWS Bedrock)） | Undisclosed (Premier Flagship) · 1M-Context Multimodal Flagship & Model-Distillation Teacher · 1M | 在役 | 继承 `amazon-nova-pro` | 未收录 | **P1** | `amazon.nova-premier-v1:0`, `us.amazon.nova-premier-v1:0` |
| `2025-04-30` | **DeepSeek-Prover-V2 (671B / 7B)** (`deepseek-prover-v2`) | DeepSeek | 开源（DeepSeek Model License） | 671B Total / 37B Active & 7B Dense · Formal Theorem-Proving MoE (Lean 4 Subgoal Decomposition + RL) · 128K | 权重归档 | 专化 `deepseek-v3` | 未收录 | **P2** | `deepseek-ai/DeepSeek-Prover-V2-671B`, `deepseek-ai/DeepSeek-Prover-V2-7B` |
| `2025-04-30` | **MiMo-7B (Base / SFT / RL)** (`mimo-7b`) | Xiaomi | 开源（MIT） | 7B Dense · Reasoning-Born Dense Transformer + Multi-Token Prediction (25T Tokens Pretrained) · 32K | 权重归档 | 同代 `qwen-3-235b-a22b` | 未收录 | **P2** | `XiaomiMiMo/MiMo-7B-RL`, `XiaomiMiMo/MiMo-7B-Base` |
| `2025-04-30` | **Phi-4-reasoning & Phi-4-reasoning-plus (14B)** (`phi-4-reasoning`) | Microsoft Research | 开源（MIT） | 14B Dense · Dense Reasoning Transformer (Phi-4 14B + o3-mini SFT + Outcome-Based RL) · 32K | 在役 | 专化 `phi-4-14b` | 未收录 | **P2** | `microsoft/Phi-4-reasoning`, `microsoft/Phi-4-reasoning-plus` |
| `2025-05-07` | **Mistral Medium 3** (`mistral-medium-3`) | Mistral AI | 闭源（Proprietary (API / Enterprise Managed)） | Undisclosed (Enterprise Mid-Tier; later Medium 3.5 128B opened) · Undisclosed Multimodal Transformer (Enterprise Cost-Efficiency Tier) · 128K | 在役 | 继承 `mistral-large-2` | 未收录 | **P1** | `mistral-medium-2505`, `mistral-medium-2508` |
| `2025-05-08` | **Seed-Coder-8B (Base / Instruct / Reasoning)** (`seed-coder-8b`) | ByteDance Seed (Doubao) | 开源（MIT） | 8B Dense · Model-Centric Data-Pipeline 8B Dense Code Transformer · 32K | 权重归档 | 专化 `doubao-1-5-pro` | 未收录 | **P2** | `ByteDance-Seed/Seed-Coder-8B-Base`, `ByteDance-Seed/Seed-Coder-8B-Instruct` |
| `2025-05-20` | **Gemma 3n (E2B / E4B)** (`gemma-3n-e4b`) | Google DeepMind | 开源（Gemma Terms of Use） | E4B (4B Effective / 8B Raw) & E2B (2B Effective / 5B Raw) · MatFormer Nested Multimodal Edge Transformer (Per-Layer Embeddings PLE, Text+Image+Audio+Video) · 32K | 在役 | 专化 `gemma-3-27b` | 未收录 | **P2** | `google/gemma-3n-E4B-it`, `google/gemma-3n-E2B-it` |
| `2025-05-22` | **Claude Opus 4** (`claude-opus-4`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 4 Frontier) · Hybrid Extended-Thinking Long-Horizon Agentic Transformer · 200K | 已退役（`2026-06-15`） | 继承 `claude-3-opus`；继承 `claude-3-7-sonnet` | 未收录 | **P3** | `claude-opus-4-20250514`, `claude-opus-4-0` |
| `2025-05-22` | **Claude Sonnet 4** (`claude-sonnet-4`) | Anthropic | 闭源（Proprietary） | Undisclosed (Sonnet 4 Tier) · Hybrid Extended-Thinking Coding Workhorse Transformer · 200K (1M Beta) | 已退役（`2026-06-15`） | 继承 `claude-3-7-sonnet`；同代 `claude-opus-4` | 未收录 | **P3** | `claude-sonnet-4-20250514`, `claude-sonnet-4-0` |
| `2025-05-23` | **Devstral (Small 2505)** (`devstral-small-2505`) | Mistral AI & All Hands AI | 开源（Apache-2.0） | 24B Dense · Dense Transformer (Agentic Software Engineering Fine-Tune on Mistral Small 3.1 24B) · 128K | 在役 | 专化 `mistral-small-3-1`；继承 `codestral-22b` | 未收录 | **P2** | `mistralai/Devstral-Small-2505`, `mistralai/Devstral-Small-2507` |
| `2025-05-28` | **DeepSeek-R1-0528** (`deepseek-r1-0528`) | DeepSeek | 开源（MIT） | 685B Total / 37B Active (plus Qwen3-8B Distill) · Deepened RL Reasoning MoE + MLA (+ Qwen3-8B Cross-Distill) · 128K | 权重归档 | 继承 `deepseek-r1`；专化 `deepseek-v3-0324` | 未收录 | **P2** | `deepseek-ai/DeepSeek-R1-0528`, `deepseek-ai/DeepSeek-R1-0528-Qwen3-8B` |
| `2025-06-01` | **MiMo-VL-7B (SFT / RL)** (`mimo-vl-7b`) | Xiaomi | 开源（MIT） | 7B Multimodal Dense · Native-Resolution ViT + MiMo-7B + Mixed On-Policy RL (MORL) · 32K | 权重归档 | 专化 `mimo-7b` | 未收录 | **P2** | `XiaomiMiMo/MiMo-VL-7B-RL`, `XiaomiMiMo/MiMo-VL-7B-SFT` |
| `2025-06-10` | **Magistral Small (2506)** (`magistral-small-2506`) | Mistral AI | 开源（Apache-2.0） | 24B Dense (Closed sibling: Magistral Medium) · Dense Reasoning Transformer (Pure RL on Mistral Small 3.1 24B, Multilingual CoT) · 40K / 128K | 权重归档 | 专化 `mistral-small-3-1` | 未收录 | **P2** | `mistralai/Magistral-Small-2506`, `mistralai/Magistral-Small-2509` |
| `2025-06-10` | **o3-pro** (`o3-pro`) | OpenAI | 闭源（Proprietary） | Undisclosed (Max Test-Time Compute) · Max-Compute Extended Test-Time RL Reasoning (o3 Pro) · 200K | 停服预警（截止 `2026-12-11`） | 专化 `o3`；继承 `o1-pro` | 未收录 | **P0** | `o3-pro-2025-06-10`, `o3-pro` |
| `2025-06-16` | **MiniMax-M1** (`minimax-m1`) | MiniMax | 开源（Apache-2.0） | 456B Total / 45.9B Active (MoE) · Hybrid Lightning Attention MoE + CISPO Large-Scale RL Reasoning · 1M | 权重归档 | 专化 `minimax-01`；同代 `deepseek-r1` | 未收录 | **P2** | `MiniMaxAI/MiniMax-M1-80k`, `MiniMaxAI/MiniMax-M1-40k` |
| `2025-06-17` | **Gemini 2.5 Flash** (`gemini-2-5-flash`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Flash Gen-2.5) · Hybrid Thinking-Budget 1M Multimodal Transformer · 1M | 已退役（`2026-12-01`） | 蒸馏 `gemini-2-5-pro`；继承 `gemini-2-0-flash` | 未收录 | **P3** | `models/gemini-2.5-flash`, `models/gemini-2.5-flash-preview-04-17` |
| `2025-06-25` | **Doubao-Seed-1.6 (& 1.8)** (`doubao-seed-1-6`) | ByteDance Seed (Doubao) | 闭源（Proprietary） | Undisclosed (Closed Multimodal MoE) · Adaptive Chain-of-Thought (AdaCoT) Native Multimodal MoE · 256K | 在役 | 继承 `seed-thinking-v1-5` | 未收录 | **P1** | `doubao-seed-1-6-250615`, `doubao-seed-1-6-thinking-250615` |
| `2025-06-27` | **Hunyuan-A13B** (`hunyuan-a13b`) | Tencent | 开源（Apache-2.0） | 80B Total / 13B Active (MoE) · Fine-Grained Hybrid-Thinking Sparse MoE (64 Experts, 8 Active) · 256K | 在役 | 蒸馏 `hunyuan-turbos` | 未收录 | **P2** | `tencent/Hunyuan-A13B-Instruct`, `tencent/Hunyuan-A13B-Pretrain` |
| `2025-06-30` | **ERNIE 4.5 (Open-Weight Family)** (`ernie-4-5-300b-a47b`) | Baidu | 开源（Apache-2.0） | 300B-A47B Text / 424B-A47B VL / 21B-A3B / 28B-A3B VL / 0.3B Dense · Heterogeneous Multimodal Sparse MoE (Modality-Isolated Routing) · 128K | 在役 | 继承 `ernie-4-0`；同代 `ernie-x1` | 未收录 | **P2** | `baidu/ERNIE-4.5-300B-A47B-PT`, `baidu/ERNIE-4.5-VL-424B-A47B-PT` |
| `2025-07-01` | **Intern-S1 (& Intern-S2 Ecosystem)** (`intern-s1`) | Shanghai AI Laboratory | 开源（Apache-2.0） | 241B Multimodal MoE (235B Language MoE + 6B InternViT) · Scientific Multimodal Sparse MoE Reasoning Model (Chemistry / Materials / Physics Tokenizers) · 128K | 在役 | 专化 `internlm3-8b-instruct` | 未收录 | **P2** | `internlm/Intern-S1`, `internlm/Intern-S1-mini` |
| `2025-07-01` | **Step-3** (`step-3`) | StepFun | 开源（Apache-2.0） | 321B Total / 38B Active (MoE VL Reasoning) · Multi-Matrix Factorization Attention (MFA) + Attention-FFN Disaggregation Multimodal MoE · 64K | 在役 | 继承 `step-2` | 未收录 | **P2** | `stepfun-ai/step3` |
| `2025-07-08` | **SmolLM3-3B** (`smollm3-3b`) | Hugging Face | 开源（Apache-2.0） | 3B Dense · Dense Hybrid-Thinking Transformer (NoPE/RoPE 3:1 Interleaved Attention, GQA, 64K Native / 128K YaRN) · 128K (64K Native + YaRN) | 在役 | 继承 `smollm2-1-7b` | 未收录 | **P2** | `HuggingFaceTB/SmolLM3-3B`, `HuggingFaceTB/SmolLM3-3B-Base` |
| `2025-07-09` | **Grok-4 (0709 / Heavy)** (`grok-4`) | xAI | 闭源（Proprietary） | Undisclosed (Colossus RL Scale) · Native Tool-Using Multi-Agent RL Reasoning Transformer · 256K | 停服预警（截止 `2027-01-31`） | 继承 `grok-3` | 未收录 | **P0** | `grok-4-0709`, `grok-4` |
| `2025-07-10` | **Liquid AI LFM2 (350M / 700M / 1.2B / 2.6B)** (`lfm2-2-6b`) | Liquid AI | 开源（LFM Open License v1.0 (Free Commercial <$10M Revenue)） | 2.6B Dense Hybrid (Suite: 350M / 700M / 1.2B / 2.6B + VL) · Hardware-in-the-Loop Hybrid (Gated Short Convolutions + Grouped-Query Attention, Edge CPU-Optimized) · 32K | 在役 | 继承 `transformer-2017` | 未收录 | **P2** | `LiquidAI/LFM2-2.6B`, `LiquidAI/LFM2-1.2B` |
| `2025-07-11` | **Kimi K2 (& 0905)** (`kimi-k2`) | Moonshot AI | 开源（Modified MIT License） | 1.04T Total / 32B Active (MoE) · 1T Sparse MoE (384 Experts, 8 Active) + MuonClip Optimizer (15.5T Tokens) · 128K (256K in 0905) | 在役 | 继承 `kimi-moonshot-v1`；继承 `kimi-k1-5` | 未收录 | **P2** | `moonshotai/Kimi-K2-Instruct`, `moonshotai/Kimi-K2-Base` |
| `2025-07-22` | **Gemini 2.5 Flash-Lite** (`gemini-2-5-flash-lite`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Flash-Lite Gen-2.5) · Ultra-Fast Optional-Thinking 1M Multimodal Transformer · 1M | 已退役（`2026-12-02` 实测 404） | 蒸馏 `gemini-2-5-flash`；继承 `gemini-2-0-flash-lite` | 未收录 | **P3** | `models/gemini-2.5-flash-lite` |
| `2025-07-22` | **Qwen3-Coder-480B-A35B** (`qwen-3-coder-480b`) | Alibaba Qwen | 开源（Apache-2.0） | 480B Total / 35B Active (MoE) · Agentic Coding Sparse MoE (160 Experts, 8 Active) · 256K (extendable to 1M) | 在役 | 专化 `qwen-3-235b-a22b`；继承 `qwen-2-5-coder-32b` | 未收录 | **P2** | `Qwen/Qwen3-Coder-480B-A35B-Instruct`, `Qwen/Qwen3-Coder-30B-A3B-Instruct` |
| `2025-07-28` | **GLM-4.5 (& Air / 4.5V)** (`glm-4-5`) | Zhipu AI (Z.ai) | 开源（MIT） | 355B Total / 32B Active MoE (Air: 106B / 12B) · Hybrid-Reasoning ARC Sparse MoE (plus 106B Air & 4.5V Multimodal) · 128K | 在役 | 继承 `glm-4-plus`；继承 `glm-z1-32b` | 未收录 | **P2** | `zai-org/GLM-4.5`, `zai-org/GLM-4.5-Air` |
| `2025-07-30` | **Codestral 25.08** (`codestral-2508`) | Mistral AI | 闭源（Proprietary） | Undisclosed (Enterprise Code Specialist) · Code-Specialized FIM & Low-Latency Completion Transformer · 256K | 停服预警（截止 `2026-12-31`） | 继承 `codestral-22b` | 未收录 | **P0** | `codestral-2508`, `codestral-latest` |
| `2025-08-01` | **Baichuan-M2-32B (& M2 Plus)** (`baichuan-m2-32b`) | Baichuan AI | 开源（Baichuan Community License） | 32B Dense · Clinical Reasoning Dense Transformer + Large Verifier System Multi-Stage RL · 32K / 128K | 在役 | 继承 `baichuan-m1-14b` | 未收录 | **P2** | `baichuan-inc/Baichuan-M2-32B` |
| `2025-08-05` | **Claude Opus 4.1** (`claude-opus-4-1`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 4.1 Tier) · Hybrid Extended-Thinking Agentic Transformer · 200K | 停服预警（截止 `2027-01-08`） | 继承 `claude-opus-4` | 未收录 | **P0** | `claude-opus-4-1-20250805`, `claude-opus-4-1` |
| `2025-08-05` | **OpenAI gpt-oss-120b** (`gpt-oss-120b`) | OpenAI | 开源（Apache-2.0） | 116.8B Total / 5.1B Active (Sparse MoE) · Sparse MoE Reasoning Transformer (128 Experts, Top-4 Routing, Alternating Banded Sparse Attention, MXFP4, Harmony CoT) · 128K | 在役 | 继承 `gpt-2`；蒸馏 `o4-mini` | 未收录 | **P2** | `openai/gpt-oss-120b` |
| `2025-08-05` | **OpenAI gpt-oss-20b** (`gpt-oss-20b`) | OpenAI | 开源（Apache-2.0） | 20.9B Total / 3.6B Active (Sparse MoE) · Sparse MoE Reasoning Transformer (32 Experts, Top-4 Routing, MXFP4, 16GB Edge Target) · 128K | 在役 | 蒸馏 `gpt-oss-120b` | 未收录 | **P2** | `openai/gpt-oss-20b` |
| `2025-08-07` | **GPT-5** (`gpt-5`) | OpenAI | 闭源（Proprietary） | Undisclosed (Unified Frontier System) · Unified Fast + Adaptive Thinking Router Multimodal Transformer · 400K | 停服预警（截止 `2026-12-11`） | 继承 `gpt-4-1`；继承 `o3` | 未收录 | **P0** | `gpt-5-2025-08-07`, `gpt-5` |
| `2025-08-07` | **GPT-5 mini** (`gpt-5-mini`) | OpenAI | 闭源（Proprietary） | Undisclosed (Compact GPT-5) · Distilled Adaptive-Reasoning Multimodal Transformer · 400K | 停服预警（截止 `2026-12-11`） | 蒸馏 `gpt-5`；继承 `gpt-4-1-mini` | 未收录 | **P0** | `gpt-5-mini-2025-08-07`, `gpt-5-mini` |
| `2025-08-07` | **GPT-5 nano** (`gpt-5-nano`) | OpenAI | 闭源（Proprietary） | Undisclosed (Ultra-Small Nano) · Ultra-Compact Adaptive-Reasoning Transformer · 400K | 停服预警（截止 `2026-12-11`） | 蒸馏 `gpt-5-mini`；继承 `gpt-4-1-nano` | 未收录 | **P0** | `gpt-5-nano-2025-08-07`, `gpt-5-nano` |
| `2025-08-07` | **GPT-5 pro** (`gpt-5-pro`) | OpenAI | 闭源（Proprietary） | Undisclosed (Max-Compute GPT-5) · Extended Parallel Test-Time Compute GPT-5 System · 400K | 停服预警（截止 `2026-12-11`） | 专化 `gpt-5`；继承 `o3-pro` | 未收录 | **P0** | `gpt-5-pro-2025-10-06`, `gpt-5-pro` |
| `2025-08-20` | **Seed-OSS-36B** (`seed-oss-36b`) | ByteDance Seed (Doubao) | 开源（Apache-2.0） | 36B Dense (12T Tokens) · Dense GQA Transformer with Native 512K Context & Configurable Thinking Budget · 512K | 在役 | 蒸馏 `doubao-seed-1-6` | 未收录 | **P2** | `ByteDance-Seed/Seed-OSS-36B-Instruct`, `ByteDance-Seed/Seed-OSS-36B-Base` |
| `2025-08-21` | **DeepSeek-V3.1 (& Terminus)** (`deepseek-v3-1`) | DeepSeek | 开源（MIT） | 685B Total / 37B Active (MoE + MLA) · Hybrid Thinking/Non-Thinking Sparse MoE + MLA (UE8M0 FP8) · 128K | 权重归档 | 继承 `deepseek-v3-0324`；继承 `deepseek-r1-0528` | 未收录 | **P2** | `deepseek-ai/DeepSeek-V3.1`, `deepseek-ai/DeepSeek-V3.1-Terminus` |
| `2025-08-23` | **Grok-2 / Grok 2.5 Open Weights (~270B MoE)** (`grok-2-open`) | xAI | 开源（Grok 2 Community License Agreement (No Competing Model Training)） | ~269.5B Total (Sparse MoE) · Sparse Mixture-of-Experts Transformer (~270B MoE, 500GB BF16/FP8 Weights, SGLang Native) · 128K | 在役 | 继承 `grok-1`；同代 `grok-2-1212` | 未收录 | **P2** | `xai-org/grok-2` |
| `2025-08-25` | **Nous Hermes 4 (14B / 70B / 405B)** (`hermes-4-405b`) | Nous Research | 开源（Llama 3.1 Community License (70B/405B)） | 405B Dense (Suite: 14B Qwen-based / 70B & 405B Llama-3.1-based) · Dense Transformer (Hybrid Toggleable Reasoning via <think> Tags) · 128K | 在役 | 继承 `hermes-3-405b`；分叉 `llama-3-1-405b` | 未收录 | **P2** | `NousResearch/Hermes-4-405B`, `NousResearch/Hermes-4-70B` |
| `2025-09-01` | **LongCat-Flash-Chat (& Thinking)** (`longcat-flash-chat`) | Meituan LongCat | 开源（MIT） | 560B Total / 18.6B–31.3B Dynamic Active (avg 27B) · Zero-Computation Experts Dynamic Sparse MoE (Shortcut-Connected MoE) · 128K | 在役 | 同代 `deepseek-v3-1` | 未收录 | **P2** | `meituan-longcat/LongCat-Flash-Chat`, `meituan-longcat/LongCat-Flash-Thinking` |
| `2025-09-02` | **Swiss AI Apertus (8B / 70B & Apertus 1.5)** (`apertus-70b`) | Swiss AI Initiative (EPFL / ETH Zurich / CSCS) | 开源（Apache-2.0） | 70B & 8B Dense (Apertus 1.5 released Jul 24, 2026) · Fully Open Sovereign Dense Transformer (15T Compliant Tokens, 1,000+ Languages, xIELU Activation, Opt-Out Respected) · 64K | 在役 | 继承 `transformer-2017`；同代 `olmo-3-32b` | 未收录 | **P2** | `swiss-ai/Apertus-70B-Instruct-2509`, `swiss-ai/Apertus-8B-Instruct-2509` |
| `2025-09-10` | **Qwen3-Next-80B-A3B** (`qwen-3-next-80b-a3b`) | Alibaba Qwen | 开源（Apache-2.0） | 80B Total / 3B Active (Ultra-Sparse Hybrid MoE) · Hybrid Attention (Gated DeltaNet + Gated Attention) + Ultra-Sparse MoE (3.7% Active) + MTP · 256K (extendable to 1M) | 在役 | 专化 `qwen-3-30b-a3b` | 未收录 | **P2** | `Qwen/Qwen3-Next-80B-A3B-Instruct`, `Qwen/Qwen3-Next-80B-A3B-Thinking` |
| `2025-09-15` | **GPT-5-Codex** (`gpt-5-codex`) | OpenAI | 闭源（Proprietary） | Undisclosed · Agentic Software-Engineering Specialized GPT-5 Transformer · 400K | 在役 | 专化 `gpt-5`；继承 `openai-codex` | 未收录 | **P1** | `gpt-5-codex` |
| `2025-09-23` | **Qwen3-Max (& Max-Thinking)** (`qwen-3-max`) | Alibaba Qwen | 闭源（Proprietary） | 1T+ Total Parameters (Closed MoE Flagship) · 1T+ Closed Sparse MoE (36T Tokens Pretrained) · 256K | 在役 | 继承 `qwen-2-5-max`；专化 `qwen-3-235b-a22b` | 未收录 | **P1** | `qwen3-max`, `qwen3-max-2025-09-23` |
| `2025-09-29` | **Claude Sonnet 4.5** (`claude-sonnet-4-5`) | Anthropic | 闭源（Proprietary） | Undisclosed · Long-Horizon Autonomous Coding & Computer-Use Transformer · 200K (1M Beta) | 已退役（`2026-11-30`） | 继承 `claude-sonnet-4` | 未收录 | **P0** | `claude-sonnet-4-5-20250929`, `claude-sonnet-4-5` |
| `2025-09-29` | **DeepSeek-V3.2-Exp** (`deepseek-v3-2-exp`) | DeepSeek | 开源（MIT） | 685B Total / 37B Active (MoE + DSA) · Sparse MoE + MLA + DeepSeek Sparse Attention (DSA) · 128K | 权重归档 | 专化 `deepseek-v3-1` | 未收录 | **P2** | `deepseek-ai/DeepSeek-V3.2-Exp` |
| `2025-09-29` | **GLM-4.6 (& 4.6V)** (`glm-4-6`) | Zhipu AI (Z.ai) | 开源（MIT） | 357B Total / 32B Active MoE · Agentic Coding Sparse MoE (Domestic FP8 + INT4 Optimized) · 200K | 在役 | 继承 `glm-4-5` | 未收录 | **P2** | `zai-org/GLM-4.6`, `zai-org/GLM-4.6V` |
| `2025-09-30` | **Ring-1T (incl. Preview & Ring-Lite)** (`ring-1t`) | InclusionAI (Ant Group) | 开源（MIT） | 1T Total / ~50B Active (MoE Thinking) · 1T-Parameter RL Thinking Sparse MoE (IcePop RL Stabilization) · 128K | 在役 | 同代 `kimi-k2` | 未收录 | **P2** | `inclusionAI/Ring-1T`, `inclusionAI/Ring-1T-preview` |
| `2025-10-02` | **IBM Granite 4.0 (Hybrid Mamba-2 MoE)** (`granite-4-0-h-small`) | IBM Research | 开源（Apache-2.0） | 32B/9B H-Small & 7B/1B H-Tiny (Hybrid MoE) · Hybrid Mamba-2 SSM + Transformer MoE (9:1 Mamba-to-Attention, Cryptographically Signed, ISO 42001) · 128K | 在役 | 继承 `granite-3-2-8b` | 未收录 | **P2** | `ibm-granite/granite-4.0-h-small`, `ibm-granite/granite-4.0-h-tiny` |
| `2025-10-08` | **AI21 Jamba Reasoning 3B** (`jamba-reasoning-3b`) | AI21 Labs | 开源（Apache-2.0） | 3B Hybrid · Edge Hybrid SSM-Transformer Reasoning Model (26 Mamba Layers + 2 Attention Layers) · 256K (Scalable to 1M) | 在役 | 专化 `jamba-1-6-large` | 未收录 | **P2** | `ai21labs/AI21-Jamba-Reasoning-3B`, `ai21labs/AI21-Jamba-Reasoning-3B-GGUF` |
| `2025-10-09` | **Ling-1T** (`ling-1t`) | InclusionAI (Ant Group) | 开源（MIT） | 1T Total / ~50B Active (MoE) · Ling 2.0 1T-Parameter Non-Thinking Sparse MoE (20T Tokens, FP8) · 128K | 在役 | 同代 `ring-1t` | 未收录 | **P2** | `inclusionAI/Ling-1T` |
| `2025-10-15` | **Claude Haiku 4.5** (`claude-haiku-4-5`) | Anthropic | 闭源（Proprietary） | Undisclosed (Small Fast Tier) · Compact Hybrid-Thinking High-Speed Transformer · 200K | 停服预警（截止 `2026-12-31`） | 继承 `claude-3-5-haiku`；蒸馏 `claude-sonnet-4-5` | 未收录 | **P0** | `claude-haiku-4-5-20251001`, `claude-haiku-4-5` |
| `2025-10-27` | **MiniMax-M2** (`minimax-m2`) | MiniMax | 开源（Modified MIT License） | 230B Total / 10B Active (MoE) · Compact High-Speed Agentic Coding Sparse MoE · 205K | 权重归档 | 继承 `minimax-m1` | 未收录 | **P2** | `MiniMaxAI/MiniMax-M2`, `MiniMax-M2` |
| `2025-11-01` | **Step-Audio-R1 (& Step-Audio Family)** (`step-audio-r1`) | StepFun | 开源（Apache-2.0） | 33B Audio Reasoning (Family 3B–132B) · Modality-Grounded Reasoning Distillation (MGRD) Native Audio Chain-of-Thought Model · 64K | 在役 | 专化 `step-3` | 未收录 | **P2** | `stepfun-ai/Step-Audio-R1`, `stepfun-ai/Step-Audio-Chat` |
| `2025-11-06` | **Kimi K2 Thinking** (`kimi-k2-thinking`) | Moonshot AI | 开源（Modified MIT License） | 1.04T Total / 32B Active (Native INT4 QAT) · 1T Sparse MoE + Native INT4 Quantization-Aware Training + Interleaved Tool-Thinking · 256K | 在役 | 专化 `kimi-k2` | 未收录 | **P2** | `moonshotai/Kimi-K2-Thinking`, `kimi-k2-thinking` |
| `2025-11-13` | **GPT-5.1** (`gpt-5-1`) | OpenAI | 闭源（Proprietary） | Undisclosed · Adaptive-Reasoning Unified Multimodal Transformer (Instant & Thinking) · 400K | 停服预警（截止 `2027-04-01`） | 继承 `gpt-5` | 未收录 | **P0** | `gpt-5.1-2025-11-13`, `gpt-5.1` |
| `2025-11-18` | **Gemini 3 Pro Preview** (`gemini-3-pro-preview`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Gen-3 Pro) · Gen-3 Agentic Native Multimodal Deep-Thinking Transformer · 1M | 已退役（`2026-12-02` 实测 404） | 继承 `gemini-2-5-pro` | 未收录 | **P3** | `models/gemini-3-pro-preview`, `models/gemini-3-pro` |
| `2025-11-19` | **Grok 4.1 / Grok 4.1 Fast** (`grok-4-1-fast`) | xAI | 闭源（Proprietary） | Undisclosed (Fast Tier) · 2M-Context High-Throughput Enterprise Reasoning Transformer · 2M | 已退役（`2026-05-15`） | 蒸馏 `grok-4` | 未收录 | **P3** | `grok-4-1-fast-reasoning`, `grok-4-1-fast-non-reasoning` |
| `2025-11-20` | **OLMo 3 (7B / 32B Base, Instruct & Think)** (`olmo-3-32b`) | Allen Institute for AI (Ai2) | 开源（Apache-2.0） | 32B Dense (Suite: 7B / 32B Base, SFT, DPO, Think) · Dense Reasoning Transformer (65K Context, 9.3T Dolma 3 Corpus, Full Open RLVR Think Track) · 65K | 在役 | 继承 `olmo-2-32b` | 未收录 | **P2** | `allenai/Olmo-3-32B-Think`, `allenai/Olmo-3-1125-32B` |
| `2025-11-24` | **Claude Opus 4.5** (`claude-opus-4-5`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 4.5 Frontier) · Frontier Hybrid-Thinking Agentic Multimodal Transformer · 200K | 停服预警（截止 `2027-01-22`） | 继承 `claude-opus-4-1` | 未收录 | **P0** | `claude-opus-4-5-20251101`, `claude-opus-4-5` |
| `2025-12-01` | **DeepSeek-V3.2 (& Speciale)** (`deepseek-v3-2`) | DeepSeek | 开源（MIT） | 685.4B Total / 37B Active (MoE + DSA) · Sparse MoE + DSA + Large-Scale Agentic RL · 128K | 权重归档 | 继承 `deepseek-v3-2-exp` | 未收录 | **P2** | `deepseek-ai/DeepSeek-V3.2`, `deepseek-ai/DeepSeek-V3.2-Speciale` |
| `2025-12-01` | **GLM-4.7** (`glm-4-7`) | Zhipu AI (Z.ai) | 开源（MIT） | ~357B Total / 32B Active MoE · Agentic Coding & Interleaved-Thinking Sparse MoE · 200K | 停服预警（截止 `2026-12-31`） | 继承 `glm-4-6` | 未收录 | **P0** | `zai-org/GLM-4.7` |
| `2025-12-01` | **MiMo-V2-Flash** (`mimo-v2-flash`) | Xiaomi | 开源（MIT） | 309B Total / 15B Active (MoE) · High-Efficiency Sparse MoE (Hybrid Sliding-Window + Global Attention) · 256K | 在役 | 继承 `mimo-7b` | 未收录 | **P2** | `XiaomiMiMo/MiMo-V2-Flash` |
| `2025-12-02` | **Amazon Nova 2 Lite** (`amazon-nova-2-lite`) | Amazon Web Services | 闭源（Proprietary (AWS Bedrock)） | Undisclosed (Nova 2 Lite) · 2nd-Gen 1M Reasoning-Capable Multimodal Transformer · 1M | 在役 | 继承 `amazon-nova-lite` | 未收录 | **P1** | `amazon.nova-2-lite-v1:0`, `us.amazon.nova-2-lite-v1:0` |
| `2025-12-02` | **Amazon Nova 2 Pro** (`amazon-nova-2-pro`) | Amazon Web Services | 闭源（Proprietary (AWS Bedrock)） | Undisclosed (Nova 2 Pro) · 2nd-Gen Frontier Multimodal Agentic Reasoning Transformer · 1M | 在役 | 继承 `amazon-nova-premier`；同代 `amazon-nova-2-lite` | 未收录 | **P1** | `amazon.nova-2-pro-v1:0`, `us.amazon.nova-2-pro-v1:0` |
| `2025-12-02` | **Mistral Large 3 (675B-A41B)** (`mistral-large-3`) | Mistral AI | 开源（Apache-2.0） | 675B Total / 41B Active (Sparse MoE) · Native Multimodal Sparse MoE Transformer (675B Total / 41B Active + 2.5B Vision Encoder) · 256K | 停服预警（截止 `2027-04-30`） | 继承 `mistral-large-2` | 未收录 | **P0** | `mistralai/Mistral-Large-3-675B-Instruct-2512`, `mistralai/Mistral-Large-3-675B-Base-2512` |
| `2025-12-09` | **Devstral 2 (123B) & Devstral Small 2 (24B)** (`devstral-2-123b`) | Mistral AI | 开源（Modified MIT (123B) / Apache-2.0 (Small 2 24B)） | 123B Dense (Devstral 2) & 24B Dense (Devstral Small 2) · Dense Agentic Software Engineering Transformer (256K Context, Multi-File Tool Loop) · 256K | 在役 | 继承 `devstral-small-2505` | 未收录 | **P2** | `mistralai/Devstral-2-123B-Instruct-2512`, `mistralai/Devstral-Small-2-24B-Instruct-2512` |
| `2025-12-11` | **GPT-5.2** (`gpt-5-2`) | OpenAI | 闭源（Proprietary） | Undisclosed · Unified Agentic Reasoning Multimodal Transformer · 400K | 在役 | 继承 `gpt-5-1` | 未收录 | **P1** | `gpt-5.2`, `gpt-5.2-codex` |
| `2025-12-16` | **OLMo 3.1 (32B Think & Instruct)** (`olmo-3-1-32b`) | Allen Institute for AI (Ai2) | 开源（Apache-2.0） | 32B Dense · Dense Reasoning Transformer (Extended Multi-Stage RLVR & RL-Zero Open Checkpoints) · 65K | 在役 | 继承 `olmo-3-32b` | 未收录 | **P2** | `allenai/Olmo-3.1-32B-Think`, `allenai/Olmo-3.1-32B-Instruct` |
| `2025-12-17` | **Gemini 3 Flash Preview** (`gemini-3-flash-preview`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Gen-3 Flash) · Gen-3 High-Velocity Multimodal Agentic Transformer · 1M | 在役 | 蒸馏 `gemini-3-pro-preview`；继承 `gemini-2-5-flash` | ★ **13/13 满配** | **P1** | `models/gemini-3-flash-preview`, `gemini-3-flash-preview` |
| `2025-12-23` | **MiniMax-M2.1** (`minimax-m2-1`) | MiniMax | 开源（Modified MIT License） | 230B Total / 10B Active (MoE) · Polyglot Software Engineering Sparse MoE · 205K | 权重归档 | 继承 `minimax-m2` | 未收录 | **P2** | `MiniMaxAI/MiniMax-M2.1`, `MiniMax-M2.1` |

### 4.6 第五章 · 仍在绽放的夜空（`living-sky` · 2026.01 — 2026.11｜共 83 座：开源 41 / 闭源 42，已立碑 12）

| 发布日 | 模型 / `slug` | 厂商 | 权重与协议 | 规模 / 架构 / 窗口 | 状态与停服日 | 血缘父节点 | 馆藏状态 | 优先级 | 快照 / HF ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `2026-01-01` | **Baichuan-M3-235B** (`baichuan-m3-235b`) | Baichuan AI | 开源（Baichuan Community License） | 235B Total (MoE Medical Flagship) · 235B Clinical Decision-Making MoE + Fact-Aware RL · 128K | 在役 | 继承 `baichuan-m2-32b` | 未收录 | **P2** | `baichuan-inc/Baichuan-M3-235B` |
| `2026-01-01` | **ERNIE 5.0 (& 5.1)** (`ernie-5-0`) | Baidu | 闭源（Proprietary） | 2.4T Total Parameters (Ultra-Sparse Closed MoE) · 2.4T Ultra-Sparse Native Omni-Modal MoE · 256K+ | 在役 | 继承 `ernie-4-5-300b-a47b`；继承 `ernie-x1` | 未收录 | **P1** | `ernie-5.0`, `ernie-5.1` |
| `2026-01-27` | **Kimi K2.5** (`kimi-k2-5`) | Moonshot AI | 开源（Modified MIT License） | 1.04T Total / 32B Active (MoE) · Native Multimodal Visual-Agentic Sparse MoE + MoonViT-3D · 256K | 停服预警（截止 `2026-12-31`） | 继承 `kimi-k2-thinking`；专化 `kimi-vl-a3b` | 未收录 | **P0** | `moonshotai/Kimi-K2.5`, `kimi-k2.5` |
| `2026-02-01` | **Ring-2.5-1T (& Ling-2.5-1T)** (`ring-2-5-1t`) | InclusionAI (Ant Group) | 开源（MIT） | 1T Total / ~63B Active (Hybrid Linear MoE) · 1T Hybrid Linear-Attention Thinking Sparse MoE · 256K | 在役 | 继承 `ring-1t` | 未收录 | **P2** | `inclusionAI/Ring-2.5-1T`, `inclusionAI/Ling-2.5-1T` |
| `2026-02-01` | **Step-3.5 Flash (& 3.7 Flash)** (`step-3-5-flash`) | StepFun | 开源（Apache-2.0） | 196B–201B Total / ~11B Active (MoE) · Ultra-Fast Agentic Multimodal Sparse MoE (Variable Reasoning Effort) · 256K | 在役 | 继承 `step-3` | 未收录 | **P2** | `stepfun-ai/Step-3.5-Flash`, `stepfun-ai/Step-3.7-Flash` |
| `2026-02-05` | **Claude Opus 4.6** (`claude-opus-4-6`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 4.6) · Adaptive-Thinking Long-Context Frontier Transformer · 200K (1M Beta) | 在役（截止 `2027-02-05`） | 继承 `claude-opus-4-5` | 未收录 | **P0** | `claude-opus-4-6` |
| `2026-02-11` | **GLM-5 (& 5.1 / 5.2)** (`glm-5`) | Zhipu AI (Z.ai) | 开源（MIT） | 744B Total / 40B Active MoE · 744B Sparse MoE + DeepSeek Sparse Attention (DSA) · 200K (expanded to 1M in GLM-5.2) | 在役 | 继承 `glm-4-7`；同代 `deepseek-v3-2-exp` | 未收录 | **P2** | `zai-org/GLM-5`, `zai-org/GLM-5.1` |
| `2026-02-12` | **MiniMax-M2.5 (& Highspeed)** (`minimax-m2-5`) | MiniMax | 开源（Modified MIT License） | 229B Total / 10B Active (MoE) · High-Speed Agentic Coding Sparse MoE · 204K | 已退役（`2026-11-18`） | 继承 `minimax-m2-1` | 未收录 | **P0** | `MiniMaxAI/MiniMax-M2.5`, `MiniMax-M2.5-Highspeed` |
| `2026-02-14` | **Doubao-Seed-2.0 (Pro / Lite / Mini)** (`doubao-seed-2-0`) | ByteDance Seed (Doubao) | 闭源（Proprietary） | Undisclosed (Pro / Lite / Mini Closed Family) · Second-Generation Native Multimodal Agentic MoE · 256K+ | 在役 | 继承 `doubao-seed-1-6` | 未收录 | **P1** | `doubao-seed-2-0-pro`, `doubao-seed-2-0-lite` |
| `2026-02-16` | **Qwen3.5-397B-A17B (& Dense 0.8B–27B)** (`qwen-3-5-397b-a17b`) | Alibaba Qwen | 开源（Apache-2.0） | 397B Total / 17B Active MoE (plus 0.8B–27B Dense) · Native Multimodal Hybrid-Attention Sparse MoE (Default Thinking Mode) · 256K | 在役 | 继承 `qwen-3-235b-a22b`；专化 `qwen-3-next-80b-a3b` | 未收录 | **P2** | `Qwen/Qwen3.5-397B-A17B`, `Qwen/Qwen3.5-27B` |
| `2026-02-17` | **Claude Sonnet 4.6** (`claude-sonnet-4-6`) | Anthropic | 闭源（Proprietary） | Undisclosed (Sonnet 4.6) · Balanced Hybrid-Thinking Coding Transformer · 200K (1M Beta) | 在役（截止 `2027-02-17`） | 继承 `claude-sonnet-4-5`；同代 `claude-opus-4-6` | 未收录 | **P0** | `claude-sonnet-4-6` |
| `2026-02-19` | **Gemini 3.1 Pro Preview** (`gemini-3-1-pro-preview`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Gen-3.1 Deep Reasoning Pro) · Gen-3.1 Deep-Reasoning Multimodal Frontier Transformer · 1M | 在役 | 继承 `gemini-3-pro-preview`；同代 `gemini-3-flash-preview` | ★ **13/13 满配** | **P1** | `models/gemini-3.1-pro-preview`, `gemini-3.1-pro-preview` |
| `2026-02-24` | **GPT-5.3 (Codex / Chat)** (`gpt-5-3-codex`) | OpenAI | 闭源（Proprietary） | Undisclosed · Unified Frontier Coding & Reasoning Transformer · 400K | 停服预警（截止 `2027-04-01`） | 继承 `gpt-5-2`；继承 `gpt-5-codex` | 未收录 | **P0** | `gpt-5.3-codex`, `gpt-5.3-chat` |
| `2026-03-04` | **Phi-4-reasoning-vision-15B** (`phi-4-reasoning-vision-15b`) | Microsoft Research | 开源（MIT） | 15B Dense · Dynamic Multimodal Reasoning Transformer (15B Mid-Fusion Vision + Selective Thinking) · 16K | 在役 | 继承 `phi-4-reasoning`；专化 `phi-4-multimodal` | 未收录 | **P2** | `microsoft/Phi-4-reasoning-vision-15B` |
| `2026-03-05` | **GPT-5.4 (Standard & Pro)** (`gpt-5-4`) | OpenAI | 闭源（Proprietary） | Undisclosed · Native Computer-Use 1.05M Multimodal Reasoning Transformer · 1.05M | 在役 | 继承 `gpt-5-2` | 未收录 | **P1** | `gpt-5.4`, `gpt-5.4-pro` |
| `2026-03-09` | **Grok 4.20 (Standard & Multi-Agent)** (`grok-4-20`) | xAI | 闭源（Proprietary） | Undisclosed (4-Agent Synchronized Swarm) · 1M–2M Native Synchronized Multi-Agent Orchestrated Transformer · 1M / 2M (Multi-Agent) | 在役 | 继承 `grok-4` | 未收录 | **P1** | `grok-4.20-0309`, `grok-4.20-multi-agent-0309` |
| `2026-03-12` | **Gemini 3.1 Flash-Lite Preview** (`gemini-3-1-flash-lite-preview`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Gen-3.1 Ultra-Lite) · Gen-3.1 Ultra-Lite Distilled Multimodal Transformer · 1M | 已退役（`2026-05-25`） | 蒸馏 `gemini-3-flash-preview`；继承 `gemini-2-5-flash-lite` | ★ **10/13** (Core满) | **P3** | `models/gemini-3.1-flash-lite-preview`, `models/gemini-3.1-flash-lite` |
| `2026-03-16` | **Mistral Small 4 (119B-A6B)** (`mistral-small-4`) | Mistral AI | 开源（Apache-2.0） | 119B Total / 6B Active (Sparse MoE) · Unified Hybrid Multimodal Sparse MoE (119B Total / 6B Active, Adjustable reasoning_effort) · 256K | 在役 | 继承 `mistral-small-3-1`；继承 `magistral-small-2506`；继承 `devstral-2-123b` | 未收录 | **P2** | `mistralai/Mistral-Small-4-119B-2603` |
| `2026-03-17` | **GPT-5.4 mini** (`gpt-5-4-mini`) | OpenAI | 闭源（Proprietary） | Undisclosed (Small) · Distilled Agentic Multimodal Transformer · 400K | 在役 | 蒸馏 `gpt-5-4`；继承 `gpt-5-mini` | 未收录 | **P1** | `gpt-5.4-mini`, `gpt-5.4-mini-2026-03-17` |
| `2026-03-17` | **GPT-5.4 nano** (`gpt-5-4-nano`) | OpenAI | 闭源（Proprietary） | Undisclosed (Nano) · Ultra-Compact 400K Multimodal Transformer · 400K | 停服预警（截止 `2027-04-01`） | 蒸馏 `gpt-5-4-mini`；继承 `gpt-5-nano` | 未收录 | **P0** | `gpt-5.4-nano`, `gpt-5.4-nano-2026-03-17` |
| `2026-03-18` | **MiniMax-M2.7** (`minimax-m2-7`) | MiniMax | 开源（MiniMax Community License） | 230B Total / 10B Active (MoE) · Recursive Self-Evolution Agentic Sparse MoE · 205K | 权重归档（`2026-11-18`） | 继承 `minimax-m2-5` | 未收录 | **P2** | `MiniMaxAI/MiniMax-M2.7`, `MiniMax-M2.7` |
| `2026-04-01` | **Ling-2.6-1T** (`ling-2-6-1t`) | InclusionAI (Ant Group) | 开源（MIT） | 1T Total / ~50B–63B Active (Hybrid MLA + Linear MoE) · 1T Fast-Thinking Agentic MoE (Hybrid MLA + Linear Attention) · 262K | 在役 | 继承 `ling-1t`；继承 `ring-2-5-1t` | 未收录 | **P2** | `inclusionAI/Ling-2.6-1T` |
| `2026-04-01` | **MiMo-V2.5 / V2.5-Pro** (`mimo-v2-5-pro`) | Xiaomi | 开源（MIT） | 1.02T Total / 42B Active (Pro) & 310B / 15B (Flash) · Native Omni-Modal 1T Sparse MoE (1M Context) · 1M | 在役 | 继承 `mimo-v2-flash`；专化 `mimo-vl-7b` | 未收录 | **P2** | `XiaomiMiMo/MiMo-V2.5-Pro`, `XiaomiMiMo/MiMo-V2.5` |
| `2026-04-02` | **Gemma 4 26B-A4B** (`gemma-4-26b-a4b`) | Google DeepMind | 开源（Apache-2.0） | 26B Total / 4B Active (Sparse MoE) · Sparse MoE Multimodal Transformer (Interleaved Local/Global K=V Attention, p-RoPE, Thinking Mode) · 256K | 在役 | 继承 `gemma-3-27b`；蒸馏 `gemini-3-flash-preview`；同代 `gemma-4-31b` | ★ **10/13** (Core满) | **P2** | `google/gemma-4-26B-A4B-it`, `google/gemma-4-26B-A4B` |
| `2026-04-02` | **Gemma 4 31B** (`gemma-4-31b`) | Google DeepMind | 开源（Apache-2.0） | 31B Dense · Dense Multimodal Reasoning Transformer (Interleaved Local/Global K=V Attention, p-RoPE, Thinking Mode) · 256K | 在役 | 继承 `gemma-3-27b` | ★ **13/13 满配** | **P2** | `google/gemma-4-31B-it`, `google/gemma-4-31B` |
| `2026-04-02` | **Gemma 4 Edge (E2B / E4B)** (`gemma-4-e4b`) | Google DeepMind | 开源（Apache-2.0） | E4B (Effective 4B) & E2B (Effective 2B) · Edge Omnimodal Transformer (Per-Layer Embeddings, Shared KV Cache, p-RoPE, Thinking Mode) · 128K | 在役 | 继承 `gemma-3n-e4b`；同代 `gemma-4-26b-a4b` | 未收录 | **P2** | `google/gemma-4-E4B-it`, `google/gemma-4-E2B-it` |
| `2026-04-16` | **Claude Opus 4.7** (`claude-opus-4-7`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 4.7) · Visual-Design & Agentic Reasoning Frontier Transformer · 200K (1M Beta) | 在役 | 继承 `claude-opus-4-6` | 未收录 | **P1** | `claude-opus-4-7` |
| `2026-04-23` | **Hunyuan Hy3** (`hunyuan-hy3`) | Tencent | 开源（Apache-2.0） | 295B Total / 21B Active (MoE) · Rebuilt-Stack Sparse MoE (Next-Gen Hunyuan Infrastructure) · 256K | 在役 | 继承 `hunyuan-a13b`；继承 `hunyuan-t1` | 未收录 | **P2** | `tencent/Hunyuan-Hy3`, `hunyuan-hy3` |
| `2026-04-24` | **DeepSeek-V4 (Initial Launch)** (`deepseek-v4`) | DeepSeek | 开源（MIT） | 1.6T Pro (49B Active) / 284B Flash (13B Active) · Hybrid Local + Compressed Sparse Attention (CSA) + Heavily Compressed Attention (HCA) + mHC MoE · 1M | 权重归档 | 继承 `deepseek-v3-2` | 未收录 | **P2** | `deepseek-v4-pro`, `deepseek-v4-flash` |
| `2026-05-15` | **Grok 4.3** (`grok-4-3`) | xAI | 闭源（Proprietary） | Undisclosed (Grok 4.3 Flagship) · Reasoning & Tool-Use Frontier Transformer (Grok 4.3) · 256K | 在役 | 继承 `grok-4-20` | 未收录 | **P1** | `grok-4.3` |
| `2026-05-20` | **Cohere Command A+ (218B-A25B MoE)** (`command-a-plus-218b`) | Cohere | 开源（Apache-2.0） | 218B Total / 25B Active (Sparse MoE) · Native Multimodal Sparse MoE Transformer (218B Total / 25B Active, Vision + Enterprise Agents) · 256K | 在役 | 继承 `cohere-command-a` | 未收录 | **P2** | `CohereLabs/command-a-plus-05-2026-bf16` |
| `2026-05-28` | **Claude Opus 4.8** (`claude-opus-4-8`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 4.8) · Final 4.x-Generation Frontier Reasoning Transformer · 200K (1M Beta) | 在役 | 继承 `claude-opus-4-7` | 未收录 | **P1** | `claude-opus-4-8` |
| `2026-06-01` | **MiniMax-M3 (& M3.1-Flash)** (`minimax-m3`) | MiniMax | 开源（MiniMax Community License） | 428B Total / 23B Active (MoE) · MiniMax Sparse Attention (MSA) Native Multimodal MoE · 1M | 在役 | 继承 `minimax-m2-7` | 未收录 | **P1** | `MiniMaxAI/MiniMax-M3`, `MiniMax-M3` |
| `2026-06-03` | **Gemma 4 12B** (`gemma-4-12b`) | Google DeepMind | 开源（Apache-2.0） | 12B Dense · Dense Omnimodal Reasoning Transformer (256K Context, Variable-Aspect Vision + Native Audio, Thinking Mode) · 256K | 在役 | 继承 `gemma-3-27b`；同代 `gemma-4-31b` | 未收录 | **P2** | `google/gemma-4-12B-it`, `google/gemma-4-12B` |
| `2026-06-04` | **NVIDIA Nemotron 3 (Nano 30B / Super 120B / Ultra 550B)** (`nemotron-3-ultra-550b`) | NVIDIA | 开源（OpenMDW-1.1 / NVIDIA Open Model License） | 550B/55B Ultra (Jun 2026); 120B/12B Super (Mar 2026); 30B/3B Nano (Dec 2025) · Hybrid Mamba-2 + Transformer LatentMoE (550B Total / 55B Active, 1M Context, NVFP4 Ready) · 1M | 在役 | 继承 `nemotron-h-8b`；继承 `llama-nemotron-ultra-253b` | 未收录 | **P2** | `nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16`, `nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-NVFP4` |
| `2026-06-09` | **Claude Fable 5 / Mythos 5** (`claude-fable-5`) | Anthropic | 闭源（Proprietary (Fable Public / Mythos Vetted Access)） | Undisclosed (Ultra-Frontier Fable/Mythos) · 5th-Gen Ultra-Frontier Dual-Safety-Tier Transformer · 1M | 在役 | 继承 `claude-opus-4-8` | 未收录 | **P1** | `claude-fable-5`, `claude-mythos-5` |
| `2026-06-23` | **Doubao-Seed-2.1 Pro (& Turbo / Code)** (`doubao-seed-2-1-pro`) | ByteDance Seed (Doubao) | 闭源（Proprietary） | Undisclosed (Closed Flagship) · Enterprise Agentic & Code-Aligned Multimodal MoE · 256K+ | 在役 | 继承 `doubao-seed-2-0` | 未收录 | **P1** | `doubao-seed-2-1-pro-260628`, `doubao-seed-2-1-turbo` |
| `2026-06-30` | **Claude Sonnet 5** (`claude-sonnet-5`) | Anthropic | 闭源（Proprietary） | Undisclosed (Sonnet 5) · 5th-Gen 1M Native Hybrid-Reasoning Transformer · 1M | 在役 | 继承 `claude-sonnet-4-6`；蒸馏 `claude-fable-5` | 未收录 | **P1** | `claude-sonnet-5` |
| `2026-06-30` | **LongCat-2.0** (`longcat-2-0`) | Meituan LongCat | 开源（MIT） | 1.6T Total / ~33B Active (MoE) · 1.6T Agentic Coding Sparse MoE + LongCat Sparse Attention (LSA) · 1M | 在役 | 继承 `longcat-flash-chat` | 未收录 | **P2** | `meituan-longcat/LongCat-2.0` |
| `2026-07-09` | **GPT-5.6 Luna** (`gpt-5-6-luna`) | OpenAI | 闭源（Proprietary） | Undisclosed (Luna Fast Tier) · Celestial High-Speed Economical Multimodal Transformer · 1.05M | 在役 | 蒸馏 `gpt-5-6-terra` | 未收录 | **P1** | `gpt-5.6-luna` |
| `2026-07-09` | **GPT-5.6 Sol** (`gpt-5-6-sol`) | OpenAI | 闭源（Proprietary） | Undisclosed (Sol Flagship Tier) · Celestial-Tier Flagship Agentic Reasoning Transformer · 1.05M | 停服预警（截止 `2026-12-23`） | 继承 `gpt-5-4` | 未收录 | **P0** | `gpt-5.6-sol` |
| `2026-07-09` | **GPT-5.6 Terra** (`gpt-5-6-terra`) | OpenAI | 闭源（Proprietary） | Undisclosed (Terra Mid-Tier) · Celestial Mid-Tier Multimodal Reasoning Transformer · 1.05M | 停服预警 | 蒸馏 `gpt-5-6-sol` | 未收录 | **P0** | `gpt-5.6-terra` |
| `2026-07-16` | **Kimi K3** (`kimi-k3`) | Moonshot AI | 开源（Kimi K3 License） | 2.8T Total / 104B Active (LatentMoE) · 896-Expert Stable LatentMoE (16 Active) + Kimi Delta Attention (KDA) + Attention Residuals (AttnRes) · 1M | 在役 | 继承 `kimi-k2-5` | 未收录 | **P2** | `moonshotai/Kimi-K3`, `kimi-k3` |
| `2026-07-21` | **Gemini 3.5 Flash-Lite** (`gemini-3-5-flash-lite`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Gen-3.5 Flash-Lite) · Gen-3.5 Production Ultra-Lite Multimodal Transformer · 1M | 在役 | 继承 `gemini-3-1-flash-lite-preview` | ★ **10/13** (Core满) | **P1** | `models/gemini-3.5-flash-lite`, `gemini-3.5-flash-lite` |
| `2026-07-24` | **Claude Opus 5** (`claude-opus-5`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 5) · 5th-Gen 1M Heavy-Duty Agentic Reasoning Transformer · 1M | 在役 | 继承 `claude-opus-4-8`；同代 `claude-sonnet-5` | 未收录 | **P1** | `claude-opus-5` |
| `2026-07-31` | **DeepSeek-V4-Flash (0731)** (`deepseek-v4-flash-0731`) | DeepSeek | 开源（MIT） | 284B Total / 13B Active (MoE) · 256-Expert Sparse MoE + CSA/HCA + DSpark Speculative Decoding · 1M | 在役 | 专化 `deepseek-v4` | 未收录 | **P2** | `DeepSeek-V4-Flash-0731`, `deepseek-ai/DeepSeek-V4-Flash` |
| `2026-08-01` | **Gemini 3.6 Flash** (`gemini-3-6-flash`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Gen-3.6 Flash Tier) · Native Multimodal High-Throughput Flash Transformer · 1M | 停服预警（截止 `2027-01-31`） | 继承 `gemini-3-flash-preview`；同代 `gemini-3-5-flash-lite` | ★ **13/13 满配** | **P0** | `models/gemini-3.6-flash`, `gemini-3.6-flash` |
| `2026-08-01` | **Hunyuan Hy4 Preview** (`hunyuan-hy4-preview`) | Tencent | 开源（Apache-2.0） | 770B Total / 49B Active (MoE) · Next-Gen 770B Sparse MoE with 1M Context · 1M | 在役 | 继承 `hunyuan-hy3` | 未收录 | **P2** | `tencent/Hunyuan-Hy4-Preview`, `hunyuan-hy4-preview` |
| `2026-08-04` | **Liquid AI LFM2.5 (1.2B Thinking / 2.6B Agent / 24B-A2B MoE)** (`lfm2-5-24b-a2b`) | Liquid AI | 开源（LFM Open License v1.0） | 24B/2.45B MoE (Oct 13, 2026); 8B-A1B; 2.6B Agent (Aug 4, 2026); 1.2B Thinking · Hybrid Short-Convolution + Attention + Sparse MoE (Quantization-Aware Distillation QAD, 128K) · 128K | 在役 | 继承 `lfm2-2-6b` | 未收录 | **P2** | `LiquidAI/LFM2.5-24B-A2B`, `LiquidAI/LFM2.5-2.6B` |
| `2026-08-10` | **Meta Muse Glimmer (30B)** (`muse-glimmer-30b`) | Meta Superintelligence Labs | 开源（Apache-2.0） | 30B Dense · Dense Multimodal Agentic Transformer (30B + Dedicated Perception Encoder, Distilled) · 128K | 在役 | 继承 `llama-4-scout` | 未收录 | **P2** | `meta-models/Muse-Glimmer-30B` |
| `2026-08-13` | **DeepSeek-V4-Pro (0813)** (`deepseek-v4-pro-0813`) | DeepSeek | 开源（MIT） | 1.6T Total / 49B Active (V4-Pro 0813 Snapshot) · 896-Expert Flagship Sparse MoE + CSA/HCA + mHC · 1M | 在役 | 继承 `deepseek-v4`；继承 `deepseek-r1-zero`；同代 `gemini-4-carbon` | ★ **13/13 满配** | **P1** | `DeepSeek-V4-Pro-0813`, `deepseek-v4-pro` |
| `2026-08-13` | **Qwen3.8-2.4T-A95B (& 27B / Flash-Next)** (`qwen-3-8-2-4t-a95b`) | Alibaba Qwen | 开源（Qwen3.8 Commercial License (2.4T) / Apache-2.0 (27B)） | 2.4T Total / 95B Active MoE (plus 27B Dense) · 2.4T Ultra-Scale Sparse MoE + Qwen3.8-27B Distilled Dense & Flash-Next Bridge · 256K / 1M | 在役 | 继承 `qwen-3-5-397b-a17b`；继承 `qwen-3-max` | 未收录 | **P2** | `Qwen/Qwen3.8-2.4T-A95B`, `Qwen/Qwen3.8-27B` |
| `2026-08-25` | **GLM-5.3 (& 5.3-Flash)** (`glm-5-3`) | Zhipu AI (Z.ai) | 开源（GLM-5.3 License (Flagship) / MIT (GLM-5.3-Flash)） | 744B-Class MoE (plus Ultra-Low-Cost Multimodal 5.3-Flash) · Long-Horizon Systems Engineering & Multimodal Sparse MoE · 1M | 在役 | 继承 `glm-5` | 未收录 | **P2** | `zai-org/GLM-5.3`, `zai-org/GLM-5.3-Flash` |
| `2026-08-25` | **IBM Granite 4.2 (3B / 8B / 30B Reasoning)** (`granite-4-2-30b`) | IBM Research | 开源（Apache-2.0） | 30B / 8B / 3B Dense (Following Granite 4.1 Apr 2026) · Dense Reasoning Transformer (Native <think> 3-Mode Effort Switch + Reasoning-Augmented Tool Calling) · 512K (Extended) | 在役 | 继承 `granite-4-0-h-small` | 未收录 | **P2** | `ibm-granite/granite-4.2-30b`, `ibm-granite/granite-4.2-8b` |
| `2026-09-01` | **Claude Fable 5.1 / Mythos 5.1** (`claude-fable-5-1`) | Anthropic | 闭源（Proprietary (Fable Public / Mythos Vetted Access)） | Undisclosed (Ultra-Frontier) · 5.1-Gen Ultra-Frontier Dual-Safety-Tier Transformer · 1M | 在役 | 继承 `claude-fable-5` | 未收录 | **P1** | `claude-fable-5-1`, `claude-mythos-5-1` |
| `2026-09-01` | **MiMo-V2.6-Pro (& V2.6-Flash)** (`mimo-v2-6-pro`) | Xiaomi | 开源（MIT） | 1.02T Total / 42B Active (Pro) & ~310B / 15B (Flash) · Flagship Omni-Modal Reasoning Sparse MoE (Pro + Flash + UltraSpeed) · 1M | 在役 | 继承 `mimo-v2-5-pro` | 未收录 | **P2** | `XiaomiMiMo/MiMo-V2.6-Pro`, `XiaomiMiMo/MiMo-V2.6-Flash` |
| `2026-09-01` | **Step 5 Preview** (`step-5-preview`) | StepFun | 开源（StepFun Model License 1.0） | 604B Total / 27B Active (MoE) · 604B Autonomous Agentic Coding Sparse MoE (1M Context) · 1M | 在役 | 继承 `step-3-5-flash` | 未收录 | **P2** | `stepfun-ai/Step-5-Preview` |
| `2026-09-02` | **Gemini 3.8 Flash** (`gemini-3-8-flash`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Gen-3.8 Mature Flash) · Gen-3.8 Mature High-Velocity Multimodal & Live Transformer · 1M | 在役 | 继承 `gemini-3-flash-preview`；同代 `gemini-3-5-flash-lite` | ★ **10/13** (Core满) | **P1** | `models/gemini-3.8-flash`, `models/gemini-3.8-live` |
| `2026-09-04` | **GPT-6 Astra** (`gpt-6-astra`) | OpenAI | 闭源（Proprietary） | Undisclosed (Astra Frontier Tier) · 6th-Gen Frontier Agentic Reasoning & Computer-Use Transformer · 1.05M | 在役 | 继承 `gpt-5-6-sol` | 未收录 | **P1** | `gpt-6-astra` |
| `2026-09-21` | **Grok 4.7** (`grok-4-7`) | xAI | 闭源（Proprietary） | Undisclosed (Grok 4.7 Frontier) · Native Context-Compaction Agentic Coding & Knowledge Transformer · 500K (with Native Context Compaction) | 在役 | 继承 `grok-4-3` | 未收录 | **P1** | `grok-4.7` |
| `2026-09-22` | **Claude Opus 5.5** (`claude-opus-5-5`) | Anthropic | 闭源（Proprietary） | Undisclosed (Opus 5.5) · 5.5-Gen Native 1M Adaptive-Thinking Agentic Transformer · 1M | 在役 | 继承 `claude-opus-5` | 未收录 | **P1** | `claude-opus-5-5` |
| `2026-09-22` | **GPT-6 Luna** (`gpt-6-luna`) | OpenAI | 闭源（Proprietary） | Undisclosed (Luna Tier) · 6th-Gen Ultra-Low-Cost 1.05M Multimodal Transformer · 1.05M | 在役 | 蒸馏 `gpt-6-sol`；继承 `gpt-5-6-luna` | 未收录 | **P1** | `gpt-6-luna` |
| `2026-09-22` | **GPT-6 Sol** (`gpt-6-sol`) | OpenAI | 闭源（Proprietary） | Undisclosed (Sol Tier) · 6th-Gen Balanced Professional Multimodal Transformer · 1.05M | 在役 | 蒸馏 `gpt-6-astra`；继承 `gpt-5-6-sol` | 未收录 | **P1** | `gpt-6-sol` |
| `2026-09-28` | **Claude Sonnet 5.5** (`claude-sonnet-5-5`) | Anthropic | 闭源（Proprietary） | Undisclosed (Sonnet 5.5) · 5.5-Gen Fast Hybrid-Reasoning 1M Transformer · 1M | 在役 | 继承 `claude-sonnet-5`；同代 `claude-opus-5-5` | 未收录 | **P1** | `claude-sonnet-5-5` |
| `2026-09-29` | **GPT-6.1 Sol** (`gpt-6-1-sol`) | OpenAI | 闭源（Proprietary） | Undisclosed (Sol Tier) · 6.1-Gen Multimodal Agentic Transformer · 1.05M | 在役 | 继承 `gpt-6-sol` | 未收录 | **P1** | `gpt-6.1-sol` |
| `2026-09-30` | **Gemini 4 Argon** (`gemini-4-argon`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Element-Series Heavy Reasoning) · Gen-4 Element-Series High-Density Multimodal Reasoning Transformer · 1M | 在役 | 继承 `gemini-3-1-pro-preview` | ★ **10/13** (Core满) | **P1** | `models/gemini-4-argon`, `gemini-4-argon` |
| `2026-10-07` | **Claude Haiku 5.5** (`claude-haiku-5-5`) | Anthropic | 闭源（Proprietary） | Undisclosed (Haiku 5.5) · 5.5-Gen Compact Adaptive-Thinking 1M Transformer · 1M | 在役 | 继承 `claude-haiku-4-5`；蒸馏 `claude-sonnet-5-5` | 未收录 | **P1** | `claude-haiku-5-5` |
| `2026-10-15` | **Meta Muse Spark Open (816B-A42B)** (`muse-spark-open-816b`) | Meta Superintelligence Labs | 开源（Muse Model License） | 816B Total / 42B Active (Sparse MoE) · Native Omnimodal Sparse MoE Transformer (Text + Image + Video + Audio) · 1M | 在役 | 继承 `llama-4-maverick`；同代 `muse-glimmer-30b` | 未收录 | **P2** | `meta-models/Muse-Spark-Open-816B-A42B`, `meta-models/Muse-Spark-Open-816B-A42B-NVFP4` |
| `2026-10-15` | **NVIDIA Nemotron 3.5 (Lightning 30B & Super VL 120B)** (`nemotron-3-5-super-vl`) | NVIDIA | 开源（OpenMDW-1.1） | 120B/12B Super VL (Oct 15, 2026) & 30B/3B Lightning (Aug 11, 2026) · Multimodal Mamba-2 + Transformer MoE + Multi-Token Prediction (MTP) · 1M | 在役 | 继承 `nemotron-3-ultra-550b` | 未收录 | **P2** | `nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16`, `nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16` |
| `2026-10-17` | **DeepSeek-V4.1-Flash (1017)** (`deepseek-v4-1-flash-1017`) | DeepSeek | 开源（MIT） | 552B Backbone / ~8B Input & ~16B Output Active (MoE CED) · Causal Encoder-Decoder (CED) Multimodal Sparse MoE (20 Enc + 20 Dec Layers) · 1M | 在役 | 继承 `deepseek-v4-flash-0731`；蒸馏 `deepseek-v4-pro-0813` | ★ **13/13 满配** | **P1** | `DeepSeek-V4.1-Flash-1017`, `deepseek-ai/DeepSeek-V4.1-Flash` |
| `2026-10-23` | **Kimi K3.1 Pro** (`kimi-k3-1-pro`) | Moonshot AI | 开源（Kimi K3 License） | 2.8T Total / 104B Active (1.56TB MXFP4) · 2.8T LatentMoE + Gated DeepSeek Sparse Attention (Gated DSA) + MXFP4 + Multi-Agent Swarm · 1M | 在役 | 继承 `kimi-k3` | 未收录 | **P1** | `moonshotai/Kimi-K3.1-Pro`, `kimi-k3.1-pro` |
| `2026-10-26` | **GPT-6.1 Terra** (`gpt-6-1-terra`) | OpenAI | 闭源（Proprietary） | Undisclosed (Terra Tier) · 6.1-Gen Fast Cost-Optimized Multimodal Transformer · 1.05M | 在役 | 蒸馏 `gpt-6-1-sol`；继承 `gpt-5-6-terra` | 未收录 | **P1** | `gpt-6.1-terra` |
| `2026-10-27` | **Liquid AI LFM3 (1.7B / VL / Audio / Omni 2B)** (`lfm3-omni-2b`) | Liquid AI | 开源（LFM Open License v1.0） | 1.7B–2B Unified Omnimodal Suite (Text / VL / Audio / Omni / Decision) · Tri-Hybrid Omnimodal Backbone (Gated Short Convolutions + Sliding-Window Attention + Global Attention) · 256K | 在役 | 继承 `lfm2-5-24b-a2b` | 未收录 | **P2** | `LiquidAI/LFM3-1.7B`, `LiquidAI/LFM3-Omni-2B` |
| `2026-10-29` | **Mistral Large 4 (1T-A52B)** (`mistral-large-4`) | Mistral AI | 开源（Mistral Ecosystem Open-Weight License (Modified MIT)） | 1T Total / 52B Active (Sparse MoE) · Unified Hybrid Instruct & Reasoning Sparse MoE (1T Total / 52B Active, 160+ Languages) · 1M | 在役 | 继承 `mistral-large-3`；同代 `muse-spark-open-816b` | 未收录 | **P2** | `mistralai/Mistral-Large-4-1T-A52B` |
| `2026-11-01` | **ERNIE 5.5 Flash** (`ernie-5-5-flash`) | Baidu | 开源（Apache-2.0 / ERNIE 5.5 Flash Base License） | 280B Total / 14B Active (MoE) · Long-Context High-Efficiency Sparse MoE · 1M | 在役 | 蒸馏 `ernie-5-0` | 未收录 | **P2** | `baidu/ERNIE-5.5-Flash-Preview`, `baidu/ERNIE-5.5-Flash-Base` |
| `2026-11-01` | **LongCat-2.5** (`longcat-2-5`) | Meituan LongCat | 开源（MIT） | 1.6T Total / ~48B Active (MoE) · 1.6T Native Multimodal Long-Horizon Agentic Sparse MoE · 1M | 在役 | 继承 `longcat-2-0` | 未收录 | **P2** | `meituan-longcat/LongCat-2.5` |
| `2026-11-09` | **Claude Fable 5.2 / Mythos 5.2** (`claude-fable-5-2`) | Anthropic | 闭源（Proprietary (Fable Public / Mythos Vetted Access)） | Undisclosed (Ultra-Frontier) · 5.2-Gen Ultra-Frontier Agentic Vision & Reasoning Transformer · 1M | 在役 | 继承 `claude-fable-5-1`；同代 `claude-opus-5-5` | 未收录 | **P1** | `claude-fable-5-2`, `claude-mythos-5-2` |
| `2026-11-10` | **Gemini 4 Carbon** (`gemini-4-carbon`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Element-Series Backbone Flagship) · Gen-4 Element-Series Unified-Context Backbone Multimodal Transformer · 1M (Unified Input+Thinking+Output) | 在役 | 继承 `gemini-4-argon` | ★ **10/13** (Core满) | **P1** | `models/gemini-4-carbon`, `gemini-4-carbon` |
| `2026-11-12` | **Gemini 4 Hydrogen** (`gemini-4-hydrogen`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Element-Series Ultra-Light) · Gen-4 Element-Series Ultra-Light Fast Unified-Context Transformer · 1M (Unified Input+Thinking+Output) | 在役 | 蒸馏 `gemini-4-carbon`；继承 `gemini-3-5-flash-lite` | ★ **13/13 满配** | **P1** | `models/gemini-4-hydrogen`, `gemini-4-hydrogen` |
| `2026-11-16` | **Qwen4-Max** (`qwen-4-max`) | Alibaba Qwen | 闭源（Proprietary） | 2.4T Total / 71B Active (Qwen4 MoE) · Next-Gen Qwen4 Sparse MoE + Native Vision (71B Active / 2.4T Total) · 1M | 在役 | 继承 `qwen-3-8-2-4t-a95b` | 未收录 | **P1** | `qwen4-max`, `qwen4-max-preview` |
| `2026-11-17` | **GPT-6.2 Astra** (`gpt-6-2-astra`) | OpenAI | 闭源（Proprietary） | Undisclosed (Astra Frontier Tier) · 6.2-Gen Frontier Agentic Coding & Terminal Reasoning Transformer · 1.05M | 在役 | 继承 `gpt-6-astra` | 未收录 | **P1** | `gpt-6.2-astra` |
| `2026-11-17` | **GPT-6.2 Sol** (`gpt-6-2-sol`) | OpenAI | 闭源（Proprietary） | Undisclosed (Sol Tier) · 6.2-Gen High-Efficiency Professional Multimodal Transformer · 1.05M | 在役 | 继承 `gpt-6-1-sol`；蒸馏 `gpt-6-2-astra` | 未收录 | **P1** | `gpt-6.2-sol` |
| `2026-11-18` | **Gemini 4 Neon** (`gemini-4-neon`) | Google DeepMind | 闭源（Proprietary） | Undisclosed (Element-Series Agile Multimodal) · Gen-4 Element-Series Agile Multimodal Agentic Transformer · 1M (Unified Input+Thinking+Output) | 在役 | 继承 `gemini-3-8-flash`；同代 `gemini-4-carbon` | ★ **13/13 满配** | **P1** | `models/gemini-4-neon`, `gemini-4-neon` |

---

## 第五部分：维护与「编年史 -> 纪念碑」晋升协议

### 5.1 离线校验与编译流水线

`content/chronicle/index.json` 已深度接入 Modelapse 零数据库静态编译管线，与现存 39 座馆藏纪念碑保持强引用一致性校验：

1. **结构与跨引用校验**（`apps/cli/src/chronicle-schema.ts`）：
   ```bash
   npm run validate -w @modelapse/cli
   ```
   强制校验 Zod Schema、Slug 唯一性、零自环、零悬空 `lineage[].targetSlug`、以及 `content/models/index.json` 全量纪念碑 100% 覆盖。
2. **全站静态编译输出**（`apps/cli/src/compiler.ts`）：
   ```bash
   npm run compile -w @modelapse/cli
   ```
   校验通过后自动生成 `apps/web/public/data/chronicle.json`，供前端血缘图谱按需加载，不增加 SSR 首页包体与 CPU 开销。
3. **交互式全量谱系视图入口**：
   - 中文全量编年史视图：`/models?view=tree&scope=chronicle`
   - 英文全量编年史视图：`/en/models?view=tree&scope=chronicle`
   - 与默认已馆藏谱系视图（`scope=archived`）支持一键切换，节点自动叠加 P0–P3 优先级徽标、停服倒计时与已立碑跳转链接。

### 5.2「编年史条目 -> 正式馆藏纪念碑」五步晋升标准

当一座仅存于编年史的候选模型（例如 Batch A 中的 `o3`、`gpt-5` 或 Batch C 中的 `claude-opus-5-5`）完成真实实测采编后，按以下五步晋升为正式纪念碑：

1. **防漂移预检（Pre-Flight Guard）**：
   - 核对第 1.3 节静默别名陷阱表，优先锁定带日期的底层快照 ID（如 `o3-2025-04-16`、`gpt-5-2025-08-07`、`claude-opus-4-5-20251101`）。
   - 若经由 Azure OpenAI / Azure AI Foundry 抢救，确认部署配置已启用 `versionUpgradeOption: NoAutoUpgrade`；采集后核验响应 `model` 字段与请求 ID 一致。
2. **执行实测采编与 Ed25519 存证**：
   - 对在役/濒危闭源模型执行 E4 直连采编（`npx modelapse capture --provider <preset> --model <pinned-id> --template <slug> --stream`），优先跑齐 Core 10 经典母版，2025+ 模型同步补齐 3 道 Wave-4 前沿加试（总计 13/13）。
   - 对开源权重模型执行 Tier 2 本地（Ollama/vLLM）或托管推理采编，在执行溯源信封中完整记录 HuggingFace 仓库、提交 SHA、量化精度与聊天模板。
   - 对已灭绝 P3 模型严禁调用静默重定向接口，仅可通过 `modelapse import-relic` 导入带第三方时间戳的 Tier 3/4 历史遗物。
3. **立碑入馆（`content/models/index.json` & `content/exhibits/*.json`）**：
   - 在 `content/models/index.json` 新增纪念碑记录，确保 `slug` 与 `content/chronicle/index.json` **逐字符一致**，补全中英双语 `curatorEpitaph`、`biography`、`checkpointId`、`apiAliases` 与 `featuredExhibitId`。
   - 将签名后的展品写入对应 `content/exhibits/*.json` 分片。
4. **回写编年史与雷达状态**：
   - 在 `content/chronicle/index.json` 中将已完成 ≥10 道核心母版采编的模型更新为 `captureChannel: "archived_complete"`，并在双语 `preservation.reason` 注明封存进度（`10/13` 或 `13/13`）。
   - 同步刷新 `content/sunset-watch.json`（若属退役监控对象）与 `content/sources.json`（归档官方停服公告 URL）。
5. **全量验证与文档同构重建**：
   - 运行 `npm run validate -w @modelapse/cli && npm run compile -w @modelapse/cli` 与类型/单测检查。
   - 同步刷新本手册（`docs/catalog/ai-model-chronicle.md`）及 GEB 文档层（`content/GEMINI.md`、根 `GEMINI.md`），保持代码、JSON 编年史与策展手册三相同构。

---

*[PROTOCOL]: 当 `content/chronicle/index.json` 新增模型、变更停服日期或有模型晋升为正式纪念碑时，必须同步更新本文档并通过 `npm run validate -w @modelapse/cli` 校验。*
