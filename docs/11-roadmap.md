# 11 · 10 天排期

> 以 2026-12-14 为 D1，D10 为 12-23；若截止日不同，保持相对顺序即可。
> 每天只承诺一个「可演示的增量」，做不完就砍，不往后拖。
>
> 进度（2026-12-14）：D1 已完成，`pnpm typecheck`、`pnpm test`（22 项）、`pnpm build` 均通过。实际实现未安装 Tailwind 与 framer-motion，先用 CSS tokens 的最小样式；预置剧目的全息结局卡已接入结局页（图集在 `public/holo/night-rain-piano/`，组件为 `src/components/HoloCard.tsx`）。
> 进度（2026-12-14）：D2 已完成。服务端位于 `server/`（Hono + `@hono/node-server`、`server/llm/client.ts` OpenAI 兼容流式客户端、`prompts.ts` 三阶段提示词、`parse.ts` + `validate.ts` + `repair.ts` 校验与一次修复、`server/routes/story.ts` SSE 封装与心跳、限流 30 次/10 分钟、并发 2、64KB 请求体上限、生产托管 `dist/` 与 SPA 回退）；`pnpm typecheck`、`pnpm test`（76 项）、`pnpm build` 均通过，并用本地假 OpenAI 兼容服务对真实 `tsx server/index.ts` 进程验证了三个端点与 brief 连续 5 次全部合法。
> 进度（2026-12-14，真实模型验收）：通过 `.env` 接入 OpenAI 兼容模型网关（模型 `workbuddy-ai/deepseek-v4.1-flash`）后用真实 HTTP 验收。修复前：brief 9 次全部合法（9/9，均首次成功，约 2–8 秒）、cast 5 次全部合法（5/5，均首次成功）、outline 4/5 合法（首试通过 1/5，3 次经修复通过，1 次两试均失败）。失败定位为推理模型的思考 token 计入 `max_tokens`，`outline` 的 1600 上限会截断三幕 + 结局 JSON（`finish_reason=length`），且截断对象被解析器误取了内部数组。
> 加固：`outline` 的 `max_tokens` 提高到 4096；客户端上报 `finish_reason`，截断时修复提示明确要求精简；对象阶段不再退回内部数组，并兼容单元素数组包裹；`PROMPT_VERSION` 升至 `2026-12-14.2`。修复后真实网关复测：brief、cast 各 1 次通过，outline 连续 5 次全部合法（5/5，首试通过 4/5，1 次自动修复通过）。
> 进度（2026-12-14）：D3 已完成。`src/engine/validate.ts` 实现 V1–V11 校验（`validateAct` / `validateEnding` / `validateStory` / `checkCastUnique` / `checkOutlineEndings`），`src/engine/graph.ts` 实现 `simulatePaths`（种子《夜半琴声》17 条合法路径：崩解 3 / 坦白 4 / 未寄出的信 3 / 余温 7，无不可达结局）。服务端新增 `POST /api/story/act`、`POST /api/story/ending`：`act` 只带当前幕大纲、最近 2 步路径与上一幕摘要，第 3 幕附结局方向；`ending` 附三幕大纲、全部路径（仅文本）与唯一命中的结局骨架，路由层按 `resolveEnding(state, outline.endings)` 复核 `archetype` / `endingId`，不一致返回 400。`PROMPT_VERSION` 升至 `2026-12-14.3`，`act` / `ending` 为 4096 tokens、45s。客户端新增 `src/net/sse.ts`、`src/net/client.ts`（增量 SSE 解析、`ApiError` 与本地错误码）、`src/net/pipeline.ts`（`generateStory` 七阶段串联、`pickFirst` / `pickLast`、确定性上一幕摘要）；新增 `pnpm m1`（`scripts/m1.ts`）一条命令从前提生成完整三幕 + 结局。`pnpm typecheck`、`pnpm test`（140 项，新增 64 项）、`pnpm build` 均通过。
> 进度（2026-12-14，D3 真实模型验收 M1）：用真实网关执行 `pnpm m1`（前提「保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。」）。`--tone 克制 --pick first`：初版 ending 提示词未带三幕场景，结局场景未复用第 1 幕地点与道具；补上 `<act_plans>` 后复测 63.6s 通过（ending 经 1 次自动修复），路径 `c1a>c2a>c3a`，结局 e_break 崩解《雨停之前》，结局场景 rooftop / railing, rain, clock, key。`--tone 悬疑 --pick last`：首次在 ending 阶段两次输出不完整 JSON（`BAD_JSON`，无 `finish_reason=length`），命令以退出码 1 失败（客户端会收到 `fallback: true` 走种子兜底）；同一命令重试 7 阶段全部通过（act2 经 1 次自动修复），68.5s，路径 `c1c>c2b>c3c`，终值 信任 16 / 压力 62 / 真相 80，结局 e_letter 未寄出的信《琴凳下的纸》，结局场景 rooftop / piano, key, railing, letter（复用了第 1 幕地点与道具）。另对 ending 阶段做 6 次定向复测（种子输入、坦白骨架），6/6 首次成功，均为正常 `stop` 结束。结论：M1 一条命令生成完整三幕 + 结局已跑通，ending 阶段偶发 JSON 不完整属模型波动，由一次修复 + 种子兜底承接。
> 进度（2026-12-14）：D4 已完成。`src/render/` 落地纸剧场渲染器：`palette.ts`（5 套 palette × 5 个 time 的三段天空 + 5 种 mood 光效参数，`buildSceneTheme`）、`layout.ts`（纯函数 `layoutScene`：20 个道具枚举映射到 big / mid / small / wall / band / sky / fx 七类槽位，mulberry32 确定性洗牌与抖动，碰撞检测 `OVERLAP_MARGIN=4`；说话人落在主道具反侧 1/3 且透明度 1，其余角色退到边缘 0.55 / 0.8 缩放；叙述与内心时 3 名角色淡化到 0.5、主角背影入场、聚光收窄到 0.72）、`silhouettes.ts`（tall / small / sharp / soft / sturdy 5 套剪影 + 主角背影 `PLAYER_PATH`）、`props/symbols.tsx`（13 个专属 64×64 符号：要求的 12 个道具中除 rain 走 FX 层外的 11 个 + 种子用到的 poster、umbrella，其余枚举退回 generic 纸片，且只渲染当前场景用到的符号）、`presets/`（rooftop / classroom / corridor / dorm / studio / stairwell 6 个地点预设 + generic 拱券兜底；courtyard / library / gate / busstop 在 D8 前走 generic）、`layers/` 七层（Sky / Backdrop / Props / Light / Characters / FX + 最上层 `SceneFrame` 幕布外框，压在场景边缘之上以保证台口遮挡）、`Scene.tsx` + `scene.css`（指针视差、聚光 600ms 过渡、道具入场 420ms、角色滑入 420ms 错峰 120ms、呼吸 `scaleY 1→1.012` 3.6s 负延迟确定性相位、雨丝 0.8s、浮尘、`prefers-reduced-motion` 降级、grain 叠加 `public/grain.png` 程序生成 128×128 噪声）。`StageView` 接入 16:9 `.stage__frame` 与底部字幕渐变（对白显示说话人名牌，叙述 / 内心切主角背影），`variantSeed = hashString(story.id + ':' + act.id)`。`pnpm typecheck`、`pnpm test`（169 项；新增 `tests/render-layout.test.ts` 17 项 + `tests/render-scene.test.tsx` 12 项，覆盖种子三幕对白 / 叙述布局不重叠、全部地点与 5 套 palette × 5 个 time 渲染、SVG 节点数 < 300）、`pnpm build` 均通过；浏览器目检种子三幕对白 / 叙述与 6 个地点预设 + generic 兜底（classroom 高窗与黑板、studio 窄窗与谱架、dorm 家具已按墙面道具槽位让位）。字体（`public/fonts` 思源宋体 / 霞鹜文楷）尚未放置，当前使用系统回退字体，D6 海报导出前需补齐同源字体（用户确认 D6 前补）。
> 进度（2026-12-14，D4 追加精修）：种子《夜半琴声》剧情加厚——三幕各扩到 8 条节拍（上限），新增周野、陈望对白与伏笔：琴键每晚被擦净、封了三年的琴房钥匙是秦姨给的、周野收起了碎纸、陈望的「不可抗力」与悬而未落的笔；四个结局各扩到 5 条节拍，`e_break` 引语改为「雨停之前，先有人把伞举到了你头顶。」；选项 id、效果、门控与 17 条合法路径保持不变，`docs/13-seed-story.md` 同步。人物建模精修：5 套剪影重绘为多层纸雕（主剪影 + 线稿细节 + 受光面高光，含发型 / 眼镜 / 领带 / 围巾 / 发簪 / 兜帽抽绳 / 胸袋 / 靴底线等），主角背影补颈、领口、脊线与肩褶；`CharacterLayer` 每角色 +2 条路径，场景节点数仍 < 300。`pnpm typecheck`、`pnpm test`（170 项）、`pnpm build` 通过；浏览器完整走通两条路径（余温 `c1a→c2a→c3a` 与 坦白 `c1b→c2c→c3c`，门控选项按阈值显示）。
> 进度（2026-12-14）：D5 已完成。基础库：`src/lib/copy.ts`（界面文案与 `ACT_CN` / `SILHOUETTE_LABELS`）、`params.ts`（`?demo=1` 直达种子舞台、`?premise=` 预填 ≤120 字、`?tone=` 校验）、`storage.ts`（`interlude.session.v1` 预留、`interlude.llm-key.v1` 本机 Key）、`trace.ts`（幕间三行轨迹，每行 22 字取末尾 66 字）、`src/engine/fallback.ts`（`buildFallbackEnding`：四原型内置结局模板，复用第一幕场景，通过 `validateEnding`）；hooks：`useTypewriter`（32ms/字、标点 +90ms、换行 160ms；`skip` 补全；`enabled=false` 或 reduced-motion 直接全文）、`usePrefersReducedMotion`（SSR 视为开启降级）。`shared/constants.ts` 追加 `PREMISE_MAX`、`ACT_TOTAL`、`TIMING`（typewriter / 幕标题 1600ms / 选项 stagger 100ms / 结算 390ms / HUD 滚动 500ms / 幕布 900ms / 幕间最短 1800ms / 手记轮播 2400ms / 429 默认 8s / 落幕上限 5000ms / 提示 4000ms）。`src/store/useStoryStore.ts` 重写：phase 状态机 + `start`（校验后进入排练）→ 排练四阶段 `brief → cast → outline → act1`（失败保留已完成阶段，`retryStage` 续跑；`cancelRehearsal` 回首页保留前提并丢弃迟到响应）→ 第一幕；`choose` 校验可见性 → `applyEffects` → 写 path → 种子 / 重演直接同步换幕，生成剧目则 `choosing` 锁定 390ms 后进入幕间；幕间 `runInterlude` 发 `ActRequest`（带 state、完整 path 与 `buildPreviousSummary` ≤200 字），实时累加 `draft` 供轨迹显示，与最短 1.8s 并行，失败自动重试一次后进入错误态（`retryAct` / `useSeed`）；第三幕末 `resolveEnding` → 预写结局（种子按原型取）直接进结局，否则 390ms 后「落幕中」幕布并请求结局，失败重试一次、整体 ≤5s 超时，失败 / 超时改用内置模板并轻提示；429 按 `Retry-After`（缺省 8s）等待后自动重试一次并给轻提示；自填 Key 以 `x-llm-key` 头随请求发送。组件：`HomeView` + `PremiseComposer`（1–120 字计数、Ctrl/⌘+Enter 开演）/ `ExampleChips`（3 示例）/ `TonePicker`（克制 / 温暖 / 悬疑）/ `SettingsSheet`（自填 Key、演示模式「看预置剧目」）；`RehearsalView` + `RehearsalSheet`（读本 / 选角 / 分幕内容块，选角卡不渲染 `secret`）+ `StageList`（四阶段 ✓ / 呼吸点 / × / 等待）+ `CrewNotes`（三句手记 2.4s 轮播），失败显示「卡住了」+ 重试 / 用预置剧目继续；`StageView` + `ActTitle`（1600ms 幕标题卡）+ `BeatPlayer` / `BeatView`（可见文本逐字 + 读屏整句）+ `ChoicePanel`（390ms 后浮出、stagger、效果方向三角、门控火漆印「解锁」+「因你此前的选择解锁」、点击即锁）+ `StateHUD`（500ms ease-out 滚动、正向暖色 / 负向冷色、±2px 轻震）；键盘 Space / Enter 推进、1–3 选择；`InterludeView`（两侧幕布 900ms 合拢、「幕间 · 第 N 幕编写中」、等宽三行实时轨迹 + 光标，失败卡片「这一幕没写出来」+ 重试 / 预置剧目）；`EndingView`（「落幕中…」幕布、结局正文与引语、心理题材资源提示、再演一次 / 换个故事、种子专属全息结局卡）；`App` 按 phase 切视图并同步 `document.title`；`tokens.css` 增补动效变量、`global.css` 追加 D5 样式与 ≤780px 基础断点。`pnpm typecheck`、`pnpm test`（220 项；新增 50 项：`store-flow.test.ts` 16、`store-e2e.test.ts` 1（真实 HTTP/SSE + 假 OpenAI 兼容服务全流程，约 5s）、`views.test.tsx` 19、`typewriter.test.tsx` 7、`params-trace.test.ts` 7）、`pnpm build`（JS 97.88 kB gzip / CSS 8.28 kB gzip，预算 300 kB）均通过。浏览器目检：首页禁用 / 示例 / 基调 / 设置浮层；无后端时开演 → 排练「卡住了」→ 用预置剧目继续 → 种子三幕（打字机逐字与跳过、HUD 滚动与方向色、信任 62 时第二幕 `c2c` 火漆印解锁可见、第三幕仅 2 选项）→《余温》结局 → 再演一次 / 换个故事；`?demo=1` 直达与 `?premise=&tone=` 预填；取消排练保留前提且迟到响应不生效；用本地假 LLM + 真实 Hono API（不走外网）在浏览器完整走通：开演 → 排练四阶段（读本 / 选角 / 分幕 / 第一幕依次打勾）→ 第一幕 → 幕间（幕布合拢、实时轨迹行、≥2.2s）→ 第二幕 → 幕间 → 第三幕 → 落幕中 → 生成结局《余温》（不显示种子全息卡，含资源提示与两个出口）。未做（按计划留待后续）：`interlude.session.v1` 刷新恢复 / 继续上一场 / 海报导出 / 结局折线与生成剧目结局奖励卡（D6）；导演视图（D7）；完整移动端适配（D8）；字体仍为系统回退，待用户 D6 前补思源宋体 / 霞鹜文楷 woff2。
> 进度（2026-12-15）：D6 已完成。字体同源：`public/fonts/` 放入思源宋体（Noto Serif SC 600 / 700）与霞鹜文楷（LXGW WenKai 400）子集 woff2（GB2312 一级汉字 3755 + 符号区 + ASCII + 种子剧本与源码用字共 4552 字符，各约 0.85–0.95 MB，附 OFL 许可 `OFL-NotoSerifSC.txt` / `OFL-LXGWWenKai.txt`，从官方 OFL 源下载后子集化生成）；`src/styles/fonts.css` 定义 `@font-face`（`font-display: swap`），`index.html` preload 700 与文楷 400，`src/main.tsx` 引入。结局页：`EndingView` 改为双栏——奖励区（种子剧目保留 `HoloCard` 全息结局卡，`.ending--reward`；生成剧目改为 16:9 场景奖励卡 `ending-reward-card`，用 `<Scene paused />` 复用结局场景 + 「原型 · 片名」说明）+ 右侧 `EndingCard`（纸面卡：胶带、题头、结局标题 + 圆形印章、引语、`CastRow` 三枚纸雕剪影与姓名）与 `StateChart` 状态折线（`src/engine/trend.ts` 的 `buildTrendSeries` / `trendPoints` / `polylinePoints` / `trendY`：信任 / 压力 / 真相三系列从 50 起、每次选择一个圆点；屏幕色 `#c9a86a` / `#d4553f` / `#7e9aa6`，纸面色 `#8a6f3f` / `#9e3325` / `#4f6a74`，SVG 全部用字面量属性着色以兼容 html-to-image 深克隆）+ 图例；底部 HUD、资源提示与「保存海报 / 再演一次 / 换个故事」。海报：`PosterFrame`（`POSTER = { width: 1080, height: 1440, viewWidth: 540, viewHeight: 720, scale: 0.5, pixelRatio: 2 }`；离屏 `.poster-stage` 固定 0×0 → `.poster-host` 540×720 → `.poster` 1080×1440 `scale(0.5)`，再按 `pixelRatio: 2` 导出 1080×1440；外框、报头「幕间 Interlude」、片名、结局标、印章、引语、三剪影、纸面折线、三枚数值印、页脚「幕间 Interlude · 一句话，一出戏」与日期）；`src/lib/poster.ts`：`waitForPosterFonts`（思源宋体 700 / 600、文楷 400 + `document.fonts.ready`）→ `toPng(host, { pixelRatio: 2, width: 540, height: 720, cacheBust: true })` → 下载 `幕间-${片名}-${结局}.png`（`sanitizeFileNamePart` 控制字符与非法字符换 `_`、压缩空白、空名回退「未命名」）；`nextPaint` 等 rAF 两帧并以 `NEXT_PAINT_FALLBACK = 120` ms `setTimeout` 兜底，防止预览窗口失焦不回调 rAF 时导出挂起；导出中按钮「正在导出…」`aria-busy` 锁定，成功「海报已保存」、失败「海报没导出成功，再试一次」。持久化（`src/lib/session.ts` + `useStoryStore`）：`interlude.session.v1` 只存 `stage / interlude / ending`（`SavedSessionSchema` + 不变量校验；`choosing` 期间不存，`endingPending` 且无结局时允许存），store 订阅 500ms 防抖写盘（`SESSION_DEBOUNCE`），`reset()` 清存档并取消防抖；启动 `loadStoredSession()` 解析或版本校验失败则丢弃并清键，轻提示「上一场无法恢复」；写入失败（无痕 / 配额）只提示一次「本次进度只保存在当前页面」；首页 `ResumeBar` 显示「《片名》 上一场还没演完 · 继续」，或已落幕的「《片名》 上一场已落幕」+「重看结局 / 再来一部」；`resume()` 对 `stage` 回到原幕原拍，对 `interlude` 重新请求当前幕，对 `ending` 有结局直接显示、没有则重新请求（预写结局按原型取）。`pnpm typecheck`、`pnpm test`（279 项，25 个文件；新增 59 项：`tests/trend.test.ts` 10、`tests/poster.test.ts` 14、`tests/session.test.ts` 22、`tests/ending.test.tsx` 10，`tests/views.test.tsx` 改为 D6 断言并新增 `ResumeBar` 3 项）、`pnpm build`（JS 339.49 kB / gzip 107.23 kB；CSS 50.25 kB / gzip 10.09 kB；`dist/fonts/` 含 3 个 woff2 与 2 份许可）均通过。浏览器验收：思源宋体 700 与文楷 400 预加载并生效（600 按需）；`?demo=1` 第一幕推进到 5/8 后写入存档，回 `/` 出现继续条，点击回到同一拍、HUD 50/50/50；走完种子路径进入《余温》结局页（全息卡 + 结局卡 + 三线 12 点折线 + 图例 + 三按钮），点「保存海报」491ms 后触发下载 `幕间-夜半琴声-余温.png`（1080×1440 PNG，约 1.08 MB，样例见 `docs/assets/d6-poster-sample.png`），版式完整不塌，导出后「海报已保存」、按钮复位、`.poster-stage` 卸载；刷新 `/` 出现已落幕继续条，重看结局回到结局页，再演一次回到第一幕 1/8、HUD 50/50/50；换个故事回首页并清空 localStorage；写入损坏存档后刷新提示「上一场无法恢复」并清键；用本地假 LLM + 真实 Hono API（不走外网）完整走通生成剧目：开演 → 第一幕选择 → 存档进入 `interlude` → 回首页继续 → 重新请求进入第二幕 → 第三幕 → 生成结局《余温》（16:9 场景奖励卡，无全息卡）→ 保存海报导出 `幕间-夜半琴声-余温.png`（1080×1440）；484px 窄屏目检种子结局页单列不溢出、三按钮同排；首页继续条在 ≤780px 回到文档流，不与标题重叠。
> 进度（2026-12-15）：D7 已完成。数据与轨迹：`shared/constants.ts` 新增 `TRACE_MAX = 30`、`TRACE_EXCERPT_MAX = 140`；`shared/schema.ts` 新增 `TRACE_STAGES` / `TRACE_OUTCOMES` / `TraceEntrySchema`（id、stage、actIndex?、outcome ok / error / fallback、ms、attempts、model?、promptVersion?、excerpt ≤200、error? ≤300、at）；`src/lib/trace.ts` 追加 `summarizeRawOutput`（控制字符与空白折叠、按 140 字截断加省略号）、`traceStageLabel`、`formatTraceMs`、`traceOutcomeLabel`（首次通过 / 修复 N 次后通过 / 失败 / 改用内置模板）、`summarizeTrace`（条数、修复次数、失败数、成功耗时合计）；`src/lib/session.ts` 的 `SavedSessionSchema` 增加 `trace`（最多 30 条，缺省 `[]`，旧存档可解析）。store：`directorOpen` / `toggleDirector(open?)`、`trace`、`useSeedFallback()`（切种子并轻提示「信号不稳，已切换到预置剧目」）；`callStage` 采集原始流式输出（最多 280 字）生成摘要，`traced()` 成功记 ok、失败（非 ABORTED 且仍为当前代次）记 error（`attempts` 固定 1，`ms` 为客户端自发起起的耗时，`error` 取归一化后的错误消息）后照常抛出；结局两次失败 / 超时除 error 外再记一条 `fallback`（`attempts` 失败 2 / 超时 1，`error` 为 `endingFallbackReason` / `endingTimeout`）；`start()` 清空轨迹，`restart()` / `useSeed()` 保留轨迹，`reset()` 清空轨迹并关闭导演视图，`resume()` 恢复存档轨迹；`trace` 随会话防抖写入 `interlude.session.v1`。组件：`DirectorToggle`（「导演 D」按钮，`aria-haspopup="dialog"` / `aria-expanded`）；`DirectorOverlay` 用 `React.lazy` + `Suspense` 独立分包（`assets/DirectorOverlay-*.js` 13.12 kB / gzip 3.79 kB），右侧 560px 抽屉 + 舞台变暗（视图 `scale(0.96)` + `brightness(0.58) saturate(0.85)`），四区块——`StructureGraph`（三列三幕、节拍与选项、效果数值、当前幕高亮、门控「解锁 / 锁定」+ 阈值、已选标记、结局分布 `simulatePaths` 与不可达结局告警「结局分布异常：… 不可达」）、`CastPanel`（身份 / 想要 / 声线 / 秘密，秘密只在导演视图可见）、`StateBars`（三条进度条 + 62 / 75 / 68 阈值线）、`TraceTimeline`（最新在上：阶段、结果、耗时、重试次数、模型、prompt 版本、时刻、原始输出摘要、错误信息，以及进行中行与流式草稿尾）；头部显示模式（现场生成 / 预置剧目 / 排练中）与摘要行「本次生成 N 次 · 修复 M 次 · 合计 X s」。入口与键盘：任意阶段可开（首页、排练、舞台、幕间、结局页均有导演按钮）；`D` 开关（输入框内、带修饰键、连按与其它模态框打开时忽略），`Esc` 与点遮罩关闭；打开时焦点移到关闭按钮、关闭后还原，舞台打字机通过 `useTypewriter` 的 `paused` 选项暂停（`pendingTypewriterSteps`），`Space` / 点击画面与数字键在导演视图打开时不生效；≤1023px 抽屉全屏。错误态：`ErrorSheet` 统一排练失败与幕间失败的展示（标题、消息、明细、`错误码 · CODE`、卡在哪一步、提示、重试 / 用预置剧目继续）；`ErrorBoundary` 重写为 `ErrorScreen`（「舞台出了点状况」+ 重试 / 回首页），按 phase 重置并外包导演视图（「导演视图出了点状况」+ 重试 / 关闭），渲染错误不再白屏；排练失败「用预置剧目继续」改走 `useSeedFallback()`（浏览器验收时发现原本走 `useSeed()` 不出轻提示，已修）。`pnpm typecheck`、`pnpm test`（29 个文件 / 337 项；新增 `tests/trace.test.ts` 7、`tests/store-trace.test.ts` 13、`tests/director.test.tsx` 24、`tests/errors.test.tsx` 10，`tests/typewriter.test.tsx` 新增 `pendingTypewriterSteps` 与 `paused` 5 项）、`pnpm build`（JS `index` 349.71 kB / gzip 111.23 kB + `DirectorOverlay` 13.12 kB / gzip 3.79 kB；CSS 67.99 kB / gzip 12.75 kB）均通过。浏览器验收（本地假 LLM + 真实 Hono 进程同源托管 `dist`，不走外网）：种子舞台 `D` 打开导演视图四区块齐全（预置剧目、阈值 62 / 75 / 68、结局分布 3 / 4 / 3 / 7、轨迹空态），打开期间打字暂停且 `Space` / 点击画面不推进，`Esc` 关闭后继续；完整生成流程中依次看到排练中（模式「排练中」、已完成的读本 / 选角 / 分幕轨迹、「正在写第一幕…」实时行）、幕间「正在写第二幕…」+ 草稿尾、第二幕「周野，你来说 解锁（信任 ≥ 62）」与第三幕「陪我去一趟心理中心，现在 解锁（真相 ≥ 68）」、落幕中「正在写结局…」，结局页导演视图 7 条轨迹（读本 / 选角 / 分幕 / 第一幕 / 第二幕 / 第三幕 / 结局，含耗时、模型、prompt 版本、输出摘要）与「本次生成 7 次 · 修复 0 次 · 合计 14.7 s」，`DirectorOverlay` 分块按需加载、控制台无报错；假 LLM 持续 500 时排练 ErrorSheet 显示「卡住了 / 模型服务返回错误 / 上游状态码 500 / 错误码 · LLM_HTTP / 卡在「读本」」与重试 / 用预置剧目继续，后者切到种子舞台并轻提示「信号不稳，已切换到预置剧目」，导演视图「预置剧目」模式保留 1 条失败轨迹（读本 · 失败 · 7 ms · 模型服务返回错误）；首页导演按钮可开、输入框内按 `D` 不触发、`D` 再按关闭；484px 窄屏导演抽屉全屏 484×800 不溢出。未做（按计划留待后续）：newspaper 皮肤、第二 / 三个种子、全链路降级与 375px 完整移动端适配（D8）；E2E、性能、部署（D9）。

> 进度（2026-12-15）：D8 已完成。主题：`src/lib/settings.ts`（`THEMES = ['theatre','newspaper']`、`readSettings` / `writeSettings` / `applyTheme`，`interlude.settings.v1`，损坏或非法值回落默认；`applyTheme` 写 `<html data-theme>` 并同步 `color-scheme`，无 `document` 时静默）；`main.tsx` 渲染前应用本机主题，`App.tsx` 订阅 `theme` 持续同步；store 新增 `theme` / `setTheme(theme)`（非法值忽略，持久化并同步 DOM，不入播放存档）；`SettingsSheet` 重写为「主题（纸剧场 / 旧报纸 单选 + 色块 swatch）→ 模型 Key → 演示模式（三种子按钮，点击即关浮层开演）」；`SceneFrame` 拆为 `TheatreFrame`（原红丝绒幕布，`data-frame="theatre"`）与 `NewspaperFrame`（`data-frame="newspaper"`：报头「幕间日报 / 第一版 / 三幕短剧特刊」、上下双线 / 三线、网点边条、左右竖排 `INTERLUDE DAILY · 2026`、页脚「幕间 Interlude · 一句话，一出戏 / 本版责编：剧组」、四角红色裁切线、网点与折痕底纹）；`Scene` 接 `skin?: 'theatre' | 'newspaper'` 与根节点 `data-skin`，`StageView` / `EndingView` 按 store `theme` 传皮肤，结局奖励卡用报纸场景、`StateChart` 切 `variant="paper"`；`scene.css` 追加 `.scene[data-skin='newspaper']`（sepia 滤镜、网点 + 折痕 + 四角泛黄叠加、名牌宋体）；`global.css` 追加 D8 段：设置主题选择器 / 种子列表样式、`:root[data-theme='newspaper']` 全量覆盖（纸底细网点、宋体正文、等宽小字类、印泥红强调、报头式首页、纸面舞台 / 字幕 / HUD / 选项、幕布改翻页 `page-turn-left/right`、结局页与状态轨迹、导演抽屉浅纸面、排练 / 幕间 / 错误卡片）与 ≤480px 移动端段（主题单列、浮层滚动、字幕 15px 且高度压到画面约 44%、选项仍在画面下方不遮挡、结局底部按钮整行）。种子：新增 `src/data/seeds/bus.json`《最后一班校车》（`seed-bus`，校园悬疑，苏禾 / 林遥 / 老许，三幕 busstop 雨夜 → gate 夜 → busstop 黎明；结局 车门之外 / 到站之前 / 半张车票 / 照常回家）与 `desk.json`《第七个工位》（`seed-desk`，职场，沈默 / 唐洁 / 姜博，gate 日 → corridor 日 → stairwell 夜；结局 凌晨三点 / 两个名字 / 草稿箱 / 照常打卡）；`src/lib/seed.ts` 重写为 `SEED_IDS` / `loadSeed(seedId = DEFAULT_SEED_ID)` / `SEED_LIBRARY` / `matchSeedByGenre`（精确匹配 genre，否则《夜半琴声》）/ `matchSeedByPremise`（校车 / 职场关键词）；三份种子共用同一数值骨架，穷举 17 条合法路径，四结局可达 3 / 4 / 3 / 7，均通过 Zod、`validateStory`、`validateEnding`、`simulatePaths`，新种子全部用字纳入字体子集。地点预设：新增 `Courtyard`（教学楼窗格、树冠、路灯、长椅）、`Library`（四列高书架书脊合并为 4 条 path、梯子、长桌、绿罩灯）、`Gate`（门柱门楣、公告牌、滑动栅栏、保安亭）、`Busstop`（远景街景、远处车灯、雨棚长椅、站牌、积水、路沿）；10 个地点全部有专门预设，`Generic` 仅作未知地点兜底，所有地点与种子三幕节点数 < 300。参数：`src/lib/params.ts` 支持 `?seed=bus|desk|piano`（或完整种子 id），仅配合 `?demo=1` 选择预置种子，缺省《夜半琴声》，非法值忽略。降级全链路：`isOffline()` 读 `navigator.onLine === false`；断网开演 → 按前提关键词选种子直接入舞台，不请求模型，轻提示「网络不可用，已进入演示模式」；排练失败 → 断网立即切种子，否则首次进错误态，错误态里重试再失败（同一次排练累计 2 次失败）自动 `useSeedFallback()`；幕间两轮尝试失败后 → 断网或错误态重试再失败自动 `useSeedFallback()`（整场切到种子从第一幕重演）；`useSeedFallback(seedId?)` 显式 id 优先，其次按 `brief.genre`（排练看读本结果，其余看当前剧目），还没有读本时按前提关键词；失败计数在成功进入舞台 / 新幕间及 `start` / `cancelRehearsal` / `useSeed` / `restart` / `reset` 清零，`retryAct` 保留；结局仍走内置模板兜底；`COPY.errors.rehearsalHint` / `interludeHint` 去掉《夜半琴声》字样。`pnpm typecheck`、`pnpm test`（30 个文件 / 358 项；新增 `tests/d8-theme-fallback.test.tsx` 13 项，`tests/seed-paths.test.ts` 新增 6 项三类种子校验 / 四结局可达 / genre 与前提匹配，`tests/params-trace.test.ts` 新增 `?seed=` 1 项，`tests/render-scene.test.tsx` 改为 10 个地点均走专门预设并新增皮肤 1 项）、`pnpm build`（JS `index` 390.10 kB / gzip 122.62 kB + `DirectorOverlay` 13.12 kB / gzip 3.79 kB；CSS 90.53 kB / gzip 15.84 kB）均通过。浏览器验收（本地静态托管 `dist`，`/api/*` 固定 502 模拟模型不可用，不走外网）：首页设置浮层切到旧报纸 → `data-theme="newspaper"`、`color-scheme="light"`、`interlude.settings.v1` 落盘、刷新保留；设置里三种子按钮直接开演《最后一班校车》/《第七个工位》；报纸主题首页（报头双线 + 网点纸底 + 纸面输入面板）、舞台（「幕间日报」外框、纸面字幕、HUD、选项）、从第一幕一路玩到《照常回家》结局（奖励卡报纸印刷风、状态轨迹纸面配色、底栏按钮）、导演抽屉（浅纸面、结构三列、结局分布 3 / 4 / 3 / 7）；`?demo=1&seed=desk` 第一幕 gate、第二幕 corridor；在线开演校车前提 → 排练「卡住了（LLM_HTTP）」→ 点重试再失败 → 自动切到《最后一班校车》第一幕并轻提示「信号不稳，已切换到预置剧目」；断网（`navigator.onLine = false`）开演职场前提 → 直接进入《第七个工位》并提示「网络不可用，已进入演示模式」，全程无 `/api/` 请求；375×812 移动端：首页、设置浮层（主题单列、浮层可滚）、舞台与选项（选项在画面下方无重叠、无横向溢出）、三幕演到结局（各屏 `scrollWidth = 375`）、导演抽屉全屏三列不溢出；切回纸剧场主题复核无回归，控制台仅两条预期 502。未做（按计划留待后续）：E2E、性能、部署（D9）；演示截图与录屏材料（D10）。

> 进度（2026-12-15）：D9 已完成，并已上线 https://mujian.lokumi.cloud。E2E：新增 `tests/e2e-d9.test.ts`（7 项，真实 HTTP/SSE + 假 OpenAI 服务，不 mock 网络层）与 `tests/helpers/e2e-harness.ts`：四条验算路径 A 坦白 / B 余温 / C 崩解 / D 未寄出的信各自 7 次上游调用、终值 74/32/88、38/52/30、38/88/54、54/60/80 与 `validateStory` 通过；慢网限速（上游 6 片 ×55ms + 服务端 25ms 心跳交错，幕间草稿累积后正常进入第二幕）；第二幕生成中断网（两次尝试失败后按体裁切《最后一班校车》从第一幕重演，提示 `seedFallback`，无新增上游请求）；幕间刷新（存档快照恢复后重新请求当前幕，不重复扣状态，上游序列 brief/cast/outline/act1/act2/act2）。性能：`scripts/check-bundle.mjs` + `pnpm check:bundle`（首屏 JS gzip 119.52 kB ≤ 300 kB 预算；1 个懒加载 chunk `DirectorOverlay-*.js` 4.78 kB gzip；首屏 CSS 15.33 kB gzip；三部种子已打包）；SVG 节点数实测 168–209（`tests/render-scene.test.tsx` 断言每个地点 / 皮肤 < 300）；浏览器彩排 3 次（`dist` + 真实 Hono 单进程 + 本地假 OpenAI 注入延迟，临时服务已删）：① 标准延迟（brief 1.1s / cast 0.9s / outline 1.0s / act 1.6s / ending 1.4s，路径 A）：首屏可玩 load 93ms、点击开演→第一幕 4.77s、选择→第二幕 2.23s / 第三幕 2.22s（幕间→下一幕 1.81s）、选择→结局 1.88s（ending 1.47s）、海报导出 1.06s、纯机器流程约 15.0s；② 慢网延迟（2.6 / 2.2 / 2.4 / 3.2 / 2.8s）：首屏可玩 10.61s、选择→第二幕 3.63s / 第三幕 3.66s、选择→结局 3.25s（ending 2.85s）、海报导出 1.06s、纯机器流程约 25.1s；③ 种子演示 `?demo=1&seed=bus`：首次可玩 81ms、0 个 `/api` 资源、幕切换 12.8ms / 9.1ms、结局出现 5.4ms、海报导出 1.07s，三幕 SVG 节点 179 / 173 / 191；另实测幕间刷新：刷新后首页显示「继续」，恢复即重新进入幕间，1.82s 后进入第二幕，状态 38/62/50、路径仅 1 条（未重复扣减）。部署：`server/lib/env.ts` 新增可选 `TLS_CERT_PATH` / `TLS_KEY_PATH` / `HOST` 与 `tlsConfigOf`；`server/index.ts` 两者同时配置时用 `node:https` 的 `createServer` 起直接 HTTPS 并优雅退出；`server/app.ts` 在 HTTPS 直连或 `X-Forwarded-Proto: https` 时下发 HSTS；`tests/server-tls.test.ts`（3 项，自签证书 fixture `tests/fixtures/tls/`）；`scripts/smoke.ts` + `pnpm smoke [baseUrl] [--llm]`（7 项只读健康检查，`--llm` 再跑五端点；已在本地实例跑通全部 12 项）；`pnpm verify` 串起 typecheck / test / build / check:bundle；新增 `Dockerfile`、`.dockerignore`、`deploy/Caddyfile`、`deploy/mujian.service`、`docs/14-deployment.md`，并更新 `docs/09-api-contract.md` 环境变量、`docs/02-architecture.md` §9、`docs/README.md`。测试总计 32 文件 / 368 项通过；`pnpm build`：index 390.10 kB（gzip 122.62 kB）、CSS 90.53 kB（gzip 15.84 kB）、DirectorOverlay 13.12 kB（gzip 3.79 kB）、143 modules。线上部署（2026-12-15，用户域名 lokumi.cloud）：选定子域 https://mujian.lokumi.cloud，用本机既有 cloudflared 创建独立隧道 `mujian`（527c0a18-3709-4d0d-8cd5-f6569780a5f7，与既有 blog 隧道互不影响）并添加 DNS CNAME；新增 `deploy/cloudflared.yml`（mujian.lokumi.cloud → http://127.0.0.1:8795）与 `deploy/start-online.ps1`（隐藏窗口启动生产服务 `PORT=8795 HOST=127.0.0.1 NODE_ENV=production pnpm start` 与隧道，日志写入 `%LOCALAPPDATA%\mujian\`）。线上验证：`GET https://mujian.lokumi.cloud/api/health` 返回 `{"ok":true,"promptVersion":"2026-12-14.3"}`，响应含 HSTS max-age=31536000、nosniff、no-referrer；`pnpm smoke https://mujian.lokumi.cloud` 7 项只读检查全部通过（`/api/config` model=workbuddy-ai/deepseek-v4.1-flash、demoMode=false、hasServerKey=true，无密钥泄露；首页、静态资源、SPA 回退、404、五端点空体 400 均通过）。未在线上执行 `--llm` 完整生成（避免消耗模型额度；五端点完整链路已在本地假模型验证）；线上实例运行在本机，关机 / 重启后需重跑 `deploy/start-online.ps1`。演示材料（录屏、截图、A4、README、备份）留到 D10。
> 进度（2026-12-15）：D10 的代码、材料与浏览器验收已完成（3 分钟录屏、U 盘 / 云盘备份与实际提交需用户执行）。角色：`src/render/silhouettes.ts` 保持原有导出并新增 `SILHOUETTE_FACES`（5 套正面五官：眉、眼点、鼻、嘴，单 path，5 套互不相同）、`SILHOUETTE_BACK_PATHS` / `SILHOUETTE_BACK_DETAILS` / `SILHOUETTE_BACK_HIGHLIGHTS`（后脑短发 / 发髻 / 兜帽、后领、背缝、后开衩、鞋底，无五官），5 套正面主剪影重画（独立手臂 / 袖子、衣身结构），soft 袖子路径修正；`CharacterLayer` 说话人画正面并追加唯一一条 `.scene__actor-face`，其余角色画背面，actor 节点增加 `data-facing="front" | "back"`；叙述 / 内心时 3 个 actor 全为 `back` 且无 face，主角背影不变；`CastRow` 的结局卡 / 海报剪影同步带正面五官。种子：新增 `src/data/seeds/zero.json`《零点协议》（`seed-zero`，科幻，陆沉 / 程砚 / 韩震，三幕 corridor·neon → library·noir → rooftop·cold，结局 静默重启 / 零点之后 / 离线日志 / 照常值守）与 `overtime.json`《加时赛》（`seed-overtime`，成长，江野 / 裴锐 / 秦川，三幕 studio·neon → stairwell·cold → gate·warm，结局 退赛声明 / 一起上场 / 未交的声明 / 明年再来），均为男性向、不带 `contentNote`；`src/lib/seed.ts` 的 `SEED_IDS` 扩为五部，`PREMISE_HINTS` 增加 零点 / 主控 / 协议 → 零点协议、决赛 / 决胜局 / 战队 / 电竞 / 加时赛 → 加时赛；`src/lib/params.ts` 支持 `?seed=zero|overtime`（及完整 id）；`scripts/check-bundle.mjs` 校验五部种子标题与 id 已打包。测试：`tests/render-layout.test.ts` 新增「5 套剪影正 / 背面两版」1 项，`tests/render-scene.test.tsx` 三幕对白 / 叙述 / 剪影覆盖测试改为断言 `data-facing` 与 face 数量，`tests/seed-paths.test.ts` 扩为五部（逐部 `validateStory` / `validateEnding` / `simulatePaths` 四结局可达，新增新两部标题 / genre / 无 `contentNote` / 人物 / 结局 / genre 与前提匹配），`tests/params-trace.test.ts` 增补 `zero` / `overtime`，`tests/d8-theme-fallback.test.tsx` 设置页循环五部种子、无读本降级用例 genre 由「成长」改「温情」；`pnpm verify` 通过：33 文件 / 381 项测试，`pnpm build` 首屏 JS gzip 127.31 kB（预算 300 kB）、首屏 CSS gzip 15.37 kB、`DirectorOverlay-*.js` gzip 4.78 kB、五部种子已打包 ✓。浏览器验收（Edge headless + CDP + 本地假 LLM + 真实 Hono 同源托管 `dist/`，临时服务于验收后删除，0 console error / 0 exception）：`?demo=1&seed=zero` 第一幕第 4 拍程砚（sharp）正面 + 陆沉（tall）/ 韩震（sturdy）背面、faces=1；`?demo=1&seed=overtime` 第一幕第 4 拍江野（tall）正面 + 裴锐（sharp）/ 秦川（sturdy）背面、faces=1；《夜半琴声》`?demo=1` 按 c1b → c2c（第二幕「周野，你来说」带火漆印「解锁」与「因你此前的选择解锁」）→ c3c →《把话说出口》结局页，点击「保存海报」真实下载 `幕间-夜半琴声-把话说出口.png`（1080×1440，约 1.2 MB）并提示「海报已保存」；首页 → 填前提 → 排练单（读本 / 选角完成、正在分幕）→ 第一幕流程正常。材料：新增根目录 `README.md`（在线地址、功能、五部种子、快速开始、环境变量、脚本、架构 mermaid、部署、截图与文档索引）、`docs/15-a4.md`（一页 A4 说明）、`docs/assets/screenshots/01-home.png`（1600×1000）、`02-rehearsal.png`（1600×1000）、`03-stage.png`（1600×1000）、《04-gate.png》（1600×1072 整页）、`05-ending.png`（1600×1772 整页）、`05-ending-poster.png`（1080×1440 真实导出）；更新 `docs/06-scene-renderer.md` §6、`docs/13-seed-story.md` §5、`docs/14-deployment.md`、`docs/10-demo-pitch.md` §6、`docs/07-frontend-design.md`、`docs/README.md`、`docs/12-testing.md`；新增 `docs/16-teleprompter.md`（3 分钟录屏提词卡，已接入 `docs/README.md`、`docs/10-demo-pitch.md` 与根 `README.md`）。收尾巡检补齐 `tests/render-scene.test.tsx` 五部种子逐幕回归（15 幕节点数 170–249）、`tests/ending.test.tsx` 海报日期用例（种子取导出当天），`scripts/check-bundle.mjs` 日志只列片名，并同步修正 `docs/02` 技术选型与目录树、`docs/08` 字体分发说明、`docs/13` 加时赛结局场景与前提匹配正则（去掉「协议」「指令」「冠军」等通用词）、`docs/04` / `docs/03` 示例 effects。待用户完成：3 分钟演示录屏（规格见 `docs/10-demo-pitch.md` §6）、备份到 U 盘与云盘、按赛道要求提交。

> 进度（2026-12-15，GitHub Pages）：仓库已上传 GitHub 公开仓库 https://github.com/Bronsan/mujian；`.env` 不入库，`.env.example` 改为占位符，`holo_work/` / `holo_cards/` 忽略。新增 `.github/workflows/deploy-pages.yml`（`main` 推送自动构建，`VITE_STATIC_DEMO=1`，`index.html` 复制为 `404.html` 并写 `.nojekyll`）与 `public/CNAME`；GitHub Pages 自定义域指向 `mujian.lokumi.cloud`，Cloudflare DNS 的 `mujian` CNAME 改为 `bronsan.github.io`（DNS only）。新增静态演示模式（`src/lib/static-mode.ts`、首页说明、开演按前提关键词直接切种子）与 `tests/static-demo.test.ts`（3 项）；`pnpm verify` 33 文件 / 381 项通过。完整 Node 版仍在本机 `127.0.0.1:8795`（Tunnel 配置保留，CNAME 改回即可切回）。

> 进度（2026-12-16，D11 国赛优化）：调研 2026 传智杯 AI 创新应用挑战赛（Vibe Coding）规则与评分维度（过程可复现与演进链路 25%、解题有效性与实用价值 25%、方法创新性与意图控制 20%、工程质量与架构设计 15%、用户体验与产品精细度 15%）及国赛表单要求（网盘完整作品、在线作品介绍 7 项、B 站/抖音视频链接、原创声明，截止 2026-12-27 15:00）。视觉与美术：`tokens.css` 改为 Ink & Ivory（参考 Winc 主题的暖纸/墨黑/克制橙与等宽小标签），`global.css` 追加 D11 段（首页报头、面板窗口头、编号步骤、统计条、舞台等宽 HUD、门控印章不遮字、顶栏不换行），`fonts.css`/`index.html` 加入 JetBrains Mono 400/500（Latin 子集各约 21 KB）；`silhouettes.ts` 全部重绘（5 套正/背面 + 主角背影，新增 `SILHOUETTE_SHADOWS` / `SILHOUETTE_BACK_SHADOWS` / `PLAYER_SHADOW`），`CharacterLayer` 五层叠绘 + 投影/轮廓光，`CastRow` 同步暗面；`palette.ts` 5 套调色重调并新增 `glassDeep`/`haze`/`floorLight`；`SkyLayer`/`BackdropLayer`/`LightLayer`/`scene.css` 加天空光晕、三层云、地面光池、大气雾、环境光、双主光锥、镜头光晕；10 个地点预设全部重绘；`props/symbols.tsx` 重写并减细线宽 + 道具投影；`SceneFrame` 幕布收边。国赛材料：新增 `docs/17-submission-guide.md`、`docs/18-ai-collaboration.md`、`docs/19-national-tech-doc.md`、`docs/20-submission-intro.md`、`public/intro.html`（在线作品介绍）、`public/submission/` 六张新截图、`deploy/package-submission.ps1`；`docs/10` §10 与 `docs/16` §6 改为 5–8 分钟国赛版脚本（含 ≥2 分钟 AI 协同复现）。测试：新增 2 项 D11 回归 → **33 文件 / 383 项**；节点数 210–258（< 300）；首屏 JS gzip 133.21 kB、CSS gzip 17.51 kB、DirectorOverlay 4.78 kB；六张截图重拍（首页/排练/舞台/门控/结局/海报）。待用户完成：3 分钟或国赛版录屏并上传 B 站/抖音、运行打包脚本上传网盘、填写表单（12-27 15:00 前）；GitHub Pages 自定义域 HTTPS 证书仍在等待 GitHub 签发（HTTP 静态站正常）。

> 进度（2026-12-16，D12 首页改版）：按反馈「首页排版有问题、没学到 Winc 的设计与动效」重做首页。重新研究 Winc `Base.css` / `Home.css` 的完整设计语言（`#f7f6f1` 暖纸、hatch 页边斜线、sticky 毛玻璃顶栏、居中大字宋体 hero、胶囊按钮、窗口 chrome、1.06s 步进光标、`cubic-bezier(.33,1,.68,1)` 缓动与 reveal），新增 `src/components/home/HomePreview.tsx`（真实种子 `Scene` 循环三幕 + 逐字台词 + HUD），`HomeView.tsx` 重写为浅色编辑台落地页（hero + 剧目工作台窗口 + 三特性卡 + 数字带 + 五部种子列表 + 页脚），`global.css` 追加 D12 段（含 ≤1040 / ≤880 / ≤640 响应式与 `prefers-reduced-motion` 降级）；修复旧首页 100vh 裁切；1440×1000 / 1366×768 / 1024×768 / 768×1024 / 390×844 无横向溢出，表单 / 示例 / 基调 / 设置浮层交互正常。`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 136.62 kB、CSS gzip 22.10 kB、DirectorOverlay 4.78 kB；`01-home.png` 与 `public/submission/01-home.png` 重拍（1600×1220）。

> 进度（2026-12-16，D14 全量巡检与动效升级）：回应「再检查功能性 / 安全性 / 优美性 / 可玩性并学习行业优秀项目，尤其动画」。跑测：`pnpm verify` 33 文件 / 383 项通过；本地 `pnpm smoke` 7 项通过。安全：`pnpm audit --prod` 查出 zod（高）与 @hono/node-server（中）各 1 个通告，升级到 `zod 4.6.7` / `@hono/node-server 2.1.13`（`PathEntry.effects` 改 `z.partialRecord`），audit 0 漏洞；`server/app.ts` 新增 `X-Frame-Options: DENY`、`Permissions-Policy`、同源 CSP（`base-uri 'self'` 兼容 html-to-image），生产实测首页 / 种子流程 / 海报导出控制台 0 error。调研 Awwwards SOTD 2025 设计模式与游戏 UI 动效规范，落地 D14：选项数字角标 + 按键提示 + `aria-keyshortcuts`、HUD `+N/-N` 浮字（`StateHUD.tsx`）、火漆印盖章回弹、节拍进度条（`StageView.tsx`）、结局编舞 + 状态折线描线生长 + 印章弹入、排练 / 幕间错峰入场、首页标题遮罩上推与「开始写一句前提」聚焦输入框、舞台按压反馈与说话人五官淡入；`prefers-reduced-motion` 全量降级。首屏 JS gzip 150.92 kB、CSS gzip 23.61 kB、DirectorOverlay 4.78 kB。文档 02/08/14/15/18/19/20 与 `public/intro.html` 已同步，提交包重建。

> 进度（2026-12-16，D15 动画细化）：继续优化动画——每幕开场新增 `.stage__curtain` 红丝绒幕布拉开（1.05s `cubic-bezier(.77,0,.18,1)`，与幕布合拢同母题，旧报纸 / 减少动效隐藏）；首页顶栏下滑收起 / 上滑回来（0.28s），工作台窗口 `.home__tilt` 指针微视差（±0.8° / ±0.55°，rAF，触屏与减少动效禁用），种子行箭头 hover 右移；舞台顶栏 / 提示区入场、设置浮层 `sheet-in-v2`、导演视图区块与轨迹错峰 + 状态条 `scaleX` 生长、排练当前阶段呼吸光环、切换说话人轮廓光轻亮 + 五官淡入。`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 151.23 kB、CSS gzip 24.30 kB、DirectorOverlay 4.78 kB；docs/08 增 D15 动效说明，提交包重建。

> 进度（2026-12-16，D16 交互与留存）：按反馈完成四项——① 继续优化动画：芯片批次切换淡入、收藏胶囊 / 品牌 hover 微动效，延续 D15 幕布、视差、错峰与遮罩动效；② 页面文字不可选中：`#root`/`.app` `user-select:none`（输入框 / 文本域恢复可选可编辑）；③ 多塞内容用于测试：首页新增 3 句 `examplePool` 与「换一批灵感 ↻」轮换、HomePreview 扩为《夜半琴声》+《零点协议》六幕循环、剧组手记扩为 5 句；④ 选项免下拉：`.app--stage .stage` 按视口高度反推 16:9 宽度并压缩周边留白 / 选项间距，实测 1280×720、1366×768、1024×768、1600×1000、390×844 下 `choicesBottom ≤ innerHeight`；⑤ 留存小巧思：`collection.ts` 抵达结局自动写入本机结局收藏（去重），首页种子区显示「结局收藏 N 条 · 已解锁 M 部剧目」。`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 152.20 kB、CSS gzip 24.76 kB、DirectorOverlay 4.78 kB；重拍 01-home（1600×1220）、03-stage（1600×1000）、04-gate（1600×1000，选项全部在视口内），同步 public/submission/。

> 进度（2026-12-18，D17 痛点叙事整改）：按评审意见 DOCX「四（一）补痛点叙事」与作者方向，将主场景明确为**中小学语文 / 编剧课堂的情景化教学互动教具（结合课程思政）**：`docs/19` 第一章新增 1.1 真实痛点 / 1.2 场景落地论证（场景类别 / 具体对象 / 技术动作 / 实际收益）/ 1.3 40 分钟《岳阳楼记》课堂流程 / 1.4 技术答案，并覆盖赛道 8/10 题面的日记笔记改编；新增 `docs/21-classroom-teaching.md`（教师使用手册：40 分钟流程、三个课例、提示词模板、课程思政对照、评价量规、边界）；`HomeView` 新增「课堂剧场」区（《岳阳楼记》《木兰诗》《论语·侍坐》三个课例卡，标注思政点，点击即填入前提并聚焦工作台）、首页 kicker/lede/nav 指向课堂，`ExampleChips` 增加第三组课堂示例 `COPY.classroomExamples`，`examplePool` 增加个人日记示例；`InterludeView` 新增 AI 阶段提示「布景中 / 对词中 / 走位中」；`EndingView` 新增「复制分享文案」（`src/lib/share.ts`：Clipboard API + execCommand 回退）；同步 README、docs/00/01/15/17/18/19/20/21、docs/README、docs/10 §11（课堂版演示脚本）、docs/16 §7（课堂版提词卡）与 `public/intro.html`。`pnpm verify` 全绿（测试数见 docs/12），提交包重建。

> 进度（2026-12-18，D18 首页主次重排）：按作者要求「把课堂实例作为主要展示，其他为其余附带」重排首页：hero（主按钮「选一个课堂实例」）之后紧跟 **主展示「课堂剧场」**（五步流程胶囊 + 三个语文课例大卡，1440×1000 首屏内完整可见），自由创作台 / 幕后能力 / 数字带 / 五部内置种子降为附带（kicker 明确标注「附带」「离线兜底」）；导航与工作台标签页同步；重拍 `01-home.png`（1600×1961）与 `07-classroom.png`（1600×644）并同步 `public/submission/` 与在线介绍页图库顺序；同步 README / docs/00 / 01 / 08 / 15 / 19 / 20 / 21 / 10 / 16 与 `public/intro.html`；`pnpm verify` 33 文件 / 383 项通过，首屏 JS gzip 154.53 kB、CSS gzip 26.15 kB、DirectorOverlay 4.78 kB。

> 进度（2026-12-18，D19 课堂剧场成片展示）：针对作者反馈「植入了，那你得做出展示的啊」补上**可看可玩的真实课堂展示**——把三部课堂实例写成可离线完整演出的三幕剧本（`yueyang.json` / `mulan.json` / `shizuo.json`，每部三幕四结局、共用 17 条路径骨架），新增 `pavilion` / `lake` / `frontier` / `hall` 四个文史场景预设（地点 10→14），`seed.ts` 增 `BUILTIN_SEED_IDS` / `CLASSROOM_SEED_IDS` / `CLASSROOM_LIBRARY` 与课堂篇名关键词匹配，`params.ts` 增 `yueyang|mulan|shizuo` 直达别名，静态演示版点课例开演直接命中对应课堂剧本；新增 `ClassroomShowcase.tsx` 在首页主展示用真实 `Scene` 渲染三部课堂剧本（三幕切换 / 课例切换 / 四结局 / 「直接开演」`?demo=1&seed=…` / 「用这句实时生成」）。重拍 `01-home.png`（1600×2286）与 `07-classroom.png`（1600×969），新增 `08-classroom-stage.png`（1600×1000，《岳阳楼记》洞庭夜雨实机）；`pnpm verify` 33 文件 / 396 项通过，首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB。

> 进度（2026-12-18，D20 服饰、表情与可读性）：`silhouettes-ancient.ts` 新增 5 套古装正 / 背面（文士 / 官员 / 老者 / 少年 / 武士）与 `accent` 点睛层，文史地点自动换装并覆盖结局卡 / 海报（`CastRow`）；`faces.ts` 五种情绪表情 + 4.6s 眨眼；`palette.ts` 室内压暗 `dim`、`CharacterLayer` 径向暗场与 `layout.ts` 叙述站位净空；`global.css` 舞台 HUD 11px / 导演开关 40px / 触屏 44px 点击区；`vite.config.ts` `manualChunks` 拆 `react` / `export` 缓存块；新增仅开发用 `dev/gallery.html` 预览页。`render-scene.test.tsx` 增 4 项（古装切换 / 5 套古装齐全 / 五种表情 / 情绪与室内压暗），`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB（raw 562.98 kB）、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB、index.html 0.93 kB；重拍 01/07/08 截图并同步 `public/submission/`。

> 进度（2026-12-22，D21 国赛材料整改 R1–R7）：按《国赛提交差距分析与整改清单》补材料形式与证据口径——① R1：新增 `docs/22-evidence-map.md`（34 行 commit ↔ 模块 ↔ Prompt 链 ↔ 验收断言，如实声明 `2abb0ad` 为 D1–D10 基线快照，不改写历史）；② R7：`docs/19` 增 §11 安全与稳定性清单、§12 无性能死循环与预算、§13 证据索引，新增 `scripts/export-tech-pdf.mjs` 并导出 10 页 PDF `deliverables/mujian-national-tech-doc.pdf`；③ R5：新增 `pnpm demo`（`scripts/demo.mjs` 零 Key 构建静态演示并预览 `http://127.0.0.1:4173/?demo=1`）与 README 评委快速通道三步命令；④ R6：新增 `public/classroom-pack.html` 可打印课堂包（三课例教案 / 三幕结构 / 思政落点 / 评价量规 / 学习单，A4 打印）并从首页课堂剧场与 `public/intro.html` 链接；⑤ R2：新增 `docs/ai-prompts/README.md` 导出目录与 4 条建议链索引（原始会话截图 / 录屏待作者导出）。`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB、index.html 0.93 kB；`pnpm demo` 实测 `/?demo=1` 与 `/classroom-pack.html?lesson=yueyang` 均 200。待人工：R2 导出截图/录屏、R3 录制 5–8 分钟视频并上传、R4 HTTPS 证书（GitHub Pages `https_certificate` 仍为空）、R6 真实课堂试用反馈。

> 进度（2026-12-22，D23 调研驱动迭代二轮）：依据 `docs/23-competitive-research.md` 的 G4（课堂阅读辅助 / 教师引导层）与「延迟后果可视化」，新增 `src/lib/speech.ts` + StageView「朗读本句 / 停止朗读」（Web Speech API，不支持环境隐藏，切拍 / 换幕 / 导演视图 / 选项自动停止）、`ChoiceTrail.tsx` 接入 EndingView「选择回响」（三幕选择 + 每步状态增减胶囊，两主题 / 390×844 单列）、`classroomGuide.ts` + DirectorOverlay 课堂实例「课堂提示」区块（当前幕讨论问题 / 思政点 / `/classroom-pack.html?lesson=` 链接）；新增 `docs/25-iteration-round2.md`；`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB、index.html 0.93 kB；预览实测朗读切换、课堂提示、结局回响与 390×844 无溢出。

> 进度（2026-12-22，D22 调研驱动迭代）：调研同类 AI 互动叙事 / 课堂故事产品（Hidden Door、AI Dungeon、Reigns、80 Days、NovelAI、Sudowrite、猫箱 / 星野 / 筑梦岛、StoryLab / Scribblo / LexStory / StoryBee）与动画 / UI 规范（Material motion、Nielsen 响应阈值、流式 UX、WCAG、Ember Tavern），新增 `docs/23-competitive-research.md` 与 `docs/24-iteration-changes.md`；落地三项迭代——① `InterludeView` 去掉 1.6s 假轮播，按真实 `draft` 状态推导 布景中 / 对词中 / 走位中，新增阶段说明、真实耗时与 ≥10s 诚实提示，`trace.ts` 增 `buildDraftLines` 抽取可读草稿；② `ChoicePanel` 后果改为「状态名 + ↑/↓」胶囊并补 `aria-label`，门控说明追加阈值（`信任 ≥ 62`）；③ `ClassroomShowcase` 课例 / 分幕页签加 roving tabindex 与方向键 / Home / End。`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB、CSS gzip 28.30 kB、DirectorOverlay 4.78 kB、index.html 0.93 kB；预览实测键盘切页签与 1440×1000 / 390×844 选择胶囊无溢出。

> 进度（2026-12-22，D24 国赛演示视频）：按赛题 R3 制作 `deliverables/mujian-demo-1080p.mp4`——05:30.0 · 1920×1080 · 25fps · H.264 High + AAC 48k，集成响度 −17.6 LUFS / 无削波；13 章（首页课堂剧场 → 舞台 / 选项门控 / 结局回响 / 海报 → 导演课堂提示 / 课堂包 → **AI 协同复现 02:08.4–04:47.8 = 2:39.3** → 工程与收尾）。画面来自 headless Edge CDP 对 `dist/` 的真实 1920×1080 流程截取 + 基于 docs/18/22/23/24/25 的证据化 AI 协同分镜；配音全部使用本地 GSV（GPT-SoVITS v2Pro Roxy，`H:\GPT-SoVITS\venv`，`roxy_tts_server.py` 127.0.0.1:39530，voice xinwei，speed 1.6，逐句合成 + 9 句重合成），背景音乐为 numpy 原创合成，字幕逐句烧录；新增 `docs/26-demo-video.md`、封面 `deliverables/mujian-demo-cover.jpg`、分镜 `docs/assets/screenshots/demo-video-storyboard.jpg`。待作者：上传 B 站 / 抖音公开链接并填入表单。

> 进度（2026-12-23，D25 演示视频 v2 重制）：按老师反馈「配音不要 AI，自己的声音配音」「先介绍整体流程、核心算法，最后成品展示」「整体思路也有，再加一点核心算法」，重排为 18 章并制作无配音对照版 `deliverables/mujian-demo-v2-animatic.mp4`（07:00 · 1920×1080 · 25fps · 字幕 + 原创轻音乐）：v01 开场 → v02–v06 整体思路/架构图 + 三个核心算法（状态机门控结局、受约束五阶段生成与修复/重试/降级、SceneSpec 确定性纸剧场渲染）→ v07–v11 AI 协同复现（2:15.4 ≥ 2:00）→ v12–v16 成品展示（课堂剧场/舞台/门控/结局回响/导演与课堂包）→ v17–v18 工程与收尾。新增 `docs/27-demo-video-v2-script.md`（18 段本人配音原文、文件命名 `deliverables/video_voice/v01…v18.wav`、录制与 `make_video_v2.py final` 合成说明）；旧 AI 配音 v1 归档至 `deliverables/archive/ai-voice-v1/`；本人录音到位后即可按真实时长重排并输出最终 `deliverables/mujian-demo-1080p.mp4`。
> 进度（2026-12-23，D26 作品介绍页重设计）：参考 LofiBot 架构设计页（<https://lofisu.github.io/LofiBot/design.html>）重写 `public/intro.html`——顶部 nav + 左侧 sticky 编号目录（移动端折叠）+ 760px 正文 + 自动编号章节 + `docmeta` + 暗色模式；新增「一条选择的旅程」四步交互、「整体架构」可点击 SVG 五视角（全貌 / 生成 / 状态 / 渲染 / 兜底）、三个核心算法页签（状态机门控结局 / 受约束生成修复降级 / SceneSpec 七层渲染）、8 张截图 masonry 画廊 + 灯箱、复制命令；保留并强化比赛 7 项要求（按提交表单原序编号），新增第 8 节文档索引；同步重写 `docs/20-submission-intro.md`；headless Edge 验证桌面 1440×1000 / 移动 390×844 / 暗色无横向溢出、交互全部通过、控制台 0 error。
> 进度（2026-12-23，D27 Cloudflare Pages 迁移）：因国内不挂加速访问 GitHub Pages 不稳定，迁移到 Cloudflare Pages——Wrangler OAuth 登录后创建项目 `mujian`，上传 `VITE_STATIC_DEMO=1` 的 `dist/`（含 `404.html`），默认域 `https://mujian-8z4.pages.dev`；通过 Cloudflare Pages API 绑定自定义域 `mujian.lokumi.cloud`，Cloudflare DNS 中 `mujian` CNAME 由 `bronsan.github.io` 改为 `mujian-8z4.pages.dev`（Proxied），域名验证与证书均已 `active`，HTTP 自动 301 到 HTTPS；新增 `pnpm deploy:cf`（`scripts/deploy-cf.mjs`）并同步 `docs/14` 方式 G、`docs/17`、`docs/20`、README；GitHub Pages 工作流与 Tunnel 保留用于回退 / 完整版。

## 1. 总览

| 天 | 日期 | 目标 | 交付 | 验收 |
|---|---|---|---|---|
| D1 | 12-14 | 骨架 + 数据 + 种子 | Vite 项目、tokens、schema、种子 JSON、种子可播 | 本地能从头点到结局（无 AI） |
| D2 | 12-15 | 服务端 + 前三阶段 | Hono、SSE、brief/cast/outline、zod + 修复 | curl 三个端点稳定通过 |
| D3 | 12-16 | 写幕 + 引擎 | act/ending、状态机、门控、结局判定、单测 | 一条命令生成完整故事（M1） |
| D4 | 12-17 | 舞台渲染 | Scene、6 个地点、12 个道具、theatre 皮肤 | 种子在舞台上好看地播完 |
| D5 | 12-18 | 播放闭环 | 首页、排练、打字机、选项、HUD、幕间 | 种子全流程可玩 |
| D6 | 12-19 | 结局与海报 | 结局卡、海报导出、恢复、重演 | 能导出 PNG（M2） |
| D7 | 12-20 | 导演视图 | 结构图、状态条、轨迹、错误态 | 生成过程可解释 |
| D8 | 12-21 | 主题与兜底 | newspaper、3 个种子、降级、移动端 | 断网可完整演示 |
| D9 | 12-22 | 联调与部署 | E2E、性能、部署、演示彩排 ×3 | 线上可访问（M3） |
| D10 | 12-23 | 缓冲与材料 | 录屏、截图、A4、提交 | 材料齐全 |

## 2. 每日详情

### D1 · 骨架与种子

- `pnpm create vite`，React + TS；装 Tailwind、framer-motion、zustand、zod。
- 写 `shared/schema.ts`、`shared/constants.ts`。
- 写 `src/data/seeds/night-piano.json`（可直接用 13 号文档）。
- 写一个最简 `SeedPlayer`：按节拍显示文本、点选项、跳结局，无样式要求。
- 验收：`pnpm dev` 打开，种子能点到结局。

### D2 · 服务端与前三阶段

- Hono + `@hono/node-server`；Vite 代理 `/api`。
- `server/llm/client.ts`：OpenAI 兼容、45s 超时、重试。
- `server/llm/prompts.ts`：brief / cast / outline + system。
- `server/llm/parse.ts` + `repair.ts` + zod 校验。
- SSE 封装 `stage / delta / done / error`。
- 验收：curl 三个端点，连续 5 次至少 4 次合法。

### D3 · 写幕与引擎

- `act`、`ending` 端点；服务端判定结局原型。
- `engine/state.ts`、`endings.ts`、`validate.ts`、`graph.ts`。
- 客户端 `net/client.ts` + 简易 pipeline（先不接 UI）。
- 单测：状态截断、门控、结局优先级、种子路径模拟。
- 验收：一条命令从前提生成完整三幕 + 结局（M1）。

### D4 · 舞台渲染

- `Scene` 七层结构；theatre tokens。
- 6 个地点：rooftop / classroom / corridor / dorm / studio / stairwell。
- 12 个道具：piano / desk / chair / window / lamp / letter / phone / railing / moon / rain / clock / books。
- 5 种角色剪影；说话人聚光；呼吸与入场。
- 验收：种子每一幕画面不空、不重叠、角色可辨。

### D5 · 播放闭环

- HomeView（输入、示例、基调）、RehearsalView（四阶段、手记）。
- StageView：ActTitle、BeatPlayer、typewriter、ChoicePanel、StateHUD。
- InterludeView：幕布、写作状态、最短 1.8s。
- store 串起：start → act1 → choose → act2 → act3。
- 验收：种子 + 真实生成都能从首页玩到第三幕末。

### D6 · 结局与海报

- EndingView、EndingCard、状态折线。
- PosterFrame + html-to-image；字体同源；文件名。
- 刷新恢复、继续上一场、再演一次、换个故事。
- 验收：导出 1080×1440 PNG，版式不塌（M2）。

### D7 · 导演视图

- DirectorOverlay：结构图、角色秘密、状态条、轨迹时间线。
- 任意阶段可开；`D` 键；`Esc` 关闭；移动端全屏。
- 排练页细化：失败、重试、取消。
- 错误态：ErrorBoundary、Toast、降级 Sheet。
- 验收：评委能在 10 秒内看懂「它刚做了什么」。

### D8 · 主题与兜底

- newspaper 皮肤（换 tokens + 外框 + 字体处理）。
- 第二个、第三个种子（校车悬疑 / 职场）。
- 降级全链路：任一阶段失败 → 种子；断网 → 演示模式。
- 移动端 375px 可用。
- 验收：拔网线仍能完整演完。

### D9 · 联调与部署

- E2E 四条路径（04 §9）+ 刷新 + 断网 + 慢网限速。
- 性能：首屏、场景切换、海报导出；SVG 节点数。
- 部署单进程；配 HTTPS；健康检查。
- 演示彩排 3 次，掐表。
- 验收：线上地址可访问，3 分钟不超时（M3）。

### D10 · 缓冲与材料

- 修 D9 遗留问题，只修阻断项。
- 录 3 分钟视频、截 5 张图、写 A4、整理 README。
- 提交，备份到 U 盘与云盘。
- 验收：提交材料齐全，链接可打开。

## 3. 砍功能顺序

延期时从下往上砍：

1. pixel 主题（本来就不做）
2. newspaper 主题
3. 海报的高级版式（保留基础版）
4. 导演视图的结构图细节（保留状态 + 轨迹）
5. 移动端适配（保留桌面）
6. 第二个/第三个种子（保留《夜半琴声》）

**永不砍**：种子兜底、门控时刻、导演轨迹、结局判定、核心播放闭环。

## 4. 每日节奏

- 上午：写当天核心功能，不碰样式细节。
- 下午：接 UI / 联调，跑一次真实生成。
- 晚上：修阻断问题，录 20 秒当日进度，更新 README。
- 每天结束前：`git commit`，打 tag `d1`…`d10`。

## 5. 环境清单

- Node 20+、pnpm 9+。
- 一个可用的 OpenAI 兼容 Key（DeepSeek 优先）。
- Chrome / Edge 最新版。
- 录屏软件（OBS / QuickTime）。
- 备份网络（手机热点）。

## 6. 完成定义（DoD）

每一天的交付必须满足：

1. 能用一条命令启动。
2. 有一条从入口到结果的路径，不依赖手工改代码。
3. 失败有提示，不白屏。
4. 当天结束前提交，tag 可回滚。
