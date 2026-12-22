# 24 · 调研驱动迭代说明（D22：诚实幕间状态、可读选择后果、页签键盘可访问）

> 对应调研与对标分析：[23-competitive-research.md](23-competitive-research.md)（2026-12-22）。
> 代码与文档提交：`88786c1`（GitHub `main`）。本轮遵循调研结论：**不新增炫技动效，优先修正等待状态真实性、选择后果可读性与键盘可访问性**（「慢一点、稳一点、少一点」；状态必须绑定真实工作；颜色不单独承载信息）。

---

## 1. 迭代目标与改动总览

| 编号 | 调研发现 | 本轮改动 | 用户可感知结果 |
|---|---|---|---|
| D22-A | 幕间「布景中 / 对词中 / 走位中」用 1.6s 定时轮播，与实际流式状态无关；草稿区直接露出流式 JSON 片段 | 阶段改由真实 `draft` 状态推导；新增阶段说明、真实耗时、≥10s 诚实提示；新增 `buildDraftLines` 抽取可读叙事字段 | 等待文案不再「假装推进」；学生看到的是一段可读草稿，而不是 `{"kind":"dialogue"...}` |
| D22-B | 选项后果只靠彩色上下三角；门控项只写「解锁」不说明阈值；读屏拿不到后果 | 后果改为「状态名 + 方向」胶囊（`↓ 信任` / `↑ 压力`）+ `aria-label`；门控说明追加阈值（`信任 ≥ 62` / `真相 ≥ 68`） | 色弱 / 读屏用户能读懂影响；新玩家知道三角含义与解锁条件 |
| D22-C | 首页课堂剧场课例 / 分幕是 `role="tab"`，但无 roving tabindex 与方向键操作 | 两处 tablist 增加 roving tabindex + ←/→/↑/↓/Home/End 键盘切换并移动焦点 | 键盘用户可按页签模式操作课例与三幕切换 |

---

## 2. 具体修改内容（按文件）

### 2.1 `src/lib/trace.ts` — 新增 `buildDraftLines`

- 保留原有 `buildTraceLines`（导演视图 / 旧测试不动）。
- 新增 `buildDraftLines(raw)`：用正则从流式 JSON 片段抽取 `title / goal / text / quote / oneLine / logline` 字段值，转义 `\\n` / `\\t` / `\\"`，合并最近两段为最多 3 行 × 22 字的可读草稿；空输入返回 `COPY.interlude.waitingLine`；抽不到字段时回退 `buildTraceLines`。
- 不改变 `TraceLines` 三元组结构与 `TRACE_LINE_COUNT / WIDTH`，以兼容 InterludeView 的三行 + 光标布局。

### 2.2 `src/components/InterludeView.tsx` — 诚实状态机 + 耗时

- 删除 `setInterval(1600)` 假轮播。
- 新逻辑：
  - `draft` 为空 → 阶段 0「布景中」（等待第一段草稿）；
  - `draft` 更新 → 阶段 1「对词中」（流式写入），并设置 1.2s 定时器；
  - 1.2s 内没有新 token（仍停在幕间）→ 阶段 2「走位中」（草稿收尾，准备拉开幕布）；若又有新 draft 会回到 1。
- 新增 `elapsed` 状态（200ms 刷新，`x.x s`），只展示真实耗时、不做假进度条；`elapsed >= 10` 时显示 `COPY.interlude.slow` 提示（可用导演视图查看实时轨迹）。
- 文案层：横幅下新增 `.interlude__meta`（当前阶段说明 + 耗时徽标）；`role="status" aria-live="polite"` 让读屏能听到阶段 / 耗时变化。
- 草稿区继续 3 行 + 光标（测试兼容），但内容改为可读草稿。

### 2.3 `src/lib/copy.ts` — 新增幕间文案

- `COPY.interlude.phaseNotes`：`['等待第一段草稿落笔…', '正在逐字写这一幕…', '草稿收尾，准备拉开幕布…']`。
- `COPY.interlude.slow`：`这一幕比平时写得久一些，仍在继续；可打开导演视图查看实时记录。`

### 2.4 `src/components/stage/ChoicePanel.tsx` — 可读后果与门控阈值

- `choice__cue`：由空三角改为可见胶囊内容 `<span aria-hidden>↑/↓</span> + 状态名`，保留 `data-key` / `data-dir` 与每状态颜色；新增 `aria-label`（如「信任下降」）。
- 门控选项：`choice__gate-text` 在 `UNLOCK_LABEL` 后追加 ` · {状态名} ≥ {阈值}`（如 `信任 ≥ 62`），阈值取 `choice.requires[0]`。
- `choice__cues` 不再 `aria-hidden`，让后果文本进入可访问性树。

### 2.5 `src/components/home/ClassroomShowcase.tsx` — Tabs 键盘模式

- 新增 `handleTabKeys`：支持 `ArrowRight/Down` 下一个、`ArrowLeft/Up` 上一个、`Home` 首个、`End` 末个；调用 `preventDefault()`、切换状态并把焦点移到对应 tab。
- 课例选择与分幕切换按钮均加 `tabIndex={active ? 0 : -1}`（roving tabindex）和 `onKeyDown`。
- 视觉与点击逻辑不变，`aria-selected` 保持。

### 2.6 `src/styles/global.css` — D22 样式段

- `.interlude__meta` / `.interlude__phase-note` / `.interlude__elapsed` / `.interlude__slow`：阶段说明、等宽数字耗时徽标、慢响应提示（两主题配色，newspaper 单独覆盖）。
- `.interlude__trace` 改为楷体 / 宋体叙事字体（15px / 1.7 行高，最大 24em），不再像技术日志。
- `.choice__cue`：从 0 尺寸三角改为等宽 9.5px 描边胶囊；覆写 `[data-dir]` 的旧三角形边框；`.choice__cues` 允许换行右对齐；`.choice__gate-text` 限宽右对齐；≤640px 缩小胶囊字号。
- 所有新增样式无新增关键帧动画；沿用既有 reduced-motion 降级（草稿光标 / 保持不动）。

### 2.7 测试

- `tests/params-trace.test.ts`：新增 `buildDraftLines` 用例（空草稿等待、流式 JSON 抽 `title` / `text`、不出现 `{` 与 `"kind"`、非 JSON 回退）。
- `tests/views.test.tsx`：
  - InterludeView 断言 `interlude__phase-note`、`phaseNotes[0]`、`interlude__elapsed`；原三行 + 光标 +「灯下的信」保持通过。
  - ChoicePanel 断言「信任上升」「压力上升」、可见 `↑/↓` 与状态名；门控断言 `信任 ≥ 62`。

---

## 3. 验证记录

| 项目 | 结果 |
|---|---|
| `pnpm verify` | 通过：typecheck → **33 个测试文件 / 395 项测试** → build → check:bundle |
| 首屏 JS | raw 560.71 kB / **gzip 174.63 kB**（预算 300 kB；`index` 123.61 + `react` 45.97 + `export` 5.06） |
| 首屏 CSS | raw 168.41 kB / gzip 27.70 kB（仅报告） |
| 导演视图懒加载 | raw 12.87 kB / gzip 3.72 kB；index.html 0.93 kB |
| 首页页签键盘 | Playwright 预览实测：课例 `ArrowRight` 由《岳阳楼记》切到《木兰诗》并聚焦；分幕 `End` 切到第三幕「明堂辞官」；`tabIndex` 为 `[0,-1,-1]`；无横向溢出（1440：scrollWidth 1425） |
| 选择后果胶囊 | 1440×1000：三张选项 `lastBottom = 966 ≤ 1000`，`↓信任` / `↑压力` 胶囊 42.6×18.7，无内部溢出；390×844：`lastBottom = 673 ≤ 844`，`scrollWidth = 390`，meta 自然换行 |
| 未重拍截图 | 本轮未改首页 / 舞台主视觉；`04-gate.png` 仍为旧版三角提示，下次统一重拍（可选） |

---

## 4. 与调研结论的对应关系

- **诚实等待**：Nielsen 0.1 / 1 / 10s 阈值 + 流式 UX「状态必须绑定真实工作 / >10s 给当前步骤与诚实提示」→ D22-A（真实阶段推导 + 耗时 + slow 提示）。
- **叙事层不混技术信息**：Ember Tavern「禁止 Loading… / 技术细节收起」+ 视觉小说可读优先 → D22-A（可读草稿替代 JSON 片段）。
- **颜色不单独承载信息 / 后果可读**：WCAG + Reigns / Hidden Door 的后果与门控可读性 → D22-B（文字胶囊 + ARIA + 阈值说明）。
- **键盘与触控可访问**：WAI-ARIA Tabs + WCAG 焦点可见 → D22-C（roving tabindex + 方向键 / Home / End）。
- **克制动效**：Material / Ember Tavern「少一点、稳一点」+ Vlambeer 震动克制 → 本轮不新增大动效，保留既有 reduced-motion 降级。

---

## 5. 未在本轮处理（留待后续）

- TTS 朗读、可点词汇、学生档案 / 教师进度仪表盘（StoryLab / Scribblo / LexStory 方向；涉及账号与数据，超出本轮小步迭代）。
- 声音反馈与触觉（需真机验证）。
- `04-gate.png` 等截图在本轮 UI 调整后的统一重拍。
- 国赛材料项仍待人工：R2 原始 Prompt 截图 / 录屏、R3 5–8 分钟视频录制上传、R4 HTTPS 证书（需在 GitHub Pages 设置中重加自定义域或授权）。
