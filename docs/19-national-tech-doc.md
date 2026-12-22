# 19 · 国赛技术文档（AI 创新应用挑战赛 · 个人）

> 作品：**幕间 Interlude** —— 一句话，生成一出能玩的戏。
> 赛道：2026 第九届传智杯全国大学生数智创新与 AI 应用大赛 · AI 创新应用挑战赛（Vibe Coding）· 个人 · 方向 10（智能游戏原型与交互式叙事工坊）。
> 仓库：<https://github.com/Bronsan/mujian> ｜ 在线（GitHub Pages 静态演示）：<https://mujian.lokumi.cloud> ｜ 作品介绍页：<https://mujian.lokumi.cloud/intro.html>
> 本文档对应「技术文档（PDF，不超过 30 页）」要求，可打印为 PDF：浏览器打开后用打印 → 另存为 PDF（A4）。

## 1. 项目概述与场景落地（痛点叙事）

**一句话**：**幕间 Interlude 是面向中小学语文与编剧课堂的情景化教学互动教具**——把一句古诗文、一段课文、一个课堂主题，或一条学生自己的日记笔记，现场生成一出可玩、可选、可讨论的三幕幕布剧；每做一个选择，下一幕按此前全部选择与「信任 / 压力 / 真相」状态现场生成，落幕带走一张 1080×1440 的结局海报。

> **赛道题面适配**：赛道 10「智能游戏原型与交互式叙事工坊」与赛道 8 的说明文字存在交叉。本作品既能按方向 10 生成三幕互动短剧与游戏原型，也能把**本人一段日记 / 一条笔记**现场改编为以自己为主角的三幕短剧；本文档与演示视频都会展示这一「个人日常素材 → 可玩短剧」的路径，以同时覆盖两种题面解读。

### 1.1 真实痛点（为什么不是「玩具项目」）

- **语文课堂的古诗文 / 课文教学抽象**：学生背下了译文和主旨，却难以进入人物所处的时代与处境；情景化教学常停留在 PPT 与朗读，缺少可参与、可选择的「处境」。
- **情景化备课与编剧课堂成本高**：把《岳阳楼记》《木兰诗》《论语·侍坐》这类文本改成可演的课本剧，需要写剧本、分角色、做情境道具；编剧课堂也常缺少低成本、可即兴试演的剧情素材。
- **课程思政容易「贴标签」**：价值观如果只出现在总结段落，学生没有做出判断、承担后果的体验；需要把「先忧后乐」「责任担当」变成选择与结局的因果。
- **现有 AI 写作工具只产出文章**：不可演、不可互动、没有状态后果，也没有可带走、可分享的课堂成果。

### 1.2 场景落地论证（按场景类别 / 具体对象 / 技术动作 / 实际收益）

| 维度 | 内容 |
|---|---|
| **场景类别** | **中小学语文课堂（古诗文 / 课文 / 口语交际 / 写作课）与校园编剧课堂的情景化教学，结合课程思政融合课**（另一个轻量场景：学生把个人日记 / 笔记改编为以自己为主角的三幕短剧） |
| **具体对象** | 中小学语文教师、语文教研员、师范生、校园剧社 / 戏剧社指导教师、编剧课教师；课堂主体为小学高年级至高中学生 |
| **技术动作** | ① 教师在首页主展示区「课堂剧场」点击课例（或输入一句古诗文 / 一段课文 / 一个主题）→ ② 模型化身「读本 / 选角 / 分幕 / 写戏」小剧组，按固定 zod 契约生成三幕剧本 → ③ 学生在纸剧场舞台上点击推进、按数字键 1–3 做选择；门控选项只在状态达标后出现，HUD 以 `+N / -N` 浮字与数字滚动反馈「信任 / 压力 / 真相」变化 → ④ 教师按 `D` 打开导演视图，讲解三幕结构、角色秘密、状态门控与每次生成的阶段 / 耗时 / 原始输出摘要 → ⑤ 学生点「保存海报」导出 1080×1440 PNG、点「复制分享文案」发到班级群 → ⑥ 无网络或模型异常时自动降级到五部内置种子，课堂不中断 |
| **实际收益（落地价值）** | ① **5–10 分钟**把抽象课文变成可演的三幕幕布剧，显著降低情景化备课与编剧课堂素材成本；② 学生从「背主旨」变为在具体处境里做选择、看后果，课程思政由口号变成可体验的价值判断；③ 导演视图把「结构、角色秘密、状态因果、AI 生成轨迹」变成可讲解的课堂板书，可用于复盘与批判性思维训练；④ 结局海报与分享文案是可展示、可传播、可继续改写的课堂成果；⑤ 静态演示版 / 断网种子模式 / 本机完整版三种形态适配机房、教室大屏与教师备课环境 |

### 1.3 写透一个主场景：一节 40 分钟的《岳阳楼记》情景化语文课

| 时间 | 环节 | 课堂发生什么 | 幕间对应 |
|---|---|---|---|
| 0–3 min | 导入 | 齐读「先天下之忧而忧，后天下之乐而乐」，问：范仲淹为什么「不在岳阳楼却写岳阳楼」？ | 首页首屏主展示「课堂剧场」直接开演《岳阳楼记》课堂剧本（或点「用这句实时生成」填入前提） |
| 3–8 min | 生成排练单 | 教师点「开演」，全班看读本、三个角色（范仲淹 / 滕子京 / 老舟子）的欲望与声线、三幕目标依次出现 | 排练单四阶段；幕间「布景中 / 对词中 / 走位中」AI 阶段提示 |
| 8–15 min | 第一幕 · 洞庭夜雨 | 学生分角色读台词，投票选第一个回应 | 纸剧场实时 SVG 布景、说话人正面 / 配角背面、打字机台词 |
| 15–22 min | 第二幕 · 门控抉择 | 一名学生上台按键选择，全班观察信任 / 压力 / 真相的 `+N / -N` 变化；带火漆印「解锁」的选项出现时讨论「为什么现在才解锁」 | 状态驱动、门控选项、HUD 浮字与数字滚动 |
| 22–30 min | 第三幕 · 结局 | 推进到结局，对照状态折线与结局原型（坦白 / 余温 / 未寄出的信 / 崩解）讨论「还有哪条路」 | 结局原型判定、状态折线描线生长、原型印章 |
| 30–36 min | 导演视图复盘 | 按 `D` 打开导演视图，教师指结构图与角色秘密讲「选择如何改写下一幕」 | 导演视图：结构图、角色秘密、状态条、生成轨迹 |
| 36–40 min | 带走成果 | 导出结局海报、复制分享文案；布置改写作业：换一个选择 / 换一句原文再演一次 | 1080×1440 海报、「复制分享文案」、结局收藏 |

> 完整课堂流程、三个课例（《岳阳楼记》《木兰诗》《论语·侍坐》）、个人日记改编、课程思政落点对照与课堂评价量规见 [docs/21-classroom-teaching.md](21-classroom-teaching.md)。首页把课堂剧场放在 hero 之后的第一块主展示：五步流程 + **真实 SVG 舞台成片预览**（三部课堂剧本 × 三幕可切换）+ 四结局一览，点「直接开演」即可离线演完（`?demo=1&seed=yueyang|mulan|shizuo`），点「用这句实时生成」即填入前提。自由创作台与五部内置种子作为附带能力列在下方。

### 1.4 我们的技术答案

把 LLM 当成一个小剧组，而不是一台文章生成器：模型只负责写「读本 / 选角 / 分幕 / 三幕剧本 / 结局」五个结构化阶段（JSON，zod 严格校验），状态机、门控、结局原型、舞台渲染、海报导出全部由确定性代码完成；模型输出坏 JSON 自动修复一次，仍失败 / 超时 / 断网则降级到五部内置种子——课堂与演示永远演得完。模型只输出 `SceneSpec`，前端七层 SVG 纸剧场实时布景，**全程不发起一次生图请求**。

## 2. 使用方式

1. 打开在线静态演示 <https://mujian.lokumi.cloud>（首页课堂剧场可直接开演《岳阳楼记》《木兰诗》《论语·侍坐》三部课堂剧本；另有五部种子、导演视图、两套皮肤、海报可直接玩；无需配置）或本地完整版（见 §7）。
2. 首页 hero 之后即为主展示「课堂剧场」：舞台实时预览三部课堂剧本，切换课例与三幕；点「直接开演《岳阳楼记》→」（或 `?demo=1&seed=yueyang|mulan|shizuo`）离线演完三幕，或点「用这句实时生成」填入前提进入工作台；也可以在下方附带的自由创作台输入一句前提（≤120 字，如一句古诗文 / 一段课文 / 一个课堂主题，或一条个人日记笔记）或点示例句，选择基调（克制 / 温暖 / 悬疑）后点「开演」。
3. 排练单依次显示读本 → 选角 → 分幕 → 第一幕；进入舞台后点击画面 / 空格推进对白，或按数字键 1–3 选择回应。
4. 每幕结尾做选择，右上角 HUD 显示「信任 / 压力 / 真相」变化；满足条件时出现带火漆印「解锁」的门控选项。
5. 结局页展示结局卡、全息奖励卡（种子剧目）、状态轨迹、结局正文；点「保存海报」导出 PNG、点「复制分享文案」一键分享；点「导演 D」可打开导演视图查看结构、角色秘密与本次生成轨迹。

## 3. 意图控制、Prompt 与上下文策略

- **固定输出契约**：前后端共用 `shared/schema.ts`（zod）。五个阶段各有严格 schema（如 `BriefSchema`、`CastSchema`、`OutlineSchema`、`ActSchema`、`EndingSchema`），模型只能填字段、不能决定流程。
- **上下文组织**：每个阶段只给模型必要上下文——前提 + 基调 → 读本；读本 → 选角；读本 + 选角 → 分幕；读本 + 角色 + 状态 + 此前路径 → 当前幕；落幕后由**服务端规则**先判定结局原型，再让模型只写收束。
- **状态外置**：`trust / pressure / truth`（0–100，初始 50）的加减、门控解锁（第二幕信任 ≥ 62、第三幕真相 ≥ 68）与结局判定（崩解 pressure ≥ 75 → 坦白 trust ≥ 65 且 truth ≥ 60 → 未寄出的信 truth ≥ 65 → 余温）全部在 `src/engine/` 中计算，不交给模型。
- **一次修复 + 永远兜底**：模型输出经 SSE 流式返回并累积；校验失败时把错误反馈给模型修复一次；仍失败 / 超时 / 断网则重试后降级到内置种子或内置结局模板；断网直接进种子演示（`?demo=1`）。
- **可观测**：每次生成的阶段、耗时、重试次数、模型、prompt 版本、原始输出摘要记入 `trace`，在导演视图实时可见。
- **安全与伦理边界**：prompt 中约定不诊断、不写可操作的自伤方法、不浪漫化伤害；校园心理题材固定展示学校心理中心引导提示；其余四部种子不带内容提示。

## 4. 关键技术与架构

| 层次 | 技术选型 | 说明 |
|---|---|---|
| 前端 | React 18 + TypeScript（strict）+ Zustand + Vite 6 | 无 Tailwind / Framer Motion，样式为手写 CSS tokens；导演视图 `React.lazy` 独立分包；首页实时舞台预览 `HomePreview`（真实 `Scene` + 打字机循环） |
| 服务端 | Node ≥ 20 + Hono 4 + `@hono/node-server` | 单进程无状态：同时托管 `dist/` 与 `/api/story/*`；每次请求携带全部状态与路径 |
| 生成管线 | OpenAI 兼容协议 + SSE | 五阶段流式端点；zod 校验 + 一次修复；限流与并发信号量 |
| 舞台渲染 | 确定性分层 SVG（1600×900） | 天空 / 地点 / 道具 / 灯光 / 角色 / 特效 / 外框七层；14 个地点预设（含岳阳楼 / 洞庭湖 / 边关 / 古厅堂四个课堂文史场景）、13 个道具符号、5 套调色 × 5 个时间 × 5 种氛围 |
| 角色美术 | 5 套纸雕剪影 × 正 / 背面两版 | 主剪影 + 暗面 + 高光 + 线稿 + 五官（仅正面说话人）；`data-facing` 可测；所有路径为预生成常量 |
| 结局海报 | `html-to-image` | 1080×1440 设计稿在 540×720 离屏宿主中排版，2x 导出；日期、字体预加载、失焦兜底均处理 |
| 持久化 | localStorage | `interlude.session.v1` / `interlude.settings.v1`；500ms 防抖写盘；损坏存档自动丢弃并提示 |
| 质量保障 | Vitest 3 + tsx + 冒烟脚本 | 33 个测试文件 / 394 项：单元、组件 SSR、真实 HTTP/SSE E2E（假 OpenAI）、静态演示模式、课堂剧本路径回归、渲染回归 |

**部署形态**

- **GitHub Pages 静态演示**：`.github/workflows/deploy-pages.yml` 在 `main` 推送时以 `VITE_STATIC_DEMO=1` 构建，发布到 Pages 与自定义域 `mujian.lokumi.cloud`（`public/CNAME`）；静态模式不请求 `/api/*`，直接按前提关键词切到最贴近的内置种子。
- **完整版 Node 单进程**：`pnpm build && pnpm start`，同源托管静态资源、`/api/story/*`、SPA 回退与安全响应头（`nosniff` / `no-referrer` / `X-Frame-Options: DENY` / `Permissions-Policy` / 同源 `Content-Security-Policy` / HSTS）；`zod 4.6.7`、`@hono/node-server 2.1.13`，`pnpm audit --prod` 0 漏洞；提供 `Dockerfile`、`deploy/Caddyfile`、`deploy/mujian.service`、`deploy/cloudflared.yml` 与 `pnpm smoke` 健康检查。

## 5. 可复现性论证（10 分钟极速复现）

| 步骤 | 命令 / 操作 | 预期 |
|---|---|---|
| 1. 环境 | Node ≥ 20、pnpm ≥ 9；`git clone https://github.com/Bronsan/mujian && cd mujian` | 仓库公开可访问 |
| 2. 依赖 | `pnpm install --frozen-lockfile` | 锁文件安装通过 |
| 3. 配置 | `cp .env.example .env`，按需填 `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`（不提交 `.env`） | `.env` 已在 `.gitignore` |
| 4. 离线可玩 | `pnpm demo`（一键构建静态演示并打开）或 `pnpm dev` → <http://localhost:5173/?demo=1&seed=zero> | 零 Key / 零网络：可玩 8 部预置剧目并导出海报 |
| 5. 自动化验收 | `pnpm verify` | typecheck → 394 项测试 → build → bundle 预算全部通过 |
| 6. 线上完整版 | `pnpm build && pnpm start`（或 `deploy/start-online.ps1`）→ `pnpm smoke http://127.0.0.1:8787` | 7 项只读健康检查通过 |

**为什么是「确定性」的**：种子剧本为预写 JSON（Zod 严格校验）；画面由 `SceneSpec` 纯函数映射为 SVG，无随机生图；布局用确定性 PRNG（`mulberry32`）按种子打散；测试用假 OpenAI 服务复现全部五阶段与失败路径；`docs/11-roadmap.md`、`docs/12` 记录每日验收与实测数据。

## 6. AI 测试技术落地

- **本地假 LLM + 真实 HTTP/SSE E2E**：`tests/helpers/e2e-harness.ts` 启动假 OpenAI 服务与真实 Hono 应用，不 mock 网络层；四条典型路径（坦白 / 余温 / 崩解 / 未寄出的信）各自验证 7 次上游调用、终值、`validateStory` 通过。
- **异常路径测试**：坏 JSON 修复一次、持续 500 降级种子、慢网分片心跳、幕间断网、刷新恢复、请求中断、限流 429、端点空体 400 等。
- **渲染回归**：五部种子 + 三部课堂实例逐幕渲染（对白 1 正面 2 背面 1 五官 / 叙述 3 背面 0 五官）、14 个地点预设与地点 × 3 道具组合、5 套 palette × 5 个 time 极端组合、SVG 节点数 < 300（实测 210–258）、无 `NaN|undefined|Infinity`。
- **视觉回归截图**：`docs/assets/screenshots/` 八张截图由 `html-to-image` 捕获（见 README）。
- **冒烟与体积门禁**：`pnpm smoke` 7 项只读健康检查；`pnpm check:bundle` 校验首屏 JS gzip ≤ 300 kB（实测 173.94 kB）、首屏 CSS gzip 27.27 kB、导演视图独立懒加载（3.72 kB）、五部种子 + 三部课堂实例已打包。
- **AI 辅助测试**：测试用例、夹具与假服务由 AI 在明确验收标准下生成，作者用 `pnpm verify` 与人工浏览器走查复核；发现的问题（如 `useSeedFallback` 缺提示、海报日期、门控印章遮字）均反向补成修复与断言。

## 7. 用户体验与产品精细度

- **Ink & Ivory 编辑台视觉**：参考 Winc 的暖纸 `#f7f6f1` / 墨黑 `#1a1a18` / 克制橙配色、页边斜线 hatch、居中大字号宋体标题与胶囊按钮；首页是浅色编辑台落地页——hero 之后先呈现主展示「课堂剧场」：真实 `Scene` 舞台成片预览（三部课堂剧本 × 三幕可切换）+ 课例选择 + 四结局 + 「直接开演 / 用这句实时生成」，自由创作台作为附带能力排在下方：「剧目工作台」窗口内左侧工作台栏、中间真实种子舞台循环三幕并逐字打字（1.06s 步进光标）、右侧浅色表单；入场分层上浮、滚动 reveal、卡片 hover 轻抬；舞台统一等宽 HUD、圆角画框与纸张质感选项；只借鉴设计语言，不使用其 GPL 代码或资源。
- **纸剧场美术升级与 D20 服饰表情**：5 套角色剪影改写为修长比例与时装插画式造型（正 / 背面、分层发束、服装结构、暗面与高光、地面柔焦投影）；文史地点自动换 5 套古装（文士 / 官员 / 老者 / 少年 / 武士，正背面 + 点睛层），五官随场景情绪微调并 4.6s 轻眨眼，室内夜间 / 雨天压暗布景，角色身后加径向暗场衬底，叙述时配角避开主角头顶净空（D20）；场景渲染加入天空光晕、三层云、地平线大气雾、地面光池、双主光锥、暗角与环境光；14 个地点预设（新增岳阳楼 `pavilion` / 洞庭湖 `lake` / 边关 `frontier` / 古厅堂 `hall` 四个课堂文史场景）补充墙裙、透视砖缝、灯晕、玻璃反光与窗光光束；13 个道具符号线条减细并投影。
- **AI 响应状态提示**：幕间（第二、三幕现场生成）除流式轨迹外，新增拟剧场化分阶段提示「布景中 → 对词中 → 走位中」，让等待期可见、有节奏；排练单显示读本 / 选角 / 分幕 / 第一幕四阶段进度。
- **交互细节**：打字机与跳过、键盘 1–3 选择（选项带数字角标 + `aria-keyshortcuts` + 按键提示）、空格 / 回车推进、节拍进度条、门控选项火漆印盖章回弹、HUD 数字滚动 + `+N/-N` 浮字方向反馈、导演视图 `D` 快捷键、移动端 375px 适配、两套主题（纸剧场 / 旧报纸）；舞台画幅按视口高度自适应，三个选项在 1280×720 / 1366×768 等常见分辨率下无需下拉即可全部显示；界面文字不可选中（输入框除外）。
- **课堂指向（首页主次 · 可玩可看）**：首页 hero 之后第一块主展示即「课堂剧场」——三部可离线完整演出的课堂剧本（《岳阳楼记》《木兰诗》《论语·侍坐》，每部三幕、四结局、17 条合法路径，标注课程思政点）+ 真实 `Scene` 舞台成片预览 + 五步课堂流程；可切换课例与幕次，点「直接开演」即离线演完，点「用这句实时生成」填入前提。自由创作台（输入框 / 示例 / 基调 / 六幕实时预览）、幕后能力、数字带与五部内置种子作为附带能力列在下方；「换一批灵感」增加课堂示例批次；输入日记 / 笔记同样可生成以自己为主角的三幕短剧。
- **分享闭环**：结局页「保存海报」导出 1080×1440 PNG、「复制分享文案」一键复制含片名 / 结局 / 引语 / 在线地址的分享文案（Clipboard API + execCommand 回退）。
- **内容与留存**：首页「换一批灵感」两组示例轮换、真实舞台预览在《夜半琴声》《零点协议》六幕间循环；抵达结局自动记入本机「结局收藏」（首页显示已收藏结局数与已解锁剧目数）。
- **动效编排**：反馈分层 100–150ms / 100–300ms / 500–800ms，统一 `cubic-bezier(0.33,1,0.68,1)`；首页标题遮罩上推、工作台窗口上浮与滚动 reveal、顶栏下滑收起 / 上滑回来、窗口 ±0.8° 指针微视差；每幕开场红丝绒幕布左右拉开；结局页奖励卡 / 结局卡 / 正文 / 页脚错峰入场、状态折线描线生长 + 数据点逐颗弹出、原型印章弹入；排练卡与幕间轨迹错峰、导演视图区块 / 轨迹错峰入场与状态条生长；`prefers-reduced-motion` 全部降级为等价静态状态。
- **无障碍与韧性**：语义化标签、`aria-live` 字幕、减少动效偏好、错误边界与错误单、断网 / 降级提示、海报导出失败可重试。

## 8. 创新性与差异化

- **生成式 UI 而不是生成式图片**：模型只输出 `SceneSpec`，画面 100% 确定性 SVG，风格统一、零生图等待、节点可测；同时实现 14 个地点 × 5 套调色 × 5 个时间 × 5 种氛围的组合空间。
- **可玩的状态机**：门控与结局均由状态规则判定；模型写内容，规则管结构，避免「AI 说了算」导致的不可玩。
- **双视图可信**：舞台负责好看，导演视图展示结构图、角色秘密、状态条与每次生成轨迹，让「AI 是怎么写出来的」可见。
- **完整产品闭环**：一句话 → 排练 → 三幕互动 → 结局 → 1080×1440 海报 + 分享文案；断网 / 静态站 / 完整 Node 三种形态都可用。
- **课堂情景化教学指向**：把古诗文 / 课文变成三幕可演幕布剧，以状态门控与结局让课程思政「可体验、可讨论、可带走」，配套 [docs/21-classroom-teaching.md](21-classroom-teaching.md) 教师使用手册与评价量规。

## 9. 原创性与合规

- 作品为个人原创；全部业务代码、五部种子剧本 + 三部课堂实例剧本（《岳阳楼记》《木兰诗》《论语·侍坐》）、SVG 场景 / 剪影 / 道具与文档均由作者在本项目内创作。
- 开源依赖：React、Zustand、zod、Hono、Vite、Vitest、html-to-image、openai 等，遵循各自许可证；字体 Noto Serif SC（思源宋体）、LXGW WenKai（霞鹜文楷）、JetBrains Mono 以 OFL 许可随项目打包（`public/fonts/OFL-*.txt`）。
- 全息结局卡图集（`public/holo/`）为项目自有素材；`holo_work/`、`holo_cards/` 含用户素材，未入库。
- 视觉风格参考 Winc 官网的排版与配色思路，未使用其代码或资源（Winc 为 GPL-3.0，本项目未包含其任何代码 / 资产）。
- 仓库不含 `.env`、真实 API Key 或个人信息；`.env.example` 仅占位符。
- 未曾在其他公开平台发表或获奖（截至提交时）。

## 10. 已知边界与后续计划

- 固定三幕、三状态、三个配角、四个结局原型；更长剧情、自定义角色卡与多人协作留待 v1.1。
- GitHub Pages 自定义域 HTTPS 证书由 GitHub 签发，等待期间可用 HTTP 访问静态演示；完整生成版按 §7 本地部署。
- 模型生成质量仍受所选网关模型能力影响；已通过一次修复、重试与种子降级保证「永远演得完」。

## 11. 安全与稳定性清单（可核验）

| 检查项 | 实现与位置 | 验证方式 / 证据 |
|---|---|---|
| 密钥不入库 | `.env` 在 `.gitignore`；`.env.example` 仅占位符（`LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`）；`deploy/package-submission.ps1` 的 include 白名单不含 `.env`、`holo_*`、`deliverables` | `git ls-files | rg "^\.env$"` 无输出；`unzip -l deliverables/mujian-submission-*.zip | rg "\.env$"` 无输出 |
| 服务端 Key 不泄露 | Key 只来自服务端环境变量；`GET /api/config` 只返回 `model` / `demoMode` / `hasServerKey` / `promptVersion`，不返回 Key | `tests/server-routes.test.ts` 配置契约用例；`pnpm smoke`「`/api/config` 不泄露密钥」 |
| 客户端自填 Key 只存本机 | 设置浮层填入的 Key 只写 `localStorage`（`interlude.llm-key.v1`），随请求经 `x-llm-key` 头透传；服务端不落盘、不记日志 | `src/lib/storage.ts` / `src/net/client.ts`；`tests/store-flow.test.ts`「未保存 Key 时不带 x-llm-key 头…」 |
| 日志脱敏 | 服务端只记 `{stage, ms, attempts, ok}` / 错误码；不记录故事正文、Prompt 与 Key（`server/lib/logger.ts`、`server/routes/story.ts`） | `server/routes/story.ts` 日志行；`pnpm smoke` 无 Key 输出 |
| 入参校验 | 前后端共用 zod schema（`shared/schema.ts`）；五个端点对请求体做 zod 校验，并对 cast 唯一性、outline 结局规则、ending 原型与状态判定做交叉校验 | `tests/server-routes.test.ts` / `tests/server-stages-routes.test.ts`；`pnpm smoke` 五端点空体 400 |
| 请求体上限 | 超过 64 KB 返回 413 `BAD_REQUEST`（`server/routes/story.ts` `MAX_BODY_BYTES = 64 * 1024`） | `tests/server-routes.test.ts` limits 用例；`tests/server-stages.test.ts` |
| 限流与并发 | 每 IP 10 分钟 30 次（429 + `Retry-After` + `X-RateLimit-Remaining`）；在途 LLM 并发信号量 2（FIFO 可取消） | `tests/server-routes.test.ts`「按 IP 限流…」；`tests/server-lib.test.ts` rateLimit / semaphore 用例 |
| 超时与取消 | 上游超时：brief/cast 30s、outline 35s、act/ending 45s；客户端断开透传 `AbortSignal`；SSE 心跳 15s | `tests/server-routes.test.ts`「上游超时与内部异常映射为 SSE error…」；`tests/e2e-d9.test.ts` 慢网心跳 / 断网降级 |
| 永远有界 | 校验失败给模型修复一次；重试一次；仍失败 / 超时 / 断网降级到内置剧目或内置结局模板 | `tests/store-flow.test.ts`（幕间失败、429 重试、结局超时回退）；`tests/e2e-d9.test.ts`（第二幕断网切种子） |
| 安全响应头 | `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`X-Frame-Options: DENY`、`Permissions-Policy: camera=(), microphone=(), geolocation=()`、同源 CSP（`default-src 'self'` 等）、HTTPS 时 HSTS | `tests/server-routes.test.ts`「未知 /api 路由返回 404 JSON 与安全响应头」；`pnpm smoke` 安全响应头项；`server/app.ts` |
| 错误信息脱敏 | 未预期异常只返回 `INTERNAL` +「服务端内部错误」；上游错误只映射 `StageError` 的 code / message / fallback；不返回堆栈 | `tests/server-routes.test.ts`「上游超时与内部异常映射为 SSE error…」；`tests/errors.test.tsx` |
| 依赖与漏洞 | `zod 4.6.7`、`@hono/node-server 2.1.13`；`pnpm audit --prod` 0 漏洞 | CI / 本地 `pnpm audit --prod` |
| 测试凭据隔离 | `tests/fixtures/tls/*.pem` 为本地测试自签证书，仅用于 `server-tls` 单测，不是生产凭据 | `tests/server-tls.test.ts` |
| 内容安全边界 | 系统 Prompt 约定不诊断、不写可操作自伤方法、不浪漫化伤害；校园心理种子展示资源提示；界面注明「生成内容为虚构故事」 | `server/llm/prompts.ts`；`tests/render-scene.test.tsx` / `tests/views.test.tsx` 资源提示断言 |

## 12. 无性能死循环与预算

| 指标 | 实测 / 预算 | 证据 |
|---|---|---|
| 自动化验收 | 33 个测试文件 / **394 项测试**全部通过；`pnpm test` 实测 30.4 s；`pnpm verify` 约 40 s（< 1 分钟） | `pnpm verify`；`docs/12` 11.17 |
| 构建耗时 | `vite build` 实测 1.24 s（244 modules，最近一次 `pnpm verify`） | 最近一次 `pnpm verify` 输出 |
| 首屏 JS | raw 558.79 kB / **gzip 173.94 kB**（预算 300 kB）；`manualChunks` 拆为 `index` + `react` + `export` 三块，应用改动不失效基础库缓存 | `pnpm check:bundle` |
| 首屏 CSS | raw 166.37 kB / gzip 27.27 kB（仅报告） | `pnpm check:bundle` |
| 导演视图 | `DirectorOverlay` 独立懒加载：raw 12.87 kB / gzip 3.72 kB，不进首屏 | `pnpm check:bundle` |
| index.html | 0.93 kB | `pnpm check:bundle` |
| 单场景 SVG | 节点数 210–258（五部种子 15 幕实测）；14 个地点预设、D20 古装/表情回归均断言 < 300 | `tests/render-scene.test.tsx`「…节点数 < 300」「14 个地点…」 |
| 渲染确定性 | `SceneSpec → 分层 SVG` 纯函数映射；布局用确定性 PRNG（`mulberry32`）与槽位碰撞回退；无随机生图、无网络等待 | `src/render/layout.ts`；`tests/render-layout.test.ts`（含 5 道具密集场景不重叠与全地点穷举） |
| 有界等待 | 上游超时 30/35/45 s；信号量 2；SSE 心跳 15 s；模型修复 1 次 + 重试 1 次；超时后自动降级，不会无限挂起 | `tests/store-flow.test.ts`（结局挂起 5s 回退 / 429 等待 / 隐式重试）；`tests/server-routes.test.ts` |
| 循环与边界 | 种子路径穷举（8 部 × 17 条合法路径）与引擎单测覆盖边界；`position` 槽位洗牌最多尝试固定次数后回退 | `tests/seed-paths.test.ts`；`tests/engine-graph.test.ts`；`tests/render-layout.test.ts` |
| 冒烟健康 | `pnpm smoke` 7 项只读检查（health / config / 首页 / 静态资源 / SPA fallback / API 404 / 五端点空体 400） | `pnpm smoke http://127.0.0.1:8795` |

## 13. 可复现性与提交证据索引（R1 / R2 / R5 / R7）

| 要求 | 对应产出 | 位置 |
|---|---|---|
| R1 细粒度演进证据 | 32 行「Commit ↔ 功能模块 ↔ D 编号 ↔ Prompt 链 ↔ 验收断言 ↔ 演示入口」对照表，如实标注首个提交为基线快照 | [22-evidence-map.md](22-evidence-map.md) |
| R2 AI 对话 / Prompt 快照 | `docs/18-ai-collaboration.md` P1–P7 记录（含 D17–D20 追加）；原始会话导出目录 `docs/ai-prompts/`（作者从 AI 工具导出截图 / 录屏后放入，索引见 `docs/ai-prompts/README.md`） | [18-ai-collaboration.md](18-ai-collaboration.md)、`docs/ai-prompts/` |
| R5 评委 10 分钟复现 | `pnpm demo` 零 Key 一键构建静态演示；README 顶部「评委快速通道」三步命令；`pnpm verify` 一键验收 | `README.md`、`scripts/demo.mjs` |
| R6 课堂实用证据 | 可打印课堂包 `public/classroom-pack.html`（三课例教案 / 思政落点 / 评价量规 / 学习单；浏览器打印为 PDF）；课堂手册 `docs/21-classroom-teaching.md` | `public/classroom-pack.html`、[21-classroom-teaching.md](21-classroom-teaching.md) |
| R7 技术文档 | 本文件（安全、稳定、性能、证据索引），导出 PDF ≤30 页 | `deliverables/mujian-national-tech-doc.pdf` |
| 输入清单 | 差距分析与整改清单（2026-12-22） | [22-submission-gap-review.md](22-submission-gap-review.md) |

> 复现路径（评委快速通道）：`git clone https://github.com/Bronsan/mujian && cd mujian && pnpm install --frozen-lockfile && pnpm demo`（零 Key、零网络可玩 8 部剧目）；完整生成版：`cp .env.example .env` 填入自己的 Key → `pnpm dev`。验收：`pnpm verify`（typecheck → 394 项测试 → build → check:bundle）。
