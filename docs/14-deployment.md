# 14 · 部署与上线（D9）

> 目标：一条命令起一个进程，同端口提供前端 `dist/` 与 `/api/*`；可配 HTTPS；有可脚本化的健康检查与冒烟检查。

## 1. 目标形态

- **单进程、单端口**：`pnpm start`（`tsx server/index.ts`）创建 Hono 应用，同一个端口同时托管 `dist/` 静态资源（含 SPA 回退到 `index.html`）与 `/api/*`（含 SSE 流式响应），无跨域、不开放 `Access-Control-Allow-Origin: *`。
- **构建**：`pnpm build`（`tsc --noEmit && vite build`）产出 `dist/`；五部种子 + 三部课堂实例剧本打进主 JS，断网 / 兜底不依赖网络请求。
- **安全响应头**：所有响应带 `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`X-Frame-Options: DENY`、`Permissions-Policy: camera=(), microphone=(), geolocation=()` 与 `Content-Security-Policy`（仅同源脚本 / 连接；样式允许 React 内联 style；图片允许 `data:` / `blob:` 以兼容海报导出；`base-uri 'self'` 兼容 html-to-image；`frame-ancestors 'none'` / `object-src 'none'`）；直接 HTTPS 或反向代理带 `X-Forwarded-Proto: https` 时额外下发 `Strict-Transport-Security: max-age=31536000`。
- **优雅退出**：`SIGTERM` / `SIGINT` 时停止接收新连接，最多等待 5s 让在途 SSE 结束。

## 2. 环境变量

写在项目根目录 `.env`（启动时由 `process.loadEnvFile` 读取；`.env` 不入库，`.env.*` 已在 `.dockerignore` 排除）。进程已有的环境变量优先于 `.env`。

| 变量 | 默认值 | 说明 |
|---|---|---|
| `LLM_BASE_URL` | `https://api.deepseek.com/v1` | OpenAI 兼容的模型服务地址（仅服务端使用） |
| `LLM_API_KEY` | 空 | 模型 Key；只放服务端，永不下发到前端（`/api/config` 只返回 `hasServerKey` 布尔值） |
| `LLM_MODEL` | `deepseek-chat` | 模型名 |
| `PORT` | `8787` | 监听端口（PaaS 平台通常会注入 `PORT`） |
| `DEMO_MODE` | `0` | `1` / `true` 时 `/api/config` 报告演示模式（客户端仍可走 `?demo=1` 种子演示） |
| `RATE_LIMIT_PER_10MIN` | `30` | 每 IP 每 10 分钟的故事端点请求上限 |
| `TLS_CERT_PATH` | 未设置 | **可选**：直接 HTTPS 的 PEM 证书链路径（含中间证书） |
| `TLS_KEY_PATH` | 未设置 | **可选**：直接 HTTPS 的私钥 PEM 路径；必须与 `TLS_CERT_PATH` 同时配置 |
| `HOST` | 未设置 | **可选**：监听地址；缺省由 Node 监听全部网卡（反向代理方案建议设 `127.0.0.1`） |

说明：

- `TLS_CERT_PATH` 与 `TLS_KEY_PATH` 同时存在时，`server/index.ts` 用 `node:https` 的 `createServer` 启动 HTTPS；只配了其中一个会直接报 `TLS 配置无效` 并以非零码退出，不会静默退回 HTTP。
- 两个都不配时走 HTTP，适合由 Caddy / Nginx / PaaS 边缘终止 TLS（它们会带上 `X-Forwarded-Proto: https`，应用据此下发 HSTS）。

## 3. 上线方式

### 方式 A：直接 HTTPS（自带证书）

```bash
pnpm install --frozen-lockfile
pnpm build
TLS_CERT_PATH=/etc/ssl/mujian/fullchain.pem TLS_KEY_PATH=/etc/ssl/mujian/privkey.pem PORT=8443 pnpm start
# 日志：[mujian] api ready on https://localhost:8443 (model=..., key=env, tls=cert)
curl --cacert /etc/ssl/mujian/fullchain.pem https://127.0.0.1:8443/api/health
```

- 证书可来自云厂商免费证书或 `certbot certonly`（webroot / DNS 验证），`fullchain.pem` 放 `TLS_CERT_PATH`，`privkey.pem` 放 `TLS_KEY_PATH`。
- 想直接监听 `443`：非 root 进程需要 `CAP_NET_BIND_SERVICE`（systemd 单元里加 `AmbientCapabilities=CAP_NET_BIND_SERVICE`，或 `setcap cap_net_bind_service=+ep`），或由防火墙把 443 转发到高位端口。
- 证书续期后重启进程（或由 systemd `ExecReload` / 进程管理器的重启策略处理）。

### 方式 B：VPS + Caddy 反代（推荐，自动 HTTPS）

1. 项目放 `/opt/mujian`，`.env` 配好 `HOST=127.0.0.1`、`PORT=8787` 及模型变量：

   ```bash
   pnpm install --frozen-lockfile && pnpm build
   sudo cp deploy/mujian.service /etc/systemd/system/mujian.service
   sudo systemctl daemon-reload && sudo systemctl enable --now mujian
   ```

2. 用仓库里的 [`deploy/Caddyfile`](../deploy/Caddyfile) 反代并自动申请 / 续期 Let's Encrypt 证书：

   ```bash
   sudo MUJIAN_DOMAIN=demo.example.com caddy run --config deploy/Caddyfile
   # 或先校验配置：MUJIAN_DOMAIN=demo.example.com caddy validate --config deploy/Caddyfile
   ```

3. 云安全组 / 防火墙只放行 80 与 443；`8787` 只监听 `127.0.0.1`。

Caddy 的 `reverse_proxy` 自动带 `X-Forwarded-Proto: https`（应用据此下发 HSTS），`health_uri /api/health` 做主动健康检查。

### 方式 C：Docker 单进程

仓库根目录的 [`Dockerfile`](../Dockerfile) 单阶段构建：`corepack` 启用 `pnpm@10.34.9` → `pnpm install --frozen-lockfile` → `pnpm build`；入口 `pnpm start`，内置 `HEALTHCHECK` 请求 `http://127.0.0.1:${PORT}/api/health`。

```bash
docker build -t mujian .
docker run -d --name mujian --env-file .env -p 127.0.0.1:8787:8787 --restart unless-stopped mujian
curl http://127.0.0.1:8787/api/health
```

- `.dockerignore` 排除了 `node_modules`、`dist`、`.env`、`.env.*`、`holo_*`、`docs`，镜像内重新构建。
- HTTPS 由宿主机 Caddy / Nginx 终止；也可以把证书挂进容器并设 `TLS_CERT_PATH` / `TLS_KEY_PATH` 走方式 A。

### 方式 D：PaaS（Railway / Render / Zeabur 等）

- Build：`pnpm install --frozen-lockfile && pnpm build`
- Start：`pnpm start`
- 健康检查路径：`/api/health`
- 在平台面板配置上表环境变量（`PORT` 用平台注入值）；平台边缘自带 HTTPS 并注入 `X-Forwarded-Proto`。

### 方式 E：本机 + Cloudflare Tunnel（完整 Node 版）

本机完整版地址：`http://127.0.0.1:8795`；隧道配置把 `mujian.lokumi.cloud` 回源到本机 `127.0.0.1:8795`（Cloudflare 边缘终止 TLS）。**注意**：2026-12-15 起域名 `mujian.lokumi.cloud` 指向静态站；2026-12-23 起 CNAME 改为 Cloudflare Pages（方式 G，`mujian-8z4.pages.dev`，Proxied）。如需域名重新指向完整版，把 Cloudflare DNS 的 `mujian` CNAME 改回 `527c0a18-3709-4d0d-8cd5-f6569780a5f7.cfargotunnel.com`（Proxied）即可。

- **隧道**：`mujian`（UUID `527c0a18-3709-4d0d-8cd5-f6569780a5f7`），由 `cloudflared tunnel create mujian` 创建，凭据在 `~/.cloudflared/<UUID>.json`（不入库）；`cloudflared tunnel route dns mujian mujian.lokumi.cloud` 创建过 DNS CNAME（现已被方式 F 的静态站 CNAME 覆盖）。与既有 `lkm-blg` 隧道（`blog.lokumi.cloud`）相互独立，不共用配置。
- **隧道配置**：[`deploy/cloudflared.yml`](../deploy/cloudflared.yml)——`mujian.lokumi.cloud → http://127.0.0.1:8795`，其余请求 `http_status:404`；校验命令 `cloudflared --config deploy/cloudflared.yml tunnel ingress validate`。
- **应用进程**：`PORT=8795 HOST=127.0.0.1 NODE_ENV=production pnpm start`（进程环境变量覆盖 `.env` 的 `PORT` / `HOST`，不改 `.env`；模型配置仍取自 `.env`）。
- **一键启动 / 重启**（Windows，PowerShell）：

  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File deploy\start-online.ps1
  ```

  [`deploy/start-online.ps1`](../deploy/start-online.ps1) 会检查：`127.0.0.1:8795` 未监听则隐藏窗口启动应用；没有命令行含 `cloudflared.yml` 的 `cloudflared` 进程则启动隧道。`cloudflared` 不在 PATH 时回退到 `D:\project\lkm-blg\cloudflared\bin\cloudflared.exe`。日志写入 `%LOCALAPPDATA%\mujian\`：`server.log`、`tunnel.log`、`tunnel-err.log`。
- **验证**：`pnpm smoke http://127.0.0.1:8795`（只读，不调模型）；隧道状态可用 `cloudflared tunnel info mujian` 查看。
- **注意**：实例运行在当前这台电脑上，需保持开机联网；关机 / 重启后重新执行上面的脚本即可恢复。

### 方式 F：GitHub Pages 静态演示站（备用）

GitHub Pages 仍托管前端静态站（公开仓库 `Bronsan/mujian`），2026-12-23 起自定义域切到 Cloudflare Pages（方式 G），本方式保留为备用：

- **自动部署**：`.github/workflows/deploy-pages.yml` 在 `main` 推送（或手动 `workflow_dispatch`）后执行 `pnpm install --frozen-lockfile` → `pnpm build`（`VITE_STATIC_DEMO=1`）→ 复制 `dist/index.html` 为 `404.html`、写 `.nojekyll` → 发布到 GitHub Pages。构建结果在仓库 Actions → GitHub Pages 环境可查。构建产物同时包含在线作品介绍页 `/intro.html` 与 `/submission/*.png`（供国赛表单「作品介绍文档」在线链接使用）。
- **静态模式**：`src/lib/static-mode.ts` 读取构建期变量 `VITE_STATIC_DEMO`；开启时首页显示「静态演示版」说明，点「开演」不请求 `/api/*`，按前提关键词 `matchSeedByPremise` 直接切到最贴近的内置种子并提示（`COPY.notices.staticDemo`）。种子设置入口、导演视图、两套皮肤、结局海报全部可用。实时生成需要部署 Node 单进程服务（方式 A–E）。
- **自定义域（历史）**：GitHub Pages 的 `public/CNAME` 为 `mujian.lokumi.cloud`；如切回本方式，把 Cloudflare DNS 的 `mujian` 记录改为 `CNAME bronsan.github.io`，**Proxy status = DNS only**（关闭橙色云，便于 GitHub 签发 Let's Encrypt 证书）。
- **保留的 Tunnel**：`deploy/cloudflared.yml` 与本机 `127.0.0.1:8795` 进程保留，用于完整版；把 DNS 改回 Tunnel CNAME 即可切回。
- **验证**：`curl -I https://mujian.lokumi.cloud/`；页面引用 `assets/index-*.js`（静态构建 hash）；`/?demo=1&seed=zero` 可直接开演。

### 方式 G：Cloudflare Pages 静态演示站（当前生产域，2026-12-23）

当前 **https://mujian.lokumi.cloud** 由 Cloudflare Pages 托管前端静态站，解决国内不挂加速访问 GitHub Pages 不稳定的问题，并同时启用 HTTPS。

- **项目**：Cloudflare Pages 项目 `mujian`，生产分支 `main`，默认子域 `https://mujian-8z4.pages.dev`；当前生产部署由 `pnpm deploy:cf` 上传。
- **自定义域**：Cloudflare DNS（zone `lokumi.cloud`）中 `mujian` 记录为 `CNAME mujian-8z4.pages.dev`，**Proxied（橙色云）**；Pages 项目已绑定 `mujian.lokumi.cloud`，验证与证书状态均已 `active`；HTTP 自动 301 到 HTTPS。Cloudflare Pages 的 Pretty URLs 会将 `/intro.html` 308 到 `/intro`、`/classroom-pack.html` 308 到 `/classroom-pack`，静态资源与 `submission/*.png` 正常返回。
- **部署命令**：`pnpm deploy:cf`（`scripts/deploy-cf.mjs`：`VITE_STATIC_DEMO=1 pnpm build` → 复制 `dist/index.html` 为 `dist/404.html` → `wrangler pages deploy dist --project-name=mujian --branch=main`）。首次需 `npx wrangler@4.177.0 login`，或在环境变量 / CI 中配置 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`。
- **回退**：Cloudflare DNS 的 `mujian` CNAME 改回 `bronsan.github.io`（DNS only）即切回 GitHub Pages（方式 F）；完整版 Tunnel 仍保留（方式 E）。
- **验证**：`curl -IL https://mujian.lokumi.cloud/intro.html`（200，最终 `/intro`）；`curl -I https://mujian.lokumi.cloud/`；页面引用 `assets/index-*.js`；`/?demo=1&seed=zero` 可直接开演。

## 4. 健康检查与冒烟

### 健康检查

```bash
curl -sS https://demo.example.com/api/health
# {"ok":true,"promptVersion":"..."}
```

`GET /api/health` 不触达模型、不读存储，返回 `{ ok: true, promptVersion }` 与安全响应头。`GET /api/config` 返回 `{ model, demoMode, hasServerKey, promptVersion }`，不包含 `LLM_BASE_URL`、`LLM_API_KEY` 或任何环境变量原文。

### 冒烟脚本

```bash
pnpm smoke https://demo.example.com        # 只读健康检查，不调模型
pnpm smoke https://demo.example.com --llm  # 另外按顺序把五个故事端点各跑一次（消耗模型额度）
pnpm smoke                                 # 默认 http://127.0.0.1:8787
```

默认检查项（全部只读 / 不触达上游）：

1. `GET /api/health` 返回 `ok: true`、`promptVersion` 与 `nosniff` / `referrer-policy` / `x-frame-options` / `permissions-policy` / `content-security-policy`（HTTPS 场景还会显示 `hsts`）。
2. `GET /api/config` 字段齐全且文本中不含密钥 / 上游地址字样。
3. `GET /` 返回 `text/html`，含 `#root` 挂载点与 `/assets/` 构建资源。
4. 页面引用的首个静态资源返回 200 且非空。
5. 未知前端路由（如 `/director`）回退到 `index.html`。
6. `GET /api/does-not-exist` 返回 404 `{ code: "NOT_FOUND" }`。
7. 五个故事端点对空请求体 `{}` 都返回 400 `{ code: "BAD_REQUEST" }`。

加 `--llm` 后额外执行 `brief → cast → outline → act → ending`，打印每阶段耗时与 `attempts`。

## 5. 发布步骤

1. 本地：`pnpm verify`（`typecheck → test → build → check:bundle`，首屏 JS gzip 预算 300KB、导演视图独立懒加载、五部种子 + 三部课堂实例已打包）。
2. 上传 / 拉取代码，`pnpm install --frozen-lockfile && pnpm build`（Docker / PaaS 由平台完成）。
3. 重启服务（`systemctl restart mujian` / `docker restart mujian` / 平台 Redeploy）。
4. `pnpm smoke <线上地址>`；需要验证真实模型链路时再跑一次 `--llm`。
5. 浏览器打开线上地址：首页可操作 → `?demo=1` 能零网络完整演完一部种子剧 → 结束页可保存海报。
6. 回滚：保留上一个可用的 `dist/` 与代码版本，重新构建并重启即可；服务端无状态（存档、主题、Key 全在浏览器 localStorage）。

## 6. 演示网络兜底

- 现场网络不可用时直接开 `https://<host>/?demo=1`（或 `?demo=1&seed=bus` / `?seed=desk` / `?seed=zero` / `?seed=overtime`）：不请求模型，按预置剧目完整演完，仍可切导演视图、保存海报。
- 在线流程中途失败时，客户端会先自动重试，仍失败则按当前读本体裁切到对应种子并从第一幕重演（提示「信号不稳，已切换到预置剧目」）。

## 7. 验证边界

- **已在仓库内验证**：单进程直接 HTTPS（自签证书，`tests/server-tls.test.ts`，含 HSTS 与安全响应头）、反代 HSTS 判断、`/api/health` 契约、静态托管 / SPA 回退 / 404、`pnpm smoke` 本地实例（不调模型）、`pnpm check:bundle` 预算。
- **已在 Node 线上实例验证（2026-12-15 早些时候；当时 https://mujian.lokumi.cloud 指向 Cloudflare Tunnel，随后域名 CNAME 改为 GitHub Pages 静态站，该实例仍可在 http://127.0.0.1:8795 访问）**：`GET /api/health` 返回 `{"ok":true,"promptVersion":"2026-12-14.3"}`，响应带 `strict-transport-security: max-age=31536000`、`x-content-type-options: nosniff`、`referrer-policy: no-referrer`；`pnpm smoke https://mujian.lokumi.cloud` 7 项只读检查全部通过（`/api/config`：model=`workbuddy-ai/deepseek-v4.1-flash`、demoMode=false、hasServerKey=true，未泄露密钥 / 上游地址；首页、静态资源、SPA 回退、API 404、五端点空体 400 均符合契约）。
- **仍需在目标环境确认**：线上 `--llm` 完整五阶段（会消耗模型额度，本次未在线上执行；同一链路已在本地假模型下由 `pnpm smoke --llm` 与 `tests/e2e-d9.test.ts` 验证）；浏览器端 3 分钟演示全程与海报导出按 §5 第 5 步在线上过一遍（D10 录屏时覆盖）。
