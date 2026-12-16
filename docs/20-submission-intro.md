# 20 · 作品介绍文档（在线页 Markdown 源稿）

> 在线页：<https://mujian.lokumi.cloud/intro.html>（源码 `public/intro.html`，随 GitHub Pages 自动部署）。
> 以下内容对应提交表单「作品介绍文档」要求的 7 个方面，可直接粘贴到腾讯文档 / 飞书文档等在线文档平台生成链接。

## （1）项目详情及使用方式

**幕间 Interlude** —— 一句话，生成一出能玩的戏。

输入一句设定（≤120 字，如「保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。」），模型化身「读本 → 选角 → 分幕 → 写戏」的小剧组，生成一部三幕互动短剧。玩家每做一个选择，下一幕就带着此前全部选择与「信任 / 压力 / 真相」三个状态现场生成；舞台用分层 SVG 纸剧场实时布景，结局页可导出 1080×1440 的结局海报。

**使用方式**

1. 在线试玩（GitHub Pages 静态演示）：<https://mujian.lokumi.cloud> —— 五部内置种子、导演视图、两套皮肤、海报直接可玩；`?demo=1&seed=zero` 等可直达指定种子。
2. 本地完整版（实时生成）：`git clone https://github.com/Bronsan/mujian && cd mujian && pnpm install --frozen-lockfile && cp .env.example .env`（填入自己的 `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`）→ `pnpm dev` → 打开 <http://localhost:5173>。不想配置模型可直接打开 `http://localhost:5173/?demo=1`。
3. 生产单进程：`pnpm build && pnpm start`（默认 `http://127.0.0.1:8787`，同源托管 `dist/` 与 `/api`）；`pnpm smoke <baseUrl>` 可做 7 项只读健康检查。
4. 游玩：点击画面 / 空格推进对白，或按数字键 1–3 选择回应；按 `D` 或「导演」打开导演视图；结局页点「保存海报」导出 PNG。

## （2）项目亮点

- **渐进式生成，不是预置分支**：固定三幕，第一幕开演前只写读本 / 选角 / 分幕 / 第一幕；第二、三幕与结局都在玩家选完后才请求生成，请求携带全部历史选择与状态。
- **状态驱动**：信任 / 压力 / 真相（0–100，初始 50）决定门控选项与结局。第二幕信任 ≥ 62、第三幕真相 ≥ 68 解锁带火漆印的门控选项；结局由状态按顺序判定（崩解 → 坦白 → 未寄出的信 → 余温）。
- **纸剧场确定性渲染**：模型只输出 `SceneSpec`（地点 / 时间 / 调色板 / 道具 / 氛围），前端用七层 SVG 确定性渲染——不发一次生图请求，风格统一、零等待、不跳变。10 个地点预设、5 套调色 × 5 个时间 × 5 种氛围；5 套角色剪影各有正面 / 背面两版（说话人正面带五官，其余角色背对观众）。
- **美术升级**：5 套剪影重绘为修长比例、分层发束、服装结构与暗面 / 高光的纸雕造型；场景加入天空光晕、三层云、大气雾、地面光池、双主光锥、暗角与环境光；10 个地点预设重绘墙裙、透视砖缝、灯晕、玻璃反光；道具符号线条减细并投影。
- **Ink & Ivory 编辑台视觉**：参考 Winc 官网的暖纸 / 墨黑 / 克制橙配色、页边斜线 hatch、居中大字号宋体标题、胶囊按钮与编辑器窗口 chrome；首页是浅色编辑台落地页，「剧目工作台」窗口里真实种子舞台循环三幕、台词逐字打出（1.06s 步进光标），下方三张特性卡、数字带与五部种子列表，入场分层上浮 + 滚动 reveal + 卡片 hover 轻抬（仅借鉴设计语言，未使用其代码或资源）。
- **动效与可玩性**：反馈分层（即时 100–150ms / 中型 100–300ms / 场景 500–800ms）；选项数字热键角标与按键提示、HUD `+N / -N` 浮字方向反馈、火漆印盖章回弹、节拍进度条、每幕开场幕布拉开、结局编舞与状态折线描线生长、首页标题遮罩上推 + 顶栏下滑收起 + 工作台窗口指针微视差、导演视图错峰入场；全部在 `prefers-reduced-motion` 下降级。
- **内容与留存小巧思**：首页「换一批灵感」两组示例轮换；真实舞台预览在《夜半琴声》《零点协议》六幕间循环；抵达结局自动记入本机「结局收藏」（首页显示收藏数与已解锁剧目数）；舞台画幅按视口高度自适应，三个选项在 1280×720 / 1366×768 下免下拉完整显示；界面文字不可选中（输入框除外）。
- **导演视图**：`D` 键打开，展示三幕结构图、门控阈值、角色秘密、状态条与每次生成轨迹（阶段、耗时、模型、原始输出摘要），让「AI 是怎么写出来的」可见。
- **永远演得完**：坏 JSON 自动修复一次；失败 / 超时重试后降级到内置种子；断网直接进入种子演示；刷新可从 localStorage 恢复上一场。
- **完整闭环**：一句话 → 排练 → 三幕互动 → 结局卡 / 全息奖励卡 → 1080×1440 海报；五部内置种子（《夜半琴声》《最后一班校车》《第七个工位》《零点协议》《加时赛》）。

## （3）AI 测试技术落地使用情况概述

- **自动化测试**：Vitest 共 33 个测试文件 / 383 项，覆盖状态与门控、结局判定、`simulatePaths` 穷举（每部种子 17 条合法路径、四结局 3 / 4 / 3 / 7）、zod 校验与修复、SSE 解析、真实 HTTP/SSE E2E、慢网心跳、幕间断网降级、刷新恢复、导演视图、两套皮肤、375px 渲染、五部种子校验、角色正 / 背面与 `data-facing`、10 个地点预设、5 × 5 极端调色组合、剪影暗面、海报导出、静态演示模式等。
- **本地假 LLM + 真实 Hono E2E**：`tests/helpers/e2e-harness.ts` 启动假 OpenAI 服务与真实 Hono 应用（不 mock 网络层），四条典型路径（坦白 / 余温 / 崩解 / 未寄出的信）各自验证 7 次上游调用、终值、`validateStory` 通过。
- **渲染回归**：五部种子逐幕渲染（对白 1 正 2 背 1 五官 / 叙述 3 背 0 五官）、SVG 节点数 < 300（实测 210–258）、无 `NaN|undefined|Infinity`。
- **体积与健康门禁**：`pnpm verify` = typecheck → test → build → check:bundle；首屏 JS gzip 152.20 kB（预算 300 kB）、首屏 CSS gzip 24.76 kB、导演视图独立懒加载 3.68 kB；`pnpm smoke` 7 项只读健康检查（`/api/health`、`/api/config` 不泄露、首页、静态资源、SPA 回退、API 404、五端空体 400）。
- **AI 辅助流程**：测试与夹具由 AI 在明确验收标准下生成，作者用 `pnpm verify` 与浏览器走查复核；发现的问题反向补成修复与断言（如 `useSeedFallback` 提示缺失、海报日期、门控印章遮字等）；完整的 AI 协同 Prompt 快照见 `docs/18-ai-collaboration.md`。

## （4）项目中涉及的关键技术

- **前端**：React 18 + TypeScript（strict）+ Zustand + Vite 6；手写 CSS tokens；导演视图 `React.lazy` 独立分包；`html-to-image` 导出 1080×1440 海报；打字机、HUD 数字滚动、localStorage 会话恢复与防抖写盘。
- **服务端**：Node ≥ 20 + Hono 4 单进程无状态；OpenAI 兼容协议 + SSE 流式五阶段端点；zod 4 校验 + 一次修复 + 限流 + 并发信号量；`nosniff` / `no-referrer` / `X-Frame-Options: DENY` / `Permissions-Policy` / 同源 `Content-Security-Policy` / HSTS 安全响应头；`pnpm audit --prod` 0 漏洞。
- **生成管线**：`brief`（读本）→ `cast`（选角）→ `outline`（分幕）→ `act`（第 1–3 幕）→ `ending`（服务端先判定原型，模型只写收束）；状态外置在 `src/engine/`。
- **舞台渲染**：`SceneSpec → 分层 SVG`（天空 / 地点 / 道具 / 灯光 / 角色 / 特效 / 外框七层），确定性布局（槽位洗牌 + 碰撞回退），10 个地点预设、13 个道具符号、5 套角色剪影正 / 背面两版（含暗面 / 高光 / 线稿 / 五官）。
- **部署**：GitHub Pages 静态站（`VITE_STATIC_DEMO=1`，自动部署工作流 + 自定义域 `mujian.lokumi.cloud`）；Node 单进程 + Dockerfile / Caddyfile / systemd / Cloudflare Tunnel 配置；`pnpm smoke` 健康检查。

## （5）项目相关的图片 / 照片

六张最新截图（`docs/assets/screenshots/`，同时展示在在线页 <https://mujian.lokumi.cloud/intro.html>）：

![首页：Ink & Ivory 视觉](assets/screenshots/01-home.png)

*01 首页 —— Winc 式浅色编辑台：居中大标题 + 剧目工作台窗口（真实舞台预览 / 逐字台词 / 表单）*

![排练单：读本 / 选角 / 分幕](assets/screenshots/02-rehearsal.png)

*02 排练单 —— 读本 / 选角 / 分幕 / 第一幕*

![舞台：纸剧场《零点协议》](assets/screenshots/03-stage.png)

*03 舞台 —— 纸剧场《零点协议》，说话人正面 + 配角背面*

![门控选项：火漆印解锁](assets/screenshots/04-gate.png)

*04 门控选项 —— 第二幕，火漆印「解锁 · 因你此前的选择解锁」*

![结局页：《把话说出口》](assets/screenshots/05-ending.png)

*05 结局页 —— 《把话说出口》、全息奖励卡、状态轨迹*

![结局海报 1080×1440](assets/screenshots/05-ending-poster.png)

*06 结局海报 —— 导出的 1080×1440 PNG（2026.12.16）*

## （6）项目之前是否发表过或获奖

未曾在其他公开平台发表，也未获得任何奖项。本次为首次公开参赛提交。

## （7）项目是否基于其他项目优化

本项目为从 0 到 1 原创开发，**不是**基于其他项目优化。

- 视觉排版语言参考了 Winc 官网（<https://winc.si>，仓库 <https://github.com/DEEIX-AI/Winc>）的配色与排版思路（暖纸 / 墨黑 / 克制橙、等宽小标签、编辑器窗口 chrome）；**未使用 Winc 的任何代码或资源**（Winc 为 GPL-3.0）。
- 使用了开源依赖 React、Zustand、zod、Hono、Vite、Vitest、html-to-image、openai 等，以及 OFL 许可字体 Noto Serif SC、LXGW WenKai、JetBrains Mono；许可文本随项目保留在 `public/fonts/OFL-*.txt`。
- 五部种子剧本、SVG 场景 / 剪影 / 道具、前后端代码与全部文档均在本项目内创作。
