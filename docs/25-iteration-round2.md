# 25 · 调研驱动迭代（二轮）：舞台朗读、结局「选择回响」、导演视图课堂提示

> 依据：[23-competitive-research.md](23-competitive-research.md) 的差距 G4（课堂阅读辅助 / 教师引导层）与「延迟后果可视化」结论；上一轮 D22 见 [24-iteration-changes.md](24-iteration-changes.md)。
> 提交：`c5ee183`（GitHub `main`）。本轮延续「不加大动效、不破坏现有视觉」的原则，只补可访问性与课堂实用闭环。

---

## 1. 迭代目标

| 编号 | 调研依据 | 本轮改动 | 用户 / 教师可感知结果 |
|---|---|---|---|
| D23-A | StoryLab 学生视图的 **TTS 朗读**；WCAG 阅读辅助 | 新增 `src/lib/speech.ts`（Web Speech API）；StageView 增加「朗读本句 / 停止朗读」按钮 | 课堂上可点读当前台词；不支持的环境自动隐藏按钮，不报错 |
| D23-B | Reigns / Hidden Door：**后果延迟显现但需要可复盘**；教师复盘需要因果链 | 新增 `ChoiceTrail` 组件并接入 EndingView | 结局页新增「选择回响」：三幕选择 + 每步状态增减（`信任 ↓12`、`压力 ↑12`…）一屏复盘 |
| D23-C | StoryLab 教师仪表盘 / LexStory 教师审核；课堂思政讨论需要脚手架 | 新增 `src/lib/classroomGuide.ts`；DirectorOverlay 对三部课堂实例显示「课堂提示」区块（当前幕讨论问题 + 思政落点 + 课堂包链接） | 课堂实例舞台中按 `D` 打开导演视图即可看到本幕讨论问题与课程思政落点，一键跳到可打印课堂包 |

不做：学生账号 / 云端进度 / 语音识别（涉及账号与隐私，超出本轮）；不新增关键帧动画。

---

## 2. 具体修改

### 2.1 `src/lib/speech.ts`（新增）

- `isSpeechSupported()`：SSR / 不支持环境返回 false（测试与旧浏览器安全）。
- `speakText(text, onEnd)`：先 `cancel()` 再 `speak`，`lang = 'zh-CN'`、`rate = 0.95`，`onend` / `onerror` 回调复位状态；异常捕获返回 false。
- `stopSpeaking()`：安全取消朗读；不请求网络、不依赖音频素材。

### 2.2 `src/components/StageView.tsx` — 朗读按钮

- `speechReady` 在 mount 后检测 `isSpeechSupported()`；不支持则不渲染按钮（SSR 测试输出不变）。
- `.stage__below` 非选择状态改为 `.stage__hintrow`：提示文案 + `<button className="stage__speak" aria-pressed={speaking}>`（`▶ 朗读本句` / `■ 停止朗读`）。
- 切拍 / 换幕 / 打开导演视图 / 出现选项 / 卸载时自动 `stopSpeaking()` 并复位，避免后台声音与切幕串音。

### 2.3 `src/components/ending/ChoiceTrail.tsx`（新增）+ `EndingView.tsx`

- 读取 `path: PathEntry[]`，渲染 `第一幕 / 第二幕 / 第三幕` + 选择文本 + 状态增减胶囊（按 `STATE_KEYS` 顺序、`effects` 非 0 才显示，带 `data-key` / `data-dir`）。
- 无路径（旧存档 / 异常）时返回 null，不影响原结局页；放在 `.ending__hero` 与 `.ending__beats` 之间。
- CSS：与 `.ending__trend` 同材质的深色半透明面板 + 报纸主题纸面覆盖；≤640px 单列堆叠。

### 2.4 `src/lib/classroomGuide.ts`（新增）+ `DirectorOverlay.tsx`

- `CLASSROOM_GUIDE` 为 `seed-yueyang / seed-mulan / seed-shizuo` 各配 1 个思政标签与 3 个按幕讨论问题；`classroomGuideFor(storyId)` 返回或 null。
- DirectorOverlay 在非排练阶段且命中课堂实例时，在轨迹区块前插入 `director-section--classroom`：
  - 课程思政胶囊、`当前幕` 讨论问题（`actIndex` 1–3 取对应问题）、`/classroom-pack.html?lesson=<slug>` 链接。
- 普通种子 / 生成剧目不受影响（无该区块，原测试仍通过）。

### 2.5 `src/lib/copy.ts` / `src/styles/global.css`

- 新增 `COPY.stage.speak / stopSpeak`、`COPY.ending.trailTitle / trailHint`、`COPY.director.classroom*`。
- D23 CSS 段：`.stage__hintrow`、`.stage__speak`（含 `aria-pressed` 激活态与 focus-visible）、`.choice-trail*`、`.director-classroom*`；两主题与 ≤640px 适配；无新增 keyframes，沿用 reduced-motion 约束。

### 2.6 测试

- `tests/views.test.tsx`：种子结局页新增断言 —— `COPY.ending.trailTitle`、`.choice-trail__item` 数量 = 路径长度、`choice-trail__effect` 存在。
- `tests/director.test.tsx`：新增 D23 用例 —— 课堂实例《岳阳楼记》第二幕导演视图包含课堂提示标题、思政点「家国情怀 · 先忧后乐」、第二幕问题关键词与 `/classroom-pack.html?lesson=yueyang` 链接；普通种子不显示该区块。

---

## 3. 验证记录

| 项目 | 结果 |
|---|---|
| `pnpm verify` | 通过：typecheck → **33 个测试文件 / 396 项测试** → build → check:bundle |
| 首屏 JS | raw 562.98 kB / **gzip 175.34 kB**（预算 300 kB；`index` 124.32 + `react` 45.97 + `export` 5.06） |
| 首屏 CSS | raw 173.03 kB / gzip 28.30 kB（仅报告） |
| 导演视图懒加载 | raw 14.76 kB / gzip 4.78 kB；index.html 0.93 kB |
| 浏览器（Vite dev · 1440×1000） | `?demo=1&seed=yueyang`：`.stage__speak` 出现且 `aria-pressed` 点击由 false → true、文案变 `■ 停止朗读`；按 `D` 打开导演视图显示「课堂提示 / 家国情怀 · 先忧后乐 / 本幕讨论 / 课堂包链接」；连选三幕到达结局后 `.choice-trail` 显示 3 条选择与 6 个效果胶囊（如 `信任 ↓12`、`压力 ↑12`）；无横向溢出（scrollWidth 1425） |
| 浏览器（390×844） | 结局页 `.choice-trail` 宽 366、scrollWidth 364，单列无溢出；page scrollWidth 390 |

---

## 4. 调研映射与后续

- D23-A ↔ StoryLab 学生端 TTS 朗读；实现为浏览器内置语音，不增加资源体积与隐私面。
- D23-B ↔ Reigns 延迟后果 + Hidden Door 叙事复盘痛点；让「选择 → 状态 → 结局」因果在结局页直接可见，服务课堂思政讨论。
- D23-C ↔ StoryLab 教师仪表盘 / LexStory 教师审核；在零登录前提下以导演视图内嵌「当前幕讨论问题 + 思政点 + 课堂包链接」实现轻量教师引导层。
- 后续可选：学生账号 / 本机学习档案（结局收藏已有，可扩展为按课例统计）、语音语速设置、可点词汇注释、`04-gate.png` 截图统一重拍。
