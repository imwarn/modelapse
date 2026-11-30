# `modelapse.com` Cloudflare Workers 生产切流与旧容器退役手册

本手册用于指导项目主理人将 `modelapse.com` 从原 Coolify 3 容器架构（`modelapse-web` + `modelapse-api` + `modelapse-runner` + PostgreSQL，见 [`docs/deployment/coolify-ghcr.md`](deployment/coolify-ghcr.md)）平滑切流至全新的 **Cloudflare Workers Static Assets 零数据库边缘博物馆架构**，并在观测期结束后安全回滚验证或退役旧容器。

---

## 1. 架构变更对照

| 维度 | 旧架构（Coolify 自托管） | 新架构（Cloudflare Workers 边缘博物馆） |
| --- | --- | --- |
| 运行时形态 | 3 个 Docker 容器（API / Runner / Web）+ PostgreSQL | 单一 Cloudflare Worker（`apps/web/wrangler.jsonc`，`name: "modelapse"`）+ Static Assets |
| 数据存储 | PostgreSQL + 单机 `/var/lib/modelapse/blobs` 卷 | 编译期生成 `apps/web/public/{data,vault,og}` 与 `museum-snapshot.ts`；可选扩展 R2 `EXHIBIT_VAULT` |
| 采编方式 | 常驻 `modelapse-runner` 队列轮询 | 按需本地 `@modelapse/cli` 或 GitHub Actions `capture-dispatch.yml` |
| 沙盒隔离 | 无独立零外联沙盒交付 | `/sandbox/:sha256` 强制 `default-src 'none'; connect-src 'none'; frame-ancestors 'self'` + 1 年不可变缓存 |

---

## 2. 发布前本地硬门禁（Pre-Flight Gates）

在执行生产部署前，于仓库根目录依次运行全部门禁命令，确认 100% 零错误：

```bash
cd /Users/warn/work/code/awi/modelapse

# 1. 校验五大策展源数据表与跨表引用完整性
npm run content:validate

# 2. 编译 CAS 展品库、静态 JSON 分片、双语 OG SVG 海报与 sunset-watch.json
npm run content:compile

# 3. 全仓 TypeScript 严格类型检查
npm run typecheck

# 4. 全仓 13 个 workspace 单元测试
npm test

# 5. 构建生产级预渲染边缘包
npm run build:web

# 6. Cloudflare Workers 启动自检与干跑校验
cd apps/web
npx wrangler check startup --config dist/server/wrangler.json
npx wrangler deploy --config dist/server/wrangler.json --dry-run
```

**放行检查项**：
- `apps/web/public/og/` 已生成中英双语 SVG 海报（首页、时代、对决台、模型、母版、策展志）。
- `apps/web/public/data/sunset-watch.json` 与 `apps/web/public/sitemap.xml` 已落盘。
- `apps/web/dist/client/assets/` 无 `> 500 kB` 客户端 JS 告警。
- `wrangler check startup` 与 `--dry-run` 均以退出码 `0` 完成。

---

## 3. 执行 Cloudflare Workers 部署

1. 确认 Wrangler 登录态与目标 Cloudflare Account：

```bash
cd /Users/warn/work/code/awi/modelapse/apps/web
npx wrangler whoami
```

如尚未登录，先执行 `npx wrangler login` 或注入 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`。

2. 推送构建产物到 Cloudflare Workers：

```bash
npx wrangler deploy --config dist/server/wrangler.json
```

3. 记录命令输出的 `workers.dev` 预览地址与 Version ID（用于异常时执行 `npx wrangler rollback`）。先使用 `workers.dev` 抽查首页、`/en`、`/compare` 与一个 `/sandbox/:sha256` 路由，确认正常后再切入正式域名。

---

## 4. `modelapse.com` 自定义域绑定与 Cloudflare Zone 配置

### 4.1 绑定 Custom Domain

1. 打开 Cloudflare Dashboard -> **Workers & Pages** -> 选择 Worker `modelapse`。
2. 进入 **Settings -> Domains & Routes -> Add -> Custom Domain**。
3. 添加 `modelapse.com`（Cloudflare 会自动接管 Apex 路由并签发边缘 TLS 证书；若此前 DNS 中存在指向 Coolify 服务器的 `A`/`AAAA`/`CNAME` 记录，先记下原 IP 与代理状态以便回滚，再切换至 Custom Domain）。
4. 如需兼容 `www.modelapse.com`，建议配置单条 Cloudflare Redirect Rule 将 `https://www.modelapse.com/*` 301 跳转至 `https://modelapse.com/$1`。

### 4.2 关键 Zone 设置核查

- **关闭 Scrape Shield -> Email Address Obfuscation**（必查）：Cloudflare 默认会改写含 `@` 的技术文本（例如 `@modelapse/cli` 或 `exact-text@1.0.0`），导致页面出现 `[email protected]` 损坏。
- **SSL/TLS**：设为 `Full (strict)`，并确认 Worker 内置 HTTP -> HTTPS `308` 规范重定向生效。
- **Observability**：`apps/web/wrangler.jsonc` 已开启 `observability.logs.enabled = true`，切流期间可另开终端运行 `npx wrangler tail modelapse --status error` 实时盯盘。

---

## 5. 生产切流冒烟验收 `curl` 清单

DNS 与证书生效后，按顺序执行以下 `curl` 验证命令（全部通过方可视为切流成功）：

```bash
# 1. HTTP -> HTTPS 308 强制规范重定向（未进入 React SSR）
curl -sSI http://modelapse.com/ | grep -iE '^(HTTP/|location:)'
# 预期: HTTP/1.1 308 Permanent Redirect + Location: https://modelapse.com/

# 2. 中文首页与英文首页响应头、安全头与边缘缓存策略
curl -sSI https://modelapse.com/ | grep -iE '^(HTTP/|cache-control:|cloudflare-cdn-cache-control:|cf-cache-status:|x-content-type-options:|referrer-policy:|permissions-policy:)'
curl -sSI https://modelapse.com/en | grep -iE '^(HTTP/|cache-control:|cf-cache-status:)'
# 预期: HTTP/2 200
#       cache-control: public, max-age=300, stale-while-revalidate=86400
#       cloudflare-cdn-cache-control: public, max-age=3600, stale-while-revalidate=86400
#       x-content-type-options: nosniff
#       referrer-policy: strict-origin-when-cross-origin
#       permissions-policy: camera=(), geolocation=(), microphone=()

# 3. 连续二次请求验证边缘缓存命中
curl -sSI https://modelapse.com/ | grep -i '^cf-cache-status:'
curl -sSI https://modelapse.com/ | grep -i '^cf-cache-status:'
# 预期: 第二次出现 cf-cache-status: HIT（或静态资产命中）

# 4. 核心子路由、站点地图、OG 海报与抢救雷达 JSON 可达性
for path in \
  /compare \
  /models \
  /models/gpt-4-0314 \
  /templates/pelican-svg \
  /sitemap.xml \
  /og/home-zh.svg \
  /og/models/gpt-4-0314-zh.svg \
  /data/sunset-watch.json; do
  code="$(curl -sS -o /dev/null -w '%{http_code}' "https://modelapse.com${path}")"
  echo "${code}  ${path}"
done
# 预期: 全部返回 200

# 5. 零 [email protected] 误伤检查与 SEO Head 元标签检查
curl -sSL https://modelapse.com/ | grep -qi 'email.*protected' && echo "FAIL: email obfuscation detected" || echo "OK: no email obfuscation"
curl -sSL https://modelapse.com/models/gpt-4-0314 | grep -oE 'og:image" content="[^"]+"|application/ld\+json' | head -n 5

# 6. /sandbox/:sha256 零外联 CSP 与不可变缓存验收
SANDBOX_SHA="$(curl -sSL https://modelapse.com/data/catalog.json | node -e '
  const data = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  const list = data.exhibits || [];
  const hit = list.find((e) => e.proof && e.proof.payloadSha256);
  if (!hit) process.exit(1);
  process.stdout.write(hit.proof.payloadSha256);
')"
curl -sSI "https://modelapse.com/sandbox/${SANDBOX_SHA}" | grep -iE '^(HTTP/|content-security-policy:|x-frame-options:|x-robots-tag:|cache-control:)'
# 预期: HTTP/2 200
#       content-security-policy 含 default-src 'none'、connect-src 'none'、frame-ancestors 'self'
#       x-frame-options: SAMEORIGIN
#       x-robots-tag: noindex, nofollow
#       cache-control: public, max-age=31536000, immutable

# 7. 边缘扫描拦截守卫验证（必须在 SSR 前返回 403）
curl -sSI https://modelapse.com/.env | grep -iE '^(HTTP/|cache-control:|x-robots-tag:)'
curl -sSI https://modelapse.com/admin/config | grep -iE '^(HTTP/|cache-control:|x-robots-tag:)'
# 预期: HTTP/2 403 + cache-control: no-store + x-robots-tag: noindex, nofollow
```

---

## 6. 观测窗口、应急回滚与旧 Coolify 架构退役

### 6.1 切流后观测窗口（T+0 至 T+24h）

- **保留旧容器热备 24 小时**：切流当天不要立即删除 Coolify 上的 3 个容器或 PostgreSQL，仅解除其公网域名映射即可。
- 核查 Cloudflare Workers 仪表盘中的 Error Rate（应为 `0%`）、CPU Time P99 与静态资产命中率。

### 6.2 应急回滚步骤（如观测期内发现严重异常）

- **回滚至上一个 Worker 版本**（适用于新部署本身回归）：

```bash
cd /Users/warn/work/code/awi/modelapse/apps/web
npx wrangler rollback
```

- **回切至原 Coolify 集群**（仅当需要完全退出 Workers）：
  1. 在 Cloudflare Workers `modelapse` 的 **Domains & Routes** 中移除 Custom Domain `modelapse.com`。
  2. 在 Cloudflare DNS 中恢复切流前记录的 Coolify 服务器 `A`/`CNAME` 指向。
  3. 核查原 `modelapse-api` `/readyz` 与 `modelapse-web` 健康状态。

### 6.3 安全备份与旧容器正式下线（确认 24–72h 零异常后执行）

1. **归档冷备份（防止历史运行记录与签名私钥丢失）**：
   - 在 Coolify 宿主机或数据库容器内导出 PostgreSQL 完整归档快照：

   ```bash
   pg_dump "$DATABASE_URL" --format=custom --no-owner --file="modelapse-pg-archive-$(date +%Y%m%d).dump"
   ```

   - 打包备份 `modelapse-runner` 挂载卷 `/var/lib/modelapse/blobs`（历史 CAS 原始 HTTP 交换取证包）。
   - 将原 `MODELAPSE_ATTESTATION_PRIVATE_KEY_PEM` 与 `MODELAPSE_ATTESTATION_KEY_ID` 转存入安全密钥库（如继续用于新仓库 GitHub Actions `capture-dispatch.yml`，同步写入 GitHub Repository Secrets）。

2. **按依赖反序停用 Coolify 资源**：
   1. 停止 `ghcr.io/imwarn/modelapse-runner`（先停止后台队列消费与 Catalog Observer 定时轮询，避免残留外部 API 调用账单）。
   2. 停止 `ghcr.io/imwarn/modelapse-api`（下线旧 Hono 控制面与 Operator 接口）。
   3. 停止 `ghcr.io/imwarn/modelapse-web`（下线旧动态前端容器）。
   4. 确认上述 3 容器完全退出且冷备份校验无误后，停止并归档 Coolify PostgreSQL 实例。

3. **清理 GitHub Actions 旧发布通道**：
   - 在 GitHub 仓库的 **Actions -> Publish images**（`.github/workflows/publish-images.yml`）中禁用旧镜像发布工作流，避免主分支每次合并仍无谓构建已退役的 3 枚 Docker 镜像。
   - 待确认不再回滚至 Coolify 后，从 GitHub `production` Environment 中删除旧的 `COOLIFY_URL`、`COOLIFY_API_UUID`、`COOLIFY_RUNNER_UUID`、`COOLIFY_WEB_UUID`、`COOLIFY_TOKEN`、`COOLIFY_READ_TOKEN` 密钥，并按需撤销对应 Coolify API Token。
