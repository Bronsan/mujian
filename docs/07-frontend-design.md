# 07 · 前端设计

## 1. 页面状态机

```mermaid
stateDiagram-v2
  [*] --> home
  home --> rehearsal: 开演
  rehearsal --> stage: 第一幕就绪
  rehearsal --> home: 取消
  stage --> interlude: 做出选择（第 1/2 幕）
  interlude --> stage: 下一幕就绪
  stage --> ending: 做出选择（第 3 幕）
  ending --> stage: 再演一次
  ending --> home: 换个故事
  home --> stage: 继续上一场
  interlude --> home: 降级 / 重来
```

一个 `phase` 字段驱动，无路由库。`?demo=1` 启动时直接写入种子并跳到 `stage`。

## 2. 组件树

```
App
├─ HomeView
│  ├─ TitleBlock
│  ├─ PremiseComposer
│  ├─ TonePicker
│  ├─ ExampleChips
│  └─ ResumeBar
├─ RehearsalView
│  ├─ RehearsalSheet
│  ├─ StageList
│  └─ CrewNotes
├─ StageView
│  ├─ TopBar（幕次 / 片名 / 导演按钮）
│  ├─ Scene（SVG）
│  ├─ ActTitleCard
│  ├─ BeatPlayer
│  ├─ StateHUD
│  └─ ChoicePanel
├─ InterludeView
│  ├─ Curtain
│  ├─ WritingStatus
│  └─ TraceTicker
├─ EndingView
│  ├─ EndingCard
│  ├─ StateChart
│  ├─ PosterFrame（隐藏，导出用）
│  └─ EndingActions
├─ DirectorOverlay
│  ├─ StructureGraph
│  ├─ CastPanel
│  ├─ StateBars
│  └─ TraceTimeline
├─ SettingsSheet
└─ ErrorSheet / Toast
```

## 3. Store

```ts
type Tone = '克制' | '温暖' | '悬疑'
type ThemeId = 'theatre' | 'newspaper'

interface StoryStore {
  phase: Phase
  premise: string
  tone: Tone
  story: Story | null
  runtime: Runtime
  ui: {
    director: boolean
    theme: ThemeId
    typing: boolean
    error: AppError | null
  }
  net: {
    stage: StageName | null
    attempts: number
    trace: TraceLine[]
  }

  start(premise: string, tone: Tone): Promise<void>
  advanceBeat(): void
  skipTyping(): void
  choose(choiceId: string): Promise<void>
  toggleDirector(v?: boolean): void
  setTheme(t: ThemeId): void
  replay(): void
  reset(): void
  resume(): void
  retryStage(): Promise<void>
  useSeed(): void
}
```

规则：

- 组件不直接 `fetch`，只调 action。
- `engine/*` 是纯函数，store 只做编排与持久化。
- `story` 不可变更新；`runtime` 小对象可整体替换。
- 任何 action 内部 `try/catch`，失败写 `ui.error`，不抛到 React。

## 4. 关键流程

### 4.1 开演

```
start()
  → 校验 premise（非空、≤120）
  → phase = rehearsal
  → brief → cast → outline → act(1)   // 顺序请求，更新 StageList
  → story.acts[0] = act1
  → phase = stage, runtime 重置
  → 持久化
```

每阶段完成推一行 `trace`；失败按 05 §9 降级。

### 4.2 播放

- `BeatPlayer` 取 `story.acts[actIndex-1].beats[beatIndex]`。
- `useTypewriter` 逐字显示；完成或跳过 → 显示「继续」提示。
- 点击/空格：若打字中 → 立即完成；否则 `beatIndex++`。
- 最后一条播完 → 显示 `ChoicePanel`，等待选择。

### 4.3 选择

```
choose(choiceId)
  → 校验可见性（meetsGate）
  → applyEffects
  → path.push
  → 持久化
  → actIndex < 3 ? phase = interlude : finishStory()
```

选择按钮点击后立即禁用，防止连点重复结算。

### 4.4 幕间

```
phase = interlude
  → request act(actIndex)
  → 幕布合拢动画
  → 最短展示 1.8s（与请求并行）
  → 成功：story.acts[actIndex-1] = act；phase = stage；beatIndex = 0
  → 失败：重试一次 → 仍失败 → 种子替换
```

### 4.5 结局

```
finishStory()
  → 服务端 resolveEnding(outline, state)
  → request ending(archetype)
  → 成功：story.ending；phase = ending
  → 失败：内置结局模板；phase = ending
```

结局请求期间显示「落幕中」幕布，≤5s。

### 4.6 导演视图

- 任意阶段可开；打开时暂停打字（不暂停已生成的动画）。
- 抽屉从右侧滑入，舞台 `scale(0.96)` + 变暗。
- `Esc` / 点击遮罩关闭。
- 导演视图只读，不提供编辑。

## 5. 打字机

```ts
useTypewriter(text, {
  speed: 32,            // ms / 字
  punctuationPause: 90, // ，。！？…
  enabled: !reducedMotion,
  onDone,
})
```

- 标点后额外停顿；换行处 160ms。
- 点击一次补全当前句；再次点击进入下一句。
- `aria-live="polite"`，整句作为可读文本，不逐字播报。
- `prefers-reduced-motion` → 直接显示全文。
- 切换节拍时取消上一个 timer，避免串字。

## 6. 选项与状态 HUD

- 选项在最后一条节拍结束后浮出，stagger 100ms。
- 门控选项：左上角火漆印「解锁」，副文案「因你此前的选择」。
- 悬停：纸片上浮 2px，阴影加深；不做放大。
- 点击：纸片轻压 → 结算 → 390ms 后进入幕间。
- HUD：三枚纸签，数字滚动 500ms；正向变化暖色、负向变化冷色；同时轻震 2px。
- 状态变化在导演视图里保留完整轨迹。

## 7. 持久化与恢复

- 订阅 `story + runtime + premise + tone`，debounce 500ms 写 `interlude.session.v1`。
- 启动时读取：`phase` 为 `stage/interlude/ending` 且 story 完整 → 显示「继续上一场」。
- `interlude` 恢复时重新请求当前幕（避免半成品缓存）。
- 结局后仍保留存档，支持「重看结局」；「再演一次」清空 runtime 保留 story。
- 版本不匹配 → 丢弃，不阻塞。

## 8. 错误处理

| 层 | 手段 |
|---|---|
| 渲染异常 | `ErrorBoundary` 包裹每个 phase，显示「舞台出了点状况」+ 重试 / 回首页 |
| 请求失败 | `ui.error` + `ErrorSheet`，按 05 §9 给重试或种子选项 |
| 存储失败 | 顶部 Toast「本次进度只保存在当前页面」 |
| 海报失败 | Toast + 保留「再试一次」 |

不出现白屏；任何错误都能回到首页或种子。

## 9. 键盘与可访问性

| 键 | 行为 |
|---|---|
| `Space` / `Enter` | 推进 / 跳过打字 |
| `1` `2` `3` | 选择对应选项 |
| `D` | 开关导演视图 |
| `Esc` | 关闭浮层 |
| `Tab` | 正常焦点顺序 |

- 焦点环使用主题金色，不用浏览器默认蓝。
- 按钮均有 `aria-label`；选项文案即标签。
- 颜色对比：正文 ≥ 4.5:1，大标题 ≥ 3:1。

## 10. 性能

- `Scene`、`BeatPlayer`、`DirectorOverlay` 分包；导演视图 `React.lazy`。
- 字体 `preload`，只加载使用的两个字重。
- 场景切换用 `transform/opacity`，不触发 layout。
- 打字机单独 context，避免整个 StageView 重渲染。
- 海报导出时才挂载 `PosterFrame`（`display:none` 会导致截图空白，用绝对定位移出视口）。

## 11. 响应式

- 主目标：1440×900 / 1920×1080。
- ≥1024px：完整布局。
- 768–1023px：舞台缩放，导演视图全屏抽屉。
- <768px：选项改为底部整宽纸片；HUD 收进顶部；隐藏鼠标视差。
- 不做横屏强制。

## 12. 实现顺序

| 天 | 内容 |
|---|---|
| D4 | Scene + 6 个地点 + 12 个道具 + theatre 皮肤 |
| D5 | Home / Rehearsal / Stage / 打字机 / 选项 / HUD / 幕间 |
| D6 | Ending / Poster / 恢复 / 重演 |
| D7 | Director / 排练细化 / 错误态 |
| D8 | newspaper 皮肤 / 移动端 / 性能 |

## 13. 代码约定

- 组件文件 PascalCase；hook `useXxx.ts`；纯函数在 `engine/`。
- 不引入 UI 组件库（避免默认长相）；按钮、卡片、弹层自己写。
- 禁止 `any`；LLM 数据一律先 `safeParse`。
- 所有时长、阈值、枚举来自 `shared/constants.ts`，不散落魔法数字。
- 文案集中在中文字典 `src/lib/copy.ts`，方便统一改口吻。

## 14. D5 实现备注

### 14.1 文件清单

- 基础库：`src/lib/copy.ts`（文案字典、`ACT_CN`、`SILHOUETTE_LABELS`）、`src/lib/params.ts`（`readLaunchParams`）、`src/lib/storage.ts`（`STORAGE_KEYS` / `readLocal` / `writeLocal` / `removeLocal`）、`src/lib/trace.ts`（`buildTraceLines`）、`src/engine/fallback.ts`（`buildFallbackEnding`）。
- hooks：`src/hooks/useTypewriter.ts`（`delayAfterChar` / `typewriterOffsets` / `useTypewriter`）、`src/hooks/usePrefersReducedMotion.ts`。
- store：`src/store/useStoryStore.ts`（`StoryStore`、`RehearsalState`、`InterludeState`、`REHEARSAL_STAGE_ORDER`）。
- 视图：`HomeView`（`home/PremiseComposer`、`home/ExampleChips`、`home/TonePicker`、`SettingsSheet`）、`RehearsalView`（`rehearsal/RehearsalSheet`、`rehearsal/StageList`、`rehearsal/CrewNotes`）、`StageView`（`stage/ActTitle`、`stage/BeatPlayer`、`stage/ChoicePanel`、`StateHUD`、`BeatView`）、`InterludeView`、`EndingView`、`App`。
- 样式：`tokens.css` 新增 `--ease-curtain` / `--ease-out` / `--dur-fast` / `--dur-base` / `--dur-slow` / `--stagger`；`global.css` 追加通用（`.visually-hidden` / `.btn*` / `.toast`）、首页、设置浮层、幕布、排练、幕间、落幕幕布、舞台细栏 / 幕标题 / 打字机光标 / 选项 / 火漆印 / HUD 与 `max-width: 780px` 基础断点。

### 14.2 与设计稿的对应与偏差

- `story` 始终非空：首页时是种子占位，进入舞台后是当前剧目（`useSeed` 切回种子并把 `fallback` 置为 true）。
- 种子与重演：`choose` 后若下一幕已在 `story.acts` 中，直接同步换幕（不经过幕间）；需要现场写幕时才在 390ms 结算后进入 `interlude`。
- 390ms 选项结算与 1.8s 幕间最短展示都由 store 调度：`choosing` 在结算期间锁住选项与画面推进；幕间最短展示与 `act` 请求并行（请求先返回也会补足到 1.8s）。
- 幕间失败自动重试一次（同一请求立即重试）；仍失败进入 `interlude.status = 'error'`，文案「这一幕没写出来」，提供 `retryAct` 与 `useSeed`。失败前同样等满 1.8s 再展示错误卡片。
- 结局：第三幕选择后先走 390ms 结算（`choosing`），随后 `phase = 'ending'`、`endingPending = true` 显示「落幕中…」幕布并请求 `ending`；失败重试一次，整体 5s 超时，失败或超时用 `buildFallbackEnding` 生成内置结局（保留骨架 `id` 与 `archetype`，场景复用第一幕），`endingPending = false` 并轻提示 `COPY.notices.endingFallback`。成功则写回 `story.ending`。
- 限流 429：在 store 的 `callStage` 统一处理——提示 `COPY.notices.rateLimited`，等待 `retryAfterSeconds`（缺省 `TIMING.rateLimitRetry = 8000`）后自动重试一次；若等待期间被取消则不再重试。
- 幂等与取消：`epoch` 运行代次 + `interludeSeq` 丢弃迟到响应；`cancelRehearsal` / `useSeed` / `restart` / `reset` 都会中止在途请求、清结算与提示定时器。
- 自填 Key：`SettingsSheet` 仅操作 `localStorage` 的 `interlude.llm-key.v1`（无本机存储时给出失败提示）；请求时作为 `x-llm-key` 头仅随当次请求发送，不打印、不入库。`interlude.session.v1` 已预留键名，持久化恢复留 D6。
- 可访问性：舞台节拍可见文本 `aria-hidden`，同区域另附整句 `.visually-hidden` 读屏文本（配合 `aria-live="polite"`）；`prefers-reduced-motion` 下打字机直接显示全文、HUD 不滚动、幕标题卡仍保留一次淡出（时长由全局 0ms 规则压平）。
- 持久化（刷新恢复、继续上一场、海报导出、结局折线、生成剧目结局奖励卡）按计划留 D6；导演视图留 D7；完整移动端适配留 D8（本轮只补首页单列、选角卡单列、排练阶段换行、字幕内边距等基础断点）。
- 测试说明：`tests/views.test.tsx` 用 `renderToStaticMarkup` 校验各 phase；zustand 在 SSR 读 `getInitialState()` 返回的初始状态对象，测试前用 `Object.assign` 将其原地同步为当前状态。`tests/store-flow.test.ts` 用假定时器 + mock `streamStage` 覆盖异步流程与失败分支；`tests/store-e2e.test.ts` 不改网络层，用本地假 OpenAI 兼容服务 + 真实 Hono 进程走完生成全流程。

## 15. D6 实现备注

### 15.1 文件清单

- 字体：`public/fonts/noto-serif-sc-600.woff2` / `noto-serif-sc-700.woff2` / `lxgw-wenkai-400.woff2` 与 `OFL-NotoSerifSC.txt` / `OFL-LXGWWenKai.txt`；`src/styles/fonts.css`（`@font-face`）；`index.html` preload（700 与文楷 400）；`src/main.tsx` 引入。
- 纯函数：`src/engine/trend.ts`（`buildTrendSeries` / `trendPoints` / `polylinePoints` / `trendY`）、`src/lib/poster.ts`（`POSTER_EXPORT_OPTIONS` / `NEXT_PAINT_FALLBACK` / `nextPaint` / `sanitizeFileNamePart` / `posterFileName` / `formatPosterDate` / `waitForPosterFonts` / `renderPosterPng` / `downloadDataUrl`）、`src/lib/session.ts`（`SESSION_PHASES` / `SavedSessionSchema` / `parseSession` / `buildSession` / `loadStoredSession` / `writeStoredSession` / `clearStoredSession`）。
- 组件：`src/components/ending/EndingCard.tsx`、`StateChart.tsx`、`CastRow.tsx`、`PosterFrame.tsx`；`src/components/EndingView.tsx`；`src/components/home/ResumeBar.tsx`（由 `HomeView` 渲染）；`App.tsx`（`sessionDiscarded` 时轻提示）。
- store：`src/store/useStoryStore.ts` 新增 `saved`、`sessionDiscarded`、`resume()`；模块末尾安装持久化订阅（`handleStoreChange` / `flushSessionSave` / `installSessionPersistence`，仅浏览器环境安装）。
- 常量 / 文案：`shared/constants.ts` 的 `SESSION_VERSION = 1`、`SESSION_DEBOUNCE = 500`、`POSTER`；`src/lib/copy.ts` 的 `home.resume*`、`ending.savePoster*` / `rewardLabel` / `trend*` / `noEnding`、`notices.storageFailed` / `sessionDiscarded`、`poster`。
- 样式：`global.css` 追加 `.resume-bar*`、`.ending*`、`.ending-card*`、`.cast-row*`、`.trend*`、`.ending-reward-card*`、`.poster*` 与 D6 响应式；`max-width: 780px` 下 `.resume-bar` 回到文档流（`position: static`），避免盖住首页标题。
- 测试：`tests/trend.test.ts`（10）、`tests/poster.test.ts`（14）、`tests/session.test.ts`（22）、`tests/ending.test.tsx`（10）；`tests/views.test.tsx` 改写结局页断言并新增 `ResumeBar` 3 项。

### 15.2 与设计稿的对应与偏差

- 字体：思源宋体（Noto Serif SC 600 / 700）与霞鹜文楷（LXGW WenKai 400）以官方 OFL 源子集化为 woff2（GB2312 一级汉字 3755 + 符号区 + ASCII + 种子与源码用字共 4552 字符），放进 `public/fonts/` 同源提供，许可文本随附；若换成其他版本，覆盖同名文件即可。
- 海报尺寸：`PosterFrame` 的排版画布是 540×720 CSS 像素（`POSTER.scale = 0.5` 把 1080×1440 的设计稿缩放进来：`.poster-host` 540×720 → `.poster` 1080×1440 `transform: scale(0.5)`），导出用 `toPng(host, { pixelRatio: 2, width: 540, height: 720, cacheBust: true })`，得到固定 1080×1440 PNG；输出像素与版式不变，离屏宿主更小。
- html-to-image 会深克隆 DOM 节点但不把计算样式复制进 `<svg>` 子树：海报与折线里的 SVG 一律用字面量 `fill` / `stroke` / `fontSize` 等呈现属性着色（`StateChart` 的 `variant="screen" | "paper"` 两套颜色，海报用 `paper` + `hideLegend`），HTML 图例仍用 CSS。
- 导出前 `waitForPosterFonts` 显式 `load` 「700 96px Noto Serif SC」「600 36px Noto Serif SC」「400 20px LXGW WenKai」并 `await document.fonts.ready`，再 `nextPaint()` 等布局稳定；`nextPaint` 为 rAF 两帧 + 120ms `setTimeout` 兜底——页面在后台或预览窗口失焦时 rAF 不回调，没有兜底会让导出一直挂起。
- 海报文件名：`幕间-${片名}-${结局}.png`；`sanitizeFileNamePart` 先把控制字符与 `\ / : * ? " < > |` 换成 `_`、压缩空白，去空后为空回退「未命名」。
- 持久化：与 §7 一致，debounce 500ms 写 `interlude.session.v1`；`choosing`（选项结算 390ms）期间不写；`endingPending` 且尚无结局时保留 `phase: 'ending'`、`ending: null`，恢复时重新请求结局；版本不符或结构不合法即丢弃并清键。`writeLocal` 失败时只在本次页面提示一次 `notices.storageFailed`。
- 生成剧目结局奖励卡：种子仍显示 `HoloCard`；其余剧目用 `<Scene paused />` 渲染结局场景（16:9），说明行为「原型 · 片名」，不使用占位图。
- 状态折线：起点 50 也计入折线（`values` 长度 = `path.length + 1`），起点圆点 r 3.2 / 透明度 0.85，其余每次选择一枚 r 4.4 圆点；画布 viewBox 420×232（padX 30 / padY 22），横轴刻度「起 / 第一幕 / 第二幕 / 第三幕」。
- 窄屏：`≤780px` 时结局页单列（奖励区 → 结局卡 → 状态轨迹 → 动作区），继续条改为文档流内元素，置于首页网格首行。

## 16. D7 实现备注

### 16.1 文件清单

- 数据：`shared/constants.ts`（`TRACE_MAX = 30`、`TRACE_EXCERPT_MAX = 140`）；`shared/schema.ts`（`TRACE_STAGES`、`TRACE_OUTCOMES`、`TraceEntrySchema` / `TraceEntry`）；`src/lib/trace.ts`（`summarizeRawOutput`、`traceStageLabel`、`formatTraceMs`、`traceOutcomeLabel`、`summarizeTrace`）；`src/lib/session.ts`（`SavedSessionSchema.trace`）。
- store：`src/store/useStoryStore.ts` 新增 `directorOpen`、`toggleDirector(open?)`、`trace`、`useSeedFallback()`；`callStage` 返回 `StageResult { data, meta, excerpt }`，内部 `pushTrace` / `traced` 负责落轨迹；`PERSIST_FIELDS` 含 `trace`。
- 导演视图：`src/components/director/DirectorToggle.tsx`、`DirectorOverlay.tsx`（另提供默认导出供 `React.lazy`）、`StructureGraph.tsx`、`CastPanel.tsx`、`StateBars.tsx`、`TraceTimeline.tsx`（含 `formatTraceClock`、`pendingTraceLabel`）。
- 错误态：`src/components/ErrorSheet.tsx`（新）；`src/components/ErrorBoundary.tsx`（重写：`ErrorScreen` + `ErrorBoundary`）；`RehearsalSheet` / `InterludeView` 改接 `ErrorSheet`；`HomeView`、`RehearsalView`、`StageView`、`InterludeView`、`EndingView` 接 `DirectorToggle`。
- `App.tsx`：全局 `D` 键、`app--director`、`.app__view`、`React.lazy` + `Suspense`、按 phase 重建的 `ErrorBoundary` 与导演视图独立 `ErrorBoundary`。
- `src/hooks/useTypewriter.ts`：`paused` 选项与 `pendingTypewriterSteps`。
- 样式：`global.css` 末尾 D7 段（`.app--director` 变暗缩放、`.director*`、`.director-toggle*`、`.director-structure*`、`.director-cast*`、`.director-state*`、`.trace-*`、`.error-sheet*`、`.error-screen*`）。
- 测试：`tests/trace.test.ts`（7）、`tests/store-trace.test.ts`（13）、`tests/director.test.tsx`（24）、`tests/errors.test.tsx`（10）；`tests/typewriter.test.tsx` 新增 5 项。

### 16.2 与设计稿的对应与偏差

- Store：设计稿写 `ui.director` / `toggleDirector`，实现沿用本项目的扁平 store，落在 `directorOpen` / `toggleDirector(open?)`（传参幂等，不传则取反）。`useSeedFallback()` 与 `useSeed()` 分开：前者切种子并轻提示 `COPY.notices.seedFallback`，首页设置里的「看预置剧目」仍走 `useSeed()` 不提示。
- 轨迹数据：只保存在客户端 store 与本地存档（`interlude.session.v1` 的 `trace`，最多 30 条，旧存档缺省 `[]`），不经服务端。成功条目记 ok（`ms` 为服务端 `meta.ms`，`attempts` 来自 SSE `done.meta`）；失败条目记 error（非 ABORTED 且仍是当前代次；`attempts` 固定记 1，`ms` 为从发起到失败的客户端耗时，`error` 为归一化后的错误消息）；结局两次失败 / 超时记 error 后另记一条 `fallback`（`attempts` 为 2 / 1，`error` 为 `endingFallbackReason` / `endingTimeout`）。`restart()` / `useSeed()` 保留轨迹，`start()` / `reset()` 清空。
- 原始输出摘要：在 `streamStage` 的 `onDelta` 中累积（`RAW_CAPTURE_MAX = 280`），`summarizeRawOutput` 折叠空白后截到 140 字加省略号；只留摘要片段，不入库存原始全文。
- 设计稿的 `fallback: true` 对应 `story.fallback`：导演视图头部模式标签据此显示「预置剧目」（`data-mode="seed"`），排练中显示「排练中」（`data-mode="rehearsal"`），其余「现场生成」（`data-mode="generated"`）。舞台不显示错误，切种子只在切换那一刻轻提示一次「信号不稳，已切换到预置剧目」：排练失败用预置剧目继续、幕间失败用预置剧目继续都走 `useSeedFallback()`；结局失败 / 超时由 store 直接提示「结局改用内置模板」。
- 舞台变暗缩放：对 `.home / .stage / .ending / .rehearsal / .interlude / .ending-curtain` 直接做 `transform: scale(0.96); filter: brightness(0.58) saturate(0.85)`，而不是对 `.app__view` 做（若 `.app__view` 带 transform，其内部 `position: fixed` 的子元素会相对它而不是视口定位）。
- 抽屉与关闭：桌面右侧 560px 抽屉从右滑入（`director-in`），`≤1023px` 为 100vw 全屏抽屉（去左边框）；点遮罩关闭，`Esc` 由 DirectorOverlay 的 window keydown 监听处理；打开时焦点移到右上角关闭按钮并记住原焦点，关闭后若仍在文档中则还原。`D` 键由 App 的全局 keydown 处理：忽略 `repeat`、Ctrl / ⌘ / Alt、输入框 / textarea / select / contentEditable，以及已有其它 `[role="dialog"][aria-modal="true"]` 打开的情况；导演视图打开时再按 `D` 关闭。
- 暂停打字：`useTypewriter` 新增 `paused` 选项，暂停期间累计 elapsed 不前进，恢复后按 `offset - elapsed` 重排剩余步骤（`pendingTypewriterSteps` 为纯函数，已单测）；只暂停打字，已生成的场景动画不暂停。导演视图打开时舞台的点击、`Space` / Enter 与数字键处理函数直接返回，避免穿透。
- 结构图：三列三幕；有幕内容时显示「节拍 N · 选项 M」与选项列表（效果数值如「信任 -12 · 压力 +12」只在导演视图出现；门控选项带阈值「信任 ≥ 62」与「已选 / 解锁 / 锁定」徽标，解锁用 `meetsGates(state, gates)` 判定，已选按 path 匹配）；还没写到的幕显示大纲里的片名、目标与转折（「这一幕还没写到」）。三幕齐全后底部用 `simulatePaths(outline, acts)` 统计结局分布，存在 `unreachable` 时告警「结局分布异常：… 不可达」并标 `data-unreachable`。
- 状态条：`STATE_THRESHOLDS = { trust: 62, pressure: 75, truth: 68 }` 直接引用引擎常量；数值夹在 0–100；阈值线只在导演视图出现。
- 轨迹时间线：最新在上；每条显示阶段（读本 / 选角 / 分幕 / 第一幕… / 结局）、结果（首次通过 / 修复 N 次后通过 / 失败 / 改用内置模板）、耗时、重试次数、模型、`prompt 版本`、本地时刻（`HH:MM:SS`）、原始输出摘要（`<code>`）与错误信息。进行中行（`role="status"`）显示「正在读本… / 正在选角… / 正在分幕… / 正在写第 N 幕… / 正在写结局…」，幕间有草稿时附最近 96 字的草稿尾。
- 错误态：`ErrorSheet` 统一排练失败与幕间失败（`kicker` / `title` / `where` / `hint` 与 `retryLabel` / `seedLabel` 由调用方传入）；`ErrorBoundary` 捕获渲染错误显示 `ErrorScreen`（默认标题「舞台出了点状况」，`message || COPY.errors.unknown`，`onRetry` 清空 error 重挂，可选 `onHome`）；App 中 phase 视图按 `key={phase}` 重置边界、`onHome` 清场回首页；导演视图外包自己的边界（「导演视图出了点状况」，`homeLabel` 为「关闭」）。
- 分包：`DirectorOverlay` 以 `React.lazy(() => import(...).then((m) => ({ default: m.DirectorOverlay })))` 加载，构建产出独立 `assets/DirectorOverlay-*.js`（13.12 kB / gzip 3.79 kB）；首屏不加载，首次打开导演视图时按需请求。
- 可访问性：抽屉 `role="dialog" aria-modal="true" aria-labelledby="director-title"`，打开时 `.app__view` 设 `aria-hidden="true"`；四区块各为带 `aria-label` 的 `<section>`；状态条每行 `role="img"`，标签为「信任 50，阈值 62（解锁第二幕）」这类整句；结局分布项带完整 `aria-label`（如「把话说出口 4」）。
- 测试说明：store 轨迹在 `tests/store-trace.test.ts`（mock `streamStage`，覆盖成功、排队失败、重试、结局失败 / 超时兜底、保留与清空规则、存档截断与旧存档兼容）；组件在 `tests/director.test.tsx` 与 `tests/errors.test.tsx`（`renderToStaticMarkup`；`ErrorBoundary` 通过直接实例化并调用 `getDerivedStateFromError` 后渲染其 `render()` 验证）；`tests/typewriter.test.tsx` 覆盖 `paused` 与 `pendingTypewriterSteps`。

## 17. D8 实现备注

### 17.1 文件清单

- 设置与主题：`src/lib/settings.ts`（新：`THEMES` / `ThemeId` / `Settings` / `DEFAULT_SETTINGS` / `isThemeId` / `readSettings` / `writeSettings` / `applyTheme`）；`src/lib/storage.ts` 增加 `STORAGE_KEYS.settings = 'interlude.settings.v1'`；`src/main.tsx` 渲染前 `applyTheme(readSettings().theme)`；`src/App.tsx` 订阅 `theme` 并在 `useEffect` 中同步；store 新增 `theme` / `setTheme`。
- 种子：`src/data/seeds/bus.json`、`desk.json`（新）；`src/lib/seed.ts` 重写（`SEED_IDS`、`SeedId`、`DEFAULT_SEED_ID`、`parseSeed`、`loadSeed(seedId)`、`SEED_LIBRARY`、`isSeedId`、`matchSeedByGenre`、`matchSeedByPremise`）；`src/lib/params.ts` 支持 `?seed=`。
- store 降级：`src/store/useStoryStore.ts` 的 `isOffline()`、`rehearsalFailures` / `interludeFailures` 计数、`start` 断网演示模式、`runRehearsal` / `runInterlude` 的自动降级、`useSeed(seedId?)`、`useSeedFallback(seedId?)`。
- 皮肤：`src/render/layers/SceneFrame.tsx`（`SceneSkin`、`TheatreFrame`、`NewspaperFrame`）；`src/render/Scene.tsx`（`skin` prop、`data-skin`）；`src/components/StageView.tsx`、`src/components/EndingView.tsx` 按 store `theme` 传皮肤并切 `StateChart variant`。
- 组件：`src/components/SettingsSheet.tsx`（重写：主题单选 + Key + 三种子演示入口）；`src/lib/copy.ts`（`settings.themeTitle` / `themeDesc` / `themeTheatre` / `themeNewspaper` / `themeTheatreNote` / `themeNewspaperNote` / `demoDesc` / `demoSeedAria`，`notices.demoMode`，错误提示去掉剧名）。
- 地点预设：`src/render/presets/Courtyard.tsx`、`Library.tsx`、`Gate.tsx`、`Busstop.tsx`（新）；`src/render/presets/index.tsx` 注册 10 个地点；`Generic.tsx` 仅作未知地点兜底。
- 样式：`src/render/scene.css` 末尾 `.scene[data-skin='newspaper']` 段；`src/styles/global.css` 末尾 D8 段（`.theme-picker` / `.theme-option*` / `.sheet__seeds` / `.sheet__seed*`、`:root[data-theme='newspaper']` 覆盖、`@keyframes page-turn-left/right`、`@media (max-width: 480px)`）。
- 测试：`tests/d8-theme-fallback.test.tsx`（13）；`tests/seed-paths.test.ts` 新增「三部内置种子（D8）」6 项；`tests/params-trace.test.ts` 新增 `?seed=` 1 项；`tests/render-scene.test.tsx` 更新预设断言并新增「皮肤（D8）」1 项。

### 17.2 与设计稿的对应与偏差

- 主题读写：设计稿的 `ui.theme` 落在 store 根字段 `theme: ThemeId`（不进 `PERSIST_FIELDS`，播放存档只关心剧情；本机偏好单独存 `interlude.settings.v1`）。`setTheme` 先校验再写盘、调用 `applyTheme`（`document.documentElement.dataset.theme = theme`，`root.style.colorScheme = newspaper ? 'light' : 'dark'`）再 `set({ theme })`；`reset()` 不重置主题。`readSettings` 对缺键、非 JSON、未知主题一律回落 `{ theme: 'theatre' }`；`writeSettings` 失败静默（不影响切换）。
- 种子 API：`docs/13-seed-story.md` §4 的示例签名 `loadSeed(genre?)` 只作示意；实际实现为 `loadSeed(seedId: SeedId = DEFAULT_SEED_ID)`（按 id 取静态 JSON），genre / 前提匹配拆成 `matchSeedByGenre(genre)`（与 `SEED_LIBRARY.genre` 精确匹配，无匹配回落默认）与 `matchSeedByPremise(premise)`（关键词：校车 `/校车|末班车|末班|公交|巴士|司机|乘客/` → 校车；`/入职|工位|职场|公司|同事|上班|加班|面试|实习|转正|老板|工牌/` → 工位；其余默认）。`useSeed()` 不传或传非法 id 仍载入《夜半琴声》（兼容旧调用方）。
- 启动参数：`?seed=bus|desk|piano`（也接受 `night-piano`、`seed-bus`、`seed-desk` 等完整 id）只在提供合法值时写入 `LaunchParams.seed`，且只有同时 `?demo=1` 时影响初始种子；否则初始仍为《夜半琴声》的首页。非法 `seed` 不产生字段，保持既有精确相等断言。
- 降级计数：`rehearsalFailures` / `interludeFailures` 是模块级变量（不入 store）。排练：断网（`isOffline()`）直接 `useSeedFallback()`；否则累计失败，第 1 次进入错误态，第 2 次（即错误态里重试再失败）自动切种子。成功进入舞台把 `rehearsalFailures` 清零；`start` / `cancelRehearsal` / `useSeed` / `restart` / `reset` 清零。幕间：`runInterlude` 每次调用内部已自动重试一次（两轮尝试）；两轮都失败后，若断网或 `interludeFailures >= 1`（即错误态里 `retryAct` 再失败一次）则 `useSeedFallback()` 整场切种子从第一幕重演，否则 `interludeFailures += 1` 并展示错误态；`startInterlude`（选择后进入新一幕、自然结束的幕间）与 `start` / `useSeed` / `restart` / `reset` 清零，`retryAct` 保留计数。进入新幕成功时清零。结局失败 / 超时仍由原内置模板兜底（`endingFallback`）。
- `useSeedFallback(seedId?)`：显式 id 优先；否则 `genre = phase === 'rehearsal' ? rehearsal?.brief?.genre : story.brief.genre`，有 genre 用 `matchSeedByGenre`；排练阶段连读本都没有时按 `premise` 走 `matchSeedByPremise`。随后 `useSeed(target)` 并 `notify(COPY.notices.seedFallback)`。断网开演（`start` 的 `isOffline()` 分支）不走 fallback 提示，而是 `useSeed(matchSeedByPremise(premise))` + 写入前提 / 基调 / 清空轨迹 + `notify(COPY.notices.demoMode)`，不发起任何请求、不产生轨迹。
- 主题样式策略：不复制一套组件，全部通过 `:root[data-theme='newspaper']` 下以 `var(--paper)` / `var(--ink)` / `var(--accent)` 等 tokens 重写颜色与字体；强调色「印泥红」= `--accent #9e3325`，墨字 `--ink #171512`，纸面 `--paper #f6efdd`。设置浮层本身是纸面，不随主题变色。`newspaper` 下 `.btn--primary` 变为墨底纸字；`rehearsal-sheet` / `interlude__card` / `error-sheet` 里的主按钮字色特判为 `var(--paper)`（避免 `--accent-2` 棕字在墨底上对比不足）。
- 外框：`SceneFrame` 的 `NewspaperFrame` 全部用 SVG 字面量颜色（不依赖 CSS 变量，确保 `html-to-image` 导出海报时也正确）；报头网点用 `<pattern id={news-dots-${uid}}>`，`uid` 来自 `Scene` 的 `useId()` 清洗（同页多个 Scene 不冲突）。`Scene` 的 `skin` 只改变外框与 `data-skin`（供 `scene.css` 叠加网点 / 折痕 / 泛黄），不改变布局、调色板与任何 `data-layer` 顺序。
- 场景叠加：`.scene[data-skin='newspaper']::before` 叠加网点 + 十字折痕 + 四角泛黄（`mix-blend-mode: multiply`，`opacity: .4`），`::after`（纸纹 grain）提到 `0.15`；`.scene__svg` 加 `sepia(.24) saturate(.82) contrast(1.03)`。原 `::before` 未被占用，因此不影响纸剧场。
- 翻页：`newspaper` 下 `.curtain--left/right` 只覆盖 `animation-name: page-turn-left/right`（`perspective + rotateY` 从外侧翻入），时长与缓动仍沿用原 `--dur-slow` / `--ease-curtain`，不新增关键帧名外的任何脚本。
- 移动端断点：D8 新增 `@media (max-width: 480px)`（现有 900 / 780 / 560 / 1023 断点不动）。要点：`.sheet` 限高 `calc(100vh - 24px)` 且可滚动、主题单选单列、Key 输入整行；舞台字幕在窄屏是 15px（并覆盖 `.stage__caption .beat__text` 的 21px 规则，避免字幕占满 16:9 画面），`.stage__caption` 收紧内边距，实测 375×812 下字幕高度 87px / 画面高 197px（约 44%），选项起始位置在画面底边之下 80px；选项、结局操作区、错误 / 排练 / 幕间操作按钮在 ≤480px 全部整行或竖排。
- 性能预算：14 个地点预设下种子三幕节点数 168–198（纸剧场）/ 179–209（报纸外框）；Library 的书脊按色调合并为每架 4 条 `<path>`（原先逐本 `<rect>` 会到 424 节点）。
- 测试说明：`tests/d8-theme-fallback.test.tsx` 覆盖 settings 读写 / 损坏回落 / `applyTheme`、`setTheme` 持久化与 DOM 同步、设置浮层 SSR 结构、`useSeed(id)`、断网开演选种子与提示、排练断网 / 重试再失败、幕间断网 / 重试再失败、`useSeedFallback` 的 id / genre / 前提三条路径；离线用 `vi.stubGlobal('navigator', { onLine: false })`，本地存储用内存 `Storage` 假对象。`tests/render-scene.test.tsx` 的皮肤用例断言 `data-skin` / `data-frame` / 报头文字与层顺序。

## 18. D10 实现备注

### 18.1 角色正 / 背面

- `src/render/silhouettes.ts`：正面新增五官 `SILHOUETTE_FACES`（5 套各一条 path：眉、眼点、鼻、嘴），背面新增 `SILHOUETTE_BACK_PATHS` / `SILHOUETTE_BACK_DETAILS` / `SILHOUETTE_BACK_HIGHLIGHTS`（后脑短发 / 发髻 / 兜帽、后领、育克、背缝、后开衩、后袋、袖折、鞋底）；5 套正面主剪影重画（更合理头型、独立手臂 / 袖子、衣身结构），soft 袖子修正。导出名与 `SILHOUETTE_BOX` / `PLAYER_BOX` 保持兼容。
- `src/render/layers/CharacterLayer.tsx`：`actor.speaker ? 正面（SILHOUETTE_PATHS / HIGHLIGHTS / DETAILS + .scene__actor-face） : 背面（SILHOUETTE_BACK_*）`；actor `<g>` 增 `data-facing="front" | "back"`（CSS 选择器与测试共用）。非说话人不追加 face 节点，节点数不增加；叙述 / 内心时没有说话人，三名角色全部背面，主角 `PLAYER_PATH` 不变。
- `src/components/ending/CastRow.tsx`：结局卡 / 海报上的角色剪影同样追加 `SILHOUETTE_FACES`（stroke `ink`、width 2、opacity .78）。
- 测试：`tests/render-layout.test.ts` 增「D10：5 套剪影都有正面五官与背面两版，正背面轮廓互不相同」；`tests/render-scene.test.tsx` 三幕对白 / 叙述 / 剪影覆盖三组测试改为断言 `data-facing` 数量（对白 1 front + 2 back、叙述 3 back）、`.scene__actor-face` 数量（对白 1、叙述 0）与正 / 背面路径。

### 18.2 新种子与入口

- `src/lib/seed.ts`：`SEED_IDS = ['seed-night-piano', 'seed-bus', 'seed-desk', 'seed-zero', 'seed-overtime']`；`RAW_SEEDS` 增加 `zero.json` / `overtime.json`；`PREMISE_HINTS` 追加 `seed-zero`（`/零点|倒计时|主控室|主控|量子|离线签名|密钥|最高权限/`）与 `seed-overtime`（`/决胜局|加时赛|战队|电竞|选手|队长|决赛/`）；收尾巡检去掉「协议」「指令」「冠军」等通用词并补通用词不误判反例；`SEED_LIBRARY` 驱动 `SettingsSheet` 的演示模式列表（五部）。
- `src/lib/params.ts`：`SEED_ALIASES` 增加 `zero` / `seed-zero` / `overtime` / `seed-overtime`；`?demo=1&seed=zero|overtime` 直达。
- 测试：`tests/seed-paths.test.ts` 五部种子逐部校验 + 新两部断言（标题 / genre / 无 `contentNote` / 人物 / 四结局标题 / genre 与前提匹配）；`tests/params-trace.test.ts` 增补 `zero` / `overtime`；`tests/d8-theme-fallback.test.tsx` 设置浮层标题循环五部、无 genre 降级用例改「温情」。

## 19. D18 首页主次重排（2026-12-18）

- `HomeView`：hero → `#classroom` 课堂剧场（主展示）→ `#write` 自由创作台（附带）→ `#features` 幕后能力（附带）→ `#seeds` 五部内置种子（附带离线兜底）→ 页脚；点击课例 `applyLesson` 写入 `premise` 并 `scrollToComposer` 聚焦 `#premise-input`；导航与工作台 tab 同步指向课堂 / 自由创作 / 内置种子。
- 样式：`global.css` D18 段——hero 收紧使 1440×1000 / 1600×1000 首屏内完整显示三个课例卡；`.home__lesson-flow` 五步流程胶囊；课例卡放大、强调色顶条、思政标签与 CTA 胶囊；`.home__workbench-head` 降权；newspaper 主题强调色渐变；≤640px 移动端与 `prefers-reduced-motion` 降级。
- 测试与验收：`pnpm typecheck`、`pnpm verify`（33 文件 / 383 项）通过；首屏 JS gzip 154.53 kB（raw 492.93 kB）、CSS gzip 26.15 kB（raw 158.01 kB）、DirectorOverlay 3.72 kB、index.html 0.93 kB；截图 `01-home.png`（1600×1961）与 `07-classroom.png`（1600×644）。

## 20. D19 课堂剧场成片展示（2026-12-18，续）

- 新增 `src/components/home/ClassroomShowcase.tsx`：用真实 `Scene` 组件渲染三部课堂剧本（`seed-yueyang` / `seed-mulan` / `seed-shizuo`）的当前幕，左侧舞台 16:9 + 幕标签 + 台词字幕 + 三幕切换（含本幕目标 / 转折），右侧课例切换（role=tab）、前提、登场角色、四结局一览、「直接开演《…》→」（`?demo=1&seed=yueyang|mulan|shizuo`）与「用这句实时生成」（回填 `#premise-input` 并滚到工作台）。
- `HomeView` 用 `ClassroomShowcase` 替换原纯文字课例卡；数字带「10 个地点预设」→「14 个地点预设」；`COPY.home.staticNote` 注明静态演示含三部课堂实例剧本。
- `src/lib/seed.ts`：`BUILTIN_SEED_IDS`（5 部经典种子，`SEED_LIBRARY` 与设置页 / 附带种子区保持 5 部）与 `CLASSROOM_SEED_IDS`（3 部课堂实例，`CLASSROOM_LIBRARY`）分开；`SEED_IDS` 合并 8 个可加载 id；`PREMISE_HINTS` 优先匹配课堂篇名 / 名句（岳阳楼 / 先天下之忧 / 洞庭湖 → `seed-yueyang`；木兰诗 / 替父从军 / 可汗大点兵 → `seed-mulan`；论语 / 侍坐 / 孔子问志 → `seed-shizuo`）；`params.ts` 增加 `yueyang` / `mulan` / `shizuo` 别名。
- 测试：33 文件 / 394 项通过（新增课堂种子逐部 17 路径 / 四结局分布回归、静态演示命中课堂剧本、课堂 seed 参数别名、14 地点预设渲染）；首屏 JS gzip 173.94 kB（预算 300 kB）、CSS gzip 27.27 kB。
