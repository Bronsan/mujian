# 03 · 数据模型

所有结构定义在 `shared/schema.ts`，前后端共用。原则：**LLM 只输出 schema 内的字段，UI 不猜字段。**

## 1. 实体关系

```mermaid
erDiagram
  STORY ||--|| BRIEF : has
  STORY ||--|{ CHARACTER : cast
  STORY ||--|| OUTLINE : plan
  OUTLINE ||--|{ ACT_PLAN : acts
  OUTLINE ||--|{ ENDING_RULE : endings
  STORY ||--|{ ACT : acts
  STORY ||--o| ENDING : ending
  ACT ||--|{ BEAT : beats
  ACT ||--|{ CHOICE : choices
  CHOICE ||--|{ EFFECT : effects
  RUNTIME ||--|| STORY : plays
  RUNTIME ||--|{ PATH_ENTRY : path
```

## 2. 基础枚举

```ts
export const STATE_KEYS = ['trust', 'pressure', 'truth'] as const
export const StateKey = z.enum(STATE_KEYS)          // 信任 / 压力 / 真相

export const LOCATIONS = [
  'classroom', 'rooftop', 'corridor', 'stairwell', 'dorm',
  'courtyard', 'studio', 'library', 'gate', 'busstop',
] as const

export const PROPS = [
  'piano', 'desk', 'chair', 'window', 'lamp', 'letter', 'phone',
  'headphones', 'mirror', 'clock', 'plant', 'books', 'cup', 'key',
  'umbrella', 'poster', 'railing', 'moon', 'rain', 'stair',
] as const

export const TIMES = ['dawn', 'day', 'dusk', 'night', 'rain'] as const
export const MOODS = ['calm', 'tense', 'warm', 'eerie', 'hopeful'] as const
export const PALETTES = ['warm', 'cold', 'noir', 'pastel', 'neon'] as const
export const THEMES = ['theatre', 'newspaper', 'pixel'] as const
export const SILHOUETTES = ['tall', 'small', 'sharp', 'soft', 'sturdy'] as const
export const ARCHETYPES = ['坦白', '余温', '崩解', '未寄出的信'] as const
export const GENRES = ['校园心理', '校园悬疑', '职场', '成长', '科幻', '温情'] as const
```

## 3. 场景

```ts
export const SceneSpec = z.object({
  theme: z.enum(THEMES).default('theatre'),
  palette: z.enum(PALETTES),        // 控制整体色调
  location: z.enum(LOCATIONS),      // 决定背景预设
  time: z.enum(TIMES),              // 决定天空与光
  props: z.array(z.enum(PROPS)).max(5).default([]),
  mood: z.enum(MOODS),              // 决定配乐感、粒子、对比
  focus: z.string().min(1).max(30), // 画面中心物，渲染器用于构图
})
```

`SceneSpec` 是渲染器的唯一输入，改场景不改代码。

## 4. 故事简报

```ts
export const Brief = z.object({
  title: z.string().min(1).max(20),
  logline: z.string().min(1).max(80),
  genre: z.enum(GENRES),
  tone: z.string().max(30),
  setting: z.string().max(40),
  protagonist: z.string().max(60),        // 第二人称描述「你」
  dramaticQuestion: z.string().max(60),   // 推动全剧的悬念
  themeQuestion: z.string().max(60),      // 故事真正想问的问题
  contentNote: z.string().max(60).optional(),
})
```

## 5. 角色

```ts
export const Character = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_]{1,15}$/),
  name: z.string().min(1).max(8),
  role: z.enum(['对手', '镜像', '见证者', '引路人']),
  identity: z.string().max(30),
  desire: z.string().max(40),   // 想要什么
  secret: z.string().max(60),   // 藏着什么（仅导演视图展示）
  voice: z.string().max(40),    // 一句话描述说话方式
  silhouette: z.enum(SILHOUETTES),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
})

export const Cast = z.array(Character).length(3)
```

**主角不在 cast 里**：玩家就是主角「你」，渲染为前景剪影；cast 是三个配角。

## 6. 大纲

```ts
export const EndingRule = z.object({
  key: StateKey,
  gte: z.number().min(0).max(100).optional(),
  lte: z.number().min(0).max(100).optional(),
})

export const EndingSkeleton = z.object({
  id: z.string(),
  title: z.string().max(12),
  archetype: z.enum(ARCHETYPES),
  rule: z.array(EndingRule).max(3),   // 全部满足才算命中；空数组 = 兜底
  oneLine: z.string().max(50),
})

export const Outline = z.object({
  title: z.string().max(20),
  logline: z.string().max(80),
  acts: z.array(z.object({
    index: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    title: z.string().max(12),
    goal: z.string().max(40),   // 本幕戏剧任务
    turn: z.string().max(60),   // 本幕转折
    scene: SceneSpec,
  })).length(3),
  endings: z.array(EndingSkeleton).min(2).max(4), // 最后一个必须是兜底
})
```

## 7. 幕、节拍、选择

```ts
export const Beat = z.object({
  id: z.string(),
  speaker: z.string().nullable(),   // cast.id 或 null（叙述）
  kind: z.enum(['narration', 'dialogue', 'inner']),
  text: z.string().min(1).max(120),
})

export const Effect = z.object({
  key: StateKey,
  delta: z.number().int().min(-20).max(20), // 推荐 ±8 / ±12 / ±18
})

export const Gate = z.object({
  key: StateKey,
  gte: z.number().min(0).max(100),
})

export const Choice = z.object({
  id: z.string(),
  text: z.string().min(1).max(24),
  effects: z.array(Effect).min(1).max(2),
  requires: z.array(Gate).max(2).optional(),  // 省略 = 无条件
})

export const Act = z.object({
  id: z.string(),
  index: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  title: z.string().max(12),
  goal: z.string().max(40),
  scene: SceneSpec,
  beats: z.array(Beat).min(5).max(8),
  choices: z.array(Choice).min(2).max(3),
})
```

## 8. 结局与故事

```ts
export const Ending = z.object({
  id: z.string(),
  title: z.string().max(12),
  archetype: z.enum(ARCHETYPES),
  scene: SceneSpec,
  beats: z.array(Beat).min(3).max(5),
  quote: z.string().max(40),   // 海报引语
})

export const Story = z.object({
  id: z.string(),              // nanoid / crypto.randomUUID
  createdAt: z.number(),
  premise: z.string(),
  brief: Brief,
  cast: Cast,
  outline: Outline,
  acts: z.array(Act).max(3),   // 渐进增长
  ending: Ending.optional(),
  fallback: z.boolean().default(false),
})

// 种子文件：故事 + 预写结局（不同路径落到不同结局）
export const SeedFile = z.object({
  version: z.literal(1),
  story: Story.omit({ ending: true }),
  endings: z.array(Ending).min(2).max(4),
})
```

## 9. 运行时状态

```ts
export const StateMap = z.object({
  trust: z.number().int().min(0).max(100),
  pressure: z.number().int().min(0).max(100),
  truth: z.number().int().min(0).max(100),
})

export const PathEntry = z.object({
  actIndex: z.number().int().min(1).max(3),
  choiceId: z.string(),
  text: z.string(),
  effects: z.record(StateKey, z.number()),
  stateAfter: StateMap,
})

export type Phase = 'home' | 'rehearsal' | 'stage' | 'interlude' | 'ending'

export const Runtime = z.object({
  phase: z.enum(['home', 'rehearsal', 'stage', 'interlude', 'ending']),
  actIndex: z.number().int().min(1).max(3),
  beatIndex: z.number().int().min(0),
  state: StateMap,
  path: z.array(PathEntry),
})
```

初始状态：

```ts
export const INITIAL_STATE = { trust: 50, pressure: 50, truth: 50 }
```

## 10. 示例（节选）

```json
{
  "brief": {
    "title": "夜半琴声",
    "logline": "保研公示前夜，你的申请表被撕碎，深夜的天台却传来本该封存的琴声。",
    "genre": "校园心理",
    "tone": "克制、悬疑、温柔",
    "setting": "南方某大学老校区，梅雨季",
    "protagonist": "你，大三，保研边缘，习惯把求救说成没事",
    "dramaticQuestion": "申请表是谁撕的？",
    "themeQuestion": "当努力和求救一样难说出口，你会选哪一种？",
    "contentNote": "涉及学业压力与心理困境"
  },
  "act": {
    "id": "act1",
    "index": 1,
    "title": "夜半琴声",
    "goal": "找到琴声来源，发现纸片",
    "scene": {
      "theme": "theatre",
      "palette": "cold",
      "location": "rooftop",
      "time": "rain",
      "props": ["piano", "railing", "rain", "moon"],
      "mood": "eerie",
      "focus": "盖着防尘布的旧钢琴"
    },
    "beats": [
      { "id": "b1", "speaker": null, "kind": "narration", "text": "公示前夜，你在打印店门口站了很久。申请表不见了，桌上只剩一圈被水泡开的纸屑。" },
      { "id": "b2", "speaker": null, "kind": "narration", "text": "凌晨一点，天台传来琴声。那间琴房三年前就封了。" },
      { "id": "b3", "speaker": "zhouye", "kind": "dialogue", "text": "睡不着？" }
    ],
    "choices": [
      {
        "id": "c1a",
        "text": "你动过我的申请表？",
        "effects": [{ "key": "trust", "delta": -12 }, { "key": "truth", "delta": 12 }]
      },
      {
        "id": "c1b",
        "text": "坐下来，听完这首曲子",
        "effects": [{ "key": "trust", "delta": 12 }, { "key": "truth", "delta": 8 }]
      }
    ]
  }
}
```

## 11. 校验规则

以下规则在服务端 `validateStage` 与客户端 `engine/validate.ts` 双重执行：

| # | 规则 | 失败处理 |
|---|---|---|
| V1 | cast 恰好 3 人，id、name、color 唯一 | 修复重试 |
| V2 | beat.speaker ∈ cast.id ∪ {null}；inner 的 speaker 必须为 null | 修复重试 |
| V3 | 每幕 beats 5–8 条，每条 ≤120 字 | 修复重试 |
| V4 | 每幕 choices 2–3 个，text ≤24 字 | 修复重试 |
| V5 | 每个 choice 1–2 个 effect，delta ∈ [-20,20] 且非 0 | 修复重试 |
| V6 | 门控只允许出现在第 2、3 幕；第 2 幕阈值 `trust>=62`，第 3 幕 `truth>=68` | 修复重试 |
| V7 | 每幕至少 1 个无条件选项（防死锁） | 修复重试 |
| V8 | endings 最后一个 rule 为空（兜底） | 修复重试 |
| V9 | 结局骨架 ≥2 个，archetype 不重复 | 修复重试 |
| V10 | 每条文本不含 Markdown 标记（`#`、`*`、`-` 开头） | 清理后放行 |
| V11 | 渲染枚举全部合法（SceneSpec 已由 zod 保证） | 修复重试 |

**路径模拟**（非阻断，仅告警）：三幕各 ≤3 个选项，最多 27 条路径。全部模拟后统计可达结局；若少于 2 个，导演视图标记「结局分布异常」，但不阻止游玩。

## 12. 持久化

| Key | 内容 | 写入时机 |
|---|---|---|
| `interlude.settings.v1` | 主题、模型模式、自填 Key | 设置变更 |
| `interlude.session.v1` | `{ story, runtime, savedAt }` | 状态变化 debounce 500ms |
| `interlude.history.v1` | 最近 5 部 `{title, archetype, at}`（P2） | 结局达成 |

读取时校验 `version`；不兼容则丢弃并提示「上一场无法恢复」。存储失败不阻断流程。
