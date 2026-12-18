# 13 · 种子剧本《夜半琴声》

用途：

1. **兜底**：模型失败或断网时，整场切到这部戏，流程不断。
2. **D1 fixture**：在没有任何 AI 的情况下，先验证播放、选择、状态、结局、海报。
3. **引擎基准**：04 §9 的四条路径用它做单测。
4. **写作样例**：需要 few-shot 时，可取片段，不要整篇塞进 prompt（省 token）。

## 1. 种子文件结构

种子比 `Story` 多一组预写结局，因为不同路径要落到不同结局：

```ts
export const SeedFile = z.object({
  version: z.literal(1),
  story: Story.omit({ ending: true }),
  endings: z.array(Ending).min(2).max(4),
})

// 运行时
const seed = SeedFile.parse(json)
let story: Story = { ...seed.story }
// 结局判定后：
story.ending = seed.endings.find(e => e.archetype === archetype)
```

文件路径：`src/data/seeds/night-piano.json`。构建时静态打包，断网可用。

## 2. 完整种子

```json
{
  "version": 1,
  "story": {
    "id": "seed-night-piano",
    "createdAt": 1797000000000,
    "premise": "保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。",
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
    "cast": [
      {
        "id": "zhouye",
        "name": "周野",
        "role": "镜像",
        "identity": "室友，钢琴十级，从不参加演出",
        "desire": "守住一个不为人知的承诺",
        "secret": "每晚去天台，是因为你说过听见琴声才睡得着",
        "voice": "话少，句子短，常用反问；越认真越轻",
        "silhouette": "tall",
        "color": "#6f7d63"
      },
      {
        "id": "chenwang",
        "name": "陈望",
        "role": "对手",
        "identity": "辅导员助理，保研材料经办人",
        "desire": "让每一份流程都无懈可击",
        "secret": "早就看出表是你自己撕的，却替你压下了监控申请",
        "voice": "礼貌、精确，每句话像在念表格；从不提高音量",
        "silhouette": "sharp",
        "color": "#8a6a52"
      },
      {
        "id": "qinyi",
        "name": "秦姨",
        "role": "见证者",
        "identity": "宿管，夜班二十年",
        "desire": "让这栋楼的孩子都平安毕业",
        "secret": "给周野留了天台钥匙，也知道你半夜不睡",
        "voice": "絮叨，爱用吃的打比方；说到要紧事反而放轻",
        "silhouette": "soft",
        "color": "#9b8574"
      }
    ],
    "outline": {
      "title": "夜半琴声",
      "logline": "保研公示前夜，你的申请表被撕碎，深夜的天台却传来本该封存的琴声。",
      "acts": [
        {
          "index": 1,
          "title": "夜半琴声",
          "goal": "找到琴声来源，发现纸片",
          "turn": "弹琴的是周野，他脚边有申请表的一角",
          "scene": {
            "theme": "theatre",
            "palette": "cold",
            "location": "rooftop",
            "time": "rain",
            "props": ["piano", "railing", "rain", "moon"],
            "mood": "eerie",
            "focus": "盖着防尘布的旧钢琴"
          }
        },
        {
          "index": 2,
          "title": "白天的表格",
          "goal": "在截止前补齐材料",
          "turn": "陈望暗示可以当作没发生，但你要在谎言上签字",
          "scene": {
            "theme": "theatre",
            "palette": "warm",
            "location": "corridor",
            "time": "day",
            "props": ["poster", "clock", "letter", "window"],
            "mood": "tense",
            "focus": "摊开的新申请表"
          }
        },
        {
          "index": 3,
          "title": "公示前夜",
          "goal": "决定说不说",
          "turn": "周野说出琴声的原因，撕表的人是你自己",
          "scene": {
            "theme": "theatre",
            "palette": "cold",
            "location": "rooftop",
            "time": "night",
            "props": ["piano", "railing", "moon"],
            "mood": "calm",
            "focus": "悬在琴键上的手"
          }
        }
      ],
      "endings": [
        {
          "id": "e_break",
          "title": "雨停之前",
          "archetype": "崩解",
          "rule": [
            { "key": "pressure", "gte": 75 }
          ],
          "oneLine": "你在雨里撑不住了，秦姨找到了你。"
        },
        {
          "id": "e_confess",
          "title": "把话说出口",
          "archetype": "坦白",
          "rule": [
            { "key": "trust", "gte": 65 },
            { "key": "truth", "gte": 60 }
          ],
          "oneLine": "你说出表是自己撕的，周野陪你去了心理中心。"
        },
        {
          "id": "e_letter",
          "title": "未寄出的信",
          "archetype": "未寄出的信",
          "rule": [
            { "key": "truth", "gte": 65 }
          ],
          "oneLine": "你看清了全部，却还没有力气把它交给任何人。"
        },
        {
          "id": "e_ember",
          "title": "余温",
          "archetype": "余温",
          "rule": [],
          "oneLine": "名单公布，生活继续，琴声还在。"
        }
      ]
    },
    "acts": [
      {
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
          { "id": "a1b1", "speaker": null, "kind": "narration", "text": "公示前夜，你在打印店门口站了很久。申请表不见了，桌上只剩一圈被水泡开的纸屑。" },
          { "id": "a1b2", "speaker": null, "kind": "narration", "text": "凌晨一点，雨还没停。你翻来覆去睡不着，直到天台传来琴声——那间琴房三年前就封了。" },
          { "id": "a1b3", "speaker": null, "kind": "narration", "text": "你披上外套上楼。推开门，雨声里，周野坐在一架盖着防尘布的旧钢琴前。" },
          { "id": "a1b4", "speaker": "zhouye", "kind": "dialogue", "text": "睡不着？" },
          { "id": "a1b5", "speaker": null, "kind": "inner", "text": "他没开灯。琴盖落了灰，只有一排琴键是干净的——像有人每晚都来擦。" },
          { "id": "a1b6", "speaker": "zhouye", "kind": "dialogue", "text": "别站着。坐过来，这首快弹完了。" },
          { "id": "a1b7", "speaker": null, "kind": "inner", "text": "你走近才发现，他脚边有一角纸片，边缘的锯齿和你桌上那堆一模一样。" },
          { "id": "a1b8", "speaker": null, "kind": "narration", "text": "琴声停了。他把手从琴键上收回去，像收起一件不该被看见的东西。" }
        ],
        "choices": [
          {
            "id": "c1a",
            "text": "你动过我的申请表？",
            "effects": [
              { "key": "trust", "delta": -12 },
              { "key": "pressure", "delta": 12 }
            ]
          },
          {
            "id": "c1b",
            "text": "坐下来，听完这首曲子",
            "effects": [
              { "key": "trust", "delta": 12 },
              { "key": "truth", "delta": 8 }
            ]
          },
          {
            "id": "c1c",
            "text": "拍下琴房和纸片，转身下楼",
            "effects": [
              { "key": "trust", "delta": -8 },
              { "key": "truth", "delta": 18 }
            ]
          }
        ]
      },
      {
        "id": "act2",
        "index": 2,
        "title": "白天的表格",
        "goal": "在截止前补齐材料",
        "scene": {
          "theme": "theatre",
          "palette": "warm",
          "location": "corridor",
          "time": "day",
          "props": ["poster", "clock", "letter", "window"],
          "mood": "tense",
          "focus": "摊开的新申请表"
        },
        "beats": [
          { "id": "a2b1", "speaker": null, "kind": "narration", "text": "上午十点，行政楼走廊。公示栏旁的倒计时牌翻到最后一页，陈望把一沓材料推到你面前，最上面是一份新的申请表。" },
          { "id": "a2b2", "speaker": "chenwang", "kind": "dialogue", "text": "原件找不到了？没关系，流程里总有补救的办法。" },
          { "id": "a2b3", "speaker": null, "kind": "inner", "text": "他的钢笔停在「申请人确认」一栏，墨水洇开一个小点。他记得你几点交表，却没问表是怎么丢的。" },
          { "id": "a2b4", "speaker": "chenwang", "kind": "dialogue", "text": "监控我帮你问过了。那层楼的摄像头，上周就坏了。流程上，这叫不可抗力。" },
          { "id": "a2b5", "speaker": null, "kind": "narration", "text": "走廊尽头，周野抱着一摞琴谱站着。像是路过，又像是特意等在这里。他没有看你。" },
          { "id": "a2b6", "speaker": "zhouye", "kind": "dialogue", "text": "表可以再打一份。人不行。" },
          { "id": "a2b7", "speaker": null, "kind": "inner", "text": "陈望的笔悬在半空。你忽然分不清，他是在替你留后路，还是在等你欠他一个人情。" },
          { "id": "a2b8", "speaker": "chenwang", "kind": "dialogue", "text": "签吧。签完，这件事就没有发生过。" }
        ],
        "choices": [
          {
            "id": "c2a",
            "text": "签字，把这件事翻过去",
            "effects": [
              { "key": "pressure", "delta": -18 },
              { "key": "truth", "delta": -12 }
            ]
          },
          {
            "id": "c2b",
            "text": "放下笔，先弄清楚是谁撕的",
            "effects": [
              { "key": "pressure", "delta": 18 },
              { "key": "truth", "delta": 12 }
            ]
          },
          {
            "id": "c2c",
            "text": "周野，你来说",
            "effects": [
              { "key": "trust", "delta": 12 },
              { "key": "truth", "delta": 12 }
            ],
            "requires": [
              { "key": "trust", "gte": 62 }
            ]
          }
        ]
      },
      {
        "id": "act3",
        "index": 3,
        "title": "公示前夜",
        "goal": "决定说不说",
        "scene": {
          "theme": "theatre",
          "palette": "cold",
          "location": "rooftop",
          "time": "night",
          "props": ["piano", "railing", "moon"],
          "mood": "calm",
          "focus": "悬在琴键上的手"
        },
        "beats": [
          { "id": "a3b1", "speaker": null, "kind": "narration", "text": "公示前夜，雨停了。楼下公示栏的灯提前亮起，白得刺眼。你又一次听见琴声。" },
          { "id": "a3b2", "speaker": "zhouye", "kind": "dialogue", "text": "你第一次说听见琴声才睡得着，是三个月前。" },
          { "id": "a3b3", "speaker": "zhouye", "kind": "dialogue", "text": "那天你坐在楼梯上，抱着电脑哭。我什么都没说，只是把琴搬了上来。" },
          { "id": "a3b4", "speaker": null, "kind": "narration", "text": "封了三年的琴房，钥匙是秦姨给的。她说，规矩是死的，睡不着的人是真的。" },
          { "id": "a3b5", "speaker": "zhouye", "kind": "dialogue", "text": "表是三天前撕的吧。你桌上那堆碎纸，我替你收进信封了。" },
          { "id": "a3b6", "speaker": null, "kind": "inner", "text": "你想起那张被撕碎的表。撕它的人，一直是你自己。" },
          { "id": "a3b7", "speaker": "zhouye", "kind": "dialogue", "text": "今晚这首，弹完就不弹了。你说一声，我就停。" },
          { "id": "a3b8", "speaker": null, "kind": "narration", "text": "他的手悬在琴键上。楼下，公示栏的灯亮着。" }
        ],
        "choices": [
          {
            "id": "c3a",
            "text": "别停。等我一下",
            "effects": [
              { "key": "trust", "delta": 12 },
              { "key": "pressure", "delta": -8 }
            ]
          },
          {
            "id": "c3b",
            "text": "弹完就下去吧，明天再说",
            "effects": [
              { "key": "pressure", "delta": 8 },
              { "key": "truth", "delta": -8 }
            ]
          },
          {
            "id": "c3c",
            "text": "陪我去一趟心理中心，现在",
            "effects": [
              { "key": "truth", "delta": 18 },
              { "key": "pressure", "delta": -18 }
            ],
            "requires": [
              { "key": "truth", "gte": 68 }
            ]
          }
        ]
      }
    ],
    "fallback": true
  },
  "endings": [
    {
      "id": "e_break",
      "title": "雨停之前",
      "archetype": "崩解",
      "scene": {
        "theme": "theatre",
        "palette": "cold",
        "location": "rooftop",
        "time": "dawn",
        "props": ["railing", "rain", "umbrella"],
        "mood": "tense",
        "focus": "楼梯口的伞"
      },
      "beats": [
        { "id": "e1b1", "speaker": null, "kind": "narration", "text": "你说不下去。雨声把每个字都吞掉了。" },
        { "id": "e1b2", "speaker": null, "kind": "narration", "text": "秦姨是踩着拖鞋上来的，手里还攥着一串钥匙。伞歪在你头顶，她自己半边肩膀全湿了。" },
        { "id": "e1b3", "speaker": "qinyi", "kind": "dialogue", "text": "先下去。姜汤我煮多了，不喝也浪费。" },
        { "id": "e1b4", "speaker": null, "kind": "narration", "text": "楼梯间的声控灯一层一层亮起来。她没问表的事，只问你今天吃没吃饭。" },
        { "id": "e1b5", "speaker": "qinyi", "kind": "dialogue", "text": "撑不住不丢人。明早我陪你去心理中心，咱排第一个号。" }
      ],
      "quote": "雨停之前，先有人把伞举到了你头顶。"
    },
    {
      "id": "e_confess",
      "title": "把话说出口",
      "archetype": "坦白",
      "scene": {
        "theme": "theatre",
        "palette": "warm",
        "location": "rooftop",
        "time": "dawn",
        "props": ["piano", "railing", "moon"],
        "mood": "hopeful",
        "focus": "合上的琴盖"
      },
      "beats": [
        { "id": "e2b1", "speaker": null, "kind": "narration", "text": "你说，表是我自己撕的。说完，耳朵里只剩雨后的滴水声。" },
        { "id": "e2b2", "speaker": "zhouye", "kind": "dialogue", "text": "我知道。我等你先说。" },
        { "id": "e2b3", "speaker": null, "kind": "narration", "text": "他把琴盖合上，陪你走下楼。走到楼梯口，他忽然停了一下。" },
        { "id": "e2b4", "speaker": "zhouye", "kind": "dialogue", "text": "延期申请我替你问过陈望了。他说，流程里确实有补救的办法。" },
        { "id": "e2b5", "speaker": null, "kind": "narration", "text": "行政楼刚开门，陈望在门口等。一页纸的延期申请，你写了三行，第一次没有写「我没事」。" }
      ],
      "quote": "琴声没有停，是你先停了下来。"
    },
    {
      "id": "e_letter",
      "title": "未寄出的信",
      "archetype": "未寄出的信",
      "scene": {
        "theme": "theatre",
        "palette": "warm",
        "location": "library",
        "time": "day",
        "props": ["letter", "lamp", "window"],
        "mood": "calm",
        "focus": "写到一半的信"
      },
      "beats": [
        { "id": "e3b1", "speaker": null, "kind": "narration", "text": "你在图书馆写到天黑，把全部经过写了下来。写到「表是我撕的」时，笔尖停住了。" },
        { "id": "e3b2", "speaker": null, "kind": "narration", "text": "信没有交出去，夹在琴谱里。周野翻到那一页，什么也没问，只把它重新夹平整。" },
        { "id": "e3b3", "speaker": null, "kind": "narration", "text": "第二周，你开始每周三下午去心理中心。第一次，你在门口坐了四十分钟，什么也没说。" },
        { "id": "e3b4", "speaker": null, "kind": "narration", "text": "第三次，你终于开口：那天晚上的琴声，其实很好听。" },
        { "id": "e3b5", "speaker": null, "kind": "narration", "text": "信还在琴谱里。但你开始相信，总有一天，你会亲手把它递出去。" }
      ],
      "quote": "有些话写下来，就不算没说。"
    },
    {
      "id": "e_ember",
      "title": "余温",
      "archetype": "余温",
      "scene": {
        "theme": "theatre",
        "palette": "noir",
        "location": "rooftop",
        "time": "night",
        "props": ["piano", "railing", "moon"],
        "mood": "calm",
        "focus": "空着的琴凳"
      },
      "beats": [
        { "id": "e4b1", "speaker": null, "kind": "narration", "text": "名单在上午十点公布。没有你的名字。" },
        { "id": "e4b2", "speaker": null, "kind": "narration", "text": "你从行政楼出来，天很亮，亮得有点不真实。手机里两条未读：周野问「下来吃饭吗」，陈望说「材料我先帮你留着」。" },
        { "id": "e4b3", "speaker": null, "kind": "narration", "text": "晚上，天台又有琴声。你在楼梯口站了一会儿，没有上去。" },
        { "id": "e4b4", "speaker": "qinyi", "kind": "dialogue", "text": "汤趁热喝。喝完再上楼，琴又不会跑。" },
        { "id": "e4b5", "speaker": null, "kind": "narration", "text": "你接过碗，笑了一下。第一次觉得，明天好像也可以再来一次。" }
      ],
      "quote": "名单上没有你的名字，天台上还有琴声。"
    }
  ]
}
```

## 3. 路径验算

| 路径 | 选择 | 终值（信任/压力/真相） | 结局 |
|---|---|---|---|
| A | 听完 → 周野你来说 → 陪我去心理中心 | 74 / 32 / 88 | 坦白 |
| B | 质问 → 签字 → 明天再说 | 38 / 52 / 30 | 余温 |
| C | 质问 → 放下笔 → 明天再说 | 38 / 88 / 54 | 崩解 |
| D | 拍照 → 放下笔 → 别停 | 54 / 60 / 80 | 未寄出的信 |

计算过程（A）：

```
初始 50/50/50
c1b  trust+12, truth+8        → 62/50/58
c2c  trust+12, truth+12       → 74/50/70   （门控 trust>=62 满足）
c3c  truth+18, pressure-18    → 74/32/88   （门控 truth>=68 满足）
→ 坦白
```

## 4. 种子加载与使用

```ts
// src/lib/seed.ts
import nightPiano from '@/data/seeds/night-piano.json'
import { SeedFile, Story, StateMap } from '@shared/schema'
import { INITIAL_STATE } from '@shared/constants'

export function loadSeed(genre?: string) {
  const seed = SeedFile.parse(nightPiano)   // 其他种子按 genre 匹配
  const story: Story = { ...seed.story, ending: undefined }
  return {
    story,
    endings: seed.endings,
    state: { ...INITIAL_STATE } as StateMap,
  }
}
```

- 进入种子时 `story.fallback = true`，导演视图显示「预置剧目」标记。
- 舞台不显示错误，只在幕间轻提示一次「信号不稳，已切换到预置剧目」。
- 种子同样走真实的状态结算与结局判定，不写死路径。
- D8 落地实现：`loadSeed(seedId: SeedId = DEFAULT_SEED_ID)` 按 id 载入静态种子（不再按 genre 猜）；`SEED_LIBRARY` 暴露目录 `{ id, title, genre, premise, logline }`；`matchSeedByGenre(genre?)` 与 `matchSeedByPremise(premise?)` 供降级时挑选种子，无匹配回落《夜半琴声》；D10 起 `SEED_IDS = ['seed-night-piano', 'seed-bus', 'seed-desk', 'seed-zero', 'seed-overtime']`。

## 5. 其余四部种子（D8 / D10）

五部种子共用同一数值骨架（第一幕 `c1a trust-12 pressure+12` / `c1b trust+12 truth+8` / `c1c trust-8 truth+18`；第二幕 `c2a pressure-18 truth-12` / `c2b pressure+18 truth+12` / `c2c requires trust>=62 trust+12 truth+12`；第三幕 `c3a trust+12 pressure-8` / `c3b pressure+8 truth-8` / `c3c requires truth>=68 truth+18 pressure-18`），穷举 17 条合法路径，四结局可达 3 / 4 / 3 / 7，均通过 Zod `SeedFile`、`validateStory`、`validateEnding` 与 `simulatePaths`（`unreachable = []`）。不新增 schema 字段。

### 5.1 D8：校车与职场

| 文件 | id / 片名 / 类型 | 一句前提 | 人物（角色） | 三幕（地点 · 时间） | 四结局（原型） |
|---|---|---|---|---|---|
| `bus.json` | `seed-bus` ·《最后一班校车》· 校园悬疑 | 末班校车在雨里抛锚，车上多了一个不该出现的人。 | 苏禾（见证者 · soft `#7d8fa6`）、林遥（镜像 · tall `#6f8f7a`）、老许（引路人 · sturdy `#9b8574`） | 末班车（busstop · rain）→ 雨里的名单（gate · night）→ 终点站（busstop · dawn） | 车门之外（崩解）· 到站之前（坦白）· 半张车票（未寄出的信）· 照常回家（余温） |
| `desk.json` | `seed-desk` ·《第七个工位》· 职场 | 入职第一天，我发现工位上坐着另一个「我」。 | 沈默（镜像 · tall `#6f7d8c`）、唐洁（对手 · sharp `#8a6a52`）、姜博（引路人 · sturdy `#9b8574`） | 第七个工位（gate · day）→ 周报（corridor · day）→ 转正表（stairwell · night） | 凌晨三点（崩解）· 两个名字（坦白）· 草稿箱（未寄出的信）· 照常打卡（余温） |

- 每幕 8 条节拍、5 条结局节拍；结局奖励场景另用 busstop（rain / dawn / day）与 library（night，半张车票）/ corridor（night · day，草稿箱 / 照常打卡）/ gate（night · dawn，凌晨三点 / 两个名字）。
- `brief.genre`：夜半琴声「校园心理」、最后一班校车「校园悬疑」、第七个工位「职场」——`matchSeedByGenre` 精确匹配；断网开演与没有读本时按前提关键词：`/校车|末班车|末班|公交|巴士|司机|乘客/` → 校车，`/入职|工位|职场|公司|同事|上班|加班|面试|实习|转正|老板|工牌/` → 工位，其余《夜半琴声》。
- 种子内容只用静态 JSON，严格校验 Zod（SeedFile）；选 `?demo=1&seed=bus|desk` 可直接在浏览器开演。

### 5.2 D10：男性向新种子《零点协议》与《加时赛》（无 `contentNote`）

| 文件 | id / 片名 / 类型 | 一句前提 | 人物（角色 · 剪影 · 色值） | 三幕（地点 · 时间 · 调色板） | 四结局（原型） |
|---|---|---|---|---|---|
| `zero.json` | `seed-zero` ·《零点协议》· 科幻 | 零点前七分钟，主控室收到一条最高权限指令——签发人，是我三年前亲手除名的搭档。 | 陆沉（镜像 · tall `#6f8f7a`）、程砚（对手 · sharp `#8a6a52`）、韩震（引路人 · sturdy `#9b8574`） | 零点前（corridor · night · neon）→ 离线签名（library · night · noir）→ 零点（rooftop · night · cold） | 静默重启（崩解）· 零点之后（坦白）· 离线日志（未寄出的信）· 照常值守（余温） |
| `overtime.json` | `seed-overtime` ·《加时赛》· 成长 | 总决赛决胜局开始前，官方通知我们：队里有人收了钱，要输掉这一局。 | 江野（镜像 · tall `#6f8f7a`）、裴锐（对手 · sharp `#8a6a52`）、秦川（引路人 · sturdy `#9b8574`） | 决胜局前（studio · night · neon）→ 录音（stairwell · night · cold）→ 登台（gate · night · warm） | 退赛声明（崩解）· 一起上场（坦白）· 未交的声明（未寄出的信）· 明年再来（余温） |

- 每幕 8 条节拍、5 条结局节拍；两部的 `brief` 均**不带 `contentNote`**（男性向剧本，不需要内容备注），结局页因此不展示资源提示。`story.id` 分别为 `seed-zero` / `seed-overtime`，`createdAt = 1797379200000`，`fallback: true`。
- 选择文案（事件 → 数值与《夜半琴声》骨架一致）：
  - 《零点协议》：第一幕 `立刻拉响警报，封锁主控室`（c1a）/ `先调出日志，逐行比对签名`（c1b）/ `关掉广播，单独回拨那个号码`（c1c）；第二幕 `听程砚的，把日志封存`（c2a）/ `把离线终端接到主屏上`（c2b）/ `陆沉，你那边还能连进来吗`（c2c，`requires trust ≥ 62`）；第三幕 `把根密钥交给陆沉`（c3a）/ `把终止口令交给程砚`（c3b）/ `把主控日志投上全楼大屏，按下终止`（c3c，`requires truth ≥ 68`）。
  - 《加时赛》：第一幕 `把截图摔在江野面前`（c1a）/ `先按住大家，问清截图的来源`（c1b）/ `把江野的手机要过来看`（c1c）；第二幕 `听裴锐的，先把投诉压下去`（c2a）/ `把转账记录发到战队群里`（c2b）/ `江野，你还信不信我？`（c2c，`requires trust ≥ 62`）；第三幕 `把首发名单改成五个人，一起上`（c3a）/ `换下江野，按裴锐说的打`（c3b）/ `当着全场，把转账记录投上大屏`（c3c，`requires truth ≥ 68`）。
- 结局奖励场景（与 `endings[].scene` 逐项核对）：零点协议用 corridor（neon · night，静默重启）/ corridor（warm · dawn，零点之后）/ library（noir · night，离线日志）/ rooftop（cold · dawn，照常值守）；加时赛用 gate（cold · night，退赛声明）/ gate（warm · dawn，一起上场）/ corridor（cold · night，未交的声明）/ corridor（warm · night，明年再来）。
- 匹配：`brief.genre`「科幻」→ `seed-zero`、「成长」→ `seed-overtime`（其余值如「温情」仍回落《夜半琴声》）；前提关键词按固定顺序 `yueyang → mulan → shizuo → bus → desk → zero → overtime` 依次匹配（D19 课堂实例优先）（`/零点|倒计时|主控室|主控|量子|离线签名|密钥|最高权限/` → 零点协议，`/决胜局|加时赛|战队|电竞|选手|队长|决赛/` → 加时赛），命中即返回，未命中回落《夜半琴声》。只保留指向题材的词（「协议」「指令」「冠军」这类通用词不参与匹配，避免日常前提被误判成科幻或电竞）。
- 启动参数：`?demo=1&seed=zero` / `?demo=1&seed=overtime`（或完整 id `seed-zero` / `seed-overtime`）；首页「设置 → 演示模式」列出五部种子。
- 用字：新增人名 / 道具 / 场景用字已用 fontTools 核对三份 woff2 子集（思源宋体 600 / 700、霞鹜文楷 400）全覆盖（曾缺「铎」「砺」→ 定名「韩震」「裴锐」后通过）。
- 校验：`tests/seed-paths.test.ts` 对五部种子逐一断言 `validateStory`、`validateEnding`、`simulatePaths`（`unreachable = []`）与四结局全部可达，并断言 `SEED_IDS` / 标题 / genre / 新两部无 `contentNote` / 三幕人物 / 四结局标题 / genre 与前提匹配（含通用词不误判的反例）；每部种子都断言恰好 17 条合法路径、结局分布 3（崩解）/ 4（坦白）/ 3（未寄出的信）/ 7（余温），五部一致。


### 5.3 D19：三部课堂实例剧本（《岳阳楼记》《木兰诗》《论语·侍坐》）

| 文件 | id / 片名 / 类型 | 一句前提 | 人物（角色 · 剪影） | 三幕（地点 · 时间 · 调色板） | 四结局（原型） |
|---|---|---|---|---|---|
| `yueyang.json` | `seed-yueyang` ·《岳阳楼记》· 成长 | 《岳阳楼记》先天下之忧而忧，后天下之乐而乐——把洞庭湖之夜排成一出三幕幕布剧。 | 岳州知州（引路人 · sturdy）、老舟子（见证者 · soft）、寒士（镜像 · tall） | 洞庭夜雨（pavilion · rain · cold）→ 阴风浊浪（lake · rain · cold）→ 春和景明（pavilion · dawn · warm） | 雨夜下楼（崩解）· 先忧后乐（坦白）· 未寄的记文（未寄出的信）· 洞庭依旧（余温） |
| `mulan.json` | `seed-mulan` ·《木兰诗》· 成长 | 《木兰诗》可汗大点兵，木兰替父从军——把这首北朝民歌排成一出三幕幕布剧。 | 可汗（引路人 · sturdy）、老父（见证者 · soft）、同袍（镜像 · tall） | 停机叹息（hall · night · warm）→ 关山度若飞（frontier · night · cold）→ 明堂辞官（hall · day · warm） | 关山孤骑（崩解）· 还我女儿装（坦白）· 未寄家书（未寄出的信）· 故乡月明（余温） |
| `shizuo.json` | `seed-shizuo` ·《论语·侍坐》· 成长 | 《论语·侍坐》孔子问志，四个弟子各言其志——把这段对话排成一出三幕幕布剧。 | 孔子（引路人 · soft）、子路（对手 · sturdy）、冉有（见证者 · tall） | 各言其志（hall · dusk · warm）→ 鼓瑟希（hall · night · pastel）→ 暮春之志（lake · dawn · warm） | 瑟声中断（崩解）· 吾与点也（坦白）· 未说出口的志（未寄出的信）· 杏坛春风（余温） |

- 三部共用同一数值骨架（每部每幕 8 条节拍、5 条结局节拍、17 条合法路径，四结局可达 3 / 4 / 3 / 7）；`brief.genre` 均为「成长」，`contentNote` 缺省。
- 选择与课程思政落点：《岳阳楼记》在「叹个人得失 / 问湖上风浪 / 读旧记文」「避雨 / 写愁 / 问知州」「交万言书 / 只叹自己 / 题下先忧后乐」间抉择；《木兰诗》在「劝父称病 / 替父从军 / 翻看军帖」「让功 / 冒进 / 向同袍坦白」「受封 / 求金 / 愿驰千里足」间抉择；《论语·侍坐》在「顺着夸口 / 等先生说笑 / 追问立人」「场面话 / 功名 / 请先生先说」「补教化 / 自嘲 / 说出暮春之志」间抉择。
- 场景：新增 `pavilion` / `lake` / `frontier` / `hall` 四个地点预设（D19），与原有 10 个地点合计 14 个；结局场景全部复用同一批地点。
- 入口：`?demo=1&seed=yueyang` / `mulan` / `shizuo`（或完整 id）；首页主展示「课堂剧场」直接开演三部课堂剧本；静态演示版点击课例后开演，`matchSeedByPremise` 按 `/岳阳楼|先天下之忧|后天下之乐|洞庭湖/`、`/木兰诗|替父从军|可汗大点兵|花木兰/`、`/论语|侍坐|孔子问志|各言其志|吾与点也/` 命中对应课堂剧本；`SEED_LIBRARY`（设置页 / 附带种子区 / genre 匹配）仍保留五部经典种子，课堂目录为 `CLASSROOM_LIBRARY`。
- 用字：新增文本已用 fontTools 核对三份 woff2 子集（思源宋体 600 / 700、霞鹜文楷 400）**零缺字**（对 19 个超出 GB2312 一级字库的用字做了同义改写，如「曾皙」→「曾点」、「颔首」→「点头」、「谪」→「贬」）。
- 校验：`tests/seed-paths.test.ts` 对 8 个 `SEED_IDS` 逐部断言 `validateStory`、`validateEnding`、`simulatePaths` 与四结局分布；`tests/static-demo.test.ts` 断言课堂前提在静态演示下命中对应课堂剧本。

## 6. 作为 few-shot 的用法

- 只在 `repair` 或 `act` 阶段连续失败时，附上本种子**第一幕**作为格式示例。
- 不要整篇塞入；单次上下文控制在 2500 tokens 内。
- 示例必须注明「这是格式示例，不要复用其中的人物与情节」。
