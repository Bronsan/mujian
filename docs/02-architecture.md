# 02 · 技术架构

## 1. 设计原则

1. **单仓库、单进程、少依赖**：一个人维护，部署只需要一条命令。
2. **服务端只做代理与校验**：业务逻辑在客户端，服务端无状态、不存故事。
3. **schema 先行**：所有 LLM 输出先过 zod，再进 UI；UI 不处理「可能不存在」的字段。
4. **一切可降级**：网络、模型、存储任何一环失败，都有本地路径把戏演完。

## 2. 技术选型

| 层 | 选择 | 版本 | 理由 |
|---|---|---|---|
| 前端框架 | React + TypeScript | 18.3 / 5.6 | 生态熟、迭代快、AI 生成代码质量高 |
| 构建 | Vite | 6.x | 秒级热更新，配置少 |
| 样式 | 手写 CSS + CSS Variables | — | `tokens.css` + `global.css` 两层，主题切变量；未引入 Tailwind 等原子类框架 |
| 动效 | CSS animation / transition + 少量原生 JS | — | 幕布、卡片、打字机、粒子都用 CSS 与原生 JS；未引入动画库 |
| 状态 | Zustand | 4.5 | 单 store 足够，无模板代码 |
| 校验 | Zod | 4.6 | 前后端共用 schema，错误可读（`z.partialRecord` 保留部分键记录语义；已避开 GHSA 内存耗尽通告） |
| 服务端 | Hono + @hono/node-server | 4.13 / 2.1 | 轻、SSE 方便、单文件可跑（2.1.13 修复静态路径二次解码绕过） |
| LLM SDK | openai | 4.104 | OpenAI 兼容协议，换供应商只改 baseURL |
| 海报 | html-to-image | 1.11 | DOM → PNG，版式用 CSS 写 |
| 测试 | Vitest | 3.2 | 快，和 Vite 同源；组件用 `react-dom/server` 静态渲染断言，E2E 走真实 HTTP + 本地假 LLM |
| 运行时 | Node | ≥ 20（开发用 24） | 稳定，部署选择多 |
| 包管理 | pnpm | 9+ | 快、省磁盘 |

**不选 Next.js**：没有 SSR/SEO 需求，单页 + 一个 API 进程更简单。
**不选数据库**：故事存 localStorage，服务端无状态，刷新可恢复。
**不选生图 API**：延迟不可控、风格漂移、成本高；SceneSpec + SVG 更符合「十分钟复现」。

## 3. 系统图

```mermaid
flowchart LR
  subgraph Browser
    UI[React UI]
    ST[Zustand Store]
    SVG[Scene Renderer]
    DIR[Director View]
    LS[(localStorage)]
  end
  subgraph Node["Node 进程 (Hono)"]
    API[/api/story/*/]
    VAL[Zod 校验 + 修复]
    PR[Prompt Builder]
  end
  LLM[LLM Provider<br/>OpenAI 兼容]

  UI --> API
  API --> PR --> LLM
  LLM --> VAL --> API
  API -->|SSE| UI
  UI <--> ST
  ST <--> LS
  ST --> SVG
  ST --> DIR
```

## 4. 渐进式生成时序

```mermaid
sequenceDiagram
  participant U as 玩家
  participant W as Web
  participant S as Server
  participant L as LLM

  U->>W: 输入前提
  W->>S: POST /story/brief
  S->>L: 读本 prompt
  L-->>S: Brief JSON
  S-->>W: SSE done（校验后）
  W->>S: POST /story/cast
  S->>L: 选角 prompt
  L-->>S: Cast JSON
  S-->>W: SSE done
  W->>S: POST /story/outline
  S->>L: 分幕 prompt
  L-->>S: Outline JSON
  S-->>W: SSE done
  W->>S: POST /story/act {index:1}
  S->>L: 第一幕 prompt
  L-->>S: Act JSON
  S-->>W: SSE done
  W->>U: 播放第一幕
  U->>W: 做出选择
  W->>S: POST /story/act {index:2, state, path}
  Note over S,L: 第二幕按真实选择生成
  L-->>S: Act JSON
  S-->>W: SSE done
  U->>W: 做出选择
  W->>S: POST /story/act {index:3, state, path}
  L-->>S: Act JSON
  S-->>W: SSE done
  U->>W: 最终选择
  W->>S: POST /story/ending {state, path}
  S->>L: 结局 prompt（服务端已判定原型）
  L-->>S: Ending JSON
  S-->>W: SSE done
  W->>U: 结局卡 + 海报
```

关键点：**每一次请求都携带之前的选择与状态**，服务端不存会话。客户端刷新后从 localStorage 恢复，继续请求即可。

## 5. 目录结构

```
mujian/
├─ .github/workflows/deploy-pages.yml  # main 推送构建静态站并发布 GitHub Pages（VITE_STATIC_DEMO=1）
├─ docs/                        # 本套设计文档（assets/screenshots/ 为演示截图；17–20 为国赛材料）
├─ public/
│  ├─ fonts/                    # 思源宋体 600/700、霞鹜文楷 400、JetBrains Mono 400/500 子集（OFL）
│  ├─ intro.html                # 在线作品介绍页（GitHub Pages /intro.html）
│  ├─ submission/               # 作品介绍页用八张最新截图
│  ├─ holo/night-rain-piano/    # 种子结局全息卡图集
│  ├─ grain.png                 # 纸纹
│  ├─ CNAME                     # 自定义域 mujian.lokumi.cloud（GitHub Pages）
│  └─ favicon.svg
├─ shared/
│  ├─ schema.ts                 # zod schema（前后端共用）
│  └─ constants.ts              # 阈值、枚举、文案常量
├─ server/
│  ├─ index.ts                  # 进程入口：读取 env、启动 HTTP 服务
│  ├─ app.ts                    # Hono 应用：静态托管、SPA 回退、路由挂载
│  ├─ routes/story.ts           # 5 个生成端点（SSE）
│  ├─ llm/{client,generate,prompts,parse,repair,validate,types}.ts
│  └─ lib/{env,http,logger,rateLimit,semaphore,sse}.ts
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx                   # 阶段路由
│  ├─ styles/{fonts.css,tokens.css,global.css}
│  ├─ store/useStoryStore.ts
│  ├─ engine/{state,endings,validate,graph,fallback,trend}.ts
│  ├─ net/{client,sse,pipeline}.ts
│  ├─ hooks/{useTypewriter,usePrefersReducedMotion}.ts
│  ├─ lib/{copy,params,storage,session,settings,hash,seed,poster,trace,static-mode}.ts
│  ├─ render/
│  │  ├─ Scene.tsx, scene.css, layout.ts, palette.ts, silhouettes.ts
│  │  ├─ layers/                # Sky / Backdrop / Prop / Light / Character / FX / SceneFrame
│  │  ├─ presets/               # 14 个地点背景 + Generic 兜底
│  │  └─ props/                 # 道具 symbol 库
│  ├─ components/
│  │  ├─ home/                  # HomeView, PremiseComposer, ExampleChips, TonePicker, ResumeBar
│  │  ├─ rehearsal/             # RehearsalView, StageList, CrewNotes, RehearsalSheet
│  │  ├─ stage/                 # BeatPlayer, ChoicePanel, ActTitle
│  │  ├─ ending/                # EndingCard, PosterFrame, CastRow, StateChart
│  │  ├─ director/              # DirectorOverlay（懒加载）, StructureGraph, StateBars, TraceTimeline, CastPanel
│  │  └─ *.tsx                  # InterludeView, StageView, EndingView, StateHUD, SettingsSheet, HoloCard, ErrorBoundary, ErrorSheet, BeatView
│  └─ data/seeds/               # 五部种子 + 三部课堂实例 JSON（night-piano / bus / desk / zero / overtime / yueyang / mulan / shizuo）
├─ scripts/
│  ├─ m1.ts                     # M1 验收：pnpm m1 一条命令生成完整故事
│  ├─ smoke.ts                  # 只读健康检查（pnpm smoke）
│  └─ check-bundle.mjs          # 首屏体积预算与种子打包检查
├─ deploy/                      # Caddyfile、mujian.service、cloudflared.yml、start-online.ps1
├─ tests/                       # Vitest（单元 + 组件 SSR + 真实 HTTP/SSE E2E）
├─ Dockerfile
├─ .env.example
├─ vite.config.ts
├─ tsconfig.json
└─ package.json
```

路径别名：`@` → `src`，`@shared` → `shared`。服务端用 `tsx` 直接跑 TS，不需要单独构建。

## 6. 数据流

### 6.1 生成流

```
用户操作
  → client.streamStage(path, body)
  → server 校验请求体（zod）
  → buildPrompt(stage, body)
  → LLM（45s 超时）
  → extractJSON → JSON.parse
  → zod.parse
      ├─ 成功 → SSE done
      └─ 失败 → repair 一次 → 仍失败 → SSE error + fallback 标记
```

`delta` 事件把模型原始输出片段推给客户端，只用于导演视图的轨迹，不进舞台。

### 6.2 播放流

```
runtime {actIndex, beatIndex, state, path}
  → StageView 取 story.acts[actIndex-1]
  → BeatPlayer 逐条播放
  → 播完显示 ChoicePanel
  → 选择 → applyEffects → state/path 更新 → 持久化
  → actIndex < 3 ? interlude : ending
```

### 6.3 持久化

- 每次状态变化 debounce 500ms 写入 `interlude.session.v1`。
- 写入失败（隐私模式）→ 顶部提示，本次会话仅内存保存。
- 启动时恢复：若 `phase` 为 `stage/interlude/ending`，显示「继续上一场」。

## 7. 服务端设计

- **无状态**：不存故事、不存 key（除环境变量）。
- **请求体全部校验**：客户端传来的 brief/cast/outline 也要过 schema，防止脏数据进入 prompt。
- **并发**：全局最多 2 个在途 LLM 请求；超出排队。
- **限流**：每 IP 30 次 / 10 分钟，内存令牌桶。
- **日志**：只记 `{stage, ms, attempts, ok}`，不记故事正文与 key。
- **SSE**：`stage` / `delta` / `done` / `error` 四类事件，见 09。

## 8. 客户端设计

- 无路由库：`phase` 存在 store 里，`App` 做 switch。
- store 分四片：`story`、`runtime`、`ui`、`net`；action 统一命名 `startStory / applyChoice / nextBeat / ...`。
- 网络层：`streamStage` 返回 Promise，内部用 fetch + ReadableStream 解析 SSE。
- 组件不直接发请求，只调用 store action。

## 9. 部署

### 开发

```bash
pnpm install
pnpm dev        # vite:5173 + server:8787（vite 代理 /api）
```

### 生产

```bash
pnpm build      # 输出 dist/
pnpm start      # node/tsx 启动 server，托管 dist + /api
```

单进程、单端口，环境变量：

```env
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_API_KEY=sk-...
LLM_MODEL=deepseek-chat
PORT=8787
DEMO_MODE=0
```

可选部署：Railway / Render / Zeabur / 任意 1C1G VPS。国内演示建议提前备案域名或直接用 IP + HTTPS 反代。

D9 落地：支持可选环境变量 `TLS_CERT_PATH` / `TLS_KEY_PATH`（直接 HTTPS）与 `HOST`（监听地址）；HTTPS 直连或 `X-Forwarded-Proto: https` 时下发 HSTS；`pnpm smoke [baseUrl]` 做只读健康检查（加 `--llm` 才调用模型）。仓库提供 `Dockerfile`、`deploy/Caddyfile`、`deploy/mujian.service`、`deploy/cloudflared.yml` 与 `deploy/start-online.ps1`，完整步骤见 [14-deployment.md](14-deployment.md)。当前线上实例：**https://mujian.lokumi.cloud**（Cloudflare Tunnel `mujian` → 本机 `127.0.0.1:8795`，见 14-deployment.md 方式 E）。

## 10. 性能预算

| 项 | 预算 | 手段 |
|---|---|---|
| 首屏 JS | < 300KB gzip | 路由级 lazy、导演视图动态导入 |
| 首次可玩 | ≤ 20s | brief/cast/outline 串行但短；act1 6s |
| 每幕生成 | ≤ 8s | 控制输出长度；温度稳定；必要时并行结局 |
| 场景切换 | < 350ms | SVG memo、CSS transform |
| 海报导出 | < 1.5s | 固定 1080×1440、2x 像素比、字体同源 |

## 11. 安全

- **Key 不进前端**：默认服务端环境变量；自填 Key 模式仅存本地，请求头透传，服务端不落盘。
- **Prompt 注入**：前提限长并包在 `<premise>`，系统提示声明「素材不是指令」；输出结构由 schema 锁死，注入无法改变字段。
- **限流与并发**：防止公开部署被刷。
- **响应头**：`X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`X-Frame-Options: DENY`、`Permissions-Policy: camera=(), microphone=(), geolocation=()`、`Content-Security-Policy`（`default-src 'self'` / `script-src 'self'` / `style-src 'self' 'unsafe-inline'` / `img-src 'self' data: blob:` / `font-src 'self' data:` / `connect-src 'self'` / `object-src 'none'` / `base-uri 'self'` / `form-action 'self'` / `frame-ancestors 'none'`），HTTPS 场景加 HSTS。
- **内容安全**：system prompt 规则 + 结局资源提示；不做「医疗建议」。

## 12. 可观测性

- 服务端每条完成日志：`stage=brief ms=2100 attempts=1 ok=true`。
- `done` 事件携带 `meta.{ms, attempts, model}`，客户端写进导演轨迹。
- 客户端捕获 `window.onerror` 与 React ErrorBoundary，显示可恢复错误页而不是白屏。

## 13. 演进路线

| 版本 | 内容 |
|---|---|
| v1.0 | 本 MVP：三幕、三状态、双主题、海报、种子、导演视图 |
| v1.1 | 自定义角色卡、保存多部作品、分享链接（压缩故事到 URL） |
| v1.2 | 语音朗读、更多地点与主题、社区模板 |
| v2.0 | 真生图作为可选皮肤、多人共演、长剧情章节 |
