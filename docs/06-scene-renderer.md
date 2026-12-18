# 06 · 场景渲染器

渲染器把 `SceneSpec` 变成一张会动的「纸剧场」画面。它不调用任何生图 API，全部是 SVG + CSS，因此**确定、快、风格统一**。

## 1. 视觉概念：纸剧场

- 分层纸雕：天空、远景剪影、中景道具、人物剪影，一层压一层，带轻微投影。
- 有限调色：每个场景 4–6 色，来自 `palette`，不自由发挥。
- 纸纹与颗粒：全局一层 `grain.png`（混合模式 `multiply`，透明度 6%）。
- 舞台光：一束暖光从左上打下，聚光跟随说话人。
- 画幅：16:9，`viewBox="0 0 1600 900"`，外层信箱式黑边。

为什么不做写实/生图：生图延迟不可控、角色不一致、每次重抽都变；纸剧场用几何形状就能做出「设计感」，且 10 天可完成。

## 2. 图层结构

| z | 图层 | 内容 | 动效 |
|---|---|---|---|
| 0 | Frame | 主题外框（幕布 / 报头 / 像素边） | 无 |
| 1 | Sky | 渐变天空、月亮/云、时间色 | 缓慢色温变化 |
| 2 | Backdrop | 地点剪影（纸层） | 鼠标视差 ≤6px |
| 3 | Props | 道具 symbol，按槽位摆放 | 入场轻微上浮 |
| 4 | Light | 光锥、暗角、聚光 | 跟随说话人 600ms |
| 5 | Characters | 角色剪影、名牌 | 呼吸、入场、明暗 |
| 6 | FX | 尘土 / 雨 / 落叶 / 扫描线 | 循环 |
| 7 | Caption | 字幕与 UI（DOM，不在 SVG 内） | 打字机 |

## 3. SceneSpec → 画面

| 字段 | 作用 |
|---|---|
| `theme` | 切换外框、字体、纹理、配色规则 |
| `palette` | 选一组 5 色：`warm / cold / noir / pastel / neon` |
| `location` | 选背景预设（10 选 1） |
| `time` | 天空渐变、光源角度、整体明度 |
| `props` | 从道具库取 symbol，按槽位摆放（≤5） |
| `mood` | 对比度、暗角强度、粒子类型与密度 |
| `focus` | 构图锚点：把主道具放在左/中/右，人物避让 |

## 4. 地点预设（10）

每个预设是一组纸层路径 + 默认道具槽位，全部手写 SVG。

| location | 远景 | 中景 | 默认道具槽 |
|---|---|---|---|
| `classroom` | 窗格、走廊光 | 课桌、黑板、讲台 | desk / chair / clock |
| `rooftop` | 城市线、水塔、天线 | 栏杆、通风口 | railing / piano / moon |
| `corridor` | 门框透视、尽头窗 | 公告栏、顶灯、消防栓 | poster / clock / lamp |
| `stairwell` | 高窗、光斑 | 折梯、扶手 | stair / railing / window |
| `dorm` | 窗、晾衣绳 | 上下铺、书桌、衣柜 | desk / lamp / headphones |
| `courtyard` | 树冠、教学楼 | 长椅、路灯、雨棚 | bench→chair / plant / lamp |
| `studio` | 吸音板、谱架 | 立式钢琴、琴凳 | piano / lamp / books |
| `library` | 高书架、梯子 | 长桌、绿罩灯 | books / desk / lamp |
| `gate` | 校门、闸机、保安亭 | 路灯、公告牌 | gate→railing / poster / lamp |
| `busstop` | 雨棚、站牌、远处车灯 | 长椅、积水 | railing / umbrella / rain |

> 注：`bench`、`gate` 不是 props 枚举，预设内部用基础形状实现，不新增枚举。

## 5. 道具库（20）

统一 64×64 视框、2px 线宽、纸片填充，颜色由主题决定。

| prop | 形状要点 |
|---|---|
| `piano` | 立式琴轮廓 + 琴键条 + 谱架 |
| `desk` | 桌面 + 两条腿 + 抽屉线 |
| `chair` | 靠背 + 座面 + 四腿 |
| `window` | 田字格 + 光斑 |
| `lamp` | 灯罩 + 灯杆 + 光锥 |
| `letter` | 信封 + 折线 + 火漆点 |
| `phone` | 手机轮廓 + 亮屏 + 通知点 |
| `headphones` | 头梁 + 两侧耳罩 |
| `mirror` | 椭圆镜 + 裂纹 |
| `clock` | 圆 + 指针（时间可配） |
| `plant` | 花盆 + 三片叶 |
| `books` | 三本叠放 + 书脊线 |
| `cup` | 杯身 + 热气曲线 |
| `key` | 钥匙齿 + 钥匙圈 |
| `umbrella` | 伞面 + 弯柄 + 雨滴 |
| `poster` | 纸 + 图钉 + 标题线 |
| `railing` | 横杆 + 竖杆阵列 |
| `moon` | 圆 + 环形山 + 光晕 |
| `rain` | 斜线组（粒子层） |
| `stair` | 三级台阶 + 扶手 |

## 6. 角色渲染

- 5 套剪影取自 `silhouette`：`tall / small / sharp / soft / sturdy`，每套 140×300（脚底 y=300，中线 x=70，`translate(-70 -300)`），**按正面 / 背面各画一版**（D10 分正 / 背面，D11 重绘为修长比例、分层发束与服装结构）：
  - **正面（说话人）**：主剪影 `SILHOUETTE_PATHS`（头型、发型、颈、衣身、独立手臂 / 袖子、腿、鞋）+ 暗面 `SILHOUETTE_SHADOWS` + 受光高光 `SILHOUETTE_HIGHLIGHTS` + 线稿细节 `SILHOUETTE_DETAILS`（衣领、门襟、纽扣、口袋、裤线、鞋底等）+ **五官 `SILHOUETTE_FACES`**（眉、眼、鼻、嘴，单条 path；5 套表情各不相同）。
  - **背面（配角）**：主剪影 `SILHOUETTE_BACK_PATHS`（后脑短发 / 发髻 / 兜帽 + 同款衣身背面；5 套互不相同）+ 暗面 `SILHOUETTE_BACK_SHADOWS` + `SILHOUETTE_BACK_HIGHLIGHTS`（发顶、肩背）+ `SILHOUETTE_BACK_DETAILS`（发丝 / 发旋、后领、育克、背缝、后开衩、后袋、袖折、鞋底）；**不画五官**。
  - CharacterLayer 叠绘顺序：主剪影（纵向渐变）→ 暗面（墨色低透明）→ 高光 → 线稿 → 五官；脚下柔焦投影 + 说话人轮廓光；主角背影 `PLAYER_PATH` + `PLAYER_SHADOW` / `PLAYER_HIGHLIGHT` / `PLAYER_DETAILS`。
- D11 场景层升级：天空加地平线光晕（`skyglow-*`）与第三层薄云；`BackdropLayer` 加地面光池与大气雾（`haze-*`）；`LightLayer` 加环境光（`scene__ambient`）与双主光锥（screen 混合）；`scene.css` 加镜头光晕伪元素、星点闪烁、云动效、道具投影；14 个地点预设全部重绘（墙裙、砖缝、灯晕、玻璃反光、透视光斑），道具符号线条约 ×0.62 并加投影；5 套调色板低饱和重调，`SceneTheme` 新增 `glassDeep` / `haze` / `floorLight`。
  - 主角背影保持原样：`PLAYER_PATH` + `PLAYER_HIGHLIGHTS` + `PLAYER_DETAILS`（衣领、脊线、肩褶）。
- D20 服饰与表情：
  - **古装**（`silhouettes-ancient.ts`）：文史地点 `pavilion / lake / frontier / hall` 的角色换古装，由 `costumeForLocation()` 按地点推导（生成剧目的地点枚举不含这四个）。5 套体型各一套：tall 文士（束发小冠、交领广袖长袍）、sharp 官员（幞头、圆领袍、革带、卷轴）、soft 老者（幅巾、长须、交领长袍）、small 少年（总角、短褐、绑腿）、sturdy 武士（抹额高髻、披膊铠甲、护心镜、战裙、披风）。每套同样分正面 / 背面；腰带、披帛、护心镜等点睛部位走独立的 `accent` 层，用调色板的 `propAccent` 着色。结局卡与海报的 `CastRow` 按结局场景地点用同一套服饰。
  - **表情**（`faces.ts`）：五官由「锚点 + 情绪微调」生成，`MOOD_EXPRESSION` 把场景情绪映射到 `neutral / tense / warm / eerie / hopeful`，眉、眼、嘴各自位移或变形；眼睛单独一层 `scene__actor-eyes`，4.6s 一次眨眼（相位随角色错开，减少动效时关闭）。`SILHOUETTE_FACES` 保留为平静表情的合并常量。
  - **角色衬底**：`CharacterLayer` 在每位角色身后铺一层径向渐变的暗场（说话人 0.32、配角 0.6），把半透明的配角从繁复背景里托出来。
  - **室内压暗**：室内地点（`classroom / corridor / stairwell / dorm / studio / library / hall`）按时间整体压暗布景（day 0 / dawn 0.1 / dusk 0.2 / rain 0.24 / night 0.36），只留灯光、道具与人物；室外地点恒为 0。
  - **叙述站位**：先定主角背影，再让配角避开主角头顶上方的一列（`PLAYER_HEADROOM`），避免前后叠在一起。
- 朝向选择：`CharacterLayer` 按 `actor.speaker` 决定——说话人用正面三层 + `.scene__actor-face`（全场景恰好一条），其余角色用背面三层；角色 `<g>` 输出 `data-facing="front" | "back"` 供测试与样式使用。叙述 / 内心时没有说话人，三名角色全部画背面（无 face 节点），主角背影位于前景。结局卡 / 海报的 `CastRow` 同样使用正面 + 五官版。
- 颜色取角色 `color`，纸片填充 + 2px 深色描边 + 轻投影；线稿细节 `opacity .52`，五官 `opacity .78`。
- 站位：
  - 说话人：舞台左 1/3 或右 1/3（取决于 `focus` 的反侧），略大（`SPEAKER_MARKS`，scale 1，opacity 1）。
  - 其他角色：两侧边缘，缩小 8%，透明度 55%（`EDGE_MARKS`；叙述时 `NARRATION_CAST_MARKS`，透明度 50% 且显示主角）。
  - 叙述/内心：主角剪影出现在前景底部，背对观众，聚光收窄。
- 名牌：小纸签，写角色名，位于剪影下方；叙述时隐藏。
- 入场：从侧边 24px 滑入 + 淡入，stagger 120ms。
- 呼吸：`scaleY 1 → 1.012`，3.6s 循环，随机相位（确定性 hash）。
- 测试：`tests/render-layout.test.ts` 校验 5 套正面 / 背面轮廓互不相同、背面无 face 对应、背面细节与高光闭合；`tests/render-scene.test.tsx` 校验对白时恰 1 个 `data-facing="front"` + 1 条 `.scene__actor-face`、其余 2 个 `data-facing="back"`，叙述时 3 个全为 `back` 且无 face，逐套剪影切换说话人断言正 / 背面渲染且节点数 < 300。

## 7. 主题皮肤

| 项 | 纸剧场 theatre（默认） | 旧报纸 newspaper | 像素 pixel（P2） |
|---|---|---|---|
| 外框 | 红丝绒幕布 + 金线 | 报头 + 双线框 + 日期 | 8-bit 边框 |
| 字体 | 思源宋体标题 + 霞鹜文楷正文 | 宋体 + 等宽小字 | 像素字体 |
| 纹理 | 纸纹 + 暖光 | 网点 + 泛黄 + 折痕 | 扫描线 + 抖动 |
| 强调色 | 火漆红 + 金 | 印泥红 | 荧光黄 + 青 |
| 转场 | 幕布合拢 | 翻页 | 像素擦除 |

MVP 只做 `theatre` 完整；`newspaper` 在 D8 作为第二皮肤；`pixel` 不在 10 天内。

## 8. 构图确定性

- `variantSeed = hash(story.id + act.id)`，决定：云的位置、尘土种子、道具槽的轻微偏移、呼吸相位。
- 同一场景多次渲染完全一致，刷新不跳变。
- 不使用 `Math.random()`；所有随机来自 `mulberry32(seed)`。
- `focus` 与说话人冲突时，说话人优先，道具让位到另一侧。

## 9. 动效

| 动效 | 时长 / 曲线 | reduced-motion |
|---|---|---|
| 幕布合拢/拉开 | 900ms `cubic-bezier(.77,0,.18,1)` | 直接切换 |
| 聚光移动 | 600ms ease-out | 直接切换 |
| 角色入场 | 420ms spring(1, 80, 12) | 淡入 |
| 呼吸 | 3.6s ease-in-out infinite | 关闭 |
| 尘土 | 18 粒 / 12s 循环 | 关闭 |
| 雨 | 40 条线 / 0.8s 循环 | 关闭 |
| 纸层视差 | 鼠标移动 ±6px，rAF 节流 | 关闭 |
| 场景切换 | 350ms 淡入 + 轻微上移 | 淡入 |

## 10. 组件接口

```tsx
type SceneProps = {
  spec: SceneSpec
  cast: Cast
  speakerId: string | null
  playerPresent?: boolean      // 内心/叙述时显示主角剪影
  variantSeed: number
  paused?: boolean
}

<Scene {...props} />
```

内部：

```
Scene
├─ SceneFrame        // 主题外框
├─ SkyLayer
├─ BackdropLayer     // <LocationPreset location={...} />
├─ PropLayer         // props.map(<PropSymbol />)
├─ LightLayer
├─ CharacterLayer    // speaker 高亮
├─ FXLayer
└─ Vignette
```

所有 layer `React.memo`，只依赖自己的 props；`Scene` 用 `useMemo` 组装。

## 11. 性能

- 单场景 SVG 节点 < 300；粒子用 CSS `transform` + `opacity`，不逐帧改 SVG。
- 不使用 SVG filter（除全局 grain 的 CSS 混合），避免重绘。
- 角色路径预生成常量，不运行时计算。
- 舞台组件与打字机分离，打字不触发场景重渲染。

## 12. 海报渲染

- 独立 DOM：`PosterFrame`，固定 `1080 × 1440`，用 `transform: scale()` 适配预览。
- 内容：主题外框、片名、结局标题、`quote`、三个角色剪影、状态轨迹（三条折线 + 起止点）、页脚「幕间 Interlude · 一句话，一出戏」。
- 导出：`html-to-image.toPng(node, { pixelRatio: 2, cacheBust: true })`。
- 字体必须同源（`public/fonts`），否则导出会回退；导出前 `await document.fonts.ready`。
- 文件名：`幕间-${story.title}-${ending.title}.png`。

## 13. 扩展方式

新增地点：

1. 在 `LOCATIONS` 枚举加值。
2. 在 `render/presets/index.ts` 注册组件。
3. 画 3 层路径，定义道具槽位。
4. 更新本文档表格与 prompt 枚举说明。

新增道具：

1. 在 `PROPS` 枚举加值。
2. 在 `render/props/index.tsx` 注册 64×64 symbol。
3. 更新本文档。

枚举是 LLM 的约束，宁可少而稳，不要多而杂。

## 14. D4 实现备注

- 实际绘制顺序：Sky → Backdrop → Props → Light → Characters → FX → **Frame（最后绘制，压在场景边缘之上）**。若 Frame 先画，不透明的天空与背景矩形会盖住幕布；现在幕布与幕檐作为顶层遮罩扣在舞台边缘，台口遮挡关系与设计一致。
- 代码位置：`src/render/Scene.tsx`、`scene.css`、`palette.ts`、`layout.ts`、`silhouettes.ts`、`props/symbols.tsx`、`presets/*`、`layers/*`；确定性随机在 `src/lib/hash.ts`（FNV-1a 32 位 `hashString` + `mulberry32`，不使用 `Math.random`）。
- D4 落地范围：6 个地点预设 + `generic` 兜底（其余 4 个地点枚举在 D8 前走 generic）；13 个专属 64×64 道具符号（要求的 12 个除 `rain` 由 FX 层绘制外全部有符号，另加种子用到的 `poster`、`umbrella`），其余枚举（headphones / mirror / plant / cup / key / stair / rain）退回 `generic` 纸片。
- 墙面道具槽位：`wall-left / wall-right`（x=262 / 1338，底边 y=396，scale 3.1）、`wall-inner-left / wall-inner-right`（x=520 / 1080，底边 y≈388，scale 2.3）、`wall-center`（x=800，底边 y=380，scale 2.6，仅在前四槽都被占用时才用）。地点预设的固定布景需避开这五块净墙：classroom 的两扇高窗在 y 78–184、黑板收窄到 x 608–992；studio 的两扇窄窗放在 x 622–688 与 912–978、谱架居中；dorm 的窄窗放在 x 890–1004，上下铺与衣柜压在 y ≥ 400。
- 叙述 / 内心：主角背影 `PLAYER_BASELINE = 800`、`PLAYER_SCALE = 0.6`（`PLAYER_BOX` 200×260），聚光 `spread = 0.72`；对白聚光 `spread = 1` 且 `spotlight.x` 跟随说话人。
- `pnpm test` 中的 `tests/render-scene.test.tsx` 用 `react-dom/server` 的 `renderToStaticMarkup` 在 node 环境直接渲染 `Scene`，断言七层存在与顺序、道具符号引用、名牌显隐、种子三幕节点数 < 300 与无 `NaN / undefined`。

## 15. D6 实现备注（海报）

- 组件 `src/components/ending/PosterFrame.tsx`，导出逻辑 `src/lib/poster.ts`，常量 `POSTER`（`shared/constants.ts`）：`width: 1080, height: 1440, viewWidth: 540, viewHeight: 720, scale: 0.5, pixelRatio: 2`。
- 离屏宿主：`.poster-stage`（`position: fixed; width: 0; height: 0; overflow: hidden`）→ `.poster-host`（540×720）→ `.poster`（1080×1440，`transform: scale(0.5)`，原点左上）。导出时对 `.poster-host` 调 `toPng(host, { pixelRatio: 2, width: 540, height: 720, cacheBust: true })`，得到 1080×1440 PNG，与 §12 的固定输出尺寸一致。
- 导出顺序：`waitForPosterFonts()`（加载思源宋体 700 96px / 600 36px、霞鹜文楷 400 20px 并等 `document.fonts.ready`）→ `nextPaint()`（rAF 两帧，120ms `setTimeout` 兜底）→ `toPng` → `<a download>` 下载 `幕间-${片名}-${结局}.png`。
- 海报里的剪影、外框、折线都用字面量 SVG 呈现属性着色（`StateChart` 传 `variant="paper" hideLegend`），不依赖 CSS 计算样式，避免 html-to-image 克隆 SVG 子树时丢色。
- 样例：`docs/assets/d6-poster-sample.png`（种子《夜半琴声》结局「余温」导出，1080×1440，约 1.08 MB）。

## 13. D8 实现备注（14 个地点预设与皮肤）

- 预设全覆盖：`src/render/presets/` 下 14 个地点各有专门组件并在 `presets/index.tsx` 注册，`PRESET_LOCATIONS` 与 `LOCATIONS` 相等；`Generic.tsx` 仅作为未知 / 未来地点的兜底保留。
  - `Courtyard`（`data-preset="courtyard"`）：教学楼三层窗格、顶部两排树冠、中央小路、雨棚、路灯与长椅。
  - `Library`（`data-preset="library"`）：后墙拱窗、4 列高书架（x=104 / 610 / 900 / 1384，避开五块墙面道具槽）、梯子、长桌与两盏绿罩灯；每架书脊按 4 个色调合并成 4 条 `<path>`，同一测试场景（含主角背影）节点数从 424 降到 232（预算 < 300）。
  - `Gate`（`data-preset="gate"`）：门柱 + 门楣横梁、公告牌、左右滑动栅栏（中间留通道）、保安亭、路灯。
  - `Busstop`（`data-preset="busstop"`）：远景街景轮廓、右侧远处车灯与光束、左侧雨棚 / 立柱 / 背板（y 428–546，避开墙面槽）、长椅、站牌（杆 x=1124，圆牌 cy=238）、两处积水椭圆与路沿。
- 种子三幕用到的预设：夜半琴声 rooftop / corridor / rooftop；最后一班校车 busstop / gate / busstop（黎明）；第七个工位 gate / corridor / stairwell。结局奖励场景另用到 library（夜）。
- 外框皮肤：`Scene` 新增 `skin?: 'theatre' | 'newspaper'`（默认 `theatre`），根节点输出 `data-skin`，`SceneFrame` 按 `skin` 渲染 `TheatreFrame` 或 `NewspaperFrame`（`data-frame` 区分），两者都位于 `data-layer="frame"` 且保持最上层。`NewspaperFrame` 的报头、双线 / 三线、网点底纹、竖排 `INTERLUDE DAILY · 2026` 与裁切线全部是 SVG 字面量颜色 + `<pattern>`（id 带 `uid` 防止同页多 Scene 冲突），不读取 CSS 变量。
- 皮肤的可视叠加（网点、折痕、泛黄、sepia 滤镜）写在 `scene.css` 的 `.scene[data-skin='newspaper']` 规则里，不改变任何层的布局与 `data-layer` 顺序，也不影响 `html-to-image` 海报导出（海报的 `Scene` 用 `variant="paper"` 的 `StateChart`，场景保持原样）。
- 测试：`tests/render-scene.test.tsx` 覆盖「14 个地点各有专门预设且节点数 < 300」「缺省纸剧场外框、newspaper 皮肤切到报头外框（仍是最顶层、节点数 < 300）」；D8 时三份种子逐幕节点数 168–209（含报纸外框）；D10 起 `tests/render-scene.test.tsx` 对五部种子全部 15 幕逐幕回归（节点数 < 300、对白 1 正 2 背 1 五官、叙述 3 背 0 五官、无 NaN / undefined）。

## 16. D19 课堂文史场景预设（14 个地点）

- `shared/schema.ts` 的 `LOCATIONS` 由 10 个扩展为 14 个：新增 `pavilion`（岳阳楼：三层重檐、朱柱、匾额、檐角风灯）、`lake`（洞庭湖 / 江畔：远岸、月影水波、孤舟、芦苇）、`frontier`（边塞关山：远山、长城烽燧、战旗、沙丘）、`hall`（古厅堂 / 杏坛：木柱横梁、直棂窗、宫灯、案几竹简）。
- `src/render/presets/` 新增 `Pavilion.tsx` / `Lake.tsx` / `Frontier.tsx` / `Hall.tsx` 并在 `presets/index.tsx` 注册；`PRESET_LOCATIONS` 与 `LOCATIONS` 一一对应，全部复用现有天空 / 灯光 / 角色 / 特效 / 外框层，不新增道具符号。
- 测试：`tests/render-scene.test.tsx` 的「14 个地点各有专门预设，且画面非空」逐地点渲染并保持节点数 < 300；`render-layout.test.ts` 的布局穷举自动覆盖新地点。课堂实例《岳阳楼记》三幕依次使用 `pavilion` / `lake` / `pavilion`，《木兰诗》使用 `hall` / `frontier` / `hall`，《论语·侍坐》使用 `hall` / `hall` / `lake`。
