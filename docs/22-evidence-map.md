# 22 · 演进证据对照表（R1）

> 对应《22 · 国赛提交差距分析与整改清单》R1。用途：让评委从任一 commit 直接落到「功能模块 ↔ 需求 / D 编号 ↔ Prompt 链 ↔ 可运行测试 / 可演示入口」。
> 生成时间：2026-12-22 · 基线提交：`2abb0ad`（12-15 19:29，D1–D10 一次性导入基线，如实保留，**未改写历史**）· 其后 31 次提交为按模块的真实迭代。

## 0. 口径说明（如实声明）

- 本仓库在 2026-12-15 D10 收尾后首次上传 GitHub；`2abb0ad` 是当时工作区的**基线快照**（D1–D10 成果一次性导入，197 文件 / 35441 行），这一事实不粉饰、不通过重写历史伪装成逐日提交。
- 此后每次提交对应一个功能模块或一次真实 AI 协作迭代；同一模块的代码与文档分 commit 提交，便于逐条核验。
- 提交内测试断言均可在仓库根目录运行：`pnpm test -- --run <测试文件>`；全量 `pnpm verify` 串联 typecheck → 396 项测试 → build → bundle 预算（约 1 分钟）。

## 1. Commit ↔ 模块 ↔ Prompt 链 ↔ 验收证据（34 行）

| # | Commit | 日期 | D / 功能模块 | Prompt 链（docs/18） | 可运行验收 / 证据 | 可演示入口 / 附件 |
|---|---|---|---|---|---|---|
| 1 | [`2abb0ad`](https://github.com/Bronsan/mujian/commit/2abb0ad) | 12-15 19:29 | D1–D10 基线：五阶段生成、纸剧场、门控结局、导演视图、五部种子、海报、模板页 | §1–§3 | `tests/store-e2e.test.ts`（从首页开演到第三幕末，真实 HTTP/SSE）；`pnpm verify` 396 项 | `?demo=1&seed=piano`；截图 01–05 |
| 2 | [`06d4db0`](https://github.com/Bronsan/mujian/commit/06d4db0) | 12-15 19:38 | GitHub Pages 静态演示站、自定义域与双部署说明 | §3 | `tests/static-demo.test.ts`（开演不请求模型，按前提命中内置剧目） | 线上 <https://mujian.lokumi.cloud>（HTTP） |
| 3 | [`bd7d562`](https://github.com/Bronsan/mujian/commit/bd7d562) | 12-16 14:01 | D11 角色美术：5 套剪影重绘、正/背面、层次；主角背影 | §4 | `tests/render-scene.test.tsx`「5 套剪影都有正面 / 背面暗面…」「5 套剪影作为说话人画正面…」 | `?demo=1&seed=zero`；`dev/gallery.html` |
| 4 | [`4357fed`](https://github.com/Bronsan/mujian/commit/4357fed) | 12-16 14:01 | D11 场景美术：天空光晕/大气雾/环境光/光锥、10 地点重绘、道具投影 | §4 | `tests/render-scene.test.tsx`「场景包含天空光晕、大气雾、环境光与说话人暗面层，节点数仍 < 300」「14 个地点各有专门预设」 | 截图 03-stage / 05-ending；`dev/gallery.html` |
| 5 | [`b4a6009`](https://github.com/Bronsan/mujian/commit/b4a6009) | 12-16 14:01 | Ink & Ivory 编辑台视觉（Winc 排版与配色、等宽标签、JetBrains Mono） | §4 | `tests/views.test.tsx` StageView / ChoicePanel / EndingView 断言；`pnpm check:bundle` 字体打包 | 截图 01-home / 03-stage |
| 6 | [`519086d`](https://github.com/Bronsan/mujian/commit/519086d) | 12-16 14:01 | D11 回归测试：角色正背面暗面、场景层与节点预算 | §4 | `tests/render-scene.test.tsx` D11 2 项（暗面互不相同 / 场景层节点 < 300） | `pnpm test -- --run tests/render-scene.test.tsx` |
| 7 | [`abf5b69`](https://github.com/Bronsan/mujian/commit/abf5b69) | 12-16 14:01 | 国赛提交材料：提交指引 docs/17、技术文档 docs/19、AI 协同 docs/18、提词卡 docs/16 | §1–§4 | `pnpm check:bundle`（首屏预算与 8 部剧目打包）；文档链接检查 `test -f docs/19-national-tech-doc.md` | `docs/17`–`docs/20`、`docs/16` |
| 8 | [`9a3fdd3`](https://github.com/Bronsan/mujian/commit/9a3fdd3) | 12-16 14:01 | 在线介绍页 public/intro.html、最新截图、提交打包脚本 | §4 | `deploy/package-submission.ps1` 输出并校验 `SUBMISSION.txt`；`/intro.html` 200 | <https://mujian.lokumi.cloud/intro.html> |
| 9 | [`ba6c234`](https://github.com/Bronsan/mujian/commit/ba6c234) | 12-16 14:17 | 作品介绍源稿内嵌截图与 HTTPS 备用在线链接 | §4 | `rg -n "submission/" public/intro.html docs/20-submission-intro.md` | `docs/20` / `public/intro.html` |
| 10 | [`bc8343f`](https://github.com/Bronsan/mujian/commit/bc8343f) | 12-16 14:32 | D12 首页改版：Ink & Ivory 编辑台落地页、真实 Scene 预览、逐字台词、reveal | §4（追加 D12） | `tests/views.test.tsx` HomeView「空前提：标题、副标题、placeholder…」「填好前提后开演按钮可用…」 | 截图 01-home；首页首屏 |
| 11 | [`eff1465`](https://github.com/Bronsan/mujian/commit/eff1465) | 12-16 14:32 | D12 首页改版说明、截图与体积指标同步 | §4（追加 D12） | `pnpm check:bundle`；`rg -n "manualChunks" README.md && rg -n "173.86" README.md docs/` | `docs/11` D12 进度行 |
| 12 | [`850b9bb`](https://github.com/Bronsan/mujian/commit/850b9bb) | 12-16 14:42 | 修复 newspaper 主题下首页布局错乱 | §4（追加 D12） | `tests/d8-theme-fallback.test.tsx`「store.setTheme 持久化并同步到 <html>…」；浏览器 1440 / 390 检查 | 旧报纸主题首页 |
| 13 | [`93f2944`](https://github.com/Bronsan/mujian/commit/93f2944) | 12-16 15:16 | D14 安全与依赖：zod 4.6.7 / @hono/node-server 2.1.13、CSP 等安全响应头 | §4（追加 D14） | `tests/server-routes.test.ts`「未知 /api 路由返回 404 JSON 与安全响应头」；`pnpm audit --prod` 0 漏洞 | `pnpm smoke` 安全响应头 |
| 14 | [`96c6c37`](https://github.com/Bronsan/mujian/commit/96c6c37) | 12-16 15:16 | D14 动效与可玩性：HUD 浮字、热键角标、节拍条、火漆印、结局编舞、首页遮罩 | §4（追加 D14） | `tests/views.test.tsx` ChoicePanel / StageView / EndingView 断言；`tests/store.test.ts` 四条路径 | 截图 03-stage / 04-gate / 05-ending |
| 15 | [`b127f96`](https://github.com/Bronsan/mujian/commit/b127f96) | 12-16 15:16 | D14 动效/安全升级文档、指标与最新舞台截图 | §4（追加 D14） | `pnpm verify`（396 项）；截图尺寸检查（PIL 1600×1000） | `docs/08` D14、`docs/11` D14 |
| 16 | [`3a40820`](https://github.com/Bronsan/mujian/commit/3a40820) | 12-16 16:55 | D15 动画细化：幕布开场、顶栏隐性、窗口微视差、导演/弹层入场、说话人交接 | §4（追加 D15） | `tests/director.test.tsx`（导演抽屉 / 门控 / 角色秘密）；`tests/views.test.tsx`（幕间/排练 SSR） | 浏览器预览（首页 / 舞台） |
| 17 | [`eca6029`](https://github.com/Bronsan/mujian/commit/eca6029) | 12-16 16:55 | D15 动画细化说明与体积指标同步 | §4（追加 D15） | `pnpm check:bundle`；`pnpm verify` | `docs/08` D15、`docs/11` D15 |
| 18 | [`cbe17e7`](https://github.com/Bronsan/mujian/commit/cbe17e7) | 12-16 17:11 | D16 留存与可玩：换一批灵感、六幕预览、结局收藏、文字防选、选项免下拉 | §4（追加 D16） | `tests/views.test.tsx` HomeView / ResumeBar；`tests/d8-theme-fallback.test.tsx`；测试 396 项 | `?demo=1&seed=zero`；首页收藏胶囊 |
| 19 | [`902ec65`](https://github.com/Bronsan/mujian/commit/902ec65) | 12-16 17:11 | D16 布局 / 留存 / 动效说明与最新截图 | §4（追加 D16） | `pnpm verify`；截图 01/03/04 同步 `public/submission/` | `docs/11` D16、`docs/12` 11.11 |
| 20 | [`682681f`](https://github.com/Bronsan/mujian/commit/682681f) | 12-16 17:22 | D16 修复：全局防选中守卫（selectstart / Ctrl+A / copy）+ 矮视口三选项全显 | §4（追加 D16 修复） | 浏览器实测：`.app` userSelect none；字幕 Ctrl+A 阻止、输入框放行；960×727 / 768×582 三选项在视口内 | 截图 04-gate（1600×1000，choicesBottom 946） |
| 21 | [`4d90da1`](https://github.com/Bronsan/mujian/commit/4d90da1) | 12-16 17:22 | D16 修复说明同步 | §4（追加 D16 修复） | `rg -n "D16 修复" docs/08-visual-system.md docs/11-roadmap.md` | `docs/11` D16 修复）、`docs/08` D16 补记 |
| 22 | [`b80aa52`](https://github.com/Bronsan/mujian/commit/b80aa52) | 12-18 18:59 | D17 课堂指向：课堂三课例、课堂示例、AI 阶段提示（布景/对词/走位）、复制分享文案 | §4（追加 D17） | `tests/static-demo.test.ts`「D19：点击课堂实例后开演…」；`tests/views.test.tsx` EndingView 断言 | 首页课堂区；结局页分享文案 |
| 23 | [`fb58cb7`](https://github.com/Bronsan/mujian/commit/fb58cb7) | 12-18 18:59 | D17 痛点叙事整改：docs/19 §1 场景落地论证、新增 docs/21 课堂手册、README/介绍页同步 | §4（追加 D17） | `rg -n "场景落地论证" docs/19-national-tech-doc.md && rg -n "40 分钟" docs/21-classroom-teaching.md` | `docs/19` §1、`docs/21` |
| 24 | [`f46ec41`](https://github.com/Bronsan/mujian/commit/f46ec41) | 12-18 20:49 | D18 首页主次重排：课堂剧场主展示、自由创作台与种子降为附带 | §4（追加 D18） | `tests/views.test.tsx` HomeView SSR 断言；浏览器 1440×1000 `grid.bottom 987 ≤ 1000`、390×844 无溢出 | 截图 01-home / 07-classroom |
| 25 | [`46bf4de`](https://github.com/Bronsan/mujian/commit/46bf4de) | 12-18 20:49 | D18 首页主次说明、在线介绍页与 01/07 截图同步 | §4（追加 D18） | `pnpm verify`；`git diff --stat` 核对截图 | `docs/11` D18、`public/intro.html` |
| 26 | [`f8c1333`](https://github.com/Bronsan/mujian/commit/f8c1333) | 12-18 21:16 | D19 三部可离线课堂剧本（岳阳楼记 / 木兰诗 / 论语·侍坐）+ 4 个文史地点预设 + 关键词命中 | §4（追加 D19） | `tests/seed-paths.test.ts`「五部内置种子 + 三部课堂实例」「每部四结局全部可达」；`tests/render-scene.test.tsx`「14 个地点各有专门预设」；`tests/static-demo.test.ts` D19 项 | `?demo=1&seed=yueyang` / `mulan` / `shizuo`；截图 08-classroom-stage |
| 27 | [`f4ecbcc`](https://github.com/Bronsan/mujian/commit/f4ecbcc) | 12-18 21:16 | D19 首页课堂剧场真实舞台成片展示 ClassroomShowcase（课例/三幕切换、四结局、直接开演/实时生成） | §4（追加 D19） | `tests/views.test.tsx` HomeView；浏览器交互实测（切换课例/幕次 / `?demo=1&seed=yueyang` 第一幕） | 截图 01-home / 07-classroom；首页课堂剧场 |
| 28 | [`9c5d409`](https://github.com/Bronsan/mujian/commit/9c5d409) | 12-18 21:16 | D19 课堂剧本、展示、文档与 08 实机截图同步 | §4（追加 D19） | `pnpm verify`（33 文件 / 396 项）；`pnpm check:bundle`（8 个 seed id 均在产物内） | `docs/13` §5.3、`docs/21` §3 |
| 29 | [`e2e08c6`](https://github.com/Bronsan/mujian/commit/e2e08c6) | 12-18 21:45 | 修正附带种子区过时文案：八部剧目共用数值骨架、课堂剧本可回上方直接开演 | §4（追加 D19 补充） | SSR 构建文案检查 `rg "五部经典预置剧目" dist/assets/*.js`；首页无「课堂实例由完整版实时生成」 | 首页 `#seeds` 区域 |
| 30 | [`ec5afa4`](https://github.com/Bronsan/mujian/commit/ec5afa4) | 12-18 21:45 | 附带种子区文案与首屏体积指标同步 | §4（追加 D19 补充） | `pnpm check:bundle`；`pnpm verify` 通过 | `docs/08` D19 补充、`docs/12` 11.16 |
| 31 | [`e5c54ba`](https://github.com/Bronsan/mujian/commit/e5c54ba) | 12-18 22:47 | D20 古装服饰、情绪表情、室内压暗、站位净空、可读性/触控、manualChunks、dev 预览页 | §4（追加 D20） | `tests/render-scene.test.tsx`「文史地点换古装，其余地点保持时装」「5 套古装剪影正背面齐全…」「五种情绪各有表情…」「场景情绪决定说话人的表情，室内地点夜里压暗布景」 | 截图 01/07/08（《岳阳楼记》古装实机）；`dev/gallery.html` |
| 32 | [`73be7f4`](https://github.com/Bronsan/mujian/commit/73be7f4) | 12-22 | D21 国赛材料整改 R1/R2/R5/R6/R7：证据表、安全/性能清单+PDF、pnpm demo、可打印课堂包、Prompt 导出索引 | §5（可复现 Prompt 策略）+ docs/22-gap-review | `pnpm verify`（33 文件 / 396 项）；`pnpm demo` 实测 `/?demo=1` 200；`pnpm doc:pdf` 10 页；Edge `--dump-dom` 课堂包六节渲染 | `docs/22-evidence-map.md`、`deliverables/mujian-national-tech-doc.pdf`、`public/classroom-pack.html`、`docs/ai-prompts/README.md` |
| 33 | [`88786c1`](https://github.com/Bronsan/mujian/commit/88786c1) | 12-22 | D22 调研驱动迭代：诚实幕间阶段/可读草稿/耗时、选择后果文字胶囊与门控阈值、课堂剧场页签键盘；调研与修改说明 docs/23–24 | §5 + docs/23 | `tests/params-trace.test.ts`（buildDraftLines）；`tests/views.test.tsx`（interlude phase-note / 信任上升 / 信任 ≥ 62）；`pnpm verify` 33 文件 / 396 项 | 临场反馈：幕间阶段说明 + 可读草稿、`↓ 信任` 胶囊、页签方向键切换；`docs/24-iteration-changes.md` |
| 34 | [`c5ee183`](https://github.com/Bronsan/mujian/commit/c5ee183) | 12-22 | D23 调研二轮迭代：舞台朗读（TTS）、结局「选择回响」、导演视图课堂提示；docs/25 | §5 + docs/23 | `tests/views.test.tsx`（choice-trail 3 项）；`tests/director.test.tsx`（D23 课堂提示）；`pnpm verify` 33 文件 / 396 项 | 浏览器验证：`?demo=1&seed=yueyang` 朗读按钮 aria-pressed 切换、课堂提示区块、结局选择回响；`docs/25-iteration-round2.md` |

## 2. Prompt 链索引（docs/18-ai-collaboration.md）

| 编号 | 主题 | 对应迭代 / 提交 |
|---|---|---|
| P1 | 选题、设计文档与可跑骨架 | docs/18 §1；`2abb0ad` |
| P2 | 五阶段管线、纸剧场与可靠性（D2–D8） | docs/18 §2；`2abb0ad` |
| P3 | 生产部署、角色正/背面与 D10 材料 | docs/18 §3；`bd7d562`–`e5c54ba` 中 D10 相关基线 |
| P4 | GitHub 开源、GitHub Pages 与国赛视觉升级（D11–D13） | docs/18 §4；`bd7d562`–`b127f96` |
| P5 | D14–D16 动效、安全、留存、防选中与视口修复 | docs/18 追加 D14 / D15 / D16 / D16 修复；`93f2944`–`4d90da1` |
| P6 | D17–D18 课堂痛点叙事与首页主次重排 | docs/18 追加 D17 / D18；`b80aa52`–`46bf4de` |
| P7 | D19–D20 课堂剧场成片展示、古装与表情 | docs/18 追加 D19 / D20；`f8c1333`–`e5c54ba` |

## 3. 快速自检（评委 30 秒）

```bash
git clone https://github.com/Bronsan/mujian && cd mujian
pnpm install --frozen-lockfile
pnpm verify                    # typecheck → 396 项测试 → build → bundle 预算
pnpm demo                      # 零 Key / 零网络：一键构建并打开课堂与种子演示（见 README「评委快速通道」）
```

- 在线静态演示（无 Key 可玩 8 部剧目）：<https://mujian.lokumi.cloud>（`?demo=1&seed=yueyang`（或 `mulan` / `shizuo` / `zero` / `overtime` / `bus` / `desk` / `piano`））
- 课堂剧本实机截图：`docs/assets/screenshots/08-classroom-stage.png`；课堂手册：`docs/21-classroom-teaching.md`；可打印课堂包：`public/classroom-pack.html`（见 R6）
- 完整版复现（需要模型 Key 的部分单列）：`.env.example` → `.env` → `pnpm dev`；或 `pnpm build && pnpm start` + `pnpm smoke http://127.0.0.1:8787`
- 安全 / 稳定 / 性能清单：`docs/19-national-tech-doc.md` §11–§13（R7）；技术文档 PDF：`deliverables/mujian-national-tech-doc.pdf`
- 原始 AI 协作记录与 Prompt 快照：`docs/18-ai-collaboration.md` 与 `docs/ai-prompts/`（如已由作者导出，见 docs/README）

## 4. 事实核对备注

- 本表覆盖至 D23 调研二轮迭代提交 `c5ee183`，共 34 个 commit（基线 + 33 次迭代 / 整改）；其后仅本表或文档同步的提交不再逐行展开。所有 hash 可在 GitHub `/commit/<hash>` 直接打开。
- 本表不补造提交、不把文档提交包装成功能提交；文档 commit 的验收为链接/文案/截图一致性检查与 `pnpm verify`。
- 当前全量验收：`33` 个测试文件 / `394` 项测试通过；首屏 JS gzip `175.34 kB`（预算 300 kB）；首屏 CSS gzip `28.30 kB`；导演视图独立懒加载 `4.78 kB`。
