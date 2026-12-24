# 18 · AI 协同演进记录（Prompt 快照与修复链）

> 对应 2026 第九届传智杯「AI 创新应用挑战赛（Vibe Coding）」作品提交要求：保留 AI 对话 / Prompt 历史快照，至少包含 3 个核心功能迭代的完整交互链（Prompt、AI 建议、引导修复 Bug 的过程）。
>
> 本文件从 2026-12-14 至 2026-12-16 的真实开发会话中整理，所有「用户 Prompt」均为原话摘录（仅统一标点；原始会话记录保存在开发机，如需核验可提供）。项目源码与后续提交在公开仓库 <https://github.com/Bronsan/mujian>。

## 0. 协作方式与意图控制

- **工具**：Claude Code（桌面端 Code 标签页）作为 AI 编程代理，负责读代码、查资料、出方案、写代码、跑测试、写文档；作者负责定方向、给素材、校验结果、做取舍并决定是否提交。
- **领域边界**：不调用真实外部模型做自动验收（除 `pnpm m1` 手动验收）；测试使用本地假 OpenAI 服务；不打印、不提交 `.env` 中的 `LLM_API_KEY`；缺素材时停下来向作者要，不用占位图。
- **固定门禁**：每次改动以 `pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm check:bundle`（合称 `pnpm verify`）为验收；浏览器验收用本地假 LLM + 真实 Hono 服务，不走外网。
- **意图约束写法**：把「目标」「禁止项」「验收命令」「交付物位置」写在同一句里（例如「按正常计划安排」「整理提词卡」「不要看起来廉价，要有艺术感」配合已有文档中的验收标准），让 AI 在明确边界内自主选实现路径。

## 1. 迭代一：选题、设计文档与可跑骨架（2026-12-14）

**用户 Prompt（原文）**

> 「1-2-10,你觉得我在有限的时间内,做哪个方向比较合适,给一点思路,结合我分析给一个建议」

> 「还有10天,我是个人赛道那就10吧首先你帮我出一套项目设计文档,按照各个板块分割写出文档,按照模块实现完整mvp」

**AI 建议与落地**

- 对比方向 1（多 Agent 看板）、2（轻量 RAG）、10（智能游戏原型与交互式叙事工坊）后，建议方向 10：10 天内能形成「一句话 → 可玩三幕短剧 → 可分享海报」的完整闭环，且能展示状态机、生成式 UI 与确定性渲染三类工程能力。
- 拆出 16 份设计文档（后扩充到 20+）：定位、产品规格、架构、数据模型、叙事引擎、生成 prompt、场景渲染、视觉系统、API 契约、演示脚本、路线图、测试、种子剧本、部署、A4 说明、提词卡。
- 固定核心结构：三幕、三状态（信任 / 压力 / 真相，初始 50）、三个配角、四个结局原型、五阶段生成管线（brief → cast → outline → act → ending）。
- 先写五部「种子剧本」作为无网络兜底与数值骨架，再做模型生成；生成失败时永远能退回种子演完。

**引导修复**

- 发现 `.env.example` 与本地 `.env` 内容相同（含真实网关地址与 Key 占位）→ 在开源前将 `.env.example` 改为通用占位示例（`https://api.deepseek.com/v1` / `your-api-key` / `deepseek-chat`），`.env` 保持不入库；用脚本扫描全部 Git 跟踪文件确认无真实 Key。
- 模型输出 JSON 不稳定 → 在服务端加入 zod 校验 + 一次「修复」重试 + 失败降级到种子，并用假 LLM 测试覆盖坏 JSON。

## 2. 迭代二：五阶段管线、纸剧场与可靠性（D2–D8，2026-12-14 至 12-15）

**用户 Prompt（原文）**

> 「开始做 D3 吧，按正常计划安排。」

> 「开始做 D4 吧，按正常计划安排。」

> 「剧情丰富一点,人物建模精细一点,D6前再补」

> 「开始做 D5 吧，按正常计划安排。」

> 「字体已补齐，开始做 D6 吧，按正常计划安排。」

> 「开始做 D7 吧，按正常计划安排。」

> 「开始做 D8 吧，按正常计划安排。」

**AI 建议与落地**

- D3：Hono 单进程、SSE 流式返回、zod schema 前后端共用；D4：SceneSpec → 分层 SVG 纸剧场（天空 / 地点 / 道具 / 灯光 / 角色 / 特效 / 外框七层），10 个地点预设与 13 个道具符号，确定性布局（槽位洗牌 + 碰撞回退）。
- D5：排练单（读本 / 选角 / 分幕）、舞台打字机、HUD 数字滚动、门控火漆印；D6：结局页、状态折线、`html-to-image` 1080×1440 海报导出、localStorage 断点恢复；D7：导演视图（结构图、角色秘密、状态条、生成轨迹）与错误态；D8：旧报纸皮肤、五部种子扩充、断网 / 失败降级链路、375px 移动端适配。
- 作者在 D4 中途提出「剧情丰富一点，人物建模精细一点」→ 种子台词与剪影细节在 D6 前补齐。

**引导修复**

- 浏览器验收发现：排练失败后点「用预置剧目继续」没有轻提示（直接走了 `useSeed()` 而非 `useSeedFallback()`）→ 改走 `useSeedFallback()`，提示与测试同步补齐。
- 角色只有一套剪影、不分正背面 → 记录为 D10 待办（见迭代三）。
- 修复海报导出在失焦窗口下可能等待 rAF 不回调 → 加 `NEXT_PAINT_FALLBACK = 120ms` 超时兜底。
- 修复旧报纸主题下多处对比度与 375px 溢出，回归测试从 337 → 358 → 368 项。

## 3. 迭代三：生产部署、角色正 / 背面与 D10 材料（2026-12-15）

**用户 Prompt（原文）**

> 「开始做 D9 吧，按正常计划安排。」

> 「Lokumi.cloud,你自行加一个前缀吧」

> 「开始做 D10 吧，按正常计划安排。,优化角色的模型,分清角色的正面背面再画,然后来点男性向的剧本(不需要备注)」

> 「整理提词卡」

> 「继续检查整个项目，看看还有哪些不足并完善」

**AI 建议与落地**

- D9：`server/lib/env.ts` 支持 `TLS_CERT_PATH` / `TLS_KEY_PATH` / `HOST`；`scripts/smoke.ts` 七项只读健康检查；`Dockerfile`、`deploy/Caddyfile`、`deploy/mujian.service`；选 `mujian.lokumi.cloud` 子域，用本机既有 `cloudflared` 建独立隧道并把实例跑在 `127.0.0.1:8795`。
- D10：重绘 5 套剪影（`tall / sharp / soft / small / sturdy`）为正面 + 背面两版：说话人画正面（加唯一一条 `scene__actor-face`），其余角色画背面（后脑 / 后领 / 背缝 / 开衩），渲染节点带 `data-facing="front" | "back"`；新增科幻《零点协议》与成长《加时赛》两部男性向种子（不带 `contentNote`）；README、A4、截图、提词卡、巡检修补。
- 作者两次要求「继续检查整个项目，看看还有哪些不足并完善」→ 逐项巡检并同步文档。

**引导修复**

- 巡检查出 `docs/assets/screenshots/05-ending-poster.png` 日期停在旧日期 → 种子剧本海报日期改为取导出当天（`story.fallback ? Date.now() : story.createdAt`），重导出 2026.12.15 版并在测试中加断言。
- 前提关键词匹配过宽（「协议」「指令」「冠军」会误判为科幻 / 电竞）→ 收紧正则并加反例测试（「离婚协议」「听从指令」「冠军」不再误匹配）。
- 补 `simulatePaths` 路径分布断言（每部种子恰好 17 条合法路径、四结局 3 / 4 / 3 / 7）与五部种子逐幕渲染回归（15 幕节点数均 < 300）。
- 至此测试 33 文件 / 381 项，首屏 JS gzip 127.31 kB、CSS gzip 15.37 kB。

## 4. 迭代四：GitHub 开源、GitHub Pages 与国赛视觉升级（2026-12-15 至 12-16）

**用户 Prompt（原文）**

> 「可以上传GitHub然后再用我域名访问吗」

> （经确认）仓库设为公开；`.env.example` 改占位符后上传；域名用 GitHub Pages 静态页；允许由 AI 修改 Cloudflare DNS。

> 「先等 GitHub 签发」

> 「按照规则执行,并再查一下传智杯的ai创新应用赛道的规则和评分标准,优化这个项目,https://github.com/DEEIX-AI/Winc学习使用它们的前端风格设计,最后再次优化角色建模以及场景不要看起来很廉价,要有艺术感」

**AI 建议与落地**

- 开源前安全收口：`.env` 保持忽略；`.env.example` 改占位符；忽略 `holo_work/`、`holo_cards/`、`.tmp-*/`（含用户素材，不入库）；提交历史从初始提交起可公开查看。
- GitHub Pages：新增 `.github/workflows/deploy-pages.yml`（`main` 推送 → `pnpm install --frozen-lockfile` → `VITE_STATIC_DEMO=1 pnpm build` → 复制 `404.html` / `.nojekyll` → `actions/deploy-pages@v4`）与 `public/CNAME`；在 Pages 设置自定义域 `mujian.lokumi.cloud`；Cloudflare 的 `mujian` CNAME 改为 `bronsan.github.io`（DNS only）。新增静态演示模式：`src/lib/static-mode.ts` + 首页提示 + `tests/static-demo.test.ts`（3 项）。
- 规则调研：核对 AI 创新应用挑战赛评分维度（过程可复现与演进链路 25%、解题有效性与实用价值 25%、方法创新性与意图控制 20%、工程质量与架构设计 15%、用户体验与产品精细度 15%）与国赛表单要求（网盘完整作品、在线作品介绍文档 7 项、B 站 / 抖音视频链接、原创声明、截止 2026-12-27 15:00）。
- 前端风格升级：参考 Winc 官网（<https://winc.si>，仓库 <https://github.com/DEEIX-AI/Winc>）的「暖纸 / 墨黑 / 克制橙 + 等宽小标签 + 编辑器窗口 chrome」排版语言，落地为 `theatre` 主题的 Ink & Ivory 版本（`tokens.css`、`global.css` 追加段、HomeView 报头 / 面板头、JetBrains Mono 400/500 子集入包）。**仅借鉴设计语言，未复制其 GPL 代码或任何资源。**
- 美术升级：重写 `silhouettes.ts`（修长比例、S 形站姿、分层发束、服装结构、受光高光 + 暗面 + 背面），新增 `SILHOUETTE_SHADOWS` / `SILHOUETTE_BACK_SHADOWS` / `PLAYER_SHADOW`；`CharacterLayer` 改为五层叠绘并加投影 / 轮廓光；重写 10 个地点预设（墙裙、透视、灯晕、雾、光池、玻璃反光等）、5 套调色板与三张渲染层（天空光晕、大气雾、环境光、双主光锥）；道具符号线条减细并加投影。

**引导修复**

- GitHub Pages 是纯静态托管，`/api/*` 不存在 → 增加静态演示模式（不请求模型，按前提关键词切到最贴近的内置种子），并在首页说明；文档批量区分「Pages 静态演示」与「Node 完整版」。
- 文档中残留多处「域名 = Cloudflare Tunnel 完整版」的旧表述 → 全量检索并同步（README、docs/10/11/12/14/15/16/README、架构目录树）。
- Cloudflare 自定义域 HTTPS 证书在切换后长时间未签发（Pages 仍返回 `*.github.io` 通配证书）→ 按 DNS / CAA / DNSSEC 逐项排查无异常，记录为待办，不伪造状态。
- 浏览器验收发现「解锁」火漆印与门控选项文字重叠、舞台顶栏标题在捕获图中换行 → 调整 `.choice--gated` 左内边距与 `.stage__bar-title` 不换行规则，重新截图验证。
- 新增 2 项 D11 回归测试（正面 / 背面暗面各 5 套不同、场景包含光晕 / 雾 / 环境光 / 暗面层且节点数 < 300），测试总数到 **33 文件 / 383 项**；节点数实测 210–258（< 300）。
- 作者反馈「首页界面排版有问题，而且我让你学习的是动画和设计风格，你也没学到位」→ D12 重新研究 Winc 官网 Base.css / Home.css 与实际布局（`#f7f6f1` 暖纸、`--edge` 容器、hatch 页边斜线、sticky 毛玻璃顶栏、居中 hero + 胶囊按钮、编辑器窗口 chrome + splash / app-pop / row-in / 1.06s 步进光标 / reveal 动效），把首页从「深色左右分栏表单」重做为浅色编辑台落地页：居中大标题、剧目工作台窗口（侧栏 + 真实 `Scene` 循环三幕预览 + 逐字台词 + 表单）、三张特性卡、数字带、五部种子列表、滚动 reveal 与卡片 hover 动效；同时修复 1366×768 下的裁切问题（取消 100vh 裁切，改为自然滚动）。首屏 JS gzip 154.20 kB、CSS gzip 25.45 kB（预算 300 kB）；`docs/assets/screenshots/01-home.png` 重拍为 1600×1220。

> 追加（2026-12-16，D14）：作者要求「再看看功能性安全性优美性可玩性，所有都进行跑一遍搜一下行业的优秀项目学习并化用，尤其是动画」→ 全量重跑 `pnpm verify`（33 文件 / 383 项）+ `pnpm smoke` 本地 7 项；`pnpm audit --prod` 发现 `zod <4.6.6`（高）与 `@hono/node-server <2.1.3`（中）两个通告，升级到 `zod 4.6.7` / `@hono/node-server 2.1.13`（`PathEntry.effects` 改用 zod 4 `z.partialRecord`，383 项测试保持通过，`pnpm audit --prod` 0 漏洞）；服务端新增 `X-Frame-Options` / `Permissions-Policy` / 同源 CSP（兼容 html-to-image 的 `data:` / `blob:` / `base-uri 'self'`），测试补充断言并在生产构建实测首页、种子流程、海报导出控制台 0 error。调研 Awwwards SOTD 2025 设计模式（滚动叙事、动态字体、微交互、性能与减少动效）与游戏 UI 动效规范（反馈分层 100–150ms / 100–300ms / 500–800ms、方向性反馈、可中断、reduced-motion 等价信息），落地 D14 动效：选项数字热键角标与按键提示、HUD `+N/-N` 浮字、火漆印盖章回弹、节拍进度条、结局编舞 + 状态折线描线生长 + 印章弹入、排练 / 幕间错峰入场、首页标题遮罩上推、舞台按压反馈与五官淡入；同步更新 docs/08 动效规范与截图 / 提交包。

> 追加（2026-12-16，D15）：作者要求「继续优化动画」→ 在 D14 基础上继续细化：新增每幕开场幕布拉开（与幕布合拢同一母题）、首页顶栏下滑收起 / 上滑回来、工作台窗口指针微视差、种子行箭头微移；舞台顶栏 / 提示区入场、设置浮层缩放上浮、导演视图区块 / 轨迹错峰与状态条生长、排练当前阶段呼吸光环、说话人切换轮廓光轻亮；全部保持 `prefers-reduced-motion` 降级、旧报纸 / 纸剧场双主题兼容。`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 154.20 kB、CSS gzip 25.45 kB。

> 追加（2026-12-16，D16）：作者要求「继续优化动画，其次页面文字不可选中，多塞点内容用于测试，选择对话内容时选项不能全部显示还需要下拉，以及加点小巧思留住用户」→ 新增 `collection.ts` 结局收藏（抵达结局自动记录、首页展示收藏进度）、`examplePool` +「换一批灵感」轮换、HomePreview 扩为六幕（跨《夜半琴声》《零点协议》）、剧组手记扩至 5 句；`#root/.app` 文字 `user-select:none`（输入框恢复可选）；舞台按 `100dvh` 反推 16:9 画幅并压缩 HUD / 选项留白，实测 1280×720、1366×768、1024×768、1600×1000、390×844 选项全部免下拉显示；补芯片切换淡入等微动效。`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 154.20 kB、CSS gzip 25.45 kB；重拍 01/03/04 截图与 `public/submission/`。

> 追加（2026-12-16，D16 修复）：用户截图反馈「没修好」——旧报纸主题 + 浏览器缩放视口下文字仍被 Ctrl+A 全选（蓝色选区）、第三个选项仍被截断。定位：`user-select:none` 不阻止 Chromium 的 Ctrl+A / 拖选（且 SVG `<text>` 会入选）；舞台宽度公式在矮视口有 600px 下限，缩放后三选项放不下。修复：`App.tsx` 捕获阶段拦截非编辑区的 `selectstart` / Ctrl+A / `copy`，CSS 让非编辑区 `::selection` 透明并禁选 SVG 文本（输入框保持可全选可编辑）；舞台按视口高度反推 16:9 宽度并新增 `max-height: 660px` 紧凑模式（收紧 HUD / 隐藏「本幕终」/ 选项 34px 高、4px 间距）。验证：960×727 与 768×582（newspaper 主题）三选项均在视口内，`.app` userSelect none、字幕 Ctrl+A 与 selectstart 均被阻止、输入框 Ctrl+A 正常；`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 154.20 kB、CSS gzip 25.45 kB。

> 追加（2026-12-18，D17 痛点叙事整改）：作者提供《幕间Interlude 参赛评审意见指导.docx》，要求重点落实「四、建议整改事项（P1）（一）补痛点叙事」，并把使用人明确为**中小学语文 / 编剧课堂的情景化教学**——例如学习一段古诗文时，用一段话生成一个幕布剧；结合**课程思政**，让项目落地化、有实用价值；「技术上没问题，可能就是指指向性的东西稍作修改」。据此完成：① `docs/19` 第一章重写为场景落地论证（场景类别 / 具体对象 / 技术动作 / 实际收益 + 40 分钟《岳阳楼记》课堂流程 + 赛道 8/10 日记笔记改编）；② 新增 `docs/21-classroom-teaching.md`（课堂手册、三个课例、课程思政落点、评价量规）；③ 首页新增 `#classroom`「课堂剧场」区（《岳阳楼记》《木兰诗》《论语·侍坐》三个课例、思政点标签、点击填入前提）与课堂示例批次，`COPY.classroomExamples` / `examplePool` 日记示例；④ 同步补齐评审 P1-2/P1-3：幕间 AI 阶段提示（布景中 / 对词中 / 走位中）与结局页「复制分享文案」；⑤ README、docs/00/01/15/17/20、`public/intro.html`、docs/10 课堂版演示脚本、docs/16 课堂版提词卡同步指向语文课堂；界面保持全部 383 项测试通过。

> 追加（2026-12-18，D18 首页主次重排）：作者要求「把课堂实例作为主要展示，其他为其余附带」→ `HomeView` 重排为 hero → 课堂剧场（主展示：五步流程 + 三个语文课例大卡）→ 自由创作台（附带，标题轻量化）→ 幕后能力（附带说明）→ 五部内置种子（附带离线兜底）；收紧 hero 与课堂区留白，1440×1000 / 1600×1000 首屏可完整看到三个课例卡；重拍 01-home（1600×1961，含《岳阳楼记》填入工作台）与 07-classroom（1600×644）；README、docs/00/01/08/10/11/15/16/19/20/21、docs/12 与 `public/intro.html` 同步并更新体积指标（首屏 JS gzip 154.53 kB、CSS gzip 26.15 kB、DirectorOverlay 4.78 kB）。

> 追加（2026-12-18，D19 课堂剧场成片展示）：作者反馈「植入了，那你得做出展示的啊，没展示做什么」→ 指出此前只有课例入口卡，没有真正可看可演的课堂剧目。补齐：① 三部课堂实例写成完整三幕剧本（`src/data/seeds/yueyang.json` / `mulan.json` / `shizuo.json`，各三幕 8 拍、四结局、17 条路径，课程思政落点写进门控抉择）；② 新增四个文史场景预设 `Pavilion` / `Lake` / `Frontier` / `Hall`，`LOCATIONS` 10→14；③ 首页 `ClassroomShowcase` 用真实 `Scene` 实时预览三部课堂剧本（可切换课例 / 三幕、展示四结局与角色，点「直接开演」进 `?demo=1&seed=yueyang|mulan|shizuo`，静态站 / 断网可完整演完）；④ `matchSeedByPremise` 优先命中课堂剧本，`SEED_LIBRARY` 仍列五部经典种子（附带），`CLASSROOM_LIBRARY` 单列；⑤ 用字用 fontTools 核对三份 woff2 子集零缺字。重拍 01-home（1600×2286）、07-classroom（1600×969），新增 08-classroom-stage（1600×1000，岳阳楼记第一幕实机）；`pnpm verify` 33 文件 / 396 项通过，首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB。

> 追加（2026-12-18，D20 服饰、表情与可读性）：① 古装——新增 `src/render/silhouettes-ancient.ts`（文士 / 官员 / 老者 / 少年 / 武士 5 套正背面 + `accent` 点睛层），`costumeForLocation()` 让 `pavilion / lake / frontier / hall` 自动换古装，结局卡 / 海报 `CastRow` 同步；② 表情——新增 `src/render/faces.ts`（`MOOD_EXPRESSION` + 眉眼嘴微调 + 独立眼睛层 4.6s 眨眼）；③ 场景——`palette.ts` 室内压暗 `dim`、`CharacterLayer` 径向暗场衬底、`layout.ts` 叙述站位给主角头顶留净空；④ 可读性与触控——舞台 HUD 标签 ≥ 11px、导演开关 ≥ 40px、粗指针设备点击区 ≥ 44px；⑤ 构建——`vite.config.ts` `manualChunks` 拆 `react` / `export` 缓存块，新增 `dev/gallery.html` 开发预览页；⑥ 测试 33 文件 / 396 项通过，首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB；重拍 01/07/08 截图（《岳阳楼记》古装实机）。

> 追加（2026-12-22，D22 调研驱动迭代）：作者要求「查询同类型项目在做什么、怎么做、动画与 UI 怎么设计，总结成 md 并结合 md 分析项目后进行迭代并写修改说明」→ 完成 `docs/23-competitive-research.md`（Hidden Door / AI Dungeon / Reigns / 80 Days / NovelAI / Sudowrite / 猫箱·星野·筑梦岛 / StoryLab·Scribblo·LexStory·StoryBee + Material motion、Nielsen 响应阈值、流式 UX、WCAG、Ember Tavern）与 `docs/24-iteration-changes.md`；落地三项：诚实幕间阶段（真实 draft 状态 + 阶段说明 + 耗时 + ≥10s 提示 + `buildDraftLines` 可读草稿）、可读选择后果（`↓ 信任` 等文字胶囊 + ARIA + 门控阈值 `信任 ≥ 62`）、课堂剧场页签 roving tabindex + 方向键 / Home / End；测试 33 文件 / 396 项通过，首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB。

> 追加（2026-12-22，D23 调研驱动迭代二轮）：作者要求「根据调研迭代项目」→ 按 docs/23 差距 G4 与延迟后果可视化继续迭代：① 新增 `src/lib/speech.ts`（Web Speech API）与 StageView「朗读本句 / 停止朗读」（切拍 / 换幕 / 导演视图 / 选项自动停止，不支持环境隐藏）；② 新增 `src/components/ending/ChoiceTrail.tsx` 接入 EndingView「选择回响」（三幕选择 + `信任 ↓12` 等状态胶囊）；③ 新增 `src/lib/classroomGuide.ts` 并在 DirectorOverlay 对三部课堂实例显示「课堂提示」（当前幕讨论问题 / 课程思政点 / 课堂包链接）；④ 新增 `docs/25-iteration-round2.md`；测试 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB。

## 5. 可复现的 Prompt 策略

| 策略 | 具体做法 | 项目中的落点 |
|---|---|---|
| 先 schema 后生成 | 用 zod 固定输出结构，模型只填字段 | `shared/schema.ts`、`server/llm/validate.ts` |
| 单次修复 | 校验失败时把错误信息回填给模型修一次 | `server/llm/repair.ts`、`server/llm/generate.ts` |
| 永远有兜底 | 修复失败 / 超时 / 断网 → 种子或内置模板 | `src/engine/fallback.ts`、`src/lib/seed.ts` |
| 状态外置 | 状态与路径由服务端规则计算，不让模型算数 | `src/engine/state.ts`、`src/engine/endings.ts` |
| 可观测 | 每次生成的阶段、耗时、模型、原始输出摘要进入导演视图 | `src/lib/trace.ts`、`components/director/` |
| 小步验收 | 每完成一块立即跑 `pnpm verify`，并在浏览器走真实流程 | `package.json`、`tests/` |

## 6. 说明

- 本仓库于 2026-12-15 D10 收尾后首次上传 GitHub（此前工作区未初始化 Git），初始提交包含 D1–D10 成果；此后所有改动按模块分提交（本次国赛优化分为角色美术、场景美术、前端视觉、测试、文档与提交材料等提交）。
- 原始会话记录（`.jsonl`）保留在开发机，其中可能包含本地路径与凭证字段；出于安全考虑不提交到公开仓库。本文件已覆盖规则要求的 3 个以上核心迭代的 Prompt、AI 建议与修复链。

> 追加（2026-12-23，D26 作品介绍页重设计）：作者提供 LofiBot 架构设计页 <https://lofisu.github.io/LofiBot/design.html>，要求据此并按比赛要求修改介绍页。AI 先抓取参考页结构与样式（单强调色 + 细线 + 左侧 sticky 编号目录 + 760px 正文 + 可点击架构图 + 分步旅程 + 参考清单），再重写 `public/intro.html`：保持比赛 7 项要求原序与全部真实指标，新增四步旅程、五视角可点击架构 SVG、三个核心算法页签、截图 masonry 画廊 + 灯箱与暗色模式；随后用 headless Edge CDP 检查桌面 / 移动 / 暗色布局与全部交互，修复移动端横向溢出（灯箱空 `src`）、SVG 文字碰边、算法代码块溢出与画廊留白；并同步 `docs/20-submission-intro.md` 与文档索引。

> 追加（2026-12-24，D28 介绍页竖屏适配）：作者指出线上 `/intro` 竖屏未适配。AI 用 headless Edge 在 390×844 复现，发现旅程与架构 SVG 被 `min-width:560px` 横向裁切、AI 协同表列宽挤压；补救为 ≤700px 的纵向分步列表与 HTML 架构卡片流（与桌面筛选 / 选中双向同步）、对比表卡片化、键值表堆叠、`docmeta` 单列，并在 320 / 375 / 390 / 430px 视口验证零横向溢出、交互与桌面回归均通过。
> 追加（2026-12-23，D27 Cloudflare Pages 迁移）：作者反馈「不挂加速打不开 GitHub Pages」，要求迁移到 Cloudflare Pages。AI 检查后确认域名 `lokumi.cloud` 托管于 Cloudflare（zone `9c26faa5f892d972b5e9170c4f9b11be`），经 Wrangler OAuth 登录创建 Pages 项目 `mujian` 并部署静态演示构建；再经 Cloudflare CLI 授权取得 DNS 编辑权限，把 `mujian` CNAME 从 `bronsan.github.io` 改为 `mujian-8z4.pages.dev`（Proxied），自定义域验证与证书均激活；新增 `pnpm deploy:cf` 与 docs/14 方式 G，保留 GitHub Pages / Tunnel 回退路径。
