# 幕间 Interlude

> 一句话，把课文排成一出能玩的戏。

**2026 第九届传智杯 · AI 创新应用挑战赛（Vibe Coding）· 个人 · 方向 10（智能游戏原型与交互式叙事工坊）**

**主场景**：中小学语文 / 编剧课堂的**情景化教学互动教具**（结合课程思政）——输入一句古诗文、一段课文或一个主题（也可以是学生的一条日记笔记），现场生成三幕幕布剧：学生在门控选项里做价值判断，教师在导演视图里讲结构、角色与因果，最后导出结局海报与分享文案。课堂使用手册、三个课例与评价量规见 [docs/21-classroom-teaching.md](docs/21-classroom-teaching.md)。

GitHub 仓库：**<https://github.com/Bronsan/mujian>** · 在线试玩（Cloudflare Pages 静态演示版，HTTPS）：**<https://mujian.lokumi.cloud>** · 种子直达：<https://mujian.lokumi.cloud/?demo=1>

### 评委快速通道（3 条命令，零 Key / 零网络）

```bash
git clone https://github.com/Bronsan/mujian.git && cd mujian
pnpm install --frozen-lockfile
pnpm demo   # 一键构建静态演示并打开 http://127.0.0.1:4173/?demo=1（可玩 8 部预置剧目）
```

- 自动验收：`pnpm verify`（typecheck → **396 项测试** → build → bundle 预算，约 40 秒）；完整版需要 Key 的路径单列在下方「10 分钟极速复现指南」。
- 可打印课堂包：`public/classroom-pack.html`（三课例教案 / 思政落点 / 评价量规 / 学习单，浏览器打印为 PDF）；演进证据对照：[docs/22-evidence-map.md](docs/22-evidence-map.md)。

> 在线域名由 Cloudflare Pages 托管前端静态站（构建时注入 `VITE_STATIC_DEMO=1`，HTTPS 已启用）：可直接玩**三部课堂实例剧本**（《岳阳楼记》《木兰诗》《论语·侍坐》，`?demo=1&seed=yueyang|mulan|shizuo`）与五部内置种子、导出海报；「一句话生成」的实时接口需要 Node 单进程服务，见 [部署](#部署) 与 [docs/14-deployment.md](docs/14-deployment.md)。

输入一句古诗文 / 课文 / 主题（或一条自己的日记笔记），模型化身一个小剧组——读本、选角、分幕、写戏。你每做一个选择，下一幕按你的选择和状态**现场生成**；舞台用纸剧场风格的 SVG 实时布景，导演视图同步展示角色、状态与每一次生成的轨迹。三分钟演完一部三幕短剧，带走一张 1080×1440 的结局海报与可分享文案。

首页以「**课堂剧场**」为**主展示**（紧跟 hero）：五步课堂流程 + **真实舞台成片预览**（用真实 `Scene` 渲染《岳阳楼记》洞庭夜雨等三幕课堂剧，可切换三部课例与三幕）+ 四结局一览，点「直接开演」即可离线演完（静态演示版 / 断网时同样可玩，每部三幕、四结局、17 条合法路径）；点「用这句实时生成」即填入前提进入工作台——完整版现场生成三幕课本剧。自由创作台（输入框 / 示例 / 基调 / 六幕预览）、幕后能力、数字带与五部内置种子作为**附带能力**列在下方。

| 首页（课堂剧场主展示 + 自由创作台） | 排练 | 舞台 |
|---|---|---|
| ![首页](docs/assets/screenshots/01-home.png) | ![排练](docs/assets/screenshots/02-rehearsal.png) | ![舞台](docs/assets/screenshots/03-stage.png) |
| **门控（火漆印解锁）** | **结局页** | **导出的结局海报** |
| ![门控](docs/assets/screenshots/04-gate.png) | ![结局](docs/assets/screenshots/05-ending.png) | ![海报](docs/assets/screenshots/05-ending-poster.png) |

> **主展示 · 课堂剧场**：首页 hero 之后即呈现三个语文课例与五步课堂流程（点击即填入前提并回到工作台），其余内容作为附带能力列在下方。
>
> ![课堂剧场](docs/assets/screenshots/07-classroom.png)
>
> 全部截图来自 `dist/` 构建产物 + 本地假 LLM（不调用外部模型），无控制台报错；原图在 [`docs/assets/screenshots/`](docs/assets/screenshots/)。

## 它是什么

AI 已经会写故事，但写出来的是「文章」，不是「作品」。幕间把 LLM 变成一个小剧组，输出的不是一段文字，而是一个**可玩的状态机**：

- **渐进式生成**：全剧固定三幕。第一幕开演前只写读本 / 选角 / 分幕 / 第一幕，之后每一幕都在玩家选完之后才请求生成（请求里带着此前所有选择与状态），不是从预置分支里挑。
- **状态驱动**：信任 `trust` / 压力 `pressure` / 真相 `truth` 三个隐藏值（0–100，初始 50）决定门控选项与结局。门控选项只在状态达标后出现（第二幕信任 ≥ 62、第三幕真相 ≥ 68），带火漆印「解锁」。
- **课堂情景化教学（课程思政，主展示）**：首页 hero 之后第一块主展示即「课堂剧场」——五步课堂流程 + 三个语文课例（《岳阳楼记》《木兰诗》《论语·侍坐》，标注思政点），**三部都写成可离线完整演出的三幕课堂剧本**（真实 `Scene` 舞台预览、四结局、静态站 / 断网可直接开演，完整版可现场生成任意古诗文 / 课文）；「换一批灵感」含语文课堂示例批次，个人日记 / 笔记同样可生成以自己为主角的三幕短剧（作为附带场景）；配套 [docs/21-classroom-teaching.md](docs/21-classroom-teaching.md)（40 分钟课堂流程、课程思政落点对照、评价量规）。
- **可玩性与留存小巧思**：首页「换一批灵感」在三组示例间轮换、真实舞台预览在《夜半琴声》《零点协议》六幕间循环（含光标打字）；抵达结局自动记入本机「结局收藏」（首页显示已收藏结局数与已解锁剧目数）；结局页「保存海报」+「复制分享文案」形成分享闭环；幕间 AI 阶段提示（布景中 / 对词中 / 走位中）；舞台画幅按视口高度自适应，三个选项在 1280×720 / 1366×768 等常见分辨率下无需下拉即可全部显示；页面文字不可选中（输入框保持可编辑）。
- **纸剧场渲染**：模型只输出 `SceneSpec`（地点 / 时间 / 调色板 / 道具 / 氛围），前端用分层 SVG 确定性渲染——不发一次生图请求，风格统一、零等待、刷新不跳变。14 个地点预设（含岳阳楼 `pavilion`、洞庭湖 `lake`、边关 `frontier`、古厅堂 `hall` 四个课堂文史场景）、13 个道具符号、5 套调色 × 5 个时间 × 5 种氛围；天空光晕、大气雾、地面光池、双主光锥与暗角叠加出舞台纵深。5 套角色剪影各有**正面 / 背面两版**：说话人正面朝向观众（带五官与衣服正面线稿），其余角色背对观众（后脑、背缝、后领）；2026-12-16 重绘为修长比例、分层发束与服装结构，加入暗面 / 高光 / 投影；2026-12-18（D20）文史地点（岳阳楼 / 洞庭湖 / 边关 / 古厅堂）角色自动换古装（文士 / 官员 / 老者 / 少年 / 武士五套正背面 + 点睛层），五官随场景情绪微调并轻眨眼，室内夜间 / 雨天整体压暗布景，角色身后加径向暗场衬底。
- **双视图**：舞台负责好看；导演视图（`D` 键或「导演」按钮）展示结构图、角色秘密、状态条与每次生成的耗时 / 模型 / 原始输出摘要，负责可信。
- **永远演得完**：模型坏 JSON 自动修复一次；失败 / 超时重试后降级到内置种子剧本；断网直接进入种子演示（`?demo=1`），零网络完整演完三幕并导出海报；刷新可从 localStorage 恢复上一场。
- **静态演示站**：Cloudflare Pages（及 GitHub Pages 备用）构建注入 `VITE_STATIC_DEMO=1`；没有 Node 服务时点「开演」不请求模型，按前提关键词直接切到最贴近的内置剧目并提示（课堂实例篇名 / 名句 → 对应课堂剧本 `seed-yueyang` / `seed-mulan` / `seed-shizuo`，其余 → 五部种子）；八部剧目、导演视图、两套皮肤与海报都可用。
- **两套皮肤**：纸剧场 `theatre`（默认，Ink & Ivory 编辑台视觉）与旧报纸 `newspaper`（报头外框、纸面舞台、翻页转场），以及 375px 移动端适配。
- **Ink & Ivory 视觉**：参考 Winc（<https://winc.si>）的暖纸 `#f7f6f1` / 墨黑 `#1a1a18` / 克制橙配色、斜线 hatch 页边纹理、居中大字号宋体标题、胶囊按钮与编辑器窗口 chrome（仅借鉴设计语言，未使用其 GPL 代码或资源）；首页是浅色编辑台落地页——hero 下方先呈现主展示「课堂剧场」三课例卡与五步流程，再是附带的「自由创作台」窗口（真实种子舞台循环三幕、台词逐字打出 1.06s 步进光标），入场分层上浮、滚动渐进显现、卡片 hover 轻抬；舞台 / 排练 / 结局保持深色剧场，舞台等宽 HUD 与等宽小标签统一成套；每幕开场幕布拉开、首页顶栏下滑收起 / 上滑回来、工作台窗口指针微视差、种子行箭头微移与舞台顶栏 / 提示区入场（D15）。
- **结局海报**：结局由状态判定原型、模型写收束；`html-to-image` 导出 1080×1440 PNG。

## 五部内置种子剧本 + 三部课堂实例剧本

预置剧目都是完整剧作（Zod `SeedFile` 严格校验），共用同一数值骨架：穷举 17 条合法路径，四结局可达 3 / 4 / 3 / 7。

| 文件 | id · 片名 · 类型 | 一句前提 | 人物（角色） | 三幕 | 四结局（原型） |
|---|---|---|---|---|---|
| `night-piano.json` | `seed-night-piano` ·《夜半琴声》· 校园心理 | 保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。 | 周野（镜像）、陈望（对手）、秦姨（见证者） | 夜半琴声 → 白天的表格 → 公示前夜 | 雨停之前（崩解）· 把话说出口（坦白）· 未寄出的信（未寄出的信）· 余温（余温） |
| `bus.json` | `seed-bus` ·《最后一班校车》· 校园悬疑 | 末班校车在雨里抛锚，车上多了一个不该出现的人。 | 苏禾（见证者）、林遥（镜像）、老许（引路人） | 末班车 → 雨里的名单 → 终点站 | 车门之外（崩解）· 到站之前（坦白）· 半张车票（未寄出的信）· 照常回家（余温） |
| `desk.json` | `seed-desk` ·《第七个工位》· 职场 | 入职第一天，我发现工位上坐着另一个「我」。 | 沈默（镜像）、唐洁（对手）、姜博（引路人） | 第七个工位 → 周报 → 转正表 | 凌晨三点（崩解）· 两个名字（坦白）· 草稿箱（未寄出的信）· 照常打卡（余温） |
| `zero.json` | `seed-zero` ·《零点协议》· 科幻 | 零点前七分钟，主控室收到一条最高权限指令——签发人，是我三年前亲手除名的搭档。 | 陆沉（镜像 · tall）、程砚（对手 · sharp）、韩震（引路人 · sturdy） | 零点前 → 离线签名 → 零点 | 静默重启（崩解）· 零点之后（坦白）· 离线日志（未寄出的信）· 照常值守（余温） |
| `overtime.json` | `seed-overtime` ·《加时赛》· 成长 | 总决赛决胜局开始前，官方通知我们：队里有人收了钱，要输掉这一局。 | 江野（镜像 · tall）、裴锐（对手 · sharp）、秦川（引路人 · sturdy） | 决胜局前 → 录音 → 登台 | 退赛声明（崩解）· 一起上场（坦白）· 未交的声明（未寄出的信）· 明年再来（余温） |
| `yueyang.json` | `seed-yueyang` ·《岳阳楼记》· 成长（课堂实例） | 《岳阳楼记》先天下之忧而忧，后天下之乐而乐——把洞庭湖之夜排成一出三幕幕布剧。 | 岳州知州（引路人）、老舟子（见证者）、寒士（镜像） | 洞庭夜雨 → 阴风浊浪 → 春和景明 | 雨夜下楼（崩解）· 先忧后乐（坦白）· 未寄的记文（未寄出的信）· 洞庭依旧（余温） |
| `mulan.json` | `seed-mulan` ·《木兰诗》· 成长（课堂实例） | 《木兰诗》可汗大点兵，木兰替父从军——把这首北朝民歌排成一出三幕幕布剧。 | 可汗（引路人）、老父（见证者）、同袍（镜像） | 停机叹息 → 关山度若飞 → 明堂辞官 | 关山孤骑（崩解）· 还我女儿装（坦白）· 未寄家书（未寄出的信）· 故乡月明（余温） |
| `shizuo.json` | `seed-shizuo` ·《论语·侍坐》· 成长（课堂实例） | 《论语·侍坐》孔子问志，四个弟子各言其志——把这段对话排成一出三幕幕布剧。 | 孔子（引路人）、子路（对手）、冉有（见证者） | 各言其志 → 鼓瑟希 → 暮春之志 | 瑟声中断（崩解）· 吾与点也（坦白）· 未说出口的志（未寄出的信）· 杏坛春风（余温） |

- 五部种子均为男性向剧本，**不带 `contentNote`**（不含内容提示）；《夜半琴声》保留校园心理题材的引导提示。三部课堂实例（《岳阳楼记》《木兰诗》《论语·侍坐》）对应课程思政点（家国情怀 / 责任担当 / 理想与表达），使用 `pavilion` / `lake` / `frontier` / `hall` 四个新增文史场景预设。
- 选择入口：`?demo=1&seed=zero` / `overtime` / `bus` / `desk` / `piano` / `yueyang` / `mulan` / `shizuo`（也接受完整种子 id）；首页「设置 → 演示模式」列五部经典种子，首页主展示的课堂剧场直接开演三部课堂实例；断网开演与降级时按 `brief.genre` 精确匹配或按前提关键词挑选（课堂篇名 / 名句 → 对应课堂剧本；科幻 / 零点 / 主控 → 零点协议；决赛 / 战队 / 电竞 / 加时赛 → 加时赛）。
- 种子用字全部包含在 `public/fonts/` 的三份 woff2 子集内（思源宋体 600 / 700、霞鹜文楷 400）。

## 快速开始

要求：Node ≥ 20（开发使用 24）、pnpm ≥ 9。

```bash
pnpm install
cp .env.example .env    # 填入你自己的模型网关配置；不要提交 .env
pnpm dev                # vite: http://localhost:5173 + API: http://localhost:8787（vite 代理 /api）
```

打开 <http://localhost:5173>，写下任意一句前提，点「开演」。不想配置模型也可以直接演示：

- <http://localhost:5173/?demo=1>（《夜半琴声》，零网络）
- <http://localhost:5173/?demo=1&seed=zero> / `?demo=1&seed=overtime`

### 环境变量（`.env`）

| 变量 | 必填 | 默认 | 说明 |
|---|---|---|---|
| `LLM_BASE_URL` | 否 | `https://api.deepseek.com/v1` | OpenAI 兼容网关的 base URL |
| `LLM_API_KEY` | 生产必填 | — | 仅存服务端；不进入前端 bundle，不写日志 |
| `LLM_MODEL` | 否 | `deepseek-chat` | 模型名（透传给网关） |
| `PORT` | 否 | `8787` | 服务端口 |
| `DEMO_MODE` | 否 | `0` | `1` 时 `/api/config` 告知前端处于演示模式（不请求模型） |
| `RATE_LIMIT_PER_10MIN` | 否 | `30` | 每 IP 每 10 分钟生成请求上限 |
| `HOST` | 否 | 全部网卡 | 监听地址；线上实例用 `127.0.0.1` |
| `TLS_CERT_PATH` / `TLS_KEY_PATH` | 否 | — | 两者同时配置时 Node 直接起 HTTPS（否则走 HTTP + 反代 / 隧道终止 TLS） |

浏览器里也可以在「设置」中临时填自己的模型 Key（只存本地 `localStorage`，经 `x-llm-key` 头透传，服务端不落盘）。服务端只记录 `{stage, ms, attempts, ok}`，不记录故事正文与 Key。

### 生产构建

```bash
pnpm build              # tsc --noEmit && vite build → dist/
pnpm start              # tsx server/index.ts：同源托管 dist/ + /api（默认 8787）
```

## 脚本

| 命令 | 作用 |
|---|---|
| `pnpm dev` | 并行启动 Vite 前端与 Hono API（热更新） |
| `pnpm dev:web` / `pnpm dev:server` | 单独启动任一端 |
| `pnpm build` | 类型检查 + 构建 `dist/` |
| `pnpm start` | 生产单进程（静态托管 + `/api`） |
| `pnpm typecheck` | `tsc --noEmit`（TS strict） |
| `pnpm test` | Vitest：33 个文件 / 396 项（单元 + 组件 SSR + 真实 HTTP/SSE E2E） |
| `pnpm check:bundle` | 首屏 JS gzip 预算 300 kB、导演视图独立懒加载、五部种子 + 三部课堂实例已打包 |
| `pnpm smoke [baseUrl] [--llm]` | 只读健康检查 7 项；加 `--llm` 再按顺序调用五个生成端点（消耗模型额度） |
| `pnpm verify` | `typecheck → test → build → check:bundle` |
| `pnpm m1` | M1 验收：一条命令用真实模型生成完整故事（需配置 `.env`，会消耗额度） |

## 架构

```mermaid
flowchart LR
  subgraph Browser["浏览器（React 18 + Zustand）"]
    UI["React UI<br/>home / rehearsal / stage / interlude / ending"]
    ST["Zustand Store<br/>story · runtime · ui · net"]
    SVG["Scene Renderer<br/>SceneSpec → 分层 SVG 纸剧场"]
    DIR["Director Overlay<br/>（懒加载 chunk）"]
    LS[("localStorage<br/>interlude.session.v1")]
  end
  subgraph Node["Node 进程（Hono，无状态）"]
    API["/api/story/*<br/>brief · cast · outline · act · ending"]
    VAL["zod 校验 + 一次修复<br/>（SSE：stage / delta / done / error）"]
    PR["Prompt Builder"]
  end
  LLM["LLM Provider<br/>OpenAI 兼容协议"]

  UI -->|"POST（SSE）"| API
  API --> PR --> LLM
  LLM --> VAL --> API
  API --> ST
  ST <--> LS
  ST --> SVG
  ST --> DIR
```

- 服务端不存故事、不存会话：每次 `act` / `ending` 请求都由客户端携带此前全部 `state` 与 `path`；刷新后从 localStorage 恢复并继续请求。
- 五阶段管线：`brief`（读本）→ `cast`（选角：3 个角色，含欲望 / 秘密 / 声线）→ `outline`（分幕：三幕目标 + 结局骨架）→ `act`（第一幕）；每次选择后 `act {index: 2|3}` → 最终 `ending`（服务端先按状态判定结局原型，模型只写收束，原型与写好的结局不一致时回退内置模板）。
- 数值规则：结局判定顺序 `崩解（pressure ≥ 75）→ 坦白（trust ≥ 65 且 truth ≥ 60）→ 未寄出的信（truth ≥ 65）→ 余温`；三幕共用同一数值骨架，绑定 `outline.endings` 顺序。

### 目录结构（节选）

```
mujian/
├─ .github/workflows/       # deploy-pages.yml：构建静态站并发布到 GitHub Pages（备用）
├─ docs/                    # 设计文档（见下方索引）与截图 docs/assets/screenshots/
├─ public/                  # 字体子集（OFL）、纸纹、全息结局卡图集、holo、CNAME（自定义域）
├─ shared/                  # 前后端共用：schema.ts（zod）、constants.ts
├─ server/                  # Hono：app.ts / index.ts、routes/story.ts、llm/{client,prompts,parse,validate,repair}.ts、lib/{env,rateLimit,logger}.ts
├─ src/
│  ├─ App.tsx               # 阶段路由：home / rehearsal / stage / interlude / ending
│  ├─ store/useStoryStore.ts
│  ├─ engine/               # state.ts（状态/门控）、endings.ts、validate.ts、graph.ts（simulatePaths）
│  ├─ net/                  # client.ts / sse.ts / pipeline.ts
│  ├─ lib/                  # seed.ts、params.ts、poster.ts、session.ts、settings.ts、trace.ts、copy.ts…
│  ├─ render/               # 分层 SVG 纸剧场：Scene.tsx、silhouettes.ts（正/背面 5 套）、layout.ts、palette.ts、presets/（14 地点）、props/（20 道具）、layers/
│  ├─ components/           # home / rehearsal / stage / ending / director / shared
│  ├─ data/seeds/           # 五部种子 + 三部课堂实例：night-piano / bus / desk / zero / overtime / yueyang / mulan / shizuo
│  └─ styles/               # tokens.css / global.css（theatre 与 newspaper 两套）
├─ scripts/                 # check-bundle.mjs、smoke.ts、m1.ts
├─ tests/                   # Vitest：单元 / 组件 / E2E（e2e-d9.test.ts 为真实 HTTP/SSE + 假 OpenAI）
├─ deploy/                  # Caddyfile、mujian.service、cloudflared.yml、start-online.ps1
├─ Dockerfile
└─ package.json
```

## 测试与质量

- `pnpm verify` 全绿：**33 个测试文件 / 396 项测试**；`pnpm build` 产出首屏 JS gzip **175.34 kB**（预算 300 kB；`manualChunks` 将 React + Zustand 拆为 `react-*.js`、`html-to-image` 拆为 `export-*.js`，应用改动不失效缓存），首屏 CSS gzip 28.30 kB，`DirectorOverlay-*.js` 为独立懒加载 chunk（gzip 4.78 kB），五部种子 + 三部课堂实例全部打包。
- 测试覆盖：状态 / 门控 / 结局判定、`simulatePaths` 穷举（17 条路径、四结局 3 / 4 / 3 / 7）、zod 校验与修复、SSE 解析、真实 HTTP/SSE 四条路径 E2E、慢网限速、幕间断网降级、刷新恢复、导演视图、两套皮肤、375px 移动端断点渲染、五部种子校验、角色正 / 背面剪影与 `data-facing`、剪影正 / 背面暗面与高光、场景节点数 < 300（实测 210–258）、海报导出逻辑、静态演示模式（`VITE_STATIC_DEMO=1` 直接切种子）等。
- 浏览器验收（D10，Edge headless + 本地假 LLM + 真实 Hono 托管 `dist/`）：从首页开演一路玩到《把话说出口》结局并真实点击「保存海报」导出 1080×1440 PNG；《零点协议》《加时赛》第一幕对白逐拍校验「说话人 1 个正面 + 配角 2 个背面 + 仅 1 个五官路径」；全程控制台 0 error / 0 exception。
- 安全与依赖：`pnpm audit --prod` 0 漏洞（`zod 4.6.7`、`@hono/node-server 2.1.13`）；所有响应带 `nosniff` / `no-referrer` / `X-Frame-Options: DENY` / `Permissions-Policy` / 同源 `Content-Security-Policy`（HTTPS 时 HSTS）；生产构建下首页、种子流程与「保存海报」实测控制台 0 error。
- Node 部署冒烟：`pnpm smoke http://127.0.0.1:8795` 7 项只读检查通过（`/api/health`、`/api/config` 不泄露、首页、静态资源、SPA 回退、API 404、五端点空体 400）；GitHub Pages 静态站不提供 `/api/*`，冒烟只针对 Node 服务。线上 `--llm` 完整生成未执行（节省模型额度；完整链路已在本地假模型与 E2E 中验证）。

## 10 分钟极速复现指南（国赛）

对应国赛「复现性声明与 README」要求：环境配置、依赖清单与环境变量模板都在这里。

| 步骤 | 命令 / 操作 | 说明 |
|---|---|---|
| 1 | 安装 Node ≥ 20（开发用 24）与 pnpm ≥ 9；`git clone https://github.com/Bronsan/mujian.git && cd mujian` | 仓库公开可访问；`pnpm-lock.yaml` 锁定依赖 |
| 2 | `pnpm install --frozen-lockfile` | 依赖清单见 `package.json`（React 18、Vite 6、Hono 4、zod、Zustand、Vitest 3 等） |
| 3 | `cp .env.example .env`，按需填 `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` | 不配置也能跑：`.env.example` 为占位符，`.env` 不入库 |
| 4 | **零 Key 一键演示**：`pnpm demo` → <http://127.0.0.1:4173/?demo=1>（`?demo=1&seed=yueyang` 直达《岳阳楼记》） | 构建静态演示（`VITE_STATIC_DEMO=1`）并在本机预览；可玩 8 部剧目、导出海报 |
| 5 | **完整生成版**：`pnpm dev` → <http://localhost:5173> | Vite 5173 + Hono 8787；需要 `.env` 中的模型 Key 才能实时生成 |
| 6 | `pnpm verify` | typecheck → 396 项测试 → build → check:bundle，约 40 秒 |
| 7 | `pnpm build && pnpm start` → `pnpm smoke http://127.0.0.1:8787` | 单进程同源托管 `dist/` + `/api`，7 项只读健康检查 |

> 在线静态演示 <https://mujian.lokumi.cloud> 已部署在 **Cloudflare Pages**（项目 `mujian`，`mujian-8z4.pages.dev`，自定义域 HTTPS 已启用；`pnpm deploy:cf` 构建并发布，`VITE_STATIC_DEMO=1`，无需环境变量）；本机完整版实例 `http://127.0.0.1:8795` 由 `deploy/start-online.ps1` 启动。

## 国赛提交材料（2026-12-27 15:00 截止）

- 提交表单填写与打包步骤：[docs/17-submission-guide.md](docs/17-submission-guide.md)
- 在线作品介绍页（表单「作品介绍文档」可直接填）：**<https://mujian.lokumi.cloud/intro.html>**（HTTPS 已启用；备用：<https://github.com/Bronsan/mujian/blob/main/docs/20-submission-intro.md>），源稿 `public/intro.html` / [docs/20-submission-intro.md](docs/20-submission-intro.md)。页面采用 LofiBot 架构设计页式编号目录 + 可交互架构图 / 分步旅程 / 核心算法页签 / 截图灯箱，完整对应比赛 7 项要求。
- 国赛技术文档（≤30 页）：[docs/19-national-tech-doc.md](docs/19-national-tech-doc.md)（PDF：`deliverables/mujian-national-tech-doc.pdf`，含安全 / 稳定 / 性能清单与证据索引 §11–§13）
- 演进证据对照表（R1，34 行 commit ↔ 模块 ↔ Prompt 链 ↔ 验收）：[docs/22-evidence-map.md](docs/22-evidence-map.md)
- 差距分析与整改清单（输入）：[docs/22-submission-gap-review.md](docs/22-submission-gap-review.md)
- 可打印课堂包（R6）：[public/classroom-pack.html](public/classroom-pack.html)（`/classroom-pack.html?lesson=yueyang|mulan|shizuo`）
- AI 协同演进记录 / Prompt 快照：[docs/18-ai-collaboration.md](docs/18-ai-collaboration.md)、原始会话导出目录说明 `docs/ai-prompts/README.md`（按 R2 放入截图 / 录屏导出）
- 演示视频 v2（按 2026-12-23 老师反馈重制：**本人真实配音，不用 AI 配音**；整体思路 → 核心算法 → 成品展示，保留 AI 协同 ≥2 分钟）：无配音对照版 `deliverables/mujian-demo-v2-animatic.mp4`（07:00 · 1920×1080 · AI 协同 02:38–04:53 共 2:15）；18 段本人配音录制脚本与合成方式见 [docs/27-demo-video-v2-script.md](docs/27-demo-video-v2-script.md)（把录音放到 `deliverables/video_voice/v01.wav…v18.wav` 后运行 `python deliverables/video_assets/make_video_v2.py final` 输出最终 `deliverables/mujian-demo-1080p.mp4`）；v1（AI/GSV 配音）已归档 `deliverables/archive/ai-voice-v1/`，不用于提交。脚本 [docs/10-demo-pitch.md](docs/10-demo-pitch.md) §7、提词卡 [docs/16-teleprompter.md](docs/16-teleprompter.md)
- 源码与文档打包：`deploy/package-submission.ps1` → `deliverables/mujian-submission-YYYYMMDD.zip`（不含 `.env` / `node_modules` / `holo_work` / `holo_cards`）

## 渲染：角色正面 / 背面与美术升级（D10 → D11）

- `src/render/silhouettes.ts` 为 5 套剪影（`tall / sharp / soft / small / sturdy`）各维护两套 140×300 造型（D11 重绘为修长比例、分层发束与服装结构：围巾长外套 / 尖肩西装与文件夹 / 发髻开衫长裙 / 兜帽卫衣 / 立领厚外套）：
  - **正面**：`SILHOUETTE_PATHS` + `SILHOUETTE_SHADOWS`（暗面）+ `SILHOUETTE_HIGHLIGHTS`（受光）+ `SILHOUETTE_DETAILS`（衣领、门襟、纽扣、口袋、裤线等）+ **`SILHOUETTE_FACES`**（眉、眼、鼻、嘴，5 套表情各不相同）。
  - **背面**：`SILHOUETTE_BACK_PATHS`（后脑发型 / 发髻 / 兜帽、同款衣身背面）+ `SILHOUETTE_BACK_SHADOWS` + `SILHOUETTE_BACK_HIGHLIGHTS` + `SILHOUETTE_BACK_DETAILS`（发旋、后领、育克、背缝、后开衩、后袋、袖折、鞋底），**不画五官**。
  - 主角背影 `PLAYER_PATH` + `PLAYER_SHADOW` / `PLAYER_HIGHLIGHT` / `PLAYER_DETAILS`；结局卡与海报的 `CastRow` 同步使用暗面 / 高光。
- `CharacterLayer` 按 `actor.speaker` 选择：说话人画正面（并输出 `data-facing="front"` 与唯一一条 `.scene__actor-face`），其余角色画背面（`data-facing="back"`）；叙述 / 内心时全部角色背对观众，主角背影 `PLAYER_PATH` 位于前景；角色带柔焦脚下投影与说话人轮廓光。
- 场景渲染层（D11）：天空加地平线光晕与三层云；`BackdropLayer` 加地面光池与大气雾；`LightLayer` 加环境光、双主光锥（screen 混合）与暗角；`scene.css` 加镜头光晕伪元素；14 个地点预设（含 D19 文史四景 `pavilion / lake / frontier / hall`）全部重绘（墙裙、砖缝、灯晕、玻璃反光、透视光斑），道具符号线条减细并加投影；5 套调色板改为低饱和 + 暖光源。

## 部署

- **在线静态演示（Cloudflare Pages，当前生产域）**：**<https://mujian.lokumi.cloud>**（HTTPS 已启用）← Cloudflare Pages 项目 `mujian`（`https://mujian-8z4.pages.dev`，生产分支 `main`）；Cloudflare DNS 的 `mujian` 记录为 `CNAME mujian-8z4.pages.dev`（Proxied / 橙色云）。本地部署：`pnpm deploy:cf`（以 `VITE_STATIC_DEMO=1` 构建并调用 Wrangler 上传 `dist/`，自动生成 `dist/404.html`；需先 `npx wrangler login` 或配置 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`）。仅托管前端：8 部离线剧目、导演视图、两套皮肤、海报保存可用，`/api/*` 实时生成不可用。
- **GitHub Pages（备用）**：[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) 仍在 `main` 推送后自动构建并发布到 GitHub Pages；如 Cloudflare 不可用，把 Cloudflare DNS 的 `mujian` CNAME 改回 `bronsan.github.io`（DNS only）即可切回。
- **完整版（Node 单进程 + 实时生成）**：`pnpm build && pnpm start`（默认 `http://127.0.0.1:8787`）；本机线上实例由 `deploy/start-online.ps1` 启动在 `127.0.0.1:8795`（日志 `%LOCALAPPDATA%\mujian\`），Cloudflare Tunnel 配置保留在 `deploy/cloudflared.yml`，把 `mujian.lokumi.cloud` 的 CNAME 指回 Tunnel 即可让域名恢复完整版。
- 任意 VPS / Docker：见 [`docs/14-deployment.md`](docs/14-deployment.md)（`Dockerfile`、`deploy/Caddyfile`、`deploy/mujian.service`、HTTPS 直连与反代两种方式、健康检查与冒烟脚本）。
- Node 部署自检：`pnpm smoke https://<host>`。

## 文档索引

| 文档 | 内容 |
|---|---|
| [docs/00-overview.md](docs/00-overview.md) | 定位、问题、方案、差异化、成功标准 |
| [docs/01-product-spec.md](docs/01-product-spec.md) | 用户旅程、页面、功能需求、验收标准 |
| [docs/02-architecture.md](docs/02-architecture.md) | 技术选型、目录结构、数据流、部署 |
| [docs/03-data-model.md](docs/03-data-model.md) | zod Schema、运行时状态、持久化 |
| [docs/04-narrative-engine.md](docs/04-narrative-engine.md) | 三幕结构、状态数值、门控、结局判定 |
| [docs/05-generation-prompts.md](docs/05-generation-prompts.md) | 五阶段管线与 prompt、修复与降级 |
| [docs/06-scene-renderer.md](docs/06-scene-renderer.md) | 纸剧场视觉、SceneSpec → SVG、角色正 / 背面、地点与道具库 |
| [docs/07-frontend-design.md](docs/07-frontend-design.md) | 组件树、状态机、打字机、双视图 |
| [docs/08-visual-system.md](docs/08-visual-system.md) | 设计原则、主题 tokens、字体、动效、海报 |
| [docs/09-api-contract.md](docs/09-api-contract.md) | 端点、SSE 协议、错误码、curl 示例 |
| [docs/10-demo-pitch.md](docs/10-demo-pitch.md) | 3 分钟逐秒脚本、兜底方案、评审问答、提交材料清单 |
| [docs/11-roadmap.md](docs/11-roadmap.md) | D1–D10 排期与每日进度 |
| [docs/12-testing.md](docs/12-testing.md) | 测试分层、E2E、发布清单 |
| [docs/13-seed-story.md](docs/13-seed-story.md) | 种子剧本（《夜半琴声》全文 + 其余四部摘要） |
| [docs/14-deployment.md](docs/14-deployment.md) | 单进程部署、HTTPS、健康检查、线上实例 |
| [docs/15-a4.md](docs/15-a4.md) | 一页 A4 说明（问题、方案、技术、差异化、指标） |
| [docs/16-teleprompter.md](docs/16-teleprompter.md) | 录屏提词卡（3 分钟精简版 + 国赛版 5–8 分钟，含 AI 协同复现） |
| [docs/17-submission-guide.md](docs/17-submission-guide.md) | 国赛提交清单、表单三字段填写、网盘打包与检查 |
| [docs/18-ai-collaboration.md](docs/18-ai-collaboration.md) | AI 协同演进记录：真实 Prompt 快照、修复链、Prompt 策略 |
| [docs/19-national-tech-doc.md](docs/19-national-tech-doc.md) | 国赛技术文档（≤30 页，可打印 PDF） |
| [docs/20-submission-intro.md](docs/20-submission-intro.md) | 作品介绍文档 Markdown 源稿（7 项） |
| [docs/21-classroom-teaching.md](docs/21-classroom-teaching.md) | 课堂情景化教学使用手册（语文 / 编剧课堂 · 课程思政） |

## 边界与说明

- 固定三幕、三状态、三个配角、四个结局原型；更长的剧情与自定义角色卡留待 v1.1。
- 画面全部为确定性 SVG，不调用生图 API；不引入来源不明的素材。
- 字体：思源宋体 Noto Serif SC（600 / 700）、霞鹜文楷 LXGW WenKai（400）与 JetBrains Mono（400 / 500，Latin 子集各约 21 KB）随项目打包（OFL 许可，许可文本见 `public/fonts/OFL-*.txt` 与 `docs/08-visual-system.md` §11）；其余小字回落系统字体。全息结局卡图集（`public/holo/`、`holo_cards/`）为项目自有。
- 心理题材种子《夜半琴声》在结局页展示学校心理中心引导提示；其余四部种子与生成剧目不带内容提示。
