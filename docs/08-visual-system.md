# 08 · 视觉系统

## 1. 设计原则

1. **做旧，不做脏**：纸纹、折痕、火漆是质感，不是滤镜；保持边缘干净。
2. **灯下看戏**：舞台 80% 是暗的，只有人物和纸片被照亮；亮部只给当前要读的东西。
3. **字是布景**：中文排版本身就是视觉，标题大、正文疏、留白够。
4. **动效克制**：只在「换幕、换人、状态变化」三处动，其他静态。
5. **反模板**：不用紫色渐变、玻璃拟态、24px 圆角卡片、emoji 图标。

## 2. 主题 Tokens

```css
:root[data-theme='theatre'] {
  --bg: #0e0b09;
  --bg-2: #17110d;
  --paper: #f2e7d5;
  --paper-2: #e6d6bf;
  --ink: #241c15;
  --ink-soft: #4a3c2f;
  --muted: #9a8870;
  --accent: #d4553f;
  --accent-2: #c9a86a;
  --curtain: #6d1a24;
  --curtain-deep: #4a0f17;
  --line: rgba(201, 168, 106, 0.28);
  --glow: rgba(255, 214, 160, 0.18);
  --trust: #c9a86a;
  --pressure: #d4553f;
  --truth: #7e9aa6;
  --ok: #6f8f5f;
}

:root[data-theme='newspaper'] {
  --bg: #d9cfb8;
  --bg-2: #e9e0cc;
  --paper: #f6efdd;
  --paper-2: #efe4cc;
  --ink: #171512;
  --ink-soft: #3d372e;
  --muted: #7c6f5b;
  --accent: #9e3325;
  --accent-2: #6b5a3e;
  --curtain: #b9ab90;
  --curtain-deep: #a2937a;
  --line: rgba(23, 21, 18, 0.22);
  --glow: rgba(255, 246, 220, 0.5);
  --trust: #8a6f3f;
  --pressure: #9e3325;
  --truth: #4f6a74;
  --ok: #5c6f4a;
}
```

## 3. 字体

| 用途 | 字体 | 字重 | 分发 / 许可 |
|---|---|---|---|
| 标题 / 幕名 / 导演视图 | 思源宋体 Noto Serif SC | 600 / 700 | 随项目打包（`public/fonts/` 子集 woff2）· OFL |
| 正文 / 台词 / 界面正文 | 霞鹜文楷 LXGW WenKai（回落思源宋体 → 宋体 → serif） | 400 | 随项目打包（`public/fonts/` 子集 woff2）· OFL |
| 报头小字 / 等宽标签 / 导演视图数字 | JetBrains Mono → Cascadia Mono → Consolas → "Noto Serif SC", monospace | 400 / 500 | 随包分发 Latin 子集 woff2（各约 21 KB，`public/fonts/OFL-JetBrainsMono.txt`）· OFL |

字号阶梯（桌面）：

| Token | 字号 / 行高 | 用途 |
|---|---|---|
| `display` | 56 / 1.15 | 首页「幕间」 |
| `h1` | 40 / 1.25 | 幕名、结局标题 |
| `h2` | 28 / 1.35 | 场景标题、卡片标题 |
| `body-lg` | 20 / 1.75 | 节拍正文 |
| `body` | 17 / 1.7 | UI 正文 |
| `small` | 15 / 1.6 | 辅助说明 |
| `micro` | 13 / 1.5 | 标签、状态 |

中文排版：正文 `letter-spacing: 0.02em`；标题 `0.06em`；标点用全角；避免两端强制对齐。

字体子集以 woff2 打包到 `public/fonts`：思源宋体 600 / 700 与霞鹜文楷 400，覆盖 GB2312 一级汉字（3755）+ 符号区 + ASCII + 种子剧本与界面全部用字（各约 4554–4555 字形）；JetBrains Mono 400 / 500 仅打包 Latin 子集（约 21 KB / 份，拉丁与数字等宽，中文回落宋体）；`@font-face` 定义在 `src/styles/fonts.css`，其余字体名只是 CSS 回退栈，不随包分发。导出海报前 `await document.fonts.ready`。

## 4. 色彩使用

- 背景与纸的比例约 8:2；纸色只出现在「可读的内容」上。
- `--accent` 只用于：主按钮、火漆印、门控标记、负向状态。
- 三个状态色固定：信任金、压力锈红、真相灰蓝；不随主题改语义，只调明度。
- 不大面积使用纯白；纸色最高 `#f6efdd`。
- 暗部保留细节，不做纯黑 `#000`。

## 5. 形状与间距

- 基准单位 4px；常用 8 / 12 / 16 / 24 / 32 / 48 / 64。
- 圆角：纸片 2px，卡片 6px，印章 50%；禁止 20px 以上圆角。
- 纸片边缘用 `clip-path` 做轻微不规则（2–3 个折点），不用阴影堆叠。
- 阴影只两级：`0 1px 0 rgba(0,0,0,.2)` 与 `0 12px 32px rgba(0,0,0,.35)`。

## 6. 组件规范

### 按钮

| 类型 | 样式 | 场景 |
|---|---|---|
| Primary | 深墨底 + 金字 + 1px 金线，悬停上浮 2px | 开演、保存海报 |
| Secondary | 透明底 + 细线框 + 纸色字 | 重试、取消 |
| Ghost | 无框，下划线动效 | 设置、导演 |

高度 44px，左右 20px；不使用胶囊按钮。

### 选项纸片

- 纸色底、墨色字、左侧 3px 状态色条（按主要 effect）。
- 门控项右上角火漆圆印「解锁」，旋转 -8°。
- 悬停：上浮 2px + 阴影加深；按下：下压 1px。
- 效果预览不直接写「+12」，用一个小箭头和颜色暗示；导演视图才显示数值。

### 状态 HUD

- 三枚竖排纸签，宽 56px；标签在上，数字在下。
- 变化：数字滚动 500ms，纸签轻震；正向金、负向锈红。
- 阈值线只在导演视图出现，舞台不暴露数值规则。

### 浮层

- 纸页从底部或右侧滑入，顶部一条胶带；遮罩 `rgba(10,7,5,.6)`。
- 关闭按钮为「×」手写体，不用系统图标。

### 印章

- 圆形，双线边，中间两字（「解锁」「坦白」等），旋转 -6° 至 -10°。
- 颜色 `--accent`，透明度 0.85，边缘做轻微缺墨（SVG mask）。

## 7. 动效 Tokens

| Token | 值 | 用途 |
|---|---|---|
| `--ease-curtain` | `cubic-bezier(.77,0,.18,1)` | 幕布 |
| `--ease-out` | `cubic-bezier(.22,1,.36,1)` | 浮层、卡片 |
| `--dur-fast` | 160ms | 悬停 |
| `--dur-base` | 240ms | 节拍、按钮 |
| `--dur-slow` | 900ms | 幕布 |
| `--stagger` | 100ms | 选项、角色入场 |

只在 `transform` 与 `opacity` 上做动画；`prefers-reduced-motion` 下全部降为 0ms 淡入。

## 8. 版式

### 首页

- 左侧竖排大字「幕间」（writing-mode: vertical-rl），右侧是输入与示例。
- 底部一条细线写「一句话，生成一出能玩的戏」。
- 背景是暗场 + 一束斜光 + 漂浮尘埃，不放大图。

### 舞台

- 16:9 信箱画幅居中，上下留黑。
- 顶部 48px 细栏；字幕区在画面下方 22%，不遮人物脸。
- 选项从底部升起，最多三张，纵向排列。

### 结局

- 中央结局卡（宽 520px），右侧状态折线，底部三个按钮。
- 卡上：印章、片名、结局标题、引语、角色剪影一排。

## 9. 海报版式（1080×1440）

| 区域 | 内容 |
|---|---|
| 上 96px | 主题外框 + 「幕间 Interlude」小字 |
| 120–360 | 片名（96px，两行内） |
| 380–560 | 结局标题 + 引语（44px，最多三行） |
| 600–1000 | 三个角色剪影 + 状态折线 |
| 1040–1200 | 状态终值三枚印章 |
| 底部 | 「一句话，一出戏」+ 日期（种子剧本取导出当天，生成剧目取生成日期） |

导出时隐藏交互元素；背景纸纹与字体必须同源。

## 10. 反 AI 味清单

- ❌ 紫蓝渐变、霓虹光晕、玻璃拟态
- ❌ 全站 Inter + 24px 圆角 + 大阴影
- ❌ emoji 当图标、✨ 作为装饰
- ❌ 每屏都居中对齐
- ❌ 「AI 赋能」「一键智能」这类文案
- ❌ 假数据、假评分、假用户头像
- ✅ 真实中文文案、具体名词、可读的留白
- ✅ 一套有限的颜色、一种明确的质感
- ✅ 动效有理由，静止也好看

## 11. 资源与许可

| 资源 | 来源 | 许可 | 分发 |
|---|---|---|---|
| 思源宋体 Noto Serif SC（600 / 700） | Adobe / Google | OFL | 已子集化打包到 `public/fonts/`，附 `OFL-NotoSerifSC.txt` |
| 霞鹜文楷 LXGW WenKai（400） | LXGW | OFL | 已子集化打包到 `public/fonts/`，附 `OFL-LXGWWenKai.txt` |
| JetBrains Mono | JetBrains | OFL | 随包分发 Latin 子集 400 / 500（`public/fonts/jetbrains-mono-*.woff2` 与 `OFL-JetBrainsMono.txt`） |
| 纸纹 grain | 程序生成（噪声） | 自有 | `public/grain.png` |
| 图标 | 手写 SVG | 自有 | `public/favicon.svg` 与组件内联 SVG |

不引入来源不明的插画、字体或图标；演示画面里不出现未授权素材。

## 12. D8 旧报纸皮肤落地

`tokens.css` 里 `:root[data-theme='newspaper']` 的变量已被 D8 全量用上，不再新增颜色 token；切换由 `src/lib/settings.ts` 写入 `<html data-theme>` 与 `color-scheme`，其余全部是 `global.css` 末尾 `:root[data-theme='newspaper']` 段的覆盖规则。

- 纸底：`body` 在 `--bg #d9cfb8` 上叠两层 6px / 9px 的细网点与竖向中缝，`background-attachment: fixed`；首页文字由霞鹜文楷换成思源宋体（`"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif`）。
- 字体分工：正文与标题用宋体，报头式小字（`.home__latin`、`composer__label`、`stage__of`、`hud__item dt`、`ending__kicker`、`rehearsal-stage`、`director__kicker`、`trace-item__meta`、`sheet__foot` 等）用 `"JetBrains Mono", "Cascadia Mono", Consolas, "Noto Serif SC", monospace`（拉丁与数字等宽，中文回落宋体）。
- D11 视觉升级（2026-12-16）：`theatre` 主题改为 **Ink & Ivory 编辑台视觉**——暖纸 `#f2efe6` / 墨黑 `#161614` / 克制橙 `#c86a2b` / 琥珀 `#e2ad4f`，参考 Winc 官网的配色与排版语言（仅设计语言，未使用其 GPL 代码或资源）；舞台圆角画框、等宽 HUD、等宽标签。旧报纸 `newspaper` 主题保持不变。
- D12 首页改版（2026-12-16，按反馈重做）：**首页 = 浅色编辑台落地页**，落地 Winc 的完整设计语言而非只换色：`#f7f6f1` 暖纸 / `#1a1a18` 墨黑 / `#5f5f59` 辅助字 / `rgba(26,26,24,.14)` 细线；左右页边斜线 hatch（135° 重复线 + mask 只在 gutter 显示）；sticky 顶栏（滚动后半透明毛玻璃 + 1px 底线）；居中 hero（mono kicker + 两行大字号宋体标题 + 居中 lede + 墨色 / 描边胶囊按钮）；下方「剧目工作台」窗口（红黄绿窗口点 + 标题栏 + 文件式标签页 + 左侧工作台栏 + 中间真实 `Scene` 舞台预览与逐字台词 / 1.06s 步进光标 / HUD + 右侧浅色表单）；`why` 三卡片 + 5 项数字带 + 五部种子表格式列表；滚动 reveal（IntersectionObserver + `cubic-bezier(.33,1,.68,1)`）与入场上浮、卡片 hover 轻抬、场景切换缩放淡入。舞台 / 排练 / 结局保持深色剧场；`newspaper` 首页不动。
- 墨与印泥：正文 `--ink #171512`，次要文字 `--ink-soft #3d372e`，强调 / 门控 / 选中 / 负向用 `--accent #9e3325`（印泥红），正向 `--ok #5c6f4a`，真相 `--truth #4f6a74`。主按钮改墨底纸字，次按钮改透明墨线，幽灵按钮改墨色文字。
- 首页：隐藏光柱与浮尘（`.home__beam` / `.home__dust`），刊名块上下加 3px 双线，`幕间` 墨色无阴影，`INTERLUDE` 印泥红；输入面板为 `--paper` 纸面 + 顶部 3px 墨线 + 5px 偏移硬阴影；示例 chip、基调、继续条、设置浮层统一纸面 / 墨线。
- 舞台：`.stage__bar` 底边改 3px 双线；`.stage__frame` 为纸底 + 墨色 1px 边 + 6px 偏移阴影；字幕渐变改为 `rgba(246,239,221,0.98 → 0)` 纸面渐隐，墨字无文字阴影，对白左侧竖线 / 说话人名牌用印泥红，内心独白用 `--truth` 青灰；幕标题卡改纸色径向渐变；HUD 三格为纸片 + 墨线 + 1px 硬阴影；选项为纸面卡片、墨色左粗边（门控选项改印泥红边）、2px 硬阴影，悬停抬升。
- 报纸外框：`SceneFrame` 的 `NewspaperFrame`（`data-frame="newspaper"`）画报头「幕间日报」、左「第 一 版」右「三幕短剧特刊」、两侧竖排 `INTERLUDE DAILY · 2026`、页脚「幕间 Interlude · 一句话，一出戏」「本版责编：剧组」、四角印泥红裁切线、网点底纹与横竖折痕；`scene.css` 再叠一层更细的网点 + 折痕 + 四角泛黄（multiply 0.4），SVG 场景套 `sepia(0.24) saturate(0.82) contrast(1.03)`，像印在报上的插图。
- 转场：幕布改为纸页，`.curtain--left/right` 的 `animation-name` 换成 `page-turn-left/right`（`perspective(1400px) rotateY(±38deg)` 从外侧翻入，opacity 0.3 → 1），时长 / 缓动沿用 `--dur-slow` / `--ease-curtain`。
- 结局页：标题与引语墨色，序章 / 资源说明墨灰；`.ending__trend` 为纸面卡片，`StateChart` 切 `variant="paper"`；奖励卡 `Scene` 也用 `skin="newspaper"`；底栏 HUD 与 `保存海报 / 再演一次 / 换个故事` 按钮纸面化（`保存海报` 墨底纸字）。
- 导演抽屉：整段改浅纸面（`--paper → --paper-2` 竖向渐变 + 顶部淡印泥红径向晕），标题 / 结构三列 / 角色卡 / 状态条 / 轨迹卡片全部纸底墨字，当前幕与已选选项用印泥红描边和浅红底，不可达结局告警用印泥红；遮罩改为墨色半透明。
- 错误态与排练：排练单、幕间卡、错误卡在报纸主题下都是纸面 + 顶部墨线；错误标题「卡住了」用印泥红。
- 验收口径：同一出戏切主题只换皮肤，不改任何文本、数值、路径与 SVG 结构；`Scene` 的 `data-layer` 顺序、调色板与道具不因皮肤变化（皮肤只多一个 `NewspaperFrame` 外框与 `data-skin`）。

## D14 动效规范与可玩性反馈（2026-12-16）

参考行业做法（Awwwards SOTD 2025 的设计模式综述、游戏 UI 动效规范）：

- **反馈分层**：即时反馈（hover / active / 按键）80–160ms；中型反馈（选项入场、HUD 浮字、印章盖章、卡片入场）200–420ms；场景级过渡（幕布、幕间、结局编舞）500–800ms；统一缓动 `cubic-bezier(0.33, 1, 0.68, 1)`，印章 / 打勾用轻微回弹 `cubic-bezier(0.34, 1.56, 0.64, 1)`。
- **时间到反馈 ≠ 时间到结束**：点击选项后立即出现可选中的按压态 + HUD 数字滚动（100ms 内可感知），随后才进入幕间 / 下一幕；不阻塞下一次输入。
- **方向性反馈**：选项右侧保留效果三角提示，hover 时三角轻微上下浮动预览方向；选中后 HUD 数字上方浮出 `+N / -N`（向上暖金、向下朱红，1.3s 自动淡出），并配合数字滚动 + 轻震。
- **可发现性**：选项带数字角标（键盘 1–3）、`aria-keyshortcuts` 与「按数字键 1 – 3」提示；舞台字幕区新增 64px 节拍进度条（`scaleX` 过渡 480ms）。
- **结局编舞**：全息奖励卡从左滑入、结局卡 / 折线图自下上浮、五段正文按 70ms 错峰、状态折线描线生长（`stroke-dashoffset` 620→0）+ 数据点逐颗弹出、原型印章弹入、页脚延迟出现。
- **排练 / 幕间**：排练单整体上浮、三张选角卡 70ms 错峰、三幕纲要错峰、完成打勾弹入、剧组手记轮换淡入；幕间标题与三行轨迹错峰。
- **首页动效**：标题改为两行遮罩上推（`overflow: hidden` + `translateY(112%) → 0`，0.95s，`cubic-bezier(0.16, 1, 0.3, 1)`）；「开始写一句前提」点击后平滑滚到工作台并聚焦输入框；其余沿用 D12 的窗口上浮 / 滚动 reveal / 1.06s 光标。
- **可访问性**：所有新动效在 `prefers-reduced-motion: reduce` 下关闭并直接呈现最终状态（不隐藏信息）；焦点顺序、键盘操作与 `aria-live` 语义不变。

## D15 动画细化：空间感与转场母题（2026-12-16，续）

- **每幕开场幕布拉开**：舞台 `.stage__curtain` 两片红丝绒沿左右滑出（1.05s `cubic-bezier(.77,0,.18,1)`，延迟 0.12s），与排练 / 幕间的幕布合拢共用同一母题（Nintendo 式「转场编码状态含义」）；旧报纸主题与 `prefers-reduced-motion` 下隐藏。
- **首页顶栏隐性**：滚动超过 180px 向下时 `translateY(-100%)` 收起（0.28s `cubic-bezier(.4,0,.2,1)`），向上滚动 / 回到 120px 内回来；滚动后毛玻璃 + 1px 底线保留。
- **工作台窗口指针微视差**：`.home__tilt` 随鼠标在窗口内位置做 `perspective(1500px)` 的 ±0.8° / ±0.55° 极轻倾斜（rAF 节流，0.55s ease 回正；触屏与减少动效禁用）。
- **说话人交接**：切换说话人时，新说话人轮廓光亮度 1.35 → 1 轻亮一下（0.65s），五官淡入（0.42s），配合聚光 600ms 移动。
- **导演视图**：信息区块 4 级错峰上浮（0.45s）、轨迹条目逐条错峰（0.38s）、状态条填充 `scaleX` 生长（0.7s）。
- **设置浮层**：`translateY(18px) scale(.97)` → 原位（0.34s ease-out）；**排练**当前阶段增加 1.9s 呼吸光环。
- 全部新动效写入 D15 段，并在 `prefers-reduced-motion` 下关闭。

## D16 交互细节与留存（2026-12-16，续）

- **文字不可选中**：`#root` / `.app` 设置 `user-select: none`（含 `-webkit-touch-callout: none`），输入框、文本域、`contenteditable`、`.selectable` 恢复 `user-select: text`；避免误拖选破坏舞台与按钮点击手感。
- **选项全显（免下拉）**：`.app--stage .stage` 最大宽度改为 `min(1120px, max(600px, (100dvh - 304px) * 16 / 9))`，按视口高度反推 16:9 画幅宽度；舞台纵向留白与选项卡片收紧（卡片最小高度 40px、选项间距 6px、HUD 紧凑），实测 1280×720、1366×768、1024×768、1600×1000、390×844 下三个选项全部落在视口内（`choicesBottom ≤ innerHeight`）。
- **更多可测内容**：首页示例新增 `examplePool`（零点协议 / 加时赛 / 悬疑礼堂三句），ExampleChips 的「换一批灵感 ↻」在两批示例间轮换（`chips-swap` 0.38s 淡入）；HomePreview 在《夜半琴声》《零点协议》共六幕间循环（6 种场景 / 调色板 / 角色组合）；剧组手记扩为 5 句轮播。
- **结局收藏（留存）**：`src/lib/collection.ts` 在抵达结局时把 `剧目·结局` 写入 `localStorage`（去重、上限 80 条、无痕 / 配额不足静默）；首页种子区显示「结局收藏 N 条 · 已解锁 M 部剧目」，未收藏时提示开演第一场戏。
- **微动效**：芯片批次切换淡入、收藏胶囊、品牌 hover 强调色变化。

### D16 修复补记（2026-12-16）：彻底防选中 + 缩放 / 矮视口选项全显

- **防选中要连 Ctrl/⌘+A 与拖选一起拦**：仅 `user-select: none` 在 Chromium 里仍可能被 Ctrl+A 全选并出现整页蓝色选区（含 SVG `<text>`）。新增 [App.tsx](../src/App.tsx) 全局守卫（捕获阶段）：
  - `selectstart`：目标不在 `input / textarea / select / [contenteditable="true"] / .selectable` 内时 `preventDefault()`；
  - `keydown`：Ctrl/⌘+A 且目标不在可编辑区时 `preventDefault()`（输入框内仍可全选）；
  - `copy`：选区锚点不在可编辑区时阻止复制非编辑文本（含 SVG 文本）。
  - CSS 再补 `#root svg text { user-select: none }`、`#root ::selection { background: transparent; color: inherit }`，输入框 / 文本域 ::selection 使用系统高亮色。
- **浏览器缩放 / 矮视口（如 125%–150% 缩放、960×727 小窗）**：基础策略 `max-width: min(1120px, max(300px, (100dvh - 316px) * 16 / 9))`；`@media (max-height: 660px)` 再切紧凑模式：`(100dvh - 276px) * 16 / 9`、隐藏「本幕终」、HUD / 顶栏 / 选项最小高度压到 34px、选项间距 4px、字号 14.5px。实测 `newspaper` 主题 960×727（lastBottom 720 ≤ 727）与 768×582（三选项 lastBottom 565 ≤ 582，scrollH 582）均无需下拉。

## D18 首页主次重排：课堂实例主展示、其他为附带（2026-12-18，续）

- **信息层级**：`HomeView` 结构改为 hero → **课堂剧场（主展示）** → 自由创作台（附带）→ 幕后能力（附带说明）→ 五部内置种子（附带离线兜底）→ 页脚；顶栏导航改为「课堂实例 / 自由创作 / 内置剧目 / GitHub」，工作台标签页改为「自由创作 / 课堂实例 / 内置种子」。
- **Hero 收紧**：主按钮「选一个课堂实例」→ `#classroom`，次按钮「直接写一句前提」→ `#write`；缩短 lede 与上下留白，1440×1000 / 1600×1000 下首屏内完整呈现三个课例卡（`grid.bottom ≈ 987–988 ≤ 1000`）。
- **课堂剧场主展示**：kicker 标注 `CLASSROOM THEATRE · 主要展示 · 语文课堂情景化教学`，标题加大（`clamp(2rem,3.4vw,2.85rem)`）；新增 `home__lesson-flow` 五步流程胶囊（选课例 → 生成读本/选角/分幕 → 三幕演剧 → 门控抉择 → 导演复盘 + 海报分享）；课例卡加大内边距（24/26px）、圆角 16px、hover 顶部 3px 强调条展开、标题 `clamp(1.45rem,1.9vw,1.75rem)`、正文 1rem、思政标签强调色描边、「用这句开演 →」改为描边胶囊 hover 填强调色；补 `:root[data-theme] .home--js .home__lesson[data-reveal].is-in:hover` 修复 reveal 的 `transform:none` 压过 hover 位移的问题。课堂区加极淡强调色渐变底（两主题各自取值）。
- **附带区块降权**：自由创作台前增加 `home__workbench-head`（kicker `FREE PLAY · 自由创作台（附带）`，标题字号缩至 `clamp(1.5rem,2.3vw,1.95rem)`）；幕后能力 `BONUS · 幕后能力（附带说明）`；五部种子 `APPENDIX · 附带：五部内置种子（离线兜底）` 并在 aside 说明课堂实例由完整版实时生成、种子作为附带兜底；侧栏标签改为「附带 · 五部内置剧目」。
- **响应式**：≤640px 收紧课堂区与 hero 留白、流程胶囊换行、卡片单列（≤880px），390×844 实测无横向溢出（`scrollWidth 390 = innerWidth 390`）；`newspaper` 主题使用印泥红渐变与思政标签配色；`prefers-reduced-motion` 下关闭卡片条与 CTA 过渡。
- **截图**：重拍 `01-home.png`（1600×1961，hero + 课堂剧场主展示 + 附带自由创作台，工作台已填入《岳阳楼记》课例前提）与 `07-classroom.png`（1600×644，主展示课堂区），同步 `public/submission/`；`public/intro.html` 图库把 07 课堂剧场提前至第二位并更新 01/07 说明。

## D19 课堂剧场成片展示：真实舞台 + 三部可演课堂剧本（2026-12-18，续）

- **首页主展示升级**：D18 的三个文字课例卡升级为 `ClassroomShowcase` 成片窗口——顶部 chrome（`课堂剧场 · 成片实录` / `三幕课本剧 · 分层 SVG 纸剧场`）；左侧 16:9 真实 `Scene` 舞台（复用 `.home__stagepane-frame` / chip / caption 样式）+ 三幕切换胶囊（`第一幕 · 洞庭夜雨` 等）+ 本幕目标 / 转折；右侧三课例选择（`.home__lesson--pick` 紧凑横向选择卡 + `is-on` 强调色描边）、前提、登场角色、四结局一览（`home__showcase-endings` 两列小胶囊，原型用强调色等宽字）、主按钮「直接开演《…》→」+「用这句实时生成」+ 静态 / 完整版说明。
- **响应式**：≤1040px 窗口改为上下堆叠、课例选择变三列；≤640px 选择变单列、按钮占满整行、四结局单列；390×844 实测 `scrollWidth = innerWidth = 390`，无横向溢出；newspaper 主题活动态使用印泥红（`rgba(158,51,37,.08)` / `#9e3325`）。
- **新增 4 个文史场景**：`Pavilion`（岳阳楼）、`Lake`（洞庭湖）、`Frontier`（边关）、`Hall`（古厅堂 / 杏坛），沿用纸片剪影语言与主题色变量，控制节点数 < 300。
- **截图**：重拍 `01-home.png`（1600×2286，hero + 课堂成片展示 + 自由创作台）、`07-classroom.png`（1600×969，课堂主展示全貌）；新增 `08-classroom-stage.png`（1600×1000，`?demo=1&seed=yueyang` 真实舞台第三拍，`pavilion` 雨夜岳阳楼）并同步 `public/submission/`。

### D19 补充：附带种子区文案同步（2026-12-18）

- 修正五部经典种子区遗留的旧说明「课堂实例由完整版实时生成；以下五部预置剧目作为附带兜底」——改为「主展示的三部课堂剧本之外，五部经典预置剧目作为附带兜底；八部剧目共用同一套数值骨架…课堂剧本可回上方『课堂剧场』直接开演」，kicker / 标题同步为「五部经典内置种子」「五部经典预置剧目，零网络也能开演」，避免与 D19 三部可离线课堂剧本矛盾。

## D20 服饰、表情与可读性（2026-12-18，续）

- **古装系统**（`src/render/silhouettes-ancient.ts` + `silhouettes.ts`）：文史地点 `pavilion / lake / frontier / hall` 由 `costumeForLocation()` 推导 `data-costume="ancient"`，5 套体型各一套正 / 背面古装（tall 文士小冠广袖、sharp 官员幞头圆领革带、soft 老者幅巾长须、small 少年总角短褐、sturdy 武士抹额披膊铠甲 + 披风），点睛部位走独立 `accent` 层取调色板 `propAccent`；`CastRow` 结局卡 / 海报按场景地点复用。
- **表情系统**（`src/render/faces.ts`）：`MOOD_EXPRESSION` 映射 `calm / tense / warm / eerie / hopeful` → `neutral / tense / warm / eerie / hopeful`，`expressionFace()` 在锚点上微调眉、眼、嘴；眼睛独立 `scene__actor-eyes` 层 4.6s 眨眼（相位错开，reduced-motion 关闭）；`SILHOUETTE_FACES` 保留为平静常量。
- **场景氛围**：`palette.ts` 新增 `dim`（室内地点按时间压暗：day 0 / dawn .1 / dusk .2 / rain .24 / night .36，室外 0），`BackdropLayer` 叠 `scene__dim` 矩形；`CharacterLayer` 在角色身后铺径向暗场（说话人 .32、配角 .6）；`layout.ts` 叙述时先定主角，配角避开 `PLAYER_HEADROOM = 170` 的主角头顶列。
- **可读性与触控**：`global.css` D20 段——舞台 HUD `dt` 最小 11px、导演开关最小 40px；`@media (pointer: coarse)` 下首页导航 / 标签页 / 分幕与实例切换 / 胶囊 / 继续条 / 示例 chip 点击区 ≥ 44px。
- **构建分包**：`vite.config.ts` `manualChunks` 将 `react`（react + react-dom + zustand）与 `export`（html-to-image）拆为独立缓存块；首屏仍为 3 个 JS 块合计 raw 562.98 kB / gzip 175.34 kB（预算 300 kB）、CSS gzip 28.30 kB、`DirectorOverlay` 4.78 kB、index.html 0.93 kB。
- **开发工具**：`dev/gallery.html` + `dev/gallery.tsx`（仅开发用 Vite 页面）集中预览现代 / 古装剪影正背面、五种情绪表情、20 个道具、14 个地点与 5×5 调色 × 时间矩阵。
- **截图刷新**：D20 古装上线后重拍 `01-home.png`（1600×2286）、`07-classroom.png`（1600×969）、`08-classroom-stage.png`（1600×1000，《岳阳楼记》古装实机）并同步 `public/submission/`。
