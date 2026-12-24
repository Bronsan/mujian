# 幕间 Interlude · 设计文档

> 一句话，生成一出能玩的戏。

本目录是「幕间」的完整设计文档，按模块拆分。目标：一个人（单人赛道）在 10 天内做出可演示、可复现、可讲清楚的 MVP。

## 文档地图

| 文档 | 内容 | 主要读者 |
|---|---|---|
| [00-overview.md](00-overview.md) | 定位、问题、方案、差异化、成功标准 | 所有人 |
| [01-product-spec.md](01-product-spec.md) | 用户旅程、页面、功能需求、验收标准 | 产品 / 前端 |
| [02-architecture.md](02-architecture.md) | 技术选型、目录结构、数据流、部署 | 开发 |
| [03-data-model.md](03-data-model.md) | 全部 zod Schema、运行时状态、持久化 | 开发 |
| [04-narrative-engine.md](04-narrative-engine.md) | 三幕结构、状态数值、门控、结局判定 | 内容 / 开发 |
| [05-generation-prompts.md](05-generation-prompts.md) | 五阶段管线、完整 prompt、修复与降级 | 开发 |
| [06-scene-renderer.md](06-scene-renderer.md) | 纸剧场视觉、SceneSpec → SVG、地点与道具库、角色正 / 背面两版 | 前端 |
| [07-frontend-design.md](07-frontend-design.md) | 组件树、状态机、打字机、双视图实现 | 前端 |
| [08-visual-system.md](08-visual-system.md) | 设计原则、主题 tokens、字体、动效、海报 | 设计 / 前端 |
| [09-api-contract.md](09-api-contract.md) | 端点、SSE 协议、错误码、curl 示例 | 开发 |
| [10-demo-pitch.md](10-demo-pitch.md) | 3 分钟逐秒脚本 + §10 国赛版 6 分钟脚本（含 AI 协同复现）、兜底方案、评审问答 | 演示者 |
| [11-roadmap.md](11-roadmap.md) | D1–D10 排期、每日验收、砍功能顺序 | 开发 |
| [12-testing.md](12-testing.md) | 单元 / 集成 / 手工测试、发布清单 | 开发 |
| [13-seed-story.md](13-seed-story.md) | 完整种子剧本《夜半琴声》与其余四部种子摘要（含 D10 男性向《零点协议》《加时赛》） | 开发 |
| [14-deployment.md](14-deployment.md) | 单进程部署、HTTPS、健康检查与冒烟脚本 | 开发 / 运维 |
| [15-a4.md](15-a4.md) | 一页 A4 说明（问题、方案、技术、差异化、指标） | 评审 / 提交 |
| [16-teleprompter.md](16-teleprompter.md) | 录屏提词卡：3 分钟精简版 + 国赛版 5–8 分钟（§6，含 AI 协同复现） | 演示者 |
| [17-submission-guide.md](17-submission-guide.md) | 国赛提交清单、表单三字段、网盘打包与检查 | 提交 / 评审 |
| [18-ai-collaboration.md](18-ai-collaboration.md) | AI 协同演进记录：真实 Prompt 快照、修复链与 Prompt 策略 | 评审 |
| [19-national-tech-doc.md](19-national-tech-doc.md) | 国赛技术文档（≤30 页，可打印 PDF） | 评审 |
| [20-submission-intro.md](20-submission-intro.md) | 作品介绍文档 Markdown 源稿（在线页 `public/intro.html`，LofiBot 式可交互架构介绍页） | 评审 / 提交 |
| [21-classroom-teaching.md](21-classroom-teaching.md) | 课堂情景化教学使用手册（中小学语文 / 编剧课堂 · 课程思政 · 课例 · 评价量规） | 教师 / 评审 |
| [22-submission-gap-review.md](22-submission-gap-review.md) | 国赛提交差距分析与整改清单（R1–R7 · 2026-12-22） | 作者 / 评审 |
| [22-evidence-map.md](22-evidence-map.md) | 演进证据对照表（34 行 commit ↔ 模块 ↔ Prompt 链 ↔ 验收断言） | 评审 |
| [ai-prompts/README.md](ai-prompts/README.md) | AI 对话 / Prompt 历史快照导出目录说明（R2） | 评审 |
| [23-competitive-research.md](23-competitive-research.md) | 同类 AI 互动叙事 / 课堂故事项目调研与幕间对标分析（2026-12-22） | 产品 / 设计 / 评审 |
| [24-iteration-changes.md](24-iteration-changes.md) | D22 调研驱动迭代修改说明（诚实幕间状态、可读选择后果、页签键盘） | 产品 / 评审 |
| [25-iteration-round2.md](25-iteration-round2.md) | D23 调研驱动迭代（二轮）：舞台朗读、结局选择回响、导演视图课堂提示 | 产品 / 评审 |
| [26-demo-video.md](26-demo-video.md) | 国赛演示视频 v1 说明（已归档：GSV/AI 配音不用于提交） | 归档 |
| [27-demo-video-v2-script.md](27-demo-video-v2-script.md) | **演示视频 v2 重制方案与本人配音 18 段录制脚本**（整体思路 → 核心算法 → 成品展示；AI 协同 2:15） | 作者 / 评审 |

## 建议阅读顺序

1. 00 → 01：明确做什么、不做什么。
2. 02 → 03：定架构与数据结构。
3. 04 → 05：定玩法与生成。
4. 06 → 07 → 08：定画面与前端实现。
5. 09 → 10 → 11 → 12：接口、演示、排期、验收。
6. 13：D1 就能用的种子剧本。

## 关键决策

| # | 决策 | 理由 |
|---|---|---|
| D1 | 选题 10：智能游戏原型与交互式叙事工坊 | 闭环最短、视觉自带上限、赛道最空 |
| D2 | 渐进式生成：每一幕在玩家选完后才写 | 用真实链路证明「不是预置分支」 |
| D3 | SceneSpec + SVG 纸剧场，不调用生图 | 统一、零延迟、确定性强、不会被 API 拖垮 |
| D4 | 双视图：舞台 + 导演 | 舞台负责好看，导演负责可信 |
| D5 | 单仓库 + Node 代理，Key 不进前端 | 部署一个进程，演示只需一条命令 |
| D6 | 种子剧本兜底 | 断网、超时、坏 JSON 时也能完整演完 |
| D7 | 固定三幕、三状态、三角色 | 锁死复杂度，保证 10 天完成 |

## 术语

- **幕（Act）**：故事的三段结构，固定 3 幕。
- **节拍（Beat）**：一幕里的一条叙述、对白或内心独白。
- **状态（State）**：信任 `trust`、压力 `pressure`、真相 `truth`，范围 0–100，初始 50。
- **门控（Gate）**：满足状态阈值才出现的选项。
- **种子（Seed）**：预写的完整剧本，用于兜底与离线演示。
- **排练（Rehearsal）**：生成阶段的界面隐喻。
- **导演视图（Director）**：展示结构、状态与生成轨迹的可信层。

## 状态

v0.1 初稿 · 2026-12-14 · 对应 10 天冲刺。D10 更新（2026-12-15）：角色正 / 背面两版、五部种子（新增《零点协议》《加时赛》）、演示截图（`docs/assets/screenshots/`）、[15-a4.md](15-a4.md)、[16-teleprompter.md](16-teleprompter.md) 与根目录 [README.md](../README.md)。
D11 国赛优化（2026-12-16）：Ink & Ivory 视觉、角色剪影与场景美术重绘、国赛提交材料（[17](17-submission-guide.md)–[20](20-submission-intro.md)、在线介绍页 `public/intro.html`）、六张截图重拍，测试 33 文件 / 383 项。
D17 痛点叙事整改（2026-12-18）：按评审意见「四（一）补痛点叙事」将主场景指向**中小学语文 / 编剧课堂的情景化教学（课程思政）**，新增 [21-classroom-teaching.md](21-classroom-teaching.md)、首页「课堂剧场」三个课例（《岳阳楼记》《木兰诗》《论语·侍坐》）、幕间 AI 阶段提示与结局分享文案，技术文档第一章补齐场景落地论证。
D18 首页主次重排（2026-12-18）：按「把课堂实例作为主要展示，其他为其余附带」重排首页——hero 之后主展示课堂剧场（五步流程 + 三个语文课例大卡），自由创作台 / 幕后能力 / 五部内置种子降为附带；重拍 01-home（1600×1961）与 07-classroom（1600×644）；同步 README、docs/00/01/07/08/10/11/15/16/18/19/20/21、docs/12 与 `public/intro.html`，首屏 JS gzip 154.53 kB / CSS gzip 26.15 kB。
D19 课堂剧场成片展示（2026-12-18）：补齐三部可离线完整演出的课堂剧本（《岳阳楼记》《木兰诗》《论语·侍坐》，各三幕四结局）、四个文史场景预设（岳阳楼 / 洞庭湖 / 边关 / 古厅堂，地点 10→14）与首页真实舞台成片展示 `ClassroomShowcase`（三幕切换 / 课例切换 / 四结局 / 直接开演 `?demo=1&seed=yueyang|mulan|shizuo`）；重拍 01/07 并新增 `08-classroom-stage.png`；`pnpm verify` 33 文件 / 396 项通过，首屏 JS gzip 175.34 kB / CSS gzip 28.30 kB。
D20 服饰、表情与可读性（2026-12-18）：文史地点自动换 5 套古装（正背面 + 点睛层），五官随情绪微调并眨眼，室内夜间 / 雨天压暗布景，舞台 HUD / 触控目标可读性提升，`manualChunks` 拆分 react / export 缓存块；新增开发预览页 `dev/gallery.html`；测试 33 文件 / 396 项，首屏 JS gzip 175.34 kB / CSS gzip 28.30 kB；重拍 01/07/08 截图。
D21 国赛材料整改（2026-12-22）：按 docs/22-submission-gap-review.md 新增 docs/22-evidence-map.md（34 行演进证据）、docs/19 §11–§13 并导出 10 页 PDF（deliverables/mujian-national-tech-doc.pdf）、pnpm demo 评委快速通道、public/classroom-pack.html 可打印课堂包、docs/ai-prompts/README.md 导出索引；测试 33 文件 / 396 项，首屏 JS gzip 175.34 kB / CSS gzip 28.30 kB。
D22 调研驱动迭代（2026-12-22）：新增 docs/23-competitive-research.md（AI Dungeon / Hidden Door / Reigns / 80 Days / NovelAI / Sudowrite / 猫箱·星野·筑梦岛 / StoryLab·Scribblo·LexStory·StoryBee + Material / Nielsen / WCAG 设计规范）与 docs/24-iteration-changes.md；落地幕间真实状态阶段 + 可读草稿 + 耗时提示、选项后果文字胶囊与门控阈值、课堂剧场页签键盘导航；测试 33 文件 / 396 项，首屏 JS gzip 175.34 kB / CSS gzip 28.30 kB。
D23 调研驱动迭代二轮（2026-12-22）：按 docs/23 差距 G4 与延迟后果可视化，新增 Web Speech 舞台「朗读本句」、结局页「选择回响」（三幕选择 + 状态增减胶囊）、导演视图课堂实例「课堂提示」（当前幕讨论问题 / 思政点 / 课堂包链接）；测试 33 文件 / 396 项，首屏 JS gzip 175.34 kB / CSS gzip 28.30 kB，DirectorOverlay 4.78 kB。
D24 国赛演示视频（2026-12-22）：制作 `deliverables/mujian-demo-1080p.mp4`——05:30 · 1920×1080 · 25fps · H.264/AAC，本地 GSV（GPT-SoVITS v2Pro Roxy · xinwei · speed 1.6）逐句配音 + 原创轻音乐 + 烧录字幕；AI 协同复现 02:08.4–04:47.8（2:39.3）覆盖 4 条真实 Prompt 链与终端 `pnpm verify`；素材含 1920×1080 实机截图与真实证据；说明见 docs/26-demo-video.md，封面 deliverables/mujian-demo-cover.jpg，分镜 docs/assets/screenshots/demo-video-storyboard.jpg。
D25 演示视频 v2 重制（2026-12-23，按老师反馈）：老师指出①配音不要 AI、要用本人声音；②先讲整体流程、核心算法，最后成品展示；③已有整体思路还需补核心算法。重排 18 章脚本：开场 → 整体思路/架构图 → 核心算法（状态机门控结局 / 受约束生成与容错 / SceneSpec 确定性纸剧场渲染）→ AI 协同复现（2:15）→ 成品展示 5 章 → 工程与收尾；生成无配音对照版 `deliverables/mujian-demo-v2-animatic.mp4`（07:00 · 1080p · 字幕 + 原创轻音乐），新增 `docs/27-demo-video-v2-script.md`（18 段口播原文 / 文件名 / 录制与合成步骤）与 `deliverables/video_voice/`；旧 AI 配音 v1 归档至 `deliverables/archive/ai-voice-v1/`；`make_video_v2.py final` 可按本人 18 段录音自动重排画面与混音输出最终成片。
D26 作品介绍页重设计（2026-12-23）：参考 LofiBot 架构设计页（`design.html`）重写 `public/intro.html`——左侧 sticky 编号目录 + 760px 正文 + 自动编号章节 + `docmeta` + 暗色模式 + 移动端折叠目录；新增「一条选择的旅程」四步交互、「整体架构」可点击 SVG 五视角（全貌 / 生成 / 状态 / 渲染 / 兜底）、三个核心算法页签（状态机 / 受约束生成 / SceneSpec 渲染）、8 张截图 masonry 画廊 + 灯箱放大、复制命令；保留并强化比赛 7 项要求（按提交表单原序编号），新增第 8 节文档索引；同步更新 `docs/20-submission-intro.md`。
D28 介绍页竖屏适配（2026-12-24）：`public/intro.html` 补齐竖屏布局——≤700px 时「一条选择的旅程」与「整体架构」由横向 SVG 切换为可点击的纵向 HTML 卡片流（与桌面状态同步），AI 协同对比表转卡片、键值表上下堆叠、算法页签纵向排列、`docmeta` 单列、按钮等宽、触控目标 ≥34px；320 / 375 / 390 / 430px 竖屏实测无横向溢出、无元素越界、控制台 0 error，桌面 1440px 回归通过。
D27 Cloudflare Pages 迁移（2026-12-23）：用户反馈不挂加速打不开 GitHub Pages，按群友建议迁移到 Cloudflare Pages——项目 `mujian`（`https://mujian-8z4.pages.dev`），DNS `mujian.lokumi.cloud` CNAME 改为 `mujian-8z4.pages.dev`（Proxied），绑定自定义域并自动签发 HTTPS 证书（状态 active）；新增 `pnpm deploy:cf`（`scripts/deploy-cf.mjs`，`VITE_STATIC_DEMO=1` 构建 + `wrangler pages deploy`），同步 README、docs/14、docs/17、docs/20；GitHub Pages 工作流保留为备用。
线上演示：**https://mujian.lokumi.cloud**（Cloudflare Pages 静态演示站，方式 G；原 GitHub Pages 方式 F 备用；完整 Node 版见方式 E / 自部署；仓库 <https://github.com/Bronsan/mujian>）。
