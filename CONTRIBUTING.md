# Contributing to Modelapse / 参与 Modelapse 馆藏共建

Modelapse 是一座记录「AI 烟花模型」与经典模板测试的数字博物馆——既在模型尚在世时抢救一手加密封存样本，也为已经拔电或权重沉寂的传奇模型保留可溯源的历史切片。

Modelapse is a digital museum of ephemeral AI models and signature template tests. We preserve both cryptographically sealed live captures and verifiable historical relics so retired milestones remain observable.

---

## 馆藏溯源分级 / Provenance Tiers

每一件入馆展品都带有清晰的溯源等级，绝不混淆「实时 API 封存」与「社区截图证言」：

| Tier | 标识 / Code | 含义 / Meaning |
| --- | --- | --- |
| **Tier 1** | `tier1_direct` | **一手实时封存**：通过官方或兼容 API 实时采集，由 `@modelapse/cli` 计算 SHA-256 并附带 Ed25519 签名 |
| **Tier 2** | `tier2_revival` | **开源权重复活**：通过本地 Ollama 或自托管推理引擎加载历史开源权重复现并签名，记录 `weightsRevision` |
| **Tier 3** | `tier3_relic` | **考古原件**：已下线模型的完整原始输出，附第三方时间戳证明（Wayback Machine、GitHub Gist、论文或公开评测集） |
| **Tier 4** | `tier4_witness` | **历史残片**：仅存截图、节选或早期公开报道的文化证言，明确标注为社区记忆切片 |

---

## 环境准备 / Prerequisites

- Node.js `>= 22`
- 克隆仓库并安装/构建工作区：

```bash
npm install
npm run build:packages
```

构建完成后，离线采编 CLI 位于 `./apps/cli/dist/src/bin.js`（可通过 `node ./apps/cli/dist/src/bin.js --help` 查看全部子命令）。

---

## 路径一：本地运行 `modelapse capture` 抢救在世模型（Tier 1）

### Path 1: Capture a Live Model Locally (`tier1_direct`)

当某款重要模型发布新快照或宣布退役倒计时（见 [`content/sunset-watch.json`](content/sunset-watch.json)），你可以用本地 CLI 一键完成调用、代码围栏剥离与 Ed25519 签名封存。

1. **配置对应厂商的 API Key 环境变量（仅存于本地终端，绝不提交进仓库）**：

| Provider Preset | 环境变量 / Env Var | 默认端点 / Default Base URL |
| --- | --- | --- |
| `openai` | `OPENAI_API_KEY` | `https://api.openai.com/v1` |
| `deepseek` | `DEEPSEEK_API_KEY` | `https://api.deepseek.com/v1` |
| `openrouter` | `OPENROUTER_API_KEY` | `https://openrouter.ai/api/v1` |
| `qwen` | `DASHSCOPE_API_KEY` | `https://dashscope.aliyuncs.com/compatible-mode/v1` |
| `gemini` | `GEMINI_API_KEY` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `anthropic`（非预设，需传 `--base-url`） | `ANTHROPIC_API_KEY` | `https://api.anthropic.com/v1` |

2. **执行实时采集命令**：

```bash
export OPENAI_API_KEY="sk-..."

node ./apps/cli/dist/src/bin.js capture \
  --provider openai \
  --model gpt-4o-2024-05-13 \
  --template pelican-svg \
  --tier tier1_direct \
  --collector "@your-handle" \
  --out /tmp/gpt-4o-pelican.json
```

如需调用 Anthropic 兼容端点，补充 `--base-url` 与 `--api-key-env`：

```bash
export ANTHROPIC_API_KEY="sk-ant-..."

node ./apps/cli/dist/src/bin.js capture \
  --provider anthropic \
  --base-url https://api.anthropic.com/v1 \
  --display-name Anthropic \
  --api-key-env ANTHROPIC_API_KEY \
  --model claude-3-7-sonnet-20250219 \
  --template clock-847 \
  --tier tier1_direct \
  --collector "@your-handle" \
  --out /tmp/claude-clock.json
```

- 默认会自动生成临时 Ed25519 密钥对完成签名；若持有策展人长期私钥，可额外传入 `--key-file <path/to/ed25519.pem> --key-id <key-id>`。
- 仓库维护者也可以直接在 GitHub Actions 中手动触发 **Capture Live Exhibit**（`.github/workflows/capture-dispatch.yml`），从 Workflow Artifact 下载封存 JSON 审阅入库。

---

## 路径二：本地用 Ollama 复活开源老权重（Tier 2）

### Path 2: Revive Archived Open Weights with Ollama (`tier2_revival`)

对于已停止云端托管、但权重依然留存于社区的开源里程碑（如 `llama-3-8b`、`chatglm-6b`、`vicuna-13b`、`deepseek-r1-zero`、`qwen-2-5-72b`），可通过本地 Ollama 复活采样。

1. **启动本地 Ollama 并拉取目标权重**：

```bash
ollama serve
ollama pull llama3:8b
ollama show llama3:8b --modelfile
```

2. **通过内置 `ollama` 预设采集并封存（仅限本机 loopback `http://127.0.0.1:11434/v1`，无需 API Key）**：

```bash
node ./apps/cli/dist/src/bin.js capture \
  --provider ollama \
  --model llama3:8b \
  --model-slug llama-3-8b \
  --template spinning-hexagon \
  --tier tier2_revival \
  --weights-revision "ollama:llama3:8b (meta-llama/Meta-Llama-3-8B-Instruct)" \
  --collector "@your-handle" \
  --out /tmp/llama3-hexagon.json
```

3. **如实记录权重版本**：请在 `--weights-revision` 中写清量化规格或 Hugging Face Commit SHA，确保他人可复现同一版本权重。

---

## 路径三：提交 Tier 3 / Tier 4 考古遗物

### Path 3: Submit Tier 3 / Tier 4 Archival Relics

如果你保留了早期绝版模型（如 `text-davinci-003`、`Bing Sydney`、`GPT-4-0314`、`Claude 3 Opus`）的原始对话、SVG 或单文件 HTML，可以通过以下任一方式贡献：

### 方式 A：通过 GitHub Issue 表单直接捐赠（零代码门槛）

打开仓库的 **Issues -> New Issue -> 捐赠历史模型遗物 / Donate an Archival Relic**（模板位于 [`.github/ISSUE_TEMPLATE/donate-relic.yml`](.github/ISSUE_TEMPLATE/donate-relic.yml)），按字段贴入原始 Prompt、未经改动的原始输出、时间戳证明链接与你的署名即可。策展人复核后会代为封存入馆并保留你的署名。

### 方式 B：通过 CLI 生成考古展品并提交 PR

1. 将原始模型输出保存为纯文本文件（例如 `/tmp/raw-output.svg`），运行 `import-relic` 生成标准 JSON 切片：

```bash
node ./apps/cli/dist/src/bin.js import-relic \
  --id "claude-3-opus--pelican-svg" \
  --model-slug "claude-3-opus" \
  --template "pelican-svg" \
  --captured-at "2024-10-28T00:00:00Z" \
  --tier tier3_relic \
  --payload-file /tmp/raw-output.svg \
  --source-url "https://web.archive.org/web/..." \
  --collector "@your-handle" \
  --title-zh "Claude 3 Opus × 鹈鹕骑自行车" \
  --title-en "Claude 3 Opus × Pelican Riding a Bicycle" \
  --note-zh "补充克制准确的中文策展观察。" \
  --note-en "Add concise English curatorial observation." \
  --excerpt-zh "一句话展签摘要。" \
  --excerpt-en "One-line gallery card excerpt." \
  --out /tmp/relic.json
```

2. 将生成的 JSON 对象追加到对应展厅文件：
   - 视觉与空间几何厅（`pelican-svg`、`clock-847`）：`content/exhibits/visual-spatial.json`
   - 单文件交互沙盒厅（`spinning-hexagon`、`retro-racer`）：`content/exhibits/interactive-sandbox.json`
   - 中文语境 / 逻辑化石 / 灵魂厅（其余 6 道母版）：`content/exhibits/chinese-logic-soul.json`
3. 若同步新增模型纪念碑或更新抢救计数，一并更新 `content/models/index.json` 与 `content/sunset-watch.json`。
4. **提交 PR 前必须通过全套本地校验门禁**：

```bash
npm run content:validate
npm run content:compile
npm run typecheck
npm test
```

---

## 策展与工程守则 / Editorial & Engineering Guardrails

- **忠实原件 / Preserve Imperfections**：绝不事后手工修复模型的 SVG 坐标错位、HTML 穿墙 Bug 或语法瑕疵——那些笨拙正是时代切片的价值所在。
- **双语对称 / Bilingual Parity**：所有新增模型纪念碑、测试母版与展品文案需同时提供准确克制的 `zh` 与 `en` 字段。
- **架构变更需附 ADR / ADRs for Core Changes**：涉及溯源等级、封存签名格式、Test Pack 语义或模型谱系关系的破坏性变更，请在 `docs/adr/` 中附带 ADR 说明。
