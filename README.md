# Modelapse — AI 烟花模型与经典模板测试数字博物馆

> **有些模型如烟花升空，照亮一个季节，又在静默中下线。**
> *Watch AI evolve, one signature test at a time.*

Modelapse 是一座**中英双语 AI 模型演化与经典模板测试数字博物馆**，采用 **「本地离线封存采编 + 边缘零运维静态展陈（Capture Locally, Exhibit at the Edge）」** 架构，为每一代横空出世与悄然谢幕的模型留存可直出观赏、可沙盒把玩、可密码学验真的时代标本。

## 核心架构

```text
content/ (双语策展源：6 大断代史 · 14 座创馆纪念碑 · 10 大经典母版 · 36+ 展品 · 策展志)
   │
   ├─ 通道 A: modelapse capture      ── 直连现役 API / OpenRouter / 本地 Ollama 权重复活 + Ed25519 封存
   └─ 通道 B: modelapse import-relic ── 已退役闭源传奇模型考古原件与历史见证封存
   │
   ▼  npm run content:compile (@modelapse/cli)
   ├─ apps/web/public/vault/sha256/  ── 内容寻址展品库（兼容直传 Cloudflare R2）
   ├─ apps/web/public/data/          ── 按模型与母版切分的轻量静态 JSON 分片
   └─ apps/web/src/generated/        ── 零数据库编译期快照
   │
   ▼  npm run build:web (TanStack Start + Cloudflare Workers Static Assets)
   ├─ 双语静态预渲染展厅（0 ms Worker CPU · 0 D1 读取争抢 · 自动 Sitemap）
   └─ /sandbox/:sha256 极薄边缘守卫（零外联 CSP 安全沙盒 + 1 年 immutable 缓存）
```

## 四级博物馆火漆溯源制（Museum Provenance Tiers）

- **Tier 1 · 直连封存（Direct Seal / `E4`）**：本地 CLI 直连官方 API 实时采集并完成 Ed25519 与 SHA-256 封存。
- **Tier 2 · 权重复活（Revived Weights / `E3`）**：官方 API 停服后，基于公开原始权重在受控本地环境重现并封存。
- **Tier 3 · 考古原件（Archival Relic / `E2`）**：打捞自原始论文、冻结评测集或带时间戳一手档案的已退役模型遗作。
- **Tier 4 · 历史残片（Cultural Witness / `E1`）**：完整源码失传、凭权威报道与社区见证留存的时代文化记忆（如初代 Bing Sydney）。

## 常用命令

要求 Node.js 22+：

```bash
# 安装工作区依赖
npm install

# 校验双语策展内容完整性并编译内容寻址展品库与静态分片
npm run content:compile

# 启动本地双语博物馆开发服务器
npm run dev -w @modelapse/web

# 全仓类型检查与单元测试
npm run typecheck
npm test

# 构建 Cloudflare Workers Static Assets 生产包（含全站中英双语静态预渲染与 Sitemap）
npm run build

# 部署至 Cloudflare Workers
npm run deploy -w @modelapse/web
```
