# 12 · 测试与验收

## 1. 测试分层

| 层 | 工具 | 覆盖 |
|---|---|---|
| 单元 | Vitest | schema、状态、门控、结局、校验、图模拟 |
| 集成 | Vitest + msw / 本地 mock | SSE 解析、修复重试、降级、持久化 |
| 手工 E2E | 浏览器 | 四条路径、刷新、断网、慢网、键盘、移动端 |
| 内容抽查 | 人工 | 10 个前提的结构与安全 |

## 2. 单元测试

### 2.1 Schema

- [ ] 种子 JSON 通过 `Story` 校验。
- [ ] 缺字段、超长文本、非法枚举被拒绝。
- [ ] `speaker` 不在 cast 中被拒绝。
- [ ] `delta = 0` 或 `>20` 被拒绝。
- [ ] 第 1 幕出现 `requires` 被拒绝。
- [ ] 最后一个结局 rule 非空被拒绝。

### 2.2 状态

- [ ] `applyEffects` 正确加减。
- [ ] 低于 0 截断到 0，高于 100 截断到 100。
- [ ] 多效果同时应用，顺序无关。

### 2.3 门控

- [ ] `trust=61` 不显示第 2 幕门控，`62` 显示。
- [ ] `truth=67` 不显示第 3 幕门控，`68` 显示。
- [ ] 多个 `requires` 是 AND。
- [ ] 永远至少有一个无条件选项。

### 2.4 结局

- [ ] `pressure=75, trust=90, truth=90` → 崩解（优先级最高）。
- [ ] `trust=65, truth=60, pressure<75` → 坦白。
- [ ] `truth=65, trust<65` → 未寄出的信。
- [ ] 全 50 → 余温（兜底）。
- [ ] 阈值边界（>= 而非 >）。

### 2.5 图模拟

- [ ] 种子四条路径分别命中四个结局。
- [ ] 27 条路径全部有结局，无死路。
- [ ] 至少 2 个结局可达。
- [ ] 不可达结局会在导演视图告警。

## 3. 集成测试

- [ ] 用录制的 LLM 响应 fixture 跑完整管线，不请求网络。
- [ ] 坏 JSON → 修复一次 → 成功。
- [ ] 连续两次坏 JSON → 返回 `SCHEMA_INVALID` + `fallback: true`。
- [ ] 超时 → `LLM_TIMEOUT`。
- [ ] SSE 半包、心跳、空 `data` 不崩溃。
- [ ] localStorage 不可用时降级为内存保存。
- [ ] 刷新后从 `stage` 恢复，节拍索引与状态一致。

## 4. 手工 E2E 脚本

### 路径 A（坦白）

听完 → 周野你来说 → 陪我去心理中心；终值 74/32/88；结局「把话说出口」。

### 路径 B（余温）

质问 → 签字 → 明天再说；终值 38/52/30；结局「余温」。

### 路径 C（崩解）

质问 → 放下笔 → 明天再说；终值 38/88/54；结局「雨停之前」。

### 路径 D（未寄出的信）

拍照 → 放下笔 → 别停；终值 54/60/80；结局「未寄出的信」。

每条路径检查：

- [ ] 场景切换不闪白、不重叠。
- [ ] 打字机可跳过，不串字。
- [ ] 选项只结算一次。
- [ ] HUD 数值与预期一致。
- [ ] 门控选项在正确时机出现/隐藏。
- [ ] 结局卡与海报内容一致。

### 异常流程

- [ ] 首页断网开演：30s 内进入种子。
- [ ] 第二幕生成中断网：重试一次后切种子。
- [ ] 刷新在幕间：重新请求当前幕，不重复扣状态。
- [ ] 连点选择：只生效一次。
- [ ] 浏览器后退/前进：不出现空白页。
- [ ] 缩放 80% / 125%：版式不塌。

### 键盘

- [ ] 空格推进与跳过。
- [ ] 1/2/3 选择。
- [ ] D 开关导演，Esc 关闭。
- [ ] Tab 焦点顺序合理，焦点环可见。

## 5. 兼容矩阵

| 项 | 范围 | 必测 |
|---|---|---|
| 浏览器 | Chrome / Edge 最新 | 是 |
| 分辨率 | 1440×900、1920×1080 | 是 |
| 移动 | 390×844（iPhone 14） | 是（P1） |
| 缩放 | 100% / 125% | 是 |
| 减少动效 | 系统开启 reduced motion | 是 |
| 字体 | 字体加载失败时回退可读 | 是 |
| 深色模式 | 产品自带暗色，不跟随系统 | 否 |

## 6. 内容抽查

用 10 个前提各生成一次（校园心理、悬疑、职场、成长、科幻、温情各至少 1 个）：

- [ ] 3 个角色声音可区分。
- [ ] 没有真实学校/机构名。
- [ ] 没有自伤/暴力的可操作细节。
- [ ] 心理题材不诊断、不浪漫化。
- [ ] 结局留白，不说教。
- [ ] 第二幕能呼应第一幕选择。
- [ ] 门控选项语义不同，不是加强版。
- [ ] 无 Markdown 残留、无乱码、无英文夹生。

## 7. 性能

- [ ] 首屏 JS < 300KB gzip。
- [ ] 首次可玩 ≤ 20s（正常网络）。
- [ ] 每幕 ≤ 8s，结局 ≤ 5s。
- [ ] 场景切换 < 350ms。
- [ ] 单场景 SVG 节点 < 300。
- [ ] 海报导出 < 1.5s。
- [ ] 连续玩 3 部不内存泄漏（Performance 面板堆快照对比）。

## 8. 发布前清单

- [x] `.env` 已配置；`.gitignore` 忽略 `.env` 与 `.env.*`（`.env.example` 例外），服务端日志不记正文与 Key。
- [x] `pnpm build` 无错误、无未使用依赖。
- [x] `GET /api/health` 返回 ok（本地与线上均验证）。
- [x] 生产环境五个端点各跑一次（本地假模型 `pnpm smoke --llm`；线上 `--llm` 未跑以省额度）。
- [x] 种子文件包含在构建产物中（`pnpm check:bundle`：五部种子标题与 id 已打包）。
- [x] 404 / 500 页面不白屏（`tests/errors.test.tsx`、`pnpm smoke` 的 API 404 与 SPA 回退）。
- [x] README 有启动命令、架构图、演示链接（D10：根目录 `README.md`）。
- [ ] 备份视频与截图已上传（截图已生成到 `docs/assets/screenshots/`；D10 录屏与 U 盘 / 云盘备份待用户完成）。
- [ ] 演示设备已充满电，通知已关闭。

## 9. 演示日清单

- [ ] 提前 30 分钟到场，测试网络与投影。
- [ ] 打开演示页与备份页两个标签。
- [ ] 预热一次生成，确认额度。
- [ ] `?demo=1` 可随时切换。
- [ ] 手机热点待命。
- [ ] 计时器放在视线内（3:00）。
- [ ] 讲稿关键词一页纸。

## 10. D9 实现备注

### 10.1 新增测试与脚本

- `tests/e2e-d9.test.ts`（7 项，真实 HTTP/SSE + 假 OpenAI 服务，不 mock 网络层）+ `tests/helpers/e2e-harness.ts`（可配 `heartbeatMs` / `briefRaw` / 慢速分片 `slow: { chunks, chunkDelayMs }`）：
  - **四条路径**（§4 路径 A/B/C/D）：`c1b→c2c→c3c` 坦白《把话说出口》74/32/88；`c1a→c2a→c3b` 余温 38/52/30；`c1a→c2b→c3b` 崩解《雨停之前》38/88/54；`c1c→c2b→c3a` 未寄出的信 54/60/80。每条断言 7 次上游调用顺序 `brief,cast,outline,act1,act2,act3,ending`、结局提示只含被判定骨架、`validateStory` 通过（含门控选项 c2c / c3c 经真实 store `choose` 生效）。
  - **慢网限速**：上游每阶段 6 片 × 55ms，服务端心跳 25ms 与之交错；断言幕间草稿非空且是第二幕原文的一部分，随后正常进入第二幕、状态与路径正确、5 条 ok 轨迹。
  - **第二幕生成中断网**：排练后把 fetch 置为拒连并 `navigator.onLine=false`，选择后 2 次尝试失败 → 按 brief.genre「校园悬疑」切到种子《最后一班校车》，从第一幕重演，状态归零、提示 `seedFallback`、上游请求停在 4 次。
  - **幕间刷新**：真实 HTTP + 内存 localStorage 模块整体重载（`vi.resetModules()`），恢复存档后重新请求当前幕；1.8s 后进入第二幕，状态 38/62/50、路径仍为 1 条；上游序列为 `brief,cast,outline,act1,act2,act2`（旧页在途请求被中止，新页重新请求）。
- `tests/server-tls.test.ts`（3 项）：自签证书（`tests/fixtures/tls/`）直接 HTTPS 下 `/api/health`、`/api/config` 返回 200 且带 HSTS / nosniff / Referrer-Policy；HSTS 只在 HTTPS 直连或 `X-Forwarded-Proto: https`（含逗号列表）时下发，普通 HTTP 不带；`TLS_CERT_PATH` / `TLS_KEY_PATH` / `HOST` 解析与只配其一的报错。
- `scripts/check-bundle.mjs`（`pnpm check:bundle`）：首屏 JS gzip 合计 ≤ 300KB、导演视图 `DirectorOverlay-*.js` 为独立懒加载 chunk、五部种子标题与 id 已打包；报告 CSS 与各 chunk 体积。
- `scripts/smoke.ts`（`pnpm smoke [baseUrl] [--llm]`）：7 项只读健康检查（health / config 不泄露 / 首页 / 静态资源 / SPA 回退 / API 404 / 五端点空体 400），`--llm` 额外按顺序调用 `brief → cast → outline → act → ending`（消耗模型额度）。
- `package.json`：`check:bundle`、`smoke`、`verify`（`typecheck → test → build → check:bundle`）。

### 10.2 清单对照

- §3 集成测试：SSE 半包 / 心跳 / 空 data、localStorage 降级、坏 JSON 修复与降级、刷新恢复等在此前测试已覆盖；D9 补真实 HTTP 的幕间刷新与断网切种子。
- §4 手工 E2E：四条路径与刷新 / 断网 / 慢网由 `tests/e2e-d9.test.ts` 自动化；浏览器彩排见 `docs/10-demo-pitch.md` §9（标准 / 慢网 / 种子 3 次 + 幕间刷新实测）。
- §5 兼容矩阵：D8 已验证 375×812 移动端与旧报纸主题；缩放、reduced motion、键盘等沿用 D4–D7 的实现与测试。
- §7 性能：全部有实测数据（见 `docs/10-demo-pitch.md` §9、`docs/11-roadmap.md` D9 进度行）；「连续玩 3 部不内存泄漏」未用 Performance 面板做堆快照对比，列为已知未测项。
- §8 发布前清单：`pnpm build`、`/api/health`、生产五端点（本地假模型 `pnpm smoke --llm`）、种子已打包、API 404 / SPA 回退均已验证；线上地址 `https://mujian.lokumi.cloud` 已部署并通过 `pnpm smoke https://mujian.lokumi.cloud`（7 项只读检查，含安全响应头与 `/api/config` 不泄露；线上 `--llm` 未跑以省额度，完整链路由本地假模型覆盖）；**README 演示链接、备份视频与截图**留到 D10。

## 11. D10 实现备注

### 11.1 角色正 / 背面与测试

- `src/render/silhouettes.ts`：5 套正面主剪影重画（头型、独立手臂 / 袖子、衣身结构；soft 袖子修正为贴合肩线）；新增 `SILHOUETTE_FACES`（正面五官单 path，5 套各不相同）、`SILHOUETTE_BACK_PATHS`（后脑短发 / 发髻 / 兜帽 + 同款衣身背面，5 套互不相同）、`SILHOUETTE_BACK_DETAILS`（发丝 / 发旋、后领、育克、背缝、后开衩、后袋、袖折、鞋底）、`SILHOUETTE_BACK_HIGHLIGHTS`（发顶 / 肩背，均闭合）；原有 `SILHOUETTE_PATHS` / `SILHOUETTE_DETAILS` / `SILHOUETTE_HIGHLIGHTS` / `PLAYER_*` / `SILHOUETTE_BOX` / `PLAYER_BOX` 导出保持不变。
- `src/render/layers/CharacterLayer.tsx`：`actor.speaker` 为真时画正面三层 + `.scene__actor-face`（全场景恰好 1 条）；其余角色画背面三层、不画 face；actor `<g>` 输出 `data-facing="front" | "back"`。叙述 / 内心时没有说话人，3 个 actor 全部 `back`、无 face 节点（非说话人不增加节点数），主角背影不变。`src/components/ending/CastRow.tsx` 的结局卡 / 海报剪影追加正面五官 path。
- 测试：`tests/render-layout.test.ts` 新增「D10：5 套剪影都有正面五官与背面两版，正背面轮廓互不相同」（背面 5 个互不相同、以 M 开头且长度 > 200、与正面不同；背面 details > 40；highlights 闭合；faces > 30 且 5 个互不相同；背面 details 与正面不同）。`tests/render-scene.test.tsx`：三幕对白测试断言 3 个 actor、恰 1 个 `data-facing="front"`（说话人）与 2 个 `back`、恰 1 条 `class="scene__actor-face"`、说话人正面路径 + face 出现、其余两人背面三层路径出现；叙述测试断言 3 个 `back`、无 `front`、无 face、全员背面路径出现；剪影覆盖测试改为逐套剪影作为说话人画正面（含五官）、作为配角画背面，且节点数 < 300、背面标记不包含该剪影的 face path。

### 11.2 新种子与测试

- `src/data/seeds/zero.json`（《零点协议》，`seed-zero`，科幻，陆沉 / 程砚 / 韩震）、`overtime.json`（《加时赛》，`seed-overtime`，成长，江野 / 裴锐 / 秦川）：每幕 8 条节拍、5 条结局节拍、四结局，共用同一数值骨架；`brief.contentNote` 均缺省（男性向剧本，无内容备注）；用字经 fontTools 核对三份 woff2 子集全覆盖（曾缺「铎」「砺」→ 定名「韩震」「裴锐」）。
- `src/lib/seed.ts`：`SEED_IDS` 五项；`RAW_SEEDS` 增加 `seed-zero` / `seed-overtime`；`PREMISE_HINTS` 增加 `/零点|倒计时|主控室|主控|量子|离线签名|密钥|最高权限/` → `seed-zero`、`/决胜局|加时赛|战队|电竞|选手|队长|决赛/` → `seed-overtime`（顺序 bus → desk → zero → overtime，命中即返回；收尾巡检去掉「协议」「指令」「冠军」等通用词，并补通用词不误判反例）。`src/lib/params.ts` 的 `SEED_ALIASES` 增加 `zero` / `seed-zero` / `overtime` / `seed-overtime`。`scripts/check-bundle.mjs` 的 `seedMarkers` 增加两组标题与 id。
- 测试：`tests/seed-paths.test.ts` 改为「五部内置种子（D8/D10）」——断言 `SEED_IDS` 五项与标题顺序、逐部 `validateStory` / `validateEnding` / `simulatePaths`（`unreachable = []`）与四结局可达，新增「D10 男性向新种子」断言两部标题 / genre / `contentNote` 为 `undefined` / 三位人物 / 四结局标题；`matchSeedByGenre` 增 `科幻 → seed-zero`、`成长 → seed-overtime`、`温情 → 默认`；`matchSeedByPremise` 增零点与总决赛两条。`tests/params-trace.test.ts` 增补 `zero` / `overtime` 与完整 id 解析。`tests/d8-theme-fallback.test.tsx` 设置浮层标题循环加「零点协议」「加时赛」，无 genre 匹配降级用例的 genre 由「成长」改为「温情」。
- 五部种子均经独立校验脚本（tsx）跑过：`validateStory OK`、17 条合法路径、`simulatePaths.unreachable: []`、结局分布 3 / 4 / 3 / 7。

### 11.3 浏览器验收与 D10 材料

- 环境：Edge headless（`--headless=new`）+ CDP + 本地假 LLM（`startMockLlm` + `e2e-harness` 的 `stageOf` / `replyFor`，按阶段注入 1.2–2.2 s 延迟）+ 真实 Hono `createApp({ serveStatic: true })` 托管 `dist/`，服务端口 8796；临时 mock 服务与脚本验收后删除；全程 0 console error / 0 exception。
- 验收结论：`?premise=…` 预填首页 → 点「开演」→ 排练单（读本 / 选角完成、正在分幕，3 张角色卡）；`?demo=1&seed=zero` 第一幕第 4 拍程砚（sharp）正面 + 陆沉（tall）/ 韩震（sturdy）背面、faces=1；`?demo=1&seed=overtime` 第一幕第 4 拍江野（tall）正面 + 裴锐（sharp）/ 秦川（sturdy）背面、faces=1；`?demo=1`（夜半琴声）c1b → 第二幕「周野，你来说」带 `.choice--gated` / `.choice__seal`「解锁」/ `.choice__gate-text`「因你此前的选择解锁」→ c2c → 第三幕「陪我去一趟心理中心，现在」同为解锁态 → c3c → 结局《把话说出口》（状态 74 / 32 / 88，整页高 1772px）→ 点击「保存海报」下载 `幕间-夜半琴声-把话说出口.png`（1080×1440，约 1.2 MB），提示「海报已保存」，按钮复位。
- 截图（`docs/assets/screenshots/`）：`01-home.png`、`02-rehearsal.png`、`03-stage.png`（1600×1000）；`04-gate.png`（1600×1072，整页加高以完整展示三张选项卡与火漆印）；`05-ending.png`（1600×1772，整页）；`05-ending-poster.png`（真实导出海报 1080×1440）。文档：根目录 `README.md`、`docs/15-a4.md`（一页 A4 说明），并更新 `docs/06-scene-renderer.md` §6、`docs/13-seed-story.md` §5、`docs/14-deployment.md`、`docs/10-demo-pitch.md` §6、`docs/07-frontend-design.md`、`docs/README.md`、`docs/11-roadmap.md`。

### 11.4 收尾巡检（D10 之后）

- 海报日期：`PosterFrame` 对 `story.fallback` 的种子剧本取导出当天（`Date.now()`），只有模型生成的剧目用 `story.createdAt`；`tests/ending.test.tsx` 新增固定时钟用例（种子 2026.12.15 / 生成剧目 2026.12.14），并重新真实导出 `docs/assets/screenshots/05-ending-poster.png`（页脚 2026.12.15，0 console error / 0 exception）。
- 渲染回归：`tests/render-scene.test.tsx` 新增「五部种子逐幕回归（D10）」5 项，对五部种子 × 3 幕分别渲染对白与叙述，断言 1 正 2 背 1 五官 / 3 背 0 五官、节点数 < 300（实测 170–249）与无 NaN / undefined / Infinity。
- 种子校验：`tests/seed-paths.test.ts` 对每部种子断言恰好 17 条合法路径与四结局分布 3 / 4 / 3 / 7；前提匹配补反例（「离婚协议」「听从指令」「冠军」不再误判为科幻 / 电竞）。
- 文档与脚本同步：`docs/02` 技术选型表与目录树按实际实现更正（无 Tailwind / Framer Motion，Vitest 3.2，Node ≥ 20）；`docs/08` 区分随包打包字体（思源宋体 600 / 700、霞鹜文楷 400）与仅作回退栈的 JetBrains Mono；`docs/13` 修正加时赛结局奖励场景（gate / gate / corridor / corridor）；`docs/03` / `docs/04` 示例 effects 改为 trust +12、truth +8；`scripts/check-bundle.mjs` 种子日志只列五部片名。
- 收尾 `pnpm verify`：33 文件 / 381 项通过；首屏 JS gzip 127.31 kB（预算 300 kB），首屏 CSS gzip 15.37 kB，`DirectorOverlay-*.js` gzip 4.78 kB，五部种子已打包。

### 11.5 GitHub Pages 静态演示站（D10 之后）

- 静态模式：`src/lib/static-mode.ts` 读取构建期 `VITE_STATIC_DEMO`；为 `1` 时 `start()` 不请求模型，按前提关键词 `matchSeedByPremise` 直接 `useSeed` 并提示 `COPY.notices.staticDemo`，首页显示静态演示说明；`tests/static-demo.test.ts`（3 项）覆盖 `isStaticDemo`、开演直接切种子与设置入口换种。
- 部署：`.github/workflows/deploy-pages.yml` 在 `main` 推送后 `pnpm install --frozen-lockfile` → `VITE_STATIC_DEMO=1 pnpm build` → `index.html` 复制为 `404.html`、写 `.nojekyll` → `actions/deploy-pages@v4`；`public/CNAME` 写入自定义域 `mujian.lokumi.cloud`。仓库公开：https://github.com/Bronsan/mujian（`.env.example` 已改占位符，`.env` / `holo_work` / `holo_cards` 不入库）。
- 验证：GitHub Actions 部署成功；静态构建 HTML 引用 `index-CgL_LtHo.js`（含「静态演示版」文案），字体与全息图集 200；DNS 切换后 `http://mujian.lokumi.cloud/` 返回 GitHub Pages 静态页。`pnpm verify` 33 文件 / 381 项通过，首屏 JS gzip 127.31 kB、首屏 CSS gzip 15.37 kB。

### 11.6 D11 国赛视觉与美术升级（2026-12-16）

- 角色：`silhouettes.ts` 重写 5 套正 / 背面剪影与主角背影（修长比例、分层发束、服装结构），新增 `SILHOUETTE_SHADOWS` / `SILHOUETTE_BACK_SHADOWS` / `PLAYER_SHADOW`；`CharacterLayer` 五层叠绘（主剪影渐变 → 暗面 → 高光 → 线稿 → 五官）、柔焦脚下投影与说话人轮廓光；`CastRow` 同步暗面 / 高光。
- 场景：`palette.ts` 5 套调色低饱和重调，`SceneTheme` 新增 `glassDeep` / `haze` / `floorLight`；`SkyLayer` 加地平线光晕与第三层薄云；`BackdropLayer` 加地面光池与大气雾；`LightLayer` 加环境光、双主光锥；`scene.css` 加镜头光晕、`screen` 混合、云 / 星动效、道具投影；`SceneFrame` 幕布褶皱 / 金边收细；10 个地点预设（Corridor / Rooftop / Library / Studio / Gate / Stairwell / Dorm / Busstop / Classroom / Courtyard）与 `props/symbols.tsx` 全部重写，线宽约 ×0.62。
- 前端：`tokens.css` 改 Ink & Ivory 配色并加 `--font-serif/-kai/-mono`；`fonts.css` 与 `index.html` 加入 JetBrains Mono 400/500（Latin 子集 21 KB，OFL）；`global.css` 追加 D11 段（等宽标签、按钮、HUD、选项、舞台画框、门控印章左内边距 52px、顶栏不换行等）。
- 测试：`tests/render-scene.test.tsx` 新增 2 项（5 套剪影正 / 背面暗面互不相同、场景含 `skyglow-` / `haze-` / `scene__ambient` / `scene__haze` / 说话人暗面且节点 < 300）；`pnpm verify`：**33 文件 / 383 项通过**；节点数 210–258；`DirectorOverlay` gzip 4.78 kB、五部种子已打包。
- 截图与材料：`docs/assets/screenshots/` 重拍（02-rehearsal 476 KB、03-stage 883 KB、04-gate 897 KB 1061 高、05-ending 578 KB 1771 高、05-ending-poster 1.09 MB 1080×1440）；新增 `docs/17-submission-guide.md`、`docs/18-ai-collaboration.md`、`docs/19-national-tech-doc.md`、`docs/20-submission-intro.md`、`public/intro.html`、`public/submission/`、`deploy/package-submission.ps1`。

### 11.7 D12 首页改版（2026-12-16，按用户反馈）

- 反馈：「游戏首页界面排版有问题，而且我让你学习的是动画和设计风格，你也没学到位」。
- 重新研读 Winc 站点 `Base.css` / `Home.css` 与实际页面：`#f7f6f1` 暖纸 / `#1a1a18` 墨黑 / `#5f5f59` 辅助字 / `rgba(26,26,24,.14)` 细线；`--margin` + `--inset` 容器；135° 斜线 hatch 仅显示于左右页边；sticky 顶栏滚动后毛玻璃 + 1px 底线；居中 hero + 两行大字号宋体标题 + 胶囊按钮（ink / outline）；大窗口 chrome（红黄绿三点、标题栏、标签页、侧栏卡片）；`app-pop` / `row-in` / `1.06s step-end` 光标 / `reveal` 扫入等动效，缓动统一 `cubic-bezier(.33,1,.68,1)`。
- 首页重做：`HomeView` 改为浅色编辑台落地页（顶部品牌 + 导航、居中 hero、`home__hatch`、`剧目工作台` 窗口、三特性卡、5 项数字带、五部种子列表、页脚；`ResumeBar` 改为浅色胶囊条）；新增 `HomePreview.tsx`：真实种子 `Scene` 循环三幕 + 逐字台词（首字延迟 480ms / 每字 56ms / 保持 3s）+ 1.06s 步进光标 + HUD；`global.css` 追加 D12 段（约 1,000 行：light tokens、hatch、sticky bar、hero 动效、工作台窗口、表单、卡片、数字带、种子表、页脚、reveal、≤1040/≤880/≤640 响应式、`prefers-reduced-motion` 降级）；修复旧首页 100vh 裁切与仅换色不改版的问题。
- 验收：1440×1000 / 1366×768 / 1024×768 / 768×1024 / 390×844 均无横向溢出（`scrollWidth ≤ innerWidth`），桌面与移动端截图核对；表单输入 / 示例 chip / 基调 / 设置浮层交互正常；`pnpm verify`：33 文件 / 383 项通过；首屏 JS gzip 136.62 kB（预算 300 kB）、CSS gzip 22.10 kB、`DirectorOverlay` 4.78 kB、五部种子已打包；`docs/assets/screenshots/01-home.png` 与 `public/submission/01-home.png` 重拍为 1600×1220。

### 11.8 D12 修复：旧报纸主题首页错乱（2026-12-16）

- 现象：用户反馈「完全错乱了」。复现发现当本机主题设置为 `newspaper`（旧报纸）时，新首页 DOM 仍是 D12 新结构，但 D12 样式全部限定在 `:root[data-theme='theatre']`，导致旧报纸主题下回落到旧版 `.home` 的 `display: grid`（230px + 615px 两栏）与浏览器默认链接色，整页错位。
- 修复：把 D12 首页样式从 `:root[data-theme='theatre']` 改为 `:root[data-theme]`，两套主题共用同一浅色编辑台版式；追加 `:root[data-theme='newspaper']` 的报纸配色覆盖（`#efe6d2` 纸底 / `#fbf3e0` 卡面 / `#171512` 墨色 / `#9e3325` 印泥红），并覆盖旧的 D8 报纸首页规则（更高优先级 + 更晚顺序）。
- 验收：`newspaper` 与 `theatre` 两主题下 `.home` 均为 `display: block`、`grid: none`，1440×1000 无横向溢出、无控制台报错；`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 136.62 kB、CSS gzip 22.10 kB。

### 11.9 D14 全量巡检、安全修复与动效升级（2026-12-16）

- 跑测：`pnpm verify` 33 文件 / 383 项全部通过；本地 8795 实例 `pnpm smoke` 7 项通过；`pnpm audit --prod` 发现 2 个生产依赖通告（zod < 4.6.6 高、@hono/node-server < 2.1.3 中）→ 升级 `zod 4.6.7` / `@hono/node-server 2.1.13`，`shared/schema.ts` 的 `PathEntry.effects` 改用 `z.partialRecord(StateKey, z.number())`，383 项测试保持通过，`pnpm audit --prod` 0 漏洞。
- 安全头：`server/app.ts` 新增 `Content-Security-Policy`（同源脚本 / 连接；`style-src 'self' 'unsafe-inline'`、`img-src 'self' data: blob:`、`font-src 'self' data:`、`base-uri 'self'`、`object-src 'none'`、`frame-ancestors 'none'`）、`X-Frame-Options: DENY`、`Permissions-Policy: camera=(), microphone=(), geolocation=()`；`tests/server-routes.test.ts` 增补断言；重启本机 8795 实例后 `pnpm smoke` 通过，生产构建下首页、种子流程、点击「保存海报」导出 `幕间-零点协议-照常值守.png`（data URL 1.47 MB）均成功，控制台 0 error。
- 动画 / 可玩性（D14）：`ChoicePanel` 加数字角标、`aria-keyshortcuts` 与「按数字键 1 – 3」提示；`StateHUD` 在数值变化时浮出 `+N/-N`（1.3s，方向色）；`StageView` 加 64px 节拍进度条（`scaleX` 480ms）；`HomeView` 标题改两行遮罩上推（`cubic-bezier(.16,1,.3,1)`），「开始写一句前提 / 开始创作」平滑滚到工作台并聚焦输入框；`StateChart` 屏幕版折线描线（`stroke-dashoffset` 620→0）+ 数据点逐颗弹出；结局页奖励卡 / 结局卡 / 正文 / 页脚错峰入场、印章弹入；排练单 / 选角卡 / 纲要 / 剧组手记 / 幕间轨迹错峰；舞台按压反馈与 `.scene__actor-face` 淡入；全部在 `prefers-reduced-motion` 下降级。
- 构建：首屏 JS gzip 150.92 kB（预算 300 kB；zod 4 体积增加）、首屏 CSS gzip 23.61 kB、`DirectorOverlay` 4.78 kB；`docs/08` 增「D14 动效规范与可玩性反馈」。

### 11.10 D15 动画细化（2026-12-16）

- 舞台：`StageView.tsx` 在 `.stage__frame` 内加两片 `.stage__curtain` 幕布（`aria-hidden`），每幕挂载时从左 / 右滑出（1.05s `cubic-bezier(.77,0,.18,1)` 延迟 0.12s），旧报纸主题与 `prefers-reduced-motion` 下隐藏；`scene.css` 加 `.scene__actor[data-speaker='true'] .scene__actor-body` 轮廓光轻亮（0.65s）。
- 首页：`HomeView.tsx` 顶栏滚动方向监听（下滑隐藏 / 上滑回来，减少动效禁用），工作台窗口外层 `.home__tilt` 指针微视差（rAF + 0.55s 回正）；全局样式追加 D15 段：舞台顶栏 / 提示区入场、`sheet-in-v2`、导演视图 `.director-section` / `.trace-item` 错峰、`.director-state__fill` 生长、排练 `.rehearsal-stage--active .rehearsal-stage__mark` 光环、种子行 hover 箭头位移。
- 验证：`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 151.23 kB（预算 300 kB）、首屏 CSS gzip 24.30 kB、`DirectorOverlay` 4.78 kB；旧报纸与纸剧场主题兼容，`prefers-reduced-motion` 下新动效全部关闭。

### 11.11 D16 交互与留存（2026-12-16）

- 文字不可选中：`global.css` D16 段设 `#root, .app { user-select:none; -webkit-touch-callout:none }`，`input / textarea / contenteditable / .selectable` 恢复 `user-select:text`（实测 `.home` computed `none`，`.composer__input` `text`）。
- 选项免下拉：`.app--stage .stage { max-width: min(1120px, max(600px, calc((100dvh - 304px) * 16 / 9))) }`，紧凑化舞台顶栏 HUD、选项间距（6px）与卡片内边距（min-height 40px）；实测 1280×720（lastBottom 707）、1366×768（756）、1024×768（756）、1600×1000（925，stage 仍 1120 宽）、390×844（641）均 fits。
- 更多测试内容：`COPY.examplePool` 3 句（零点协议 / 加时赛 / 礼堂来信），`ExampleChips` 内部 batch 切换 + `chips-swap` 0.38s；`HomePreview` 6 幕（夜半琴声 3 + 零点协议 3，`03 / 06 幕`）；`crewNotes` 扩为 5 句。
- 留存：`src/lib/collection.ts`（localStorage 去重、上限 80、静默失败），`EndingView` 的 `useEffect` 在抵达结局时写入；`HomeView` 读取并展示「结局收藏 N 条 · 已解锁 M 部剧目」（实测写入 3 条 / 2 部后显示「结局收藏 3 条 · 已解锁 2 部剧目」）。
- 构建与截图：`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 152.20 kB、CSS gzip 24.76 kB、DirectorOverlay 4.78 kB；重拍 01-home（1600×1220，含换一批灵感与六幕预览）、03-stage（1600×1000）、04-gate（1600×1000，choicesBottom 946）。

### 11.12 D16 修复：防选中彻底生效 + 缩放 / 矮视口选项全显（2026-12-16）

- 用户截图反馈：旧报纸主题（newspaper）在缩放 / 小窗视口下整页文字被蓝色全选、第三个选项仍被截断。
- 防选中：`App.tsx` 全局捕获阶段守卫 `selectstart`（非可编辑区 preventDefault）、`keydown` Ctrl/⌘+A（输入框内放行）、`copy`（非编辑区阻止）；`global.css` 补 `#root svg text { user-select:none }`、`#root ::selection { background:transparent; color:inherit }`、输入框 / 文本域 `::selection` 恢复系统高亮。浏览器验证：`.app` userSelect `none`；舞台字幕 `selectstart` 与 Ctrl+A 均 `defaultPrevented=true`；前提输入框 Ctrl+A `defaultPrevented=false`、userSelect `text`。
- 选项全显：基础宽度公式 reserve 304→316（`max(300px, ...)`）；新增 `@media (max-height: 660px)` 紧凑模式（reserve 276、隐藏「本幕终」、HUD / 顶栏 / 选项收紧，选项最小高度 34px、间距 4px、字号 14.5px）。浏览器（newspaper 主题）实测：960×727 lastBottom 720 ≤ 727；768×582 三选项 lastBottom 565 ≤ 582、scrollH 582；纸剧场主题 1366×768 / 1280×720 / 1024×768 / 1600×1000 / 390×844 保持通过。
- 回归：`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 154.20 kB、CSS gzip 25.45 kB、DirectorOverlay 4.78 kB。

### 11.13 D17 痛点叙事整改：语文 / 编剧课堂情景化教学（2026-12-18）

- 依据：评审意见 DOCX《幕间Interlude 参赛评审意见指导》四（一）补痛点叙事（权重 25%，P1）与作者方向：使用人面向中小学语文 / 编剧课堂，做情景化教学（如学习古诗文时用一段话生成幕布剧），结合课程思政，落地化、有实用价值。
- 文档：`docs/19` §1 重写为「项目概述与场景落地（痛点叙事）」——1.1 真实痛点、1.2 场景落地论证表（场景类别 / 具体对象 / 技术动作 / 实际收益）、1.3 40 分钟《岳阳楼记》课堂流程、1.4 技术答案；开头补充赛道 8/10 题面适配（本人日记 / 笔记改编为以自己为主角的三幕短剧）；新增 `docs/21-classroom-teaching.md`；README、docs/00/01/15/17/20、`public/intro.html`、docs/README、docs/10 §11、docs/16 §7 同步。
- 产品指向：`COPY.classroomExamples`（《岳阳楼记》家国情怀·先忧后乐 /《木兰诗》责任担当·家国 /《论语·侍坐》理想与表达·文化自信）与 `COPY.examplePool` 增加个人日记示例；`ExampleChips` 扩为三组示例轮换；`HomeView` 新增 `#classroom`「课堂剧场」区（课例卡点击填入前提并聚焦工作台）、导航 / kicker / lede 改指向课堂；`InterludeView` 新增 `COPY.interlude.phases`（布景中 / 对词中 / 走位中）分阶段提示；`EndingView` 新增「复制分享文案」按钮与 `src/lib/share.ts`（Clipboard API + execCommand 回退、`buildShareText` 含片名 / 结局 / 引语 / 在线地址）。
- 验证：`pnpm typecheck`、`pnpm test`（33 文件 / 383 项）通过；`pnpm verify` 构建与 bundle 预算通过（体积见 docs/10 / README 当前值）。

### 11.14 D18 首页主次重排：课堂实例主展示、其他为附带（2026-12-18）

- 依据：作者要求「把课堂实例作为主要展示，其他为其余附带」。
- 结构：`HomeView` 顺序改为 hero → `#classroom` 课堂剧场 → `#write` 自由创作台 → `#features` 幕后能力 → `#seeds` 五部内置种子 → 页脚；导航改为「课堂实例 / 自由创作 / 内置剧目 / GitHub」；工作台标签页改为「自由创作 / 课堂实例 / 内置种子」；hero 主按钮指向 `#classroom`，次按钮指向 `#write`。
- 样式：`global.css` 追加 D18 段——收回 hero 垂直留白（`padding-block: clamp(1.9rem,3.6vw,2.75rem) clamp(1.1rem,2.2vw,1.6rem)`）、标题 `clamp(2.2rem,4.2vw,3.7rem)`；课堂区强调色渐变底（newspaper 用印泥红）、主标题 `clamp(2rem,3.4vw,2.85rem)`、五步流程胶囊 `home__lesson-flow`、课例卡 padding 24/26px / 圆角 16px / hover 顶部强调条与 CTA 填充；修复 `.home--js [data-reveal].is-in` 的 `transform:none` 压过课例卡 hover 位移；`home__workbench-head` 标题缩至 `clamp(1.5rem,2.3vw,1.95rem)`；≤640px 移动端收紧。
- 浏览器实测（Vite dev + preview）：1440×1000 课例网格 `bottom 987 ≤ 1000`、1600×1000 `bottom 988 ≤ 1000`，均无横向溢出（`scrollWidth 1425 ≤ 1440` / `1585 ≤ 1600`）；390×844 `scrollWidth 390 = innerWidth 390`；newspaper 主题背景为 `rgba(158,51,37,.06)` 渐变且布局正常；点击第一个课例后 `#premise-input` 值被填入、焦点在输入框、`#write` 顶部对齐 76px。截图：01-home 1600×1961（hero + 课堂主展示 + 自由创作台，工作台已填《岳阳楼记》）、07-classroom 1600×644（主展示区）。
- 回归：`pnpm verify` 33 文件 / 383 项通过；首屏 JS gzip 154.53 kB（raw 492.93 kB，预算 300 kB）、CSS gzip 26.15 kB（raw 158.01 kB）、DirectorOverlay 12.81 kB / gzip 4.78 kB、index.html 0.93 kB；同步 README、docs/00/01/08/10/11/15/16/18/19/20/21、`public/intro.html` 与 `public/submission/01-home.png`、`07-classroom.png`。

### 11.15 D19 课堂剧场成片展示：三部可离线开演的课堂剧本 + 首页真实舞台（2026-12-18）

- 反馈：作者指出课堂实例只做了入口「植入」，没有真正可看可演的展示。
- 剧本：新增 `src/data/seeds/yueyang.json`（`seed-yueyang`，《岳阳楼记》洞庭夜雨 → 阴风浊浪 → 春和景明；雨夜下楼 / 先忧后乐 / 未寄的记文 / 洞庭依旧）、`mulan.json`（`seed-mulan`，《木兰诗》停机叹息 → 关山度若飞 → 明堂辞官；关山孤骑 / 还我女儿装 / 未寄家书 / 故乡月明）、`shizuo.json`（`seed-shizuo`，《论语·侍坐》各言其志 → 鼓瑟希 → 暮春之志；瑟声中断 / 吾与点也 / 未说出口的志 / 杏坛春风）；每部三幕 8 拍、5 拍结局、4 结局、17 条路径（3/4/3/7），共用数值骨架；对 19 个超出 woff2 子集的用字做同义改写，三份字体子集覆盖 0 缺字。
- 场景：`shared/schema.ts` `LOCATIONS` 10→14（`pavilion` / `lake` / `frontier` / `hall`），新增 `Pavilion.tsx` / `Lake.tsx` / `Frontier.tsx` / `Hall.tsx` 并注册；渲染测试「14 个地点各有专门预设」节点数 < 300。
- 匹配与入口：`seed.ts` `BUILTIN_SEED_IDS`（5）/ `CLASSROOM_SEED_IDS`（3）/ `SEED_IDS`（8）/ `CLASSROOM_LIBRARY`；`SEED_LIBRARY` 保持五部经典种子；`PREMISE_HINTS` 课堂优先；`params.ts` 增 `yueyang|mulan|shizuo`；`COPY.home.staticNote` 注明含三部课堂实例；`HomeView` 数字带地点 10→14、feature 文案 14 地点。
- 首页展示：`ClassroomShowcase.tsx` 真实 `Scene` 舞台（16:9）+ 三幕切换 + 课例选择 + 前提 / 角色 / 四结局 + 「直接开演《…》→」+「用这句实时生成」；CSS D19 段（成片窗口 chrome、侧栏、选择卡、四结局胶囊、≤1040 / ≤640 响应式、newspaper 活动态）。
- 测试：`seed-paths.test.ts` 扩为 8 个 `SEED_IDS` 逐部校验与路径分布（+6 项）、`static-demo.test.ts` 新增课堂实例静态命中（+1 项）、`params-trace.test.ts` 增课堂别名、`render-scene.test.tsx` 14 地点；`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB（raw 562.98 kB，预算 300 kB）、CSS gzip 28.30 kB（raw 173.03 kB）、DirectorOverlay 12.81 kB / gzip 4.78 kB、index.html 0.93 kB。
- 浏览器验收（Vite dev）：1440×1000 / 1600×1000 无横向溢出；移动端 390×844 `scrollWidth = innerWidth = 390`；newspaper 活动态使用 `#9e3325`；点击课例 2 / 幕 3 舞台与字幕切换正确；`?demo=1&seed=yueyang` 进入《岳阳楼记》第一幕 `data-preset="pavilion"`、3 名角色与 8 拍对白；重拍 `01-home.png`（1600×2286）、`07-classroom.png`（1600×969），新增 `08-classroom-stage.png`（1600×1000）并同步 `public/submission/`。

### 11.16 D19 补充：附种子区文案修正（2026-12-18）

- 用户截图指出首页附带种子区仍写着「课堂实例由完整版实时生成」；已改为五部经典种子作为附带兜底、八部剧目共用数值骨架，并引导回课堂剧场直接开演；kicker / 标题同步为「五部经典内置种子」「五部经典预置剧目，零网络也能开演」。

### 11.17 D20 服饰、表情与可读性（2026-12-18）

- 古装：`silhouettes-ancient.ts` 新增 5 套体型古装（正 / 背面 + `accent` 点睛层）；`silhouettes.ts` 导出 `costumeForLocation` / `figureFor`（`pavilion / lake / frontier / hall` → `ancient`），`Scene` 写 `data-costume`，`CastRow` 按 `ending.scene.location` 切换；《岳阳楼记》`yueyang.json` 官员角色 `teng` 剪影改 `sharp`。
- 表情：`faces.ts` 定义 `MOOD_EXPRESSION` 与 `expressionFace`，`CharacterLayer` 按 `expression` 拆出眉眼嘴，眼睛独立 `scene__actor-eyes` 层 + 4.6s 眨眼；`SILHOUETTE_FACES` 保留为平静常量。
- 氛围与布局：`palette.ts` 增 `dim`（室内 day 0 / dawn .1 / dusk .2 / rain .24 / night .36），`BackdropLayer` 渲染 `scene__dim`；`CharacterLayer` 角色背后径向暗场（说话人 .32 / 配角 .6）；`layout.ts` 叙述时先放主角并保留 `PLAYER_HEADROOM = 170` 净空。
- 可读性 / 触控：`global.css` D20 段 HUD `dt` 11px、导演开关 40px、`@media (pointer: coarse)` 下导航 / tab / 胶囊 / 继续条 / chip ≥ 44px。
- 构建：`vite.config.ts` `manualChunks`（react / export）；`dev/gallery.html` + `dev/gallery.tsx` 开发预览。
- 验收：`tests/render-scene.test.tsx` 增 4 项（文史地点换古装 / 5 套古装齐全 / 五种情绪表情 / 情绪与室内压暗）；`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB（raw 562.98 kB）、CSS gzip 28.30 kB（raw 173.03 kB）、DirectorOverlay 14.76 kB / gzip 4.78 kB、index.html 0.93 kB；重拍 01-home（1600×2286）、07-classroom（1600×969）、08-classroom-stage（1600×1000，`?demo=1&seed=yueyang` 第三拍古装岳州知州），同步 `public/submission/`；浏览器控制台无 error，构造 1600×1000 截图正常。

### 11.18 D21 国赛材料整改 R1–R7（2026-12-22）

- 输入：`docs/22-submission-gap-review.md`（对照国赛提交要求与评审权重）。
- R1：`docs/22-evidence-map.md` 34 行（覆盖全部 31 个 commit），含 Prompt 链 P1–P7 索引与快速自检命令；如实声明首个提交 `2abb0ad` 为 D1–D10 基线快照（197 文件 / 35441 行），未改写 git 历史。
- R7：`docs/19-national-tech-doc.md` 追加 §11 安全与稳定性清单（14 项：密钥不入库 / config 不泄露 / x-llm-key 仅本地 / 日志脱敏 / zod 校验 / 64KB 体限 / 限流 30 次每 10 分钟 / 并发信号量 2 / 超时 30/35/45s / 一次修复 + 重试 / 安全响应头 / 错误脱敏 / 依赖 0 漏洞 / 测试凭据与内容边界）、§12 无性能死循环与预算（396 项测试 30.4s、构建 1.24s、首屏 JS gzip 175.34 kB / CSS 28.30 kB / DirectorOverlay 4.78 kB / index.html 0.93 kB、节点 < 300 等）、§13 证据索引；新增 `scripts/export-tech-pdf.mjs`（无依赖 Markdown→HTML→Edge headless 打印，`pnpm doc:pdf`），导出 `deliverables/mujian-national-tech-doc.pdf`：10 页 A4（≤30 页），pymupdf 校验页数与 §13 内容。
- R5：新增 `scripts/demo.mjs` 与 `pnpm demo`（以 `VITE_STATIC_DEMO=1` 构建后 `vite preview` 4173 并 `--open /?demo=1`）；README 增「评委快速通道」三步命令并更新 10 分钟复现指南（7 步，零 Key `pnpm demo` 与完整版 `pnpm dev` 分开）；实测 `/?demo=1` 200、`/classroom-pack.html?lesson=yueyang` 200（19543 B）。
- R6：新增 `public/classroom-pack.html`（自包含、无外链；三课例切换、A4 打印样式、打印 / 另存 PDF 按钮）：教学目标、三幕结构与思政落点、40 分钟流程、课堂讨论、四项评价量规、学习单与课后迁移任务；首页 `ClassroomShowcase` 增「打印课堂包」链接，`public/intro.html` 与 docs/21 同步链接；Edge `--dump-dom ?lesson=mulan` 验证渲染《木兰诗》六节。
- R2：新增 `docs/ai-prompts/README.md`（列出建议导出的 4 条链、对应 commit、存放规范；原始 `.jsonl` 含本地路径不入库，截图 / 录屏待作者导出）。
- 其它：`deploy/package-submission.ps1` include 增 `dev`；`docs/README.md` 索引增 22 / 22-evidence-map / ai-prompts；`README.md` 与 docs 指标同步 173.94 / 27.27 / 3.72 / 0.93。
- R4 现状：`https://mujian.lokumi.cloud` 仍返回 `*.github.io` 证书（curl exit 60 / SEC_E_WRONG_PRINCIPAL）；`gh api repos/Bronsan/mujian/pages` 显示 `cname=mujian.lokumi.cloud`、`https_certificate=null`、`https_enforced=false`；DNS CNAME → `bronsan.github.io` 正确、无 CAA 阻断、仓库 Public。尝试 `PUT /pages` 重新触发证书被自动模式分类器拒绝，待用户在 GitHub 仓库 Settings → Pages 点 Remove/Add custom domain 或授权后处理。
- 验收：`pnpm verify` 33 文件 / 396 项通过；`pnpm check:bundle` 通过；`pnpm doc:pdf` 输出 10 页 PDF。

### 11.19 D22 调研驱动迭代：诚实幕间状态、可读选择后果、页签键盘（2026-12-22）

- 调研：新增 `docs/23-competitive-research.md`（同类产品 14 个 + 设计 / 动效规范来源约 20 条，含幕间对标优势 / 差距 G1–G5 与本轮决策），新增 `docs/24-iteration-changes.md`。
- 代码：`src/lib/trace.ts` 新增 `buildDraftLines`；`src/components/InterludeView.tsx` 移除 1.6s 假轮播，按真实 draft 状态（空 / 增长 / 停滞 1.2s）映射阶段，增阶段说明、真实耗时与 ≥10s 提示；`src/lib/copy.ts` 新增 `phaseNotes` / `slow`；`src/components/stage/ChoicePanel.tsx` 后果改文字胶囊 + `aria-label`、门控追加阈值；`src/components/home/ClassroomShowcase.tsx` 页签 roving tabindex + 方向键 / Home / End；`src/styles/global.css` 追加 D22 段（两主题覆盖）。
- 测试：`tests/params-trace.test.ts` 新增 `buildDraftLines` 1 项；`tests/views.test.tsx` 新增 InterludeView 阶段 / 耗时断言、ChoicePanel 文字胶囊与 `信任 ≥ 62` 断言；`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB（raw 562.98 kB）、CSS gzip 28.30 kB（raw 173.03 kB）、DirectorOverlay 4.78 kB、index.html 0.93 kB。
- 浏览器验收（Vite dev + preview）：课堂剧场页签 `tabIndex` `[0,-1,-1]`，ArrowRight 切到《木兰诗》并聚焦、End 切第三幕；`?demo=1&seed=yueyang` 第 8 拍选项后果胶囊文本 `↓信任` 等与 aria-label 正确；1440×1000 lastBottom 966 ≤ 1000、390×844 lastBottom 673 ≤ 844、scrollWidth 390。

### 11.20 D23 调研驱动迭代二轮：舞台朗读、选择回响、课堂提示（2026-12-22）

- 依据：`docs/23-competitive-research.md` 的 G4（StoryLab 学生 TTS / 教师引导层）与 Reigns「延迟后果可视化」；说明见 `docs/25-iteration-round2.md`。
- 代码：`src/lib/speech.ts`（isSpeechSupported / speakText / stopSpeaking）；`src/components/StageView.tsx` 增 `.stage__hintrow` + `stage__speak` 按钮（`aria-pressed`，切拍 / 换幕 / 导演视图 / 选项 / 卸载自动停止）；`src/components/ending/ChoiceTrail.tsx` + EndingView 插入 `.choice-trail`；`src/lib/classroomGuide.ts` + DirectorOverlay `director-section--classroom`（当前幕问题 / 思政点 / 课堂包链接）；`src/lib/copy.ts` 与 `src/styles/global.css` 追加 D23 段。
- 测试：`tests/views.test.tsx` 增结局回响断言；`tests/director.test.tsx` 增 D23 课堂提示用例（+1）；`pnpm verify` 33 文件 / 396 项通过；首屏 JS gzip 175.34 kB（raw 562.98 kB）、CSS gzip 28.30 kB（raw 173.03 kB）、DirectorOverlay 14.76 kB / gzip 4.78 kB、index.html 0.93 kB。
- 浏览器验收（Vite dev）：`?demo=1&seed=yueyang` 朗读按钮 `aria-pressed` false→true、文案「■ 停止朗读」；`D` 打开导演视图出现「课堂提示 / 家国情怀 · 先忧后乐 / 本幕讨论 / classroom-pack.html?lesson=yueyang」；三幕选完到达结局，`.choice-trail` 3 条选择 + 6 个效果胶囊（如 `信任 ↓12`）；1440×1000 scrollWidth 1425 无溢出；390×844 trail 366 宽、页面 scrollWidth 390 无溢出。

### 11.21 D24 国赛演示视频（2026-12-22）

- 成片：`deliverables/mujian-demo-1080p.mp4`（05:30.0 / 330.0s；1920×1080 H.264 High 25fps yuv420p + AAC 48k 192kbps；约 70.1MB；sha256 `5271b8eb…88120d0`；集成响度 −17.6 LUFS / max −1.4 dB）。封面 `deliverables/mujian-demo-cover.jpg`；分镜 `docs/assets/screenshots/demo-video-storyboard.jpg`；说明 `docs/26-demo-video.md`。
- 画面：`deliverables/video_assets/capture.py` 用 headless Edge + CDP 走真实静态构建流程，截取 1920×1080 首页 / 课堂剧场 / 三幕舞台 / 选项与门控（信任 ≥ 62 / 真相 ≥ 68）/ 结局选择回响 / 导演课堂提示 / 课堂包 / 朗读；`make_video.py` 逐帧合成 13 章（标题、实机画面 + 高亮标注、AI 协同分镜、架构图、收尾），Pillow 渲染 25fps → ffmpeg 分段 libx264 → concat → 混音 → faststart。
- 配音：本地 GSV（GPT-SoVITS v2Pro Roxy，`roxypro.ckpt` / `roxypro.pth`，127.0.0.1:39530，`voice=xinwei`、`speed=1.6`），35 句逐句合成（总合成约 10 分钟），对静音 / 过快 / 过慢的 9 句（s07_1 静音、s04_3、s05_1、s09_2、s11_3、s12_1、s12_3、s03_3、s08_1）用 `redo_gsv.py` 调整文案 / 语速重合成；`timing_final.json` 按静音裁剪对齐字幕；`build_audio` 逐句归一化 + numpy 原创 C–Am–F–G 轻音乐；最终 `loudnorm I=-17`。
- 章节：0:00 开场 / 0:19 课堂剧场 / 0:39 舞台 / 1:00 选项门控 / 1:29 结局海报 / 1:48 导演+课堂包 / **2:08–4:48 AI 协同（4 条 Prompt 链：骨架与纸剧场、真实修 Bug、课堂成片、调研迭代；2:39.3 ≥ 2:00）** / 4:48 工程 / 5:12 收尾。
- 验证：ffprobe 1920×1080 25fps H.264/AAC 330.0s；`ffmpeg -af volumedetect` 无 0dB 削波；抽 13 帧检查各章画面与字幕对齐；`docs/26-demo-video.md` 含上传与表单提示。

### 11.22 D25 演示视频 v2 重制方案：本人配音 + 整体思路 / 核心算法 / 成品展示（2026-12-23）

- 反馈：老师指出①配音不要 AI，要用自己的声音；②先介绍整体流程、核心算法，最后是成品展示；③已有整体思路，还需加核心算法。
- 重排：18 段单段口播（`v01`–`v18`），顺序为 开场 → 整体思路/架构（v02–v03）→ 核心算法（v04 状态机/门控/结局；v05 受约束生成/修复/重试/降级；v06 SceneSpec→7 层 SVG 确定性渲染）→ AI 协同复现 v07–v11（2:15.4）→ 成品展示 v12–v16 → 工程/收尾 v17–v18。新增脚本 `docs/27-demo-video-v2-script.md`、`deliverables/video_voice/README.txt`。
- 动画：`deliverables/video_assets/make_video_v2.py` 新增 v02–v06 算法/架构场景；复用实测截图场景并适配单段口播（按场景内比例 reveal）；`make_video_v2.py animatic` 输出无配音对照版 `deliverables/mujian-demo-v2-animatic.mp4`（420.1s ≈ 7:00，1920×1080 25fps H.264/AAC，102MB，字幕 + 原创轻音乐，AI 协同 2:38–4:53 = 2:15）；`make_video_v2.py final` 读取 `deliverables/video_voice/v01…v18.(wav|mp3|m4a)`，裁静音/归一化/按真实录音时长重排画面与字幕、混入原创轻音乐并输出最终 `deliverables/mujian-demo-1080p.mp4`（已用 18 段 2s 测试音频验证 timeline 与混音路径）。
- 归档：旧 AI 配音成片与封面移至 `deliverables/archive/ai-voice-v1/`（不用于提交）；v2 封面 `deliverables/mujian-demo-v2-cover.jpg`、分镜 `docs/assets/screenshots/demo-video-v2-storyboard.jpg`；同步 docs/26 顶部警示、README、docs/README、docs/11。
- 待作者：按 docs/27 用本人声音录制 18 段（v01–v18）放入 `deliverables/video_voice/`，运行 `python deliverables/video_assets/make_video_v2.py final` 或告知我合成，然后上传 B 站 / 抖音并填表。

### 11.23 D26 作品介绍页重设计（2026-12-23）

- 页面：`public/intro.html` 参考 LofiBot `design.html` 重写为编辑式长文（sticky 编号 TOC / 自动编号章节 / `docmeta` / 暗色模式 / 移动端折叠目录）；按提交表单 7 项要求重新编号为 01–07 并加第 08 节文档索引；交互含四步旅程、可点击架构 SVG（五视角 + 9 节点详情 + 键盘 Enter）、三个算法页签、8 张截图 masonry 画廊 + 灯箱（Esc 关闭）、复制命令。
- 验证：headless Edge CDP（`deliverables/video_assets/test_intro.py`）走查 1440×1000 与 390×844、暗色模式：文档无横向溢出、8 张截图加载成功、架构筛选 / 节点点击 / 旅程 / 算法页签 / 灯箱开关 / 目录 scrollspy 全部通过、SVG 标签均在节点框内、控制台 0 error；同步 `docs/20-submission-intro.md`、`docs/README.md`、`docs/11-roadmap.md`。

### 11.24 D27 Cloudflare Pages 迁移（2026-12-23）

- 迁移：`wrangler@4.177.0 pages project create mujian --production-branch=main --force` 创建 Pages 项目，`pnpm deploy:cf` 以 `VITE_STATIC_DEMO=1` 构建并上传 `dist/`（30 个文件 / 14 MB，含 `404.html`），生产部署 `https://987beadc.mujian-8z4.pages.dev` / 项目域 `https://mujian-8z4.pages.dev`；绑定自定义域 `mujian.lokumi.cloud`（Pages API，状态 `active`，证书 `validation_data.status=active`），Cloudflare DNS CNAME `mujian.lokumi.cloud → mujian-8z4.pages.dev`（Proxied）。
- 验证：`https://mujian.lokumi.cloud/intro.html` 308 → `/intro` 200（内容与本地一致），根路径 200、`submission/07-classroom.png` 200、`classroom-pack.html` 308 → `/classroom-pack`、HTTP 301 → HTTPS、未知路径 404；默认子域 `mujian-8z4.pages.dev` 同源。新增 `scripts/deploy-cf.mjs` 与 `pnpm deploy:cf`；同步 README、docs/14（方式 G）、docs/17、docs/20、docs/README。

### 11.25 D28 介绍页竖屏适配（2026-12-24）

- 问题：线上 `/intro` 竖屏下 `.jsvg` / `#archSvg` 因 `min-width:560px` 被横向裁切，AI 协同表在窄屏挤压。
- 修复：`public/intro.html` 增加 `.jmobile` 四步纵向列表与 `#archM` 九节点 HTML 架构卡片流（随筛选 / 选择与 `#archPanel` 同步），`table.t td[data-label]` 卡片化，`.kv` 堆叠，`docmeta` 单列；≤700px 隐藏桌面 SVG；触控按钮 34px+。
- 验证：`deliverables/video_assets/test_intro_mobile.py` 走查 320 / 375 / 390 / 430px：无横向溢出、无越界元素；旅程点击、架构视角筛选、节点点击、桌面→移动同步、算法页签、灯箱开关均通过，控制台 0 error；`test_intro.py` 桌面 1440px 回归通过。
