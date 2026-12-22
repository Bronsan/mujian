# 23 · 同类项目调研与幕间对标分析（2026-12-22）

> 目的：了解同类 AI 互动叙事 / 互动故事 / 课堂故事产品**在做什么、怎么做、动画与 UI 如何设计**，并据此分析「幕间 Interlude」的差距，驱动一轮可落地的迭代。
> 方法：公开网页检索 + 产品页 / 官方 FAQ / 第三方评测 / 设计规范阅读（未登录、不可公开访问的界面不做臆测）；检索时间 2026-12-22。部分来源为厂商自述或社区整理，文中已标注。

---

## 1. 同类项目地图

| 类别 | 代表产品 | 在做什么 | 关键做法 |
|---|---|---|---|
| AI 互动叙事游戏 | **AI Dungeon** | 开放式文字冒险，玩家输入行动，模型续写 | 文本优先极简界面；「Take a turn / Continue / Retry / Erase」四类操作分离玩家回合与系统回合；支持回滚重试 |
| AI 互动叙事游戏 | **Hidden Door** | 把 IP / 设定变成可玩世界，AI 旁白根据玩家意图推进故事 | 选世界 → 加 modifier → 建角色 → 进入故事；故事元素以**卡牌牌组**呈现（角色 / 物品 / 地点），可跨局复用；世界模型先做 canon 校验：Intent → Plan → Canon check → World state；3–5 场完整叙事弧；支持拖词自由行动、私聊角色与小游戏 |
| 卡牌互动叙事 | **Reigns** | 左右滑动回应顾问 / 请愿者，维持四个势力槽 | 单卡左右二选一；界面只有四势力图标 HUD；后果即时反馈、影响在后续卡牌显现；卡池按世界状态过滤 + 随机抽取的「故事语法」 |
| 文字 AVG / 旅行叙事 | **80 Days** | 以地图选路线、赶时间的环球旅行互动小说 | 极简地图 + 时钟 / 金钱 / 健康；路线用线与交通图标；「1920 年代旅行海报」式抽象剪影与地标；昼夜配色变化；选择是偏好而非善恶 |
| AI 写作 / 故事创作 | **NovelAI / Sudowrite** | 辅助小说创作：续写、改写、世界观与大纲 | NovelAI 是参数丰富的沙盒（Lorebook、记忆、滑块）；Sudowrite 用 **Story Bible → 大纲 → 章节节拍 → 草稿** 的线性引导，Canvas 可视化情节 / 人物关系 |
| 中文 AI 互动故事 / 陪伴 | **猫箱 / 星野 / 筑梦岛** | 角色对话、互动故事、自创角色（「捏崽」） | 猫箱：上下滑角色卡 + 分步创建（性格 → 背景 → 口头禅，约 5 分钟）；筑梦岛：动漫角色卡 + 小剧场（背景小传、特殊场景、片段故事）+ 群聊 + 动态频道；星野：玩法分区更全；头部产品均先展示角色卡，再进入对话 |
| 课堂 AI 故事工具 | **StoryLab / Scribblo / LexStory / StoryBee** | 教师面向的课堂故事生成与阅读 | StoryLab：学生视图（书架、TTS 朗读、可点词汇、儿童向聊天）+ **教师仪表盘**；Scribblo：学生档案、阅读分级、个性化故事任务与进度追踪；LexStory：6 步故事板流程（火花 → 情节 → 风格 → 生图 → 拼装 → 教师审核）；StoryBee 反例：无学生账号 / 教师仪表盘，单教师账号更适合轻量课堂 |

---

## 2. 他们具体怎么做

### 2.1 AI 互动叙事游戏

- **AI Dungeon**：界面几乎只有故事文本 + 输入框 + 底部操作，没有复杂菜单；把「玩家行动」与「继续（系统续写）」显式分开，并提供 Retry / Erase。优点是零门槛，缺点是长程一致性弱、引导少。
- **Hidden Door**：不是「聊天框 + 自由输入」一条路，而是用**结构化外壳**降低空白恐惧：先选世界与 modifier（如复仇、女巫），再建角色；AI Narrator 提供故事可能性，世界里已有的人物 / 地点 / 物品以**卡牌**进入牌组，玩家决定下一步玩哪张；每次意图先经 canon 检查再落到世界状态，避免 AI 随意推翻设定。评测给出的视觉质量 4.5/5，但也指出「旁白对成败的解释不如小游戏规则清楚」。
- **Reigns**：把操作压缩成「左滑 / 右滑」的一秒决定，四个槽是唯一常驻 HUD；卡牌由当前世界状态过滤后从池中抽取——玩家分不清哪张是随机、哪张是顺序触发，于是每张都像有意味。说明**极简交互 + 持续可见的状态 + 延迟后果**可以撑起叙事。
- **80 Days**：地图路线、交通图标、天数与金钱是核心信息，视觉用少量抽象剪影与地标建筑，配合昼夜色彩变化；说明**风格化剪影 + 克制的界面信息**比堆素材更有效。

### 2.2 AI 写作 / 故事创作工具

- **NovelAI**：给熟练作者自由度（记忆、Lorebook、参数），但结构支持弱、学习成本高。
- **Sudowrite**：把创作拆成 Story Bible（logline、人物、世界规则、大纲、语气）→ 摘要 / 大纲 → 章节节拍 → 草稿，另有 Canvas 做可视化情节与人物关系；说明**先给结构，再给生成**更容易让新手产生掌控感（来源含厂商自述，需注意营销偏差）。

### 2.3 中文 AI 互动故事 / 陪伴产品

- **猫箱**：复用短视频的上下滑动 + 中央角色卡片交互，学习成本极低；角色创建按性格 → 背景 → 口头禅分步引导，约 5 分钟；另有拖拽节点做多分支故事的「剧情工坊」。
- **筑梦岛**：角色以动漫形象卡片展示，进入后有单聊、群聊、小剧场（人物小传、特殊场景、连载番外）与动态信息流；说明**先角色、后故事**，用卡片与小剧场制造代入。
- **星野**：玩法分区（规则怪谈、海龟汤等）更丰富；三家的共性是进入 App 先看到精心设计的角色列表，而非直接进聊天窗。
- **合规提示**：2026 年相关暂行办法要求未成年人模式、虚拟伴侣限制等；面向中小学的课堂工具应坚持「课堂教具」定位，不提供虚拟伴侣式依赖设计。

### 2.4 课堂 AI 故事工具

- **StoryLab**：同时有**学生视图**（书架、TTS 朗读、可点击的图示词汇、儿童向聊天）与**教师仪表盘**（进度、生成教学材料、学生档案）。
- **Scribblo**：教师建学生档案、设年龄 / 阅读等级，自动调整词汇与主题，布置个性化故事任务并追踪阅读与词汇增长。
- **LexStory**：教师主导的 6 步故事板流程，教师端统一监控 AI 使用与生成内容。
- **StoryBee**：没有学生账号、名册或教师仪表盘，单教师账号把故事投给全班——对轻量课堂反而更易用。

---

## 3. UI 设计怎么做（共识与反面教训）

1. **内容优先，交互层保持现代而高效**：视觉可分三层——世界层（氛围 / 场景）、信息层（卡片 / 日志）、交互层（按钮 / 输入 / Toast）。交互层不能为了奇幻感牺牲效率（Ember Tavern 视觉规范，社区整理）。幕间已采用「舞台层 + 导演信息层 + 现代胶囊按钮」的同类分层。
2. **叙事不用聊天气泡**：视觉小说 + TRPG 日志（立绘与台词分开、玩家侧建议行动 + 自由输入）比聊天软件更像「作品」；Ember Tavern 明确建议避免聊天气泡、成片蓝色按钮与办公软件图标。
3. **对话盒可读性**：有 CG 背景时对话框不透明度约 0.75–0.85；避免过度设计 UI、一次给 8 个选项、文字溢出（xmohe「界面即叙事」）。
4. **选项数量与反馈**：2–3 个选项是互动叙事的甜点区；Reigns 用常驻 HUD + 即时小反馈；Hidden Door 用卡牌与 canon 校验；我们的 2–3 选项 + 门控 + HUD 符合主流，但**后果提示不应只靠颜色 / 三角**，要有文字与无障碍标签。
5. **结构化入口降低空白恐惧**：Hidden Door 的「世界 → modifier → 角色」、Sudowrite 的 Story Bible、猫箱的分步创建，都是把「一句话生成」的开放任务拆成可见脚手架；幕间的课堂课例 + 五步流程 + 真实舞台预览正是同类思路，且更适合作业 / 课堂场景。
6. **先角色、后故事 / 先作品、后设置**：猫箱 / 筑梦岛先给角色卡；幕间首页先给课堂成片舞台与课例卡，设置与参数收在次要入口，方向一致。
7. **教师 / 课堂层**：StoryLab、Scribblo、LexStory 把教师视图、阅读分级、进度与打印材料作为核心差异点；StoryBee 说明零账号轻量路线也成立。幕间已有导演视图（结构 / 秘密 / 轨迹）与可打印课堂包，适合「教师一台设备投屏」的零登录课堂，但尚无学生端进度与 TTS。
8. **无障碍**：键盘焦点可见、触控目标 ≥ 44px、颜色不单独承载信息、状态文案可被读屏感知。W3C WCAG 2.2 的 2.3.3（交互动效可关闭）与 2.2.2（自动动效可暂停）要求尊重 `prefers-reduced-motion`，并尽量保留承载信息的淡入淡出。

---

## 4. 动画与反馈怎么做（时间、层级、克制）

### 4.1 响应时间与等待反馈

- Nielsen 三阈值：**0.1 s** 感觉即时；**1 s** 思路不断但需要即时确认；**10 s** 是注意力上限，需要进度 / 估算与退出方式。
- AI 等待反馈分层（社区 UX 总结，与 Nielsen 阈值一致）：0–300 ms 先回显输入 / 切换取消态；300 ms–1 s 给具体状态而非通用 Loading；1–3 s 按**真实步骤**分段文案；3–10 s 给结构化骨架或部分结果；>10 s 给当前步骤、估计与后台化。
- **状态文案必须绑定真实工作**：不要伪造进度条或写与实际不符的步骤；用户第二次发现不真实就会失去信任。
- **流式输出**：逐字 / 逐词输出优于转圈；速度要可读，支持跳过与停止，停止时保留已输出部分（Stream SDK 文档；国内流式体验清单）。
- **加载态留在结果占位框内**：ChatGPT 万圣节加载小游戏放在图片将出现的同一画框里，结果落地零布局跳动；保留百分比与停止按钮（aiverse.design 案例）。
- **世界观化的等待文案**：Ember Tavern 规范禁止只写 `Loading...`，用「有人推开了酒馆的门……」这类世界内语言 + 细微符号动画；空状态同样使用世界观语言。

### 4.2 时长与缓动

- Material Design 动效 token：小过渡 50–200 ms、中等面积 250–400 ms、大面积 450–600 ms；进入用减速（decelerate 250–400 ms）、退出用加速且更短（200 ms）；用户触发的过渡更快，系统触发可稍慢；距离 / 面积越大时长越长。
- Ember Tavern（社区规范）给出更贴近 AI 叙事游戏的区间：Hover 120–160 ms、面板 180–240 ms、弹层 200–280 ms、重大剧情 300–500 ms，统一 `ease-out`，总原则「慢一点、稳一点、少一点」。幕间现有 D14/D15 动效的 80–160 / 200–420 / 500–800 ms 分层与之一致。

### 4.3 游戏感（Juice）的克制

- 屏幕震动是「最响的工具」：按事件意义缩放、使用衰减曲线（trauma² + 平滑噪声），不要固定抖动，也不能遮挡可读性 / 操作（gamedesign.gg、Vlambeer 分享）。
- 输入延迟 < 100 ms、按压 / 选中 / 状态变化即时反馈；方向性反馈优于单一颜色；动效服务信息而非炫技。
- 幕间已有 HUD `+N/-N` 浮字、火漆印盖章、幕布拉开、折线描线生长、首页遮罩标题等——本次不加大幅度动效，而是补齐**等待期状态真实性**与**后果可读性**。

### 4.4 减少动效与无障碍

- `prefers-reduced-motion: reduce` 下保留必要淡入 / 颜色变化，移除位移、视差、缩放、自动循环；CSS 用 `0.01ms` 而非 `0` 以保留事件触发；JS 同时监听 `matchMedia` 变化（W3C C39 / SC 2.3.3）。幕间已有全站 reduced-motion 降级，本次新增动效遵循同一约定。

---

## 5. 结合「幕间 Interlude」的对标分析

### 5.1 已有优势（调研验证）

| 维度 | 幕间现状 | 对标结论 |
|---|---|---|
| 视觉识别 | Ink & Ivory 编辑台 + 纸剧场分层 SVG（天空 / 景 / 道具 / 灯光 / 角色 / 特效 / 外框）+ 古装与情绪表情 | 比同类「聊天框」更有作品感；确定性 SVG 避开生图延迟与风格漂移 |
| 叙事结构 | 固定三幕、2–3 选项、门控、四结局原型；8 部预置剧目（5 经典 + 3 课堂）；17 条合法路径 | 接近 Hidden Door 的 canon / 结构保障 + Reigns 的状态门控，且零网络可演 |
| 状态可见 | HUD 三值 + 数字滚动 + `+N/-N` 浮字 + 导演视图结构 / 秘密 / 轨迹 | 与 Reigns 常驻 HUD、Sudowrite 结构可视化同向，且多了 AI 生成轨迹可解释性 |
| 课堂定位 | 首页课堂剧场（真实舞台成片预览 + 3 课例 + 4 结局 + 直接开演）+ 五步流程 + 可打印课堂包 + 导演视图 | 对应 StoryLab 的教师视角、LexStory 的流程化；零登录单设备更适合普通教室 |
| 动效体系 | D14/D15/D20：幕布、HUD 浮字、火漆印、折线描线、reveal、微视差、reduced-motion 全量降级 | 时值与层级基本落在 Material / Ember Tavern 建议区间 |

### 5.2 差距（本次调研发现的可改点）

| 编号 | 差距 | 对标依据 | 影响 |
|---|---|---|---|
| G1 | 幕间三阶段「布景中 / 对词中 / 走位中」用 `setInterval(1600ms)` 定时轮播，与实际生成状态无关；草稿区直接展示流式 JSON 片段，没有耗时与慢响应提示 | 反馈必须绑定真实工作、不要伪造进度；叙事层不暴露技术信息；>10s 给诚实状态 | 学生 / 评审可能把「走位中」当假进度；JSON 键名破坏沉浸感 |
| G2 | 选项后果仅用彩色上下三角表示，无文字；门控项只写「因你此前的选择解锁」未说明阈值；读屏无法获知后果 | 颜色不单独承载信息；Reigns / Hidden Door 的后果可读性；WCAG | 色弱 / 读屏用户难判断；新玩家不知道三角代表什么 |
| G3 | 首页课堂剧场课例 / 分幕选择是 `role="tab"`，但没有 roving tabindex 与方向键 / Home / End 操作 | WAI-ARIA Tabs 模式；键盘可访问性 | 键盘用户需多次 Tab 才能切换，不符合 tablist 预期 |
| G4 | 无 TTS 朗读、可点词汇、学生账号与进度追踪 | StoryLab / Scribblo 教师仪表盘 | 本轮不做（超出迭代范围，零登录轻课堂仍成立），留待后续评估 |
| G5 | 无声音与触觉反馈；真机教师课堂反馈仍缺 | 游戏 UI 声音 / 触觉、R6 真实使用证据 | 留待后续（需真实设备与课堂试用） |

### 5.3 本轮迭代决策（只做高收益、小回归风险的三项）

1. **D22-A 诚实幕间状态**（对应 G1）：去掉定时轮播，按真实流式状态映射阶段（空草稿 = 布景中；草稿增长 = 对词中；停止增长 1.2s = 走位中）；新增阶段说明、真实耗时 `x.x s` 与 ≥10 s 的诚实慢响应提示；新增 `buildDraftLines` 从流式 JSON 片段抽取 `title / goal / text / quote / oneLine / logline` 字段，展示可读「草稿」而不是 JSON 键名；保留 3 行与光标结构、无匹配时回退原轨迹。
2. **D22-B 可读后果与门控说明**（对应 G2）：选择项后果改为「状态名 + 方向」的胶囊（如 `↓ 信任`、`↑ 压力`），保留 `data-key` / `data-dir` 与颜色，同时补 `aria-label`（「信任下降」）；门控项说明追加阈值（如「因你此前的选择解锁 · 信任 ≥ 62」）。
3. **D22-C 页签键盘可访问**（对应 G3）：课堂剧场的课例与分幕 tab 采用 roving tabindex（选中 0，其余 -1），支持 ←/→/↑/↓/Home/End 并移动焦点；保持 click 行为不变。

> 不做：TTS / 词汇高亮 / 教师账号 / 声音；不改首页主视觉与纸剧场渲染层；不新增高风险动效（遵循「慢一点、稳一点、少一点」）。

> **二轮补充（D23，同日）**：按 G4 与「延迟后果可视化」继续迭代——舞台朗读（Web Speech TTS）、结局页「选择回响」、导演视图课堂提示（当前幕讨论问题 + 思政点 + 课堂包链接）；详见 [25-iteration-round2.md](25-iteration-round2.md)。

---

## 6. 参考来源（检索于 2026-12-22）

- Hidden Door 官网：<https://hiddendoor.co/> ；FAQ：<https://www.hiddendoor.co/faq> ；第三方评测：<https://airpgscout.com/games/hidden-door>、<https://345tool.com/zh/ai/tool/hiddendoor.co>
- AI Dungeon 界面分析（GitHub）：<https://github.com/zxuexingzhijie/chatbot/blob/main/%E4%BA%A4%E4%BA%92%E7%95%8C%E9%9D%A2%E4%B8%8E%E6%93%8D%E4%BD%9C%E6%8C%89%E9%92%AE%E5%88%86%E6%9E%90.md> ；评测：<https://zh.top-ai-sites.com/reviews/ai-dungeon>
- Reigns 设计访谈 / 拆解：<https://www.gameres.com/751834.html>、<https://www.lightgame.cc/game/gplay-85ea501ba5.html>、<https://wap.gamersky.com/sygl/Content-847199.html>
- 80 Days 设计复盘：<https://www.toutiao.com/article/3646698984/> ；评测：<https://graceinthemachine.com/2016/05/31/review-80-days/>
- NovelAI vs Sudowrite：<https://writeabookai.com/zh/blog/novelai-vs-sudowrite-ai-fiction-writing-2026>、<https://toolsdepth.com/reviews/sudowrite-review-2026>（Sudowrite 官网对比文为厂商自述，仅作参考）
- 猫箱 / 星野 / 筑梦岛：<https://www.aixq.cc/27600.html>、<https://www.aitop100.cn/tools/maoxiangai>、<http://www.zhumengdao.com>、<https://www.jiemian.com/article/12780772.html>
- StoryLab 论文：<https://qingxiaozheng.com/papers/pdfs/2025_Empowering_Personalized_Learning_for_Children_through_Teacher_Guided_Multimodal_Story_Generation.pdf> ；Scribblo：<https://www.scribblo.app/story-generator-for-teachers> ；LexStory：<https://lexgoacademy.com/zh-TW/lexstory> ；StoryBee：<https://storybee.app/help-center/guides/educators>
- Ren'Py GUI / 菜单文档：<https://www.renpy.org/doc/html/gui.html>、<https://www.renpy.org/doc/html/menus.html> ；「界面即叙事」：<http://xmohe.com/techie/special/visual-novel/22-topic-22-1d0b23>
- Material Design 缓动与时长：<https://material.io/styles/motion/easing-and-duration>、<https://m3.material.io/styles/motion/easing-and-duration/tokens-specs>、<https://m2.material.io/design/motion/speed.html>
- Nielsen 响应时间阈值（转载总结）：<https://www.pongo.com.tw/loading-ui-design>、<https://www.floow.design/blog/app-loading-states>、<https://ui.praveenjuge.com/10/instant-feedback>
- AI 流式 UX：<https://getstream.io/chat/docs/sdk/react/ui-cookbooks/ai/streamed-answers-with-stop-button>、<http://www.niuniuchuantu.com/html/xingyexinwen/998.html>
- 加载态案例：<https://aiverse.design/browse/chatgpt-halloween-delight>
- Ember Tavern 视觉风格手册（社区规范）：<https://github.com/qwerxxc7635-crypto/AI-tavern/blob/main/docs/EMBER_TAVERN_VISUAL_STYLE_GUIDE_V1.md>
- 游戏感 / 屏幕震动：<https://gamedesign.gg/glossary/screen-shake>、<https://gamedesign.tube/concepts/game-feel>
- WCAG：<https://www.w3.org/WAI/WCAG22/Techniques/css/C39>、<https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html>
