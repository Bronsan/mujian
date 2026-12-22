# 17 · 国赛提交清单与表单填写指引

> 适用：2026 第九届传智杯全国大学生数智创新与 AI 应用大赛 · **AI 创新应用挑战赛** · 国赛作品收集（个人）。
> 截止：**2026-12-27 15:00**（国赛作品提交）。以最后一次提交为准；提交后请确认文件与链接可正常访问。
> 提交说明：评委老师将优先依据提交的**演示视频及项目文档**评审；如后续发现作品存在抄袭、非原创等违规行为，组委会将调取核查选手网盘中的项目源码。

## 1. 提交表单三个字段怎么填

| 表单字段 | 要填什么 | 本项目对应物 | 状态 |
|---|---|---|---|
| **完整作品文件链接**（作品文档、作品源码等） | 把完整作品文件上传到百度网盘 / 夸克网盘 / 阿里云盘等，填**可访问的网盘链接**（建议长期有效并带提取码） | 运行 `deploy/package-submission.ps1` 生成 `deliverables/mujian-submission-YYYYMMDD.zip` 上传网盘 | 脚本已备；**上传网盘由你完成** |
| **作品介绍文档**（在线链接） | 生成在线链接后粘贴（`https://`） | ① 在线页（HTTP 当前可用）：<http://mujian.lokumi.cloud/intro.html>；② **HTTPS 备用链接（推荐在域名 HTTPS 未签发时使用）**：<https://github.com/Bronsan/mujian/blob/main/docs/20-submission-intro.md>（7 项内容 + 6 张内嵌图，GitHub 渲染）；也可将 [docs/20-submission-intro.md](20-submission-intro.md) 粘贴到腾讯文档 / 飞书文档生成在线链接 | 已准备；**提交前点开确认可访问** |
| **演示视频地址** | **不要填百度网盘链接**；把视频上传到 B 站 / 抖音等公开视频平台，填视频链接（`https://`） | 按 [docs/16-teleprompter.md](16-teleprompter.md) 的**国赛版 5–8 分钟**提词卡录制（含 ≥2 分钟 AI 协同过程复现），上传 B 站 / 抖音后填链接 | **录屏与上传由你完成** |
| 勾选原创确认 | 确认作品为本人（团队）原创，不含抄袭内容，同意赛事方用于评审与展示 | 见 §5 原创性说明 | 提交时勾选 |

## 2. 作品介绍文档必须包含的 7 项（已写入 `public/intro.html` / `docs/20-submission-intro.md`）

1. 描述项目详情及使用方式
2. 描述项目的亮点
3. AI 测试技术落地使用情况概述
4. 描述项目中涉及的关键技术
5. 项目相关的图片 / 照片（6 张截图：首页 / 排练 / 舞台 / 门控 / 结局 / 海报）
6. 项目之前是否发表过或获奖，说明（未发表、未获奖）
7. 若项目是在其他项目基础上优化，请说明（本项目为从 0 到 1 原创；视觉排版参考 Winc 官网设计语言，未使用其代码或资源）

## 3. 作品文件包（网盘）内容建议

`deploy/package-submission.ps1` 会把以下内容压进 `deliverables/mujian-submission-YYYYMMDD.zip`（不含 `node_modules`、`.env`、`.git`、`holo_work/`、`holo_cards/`）：

- `README.md`（含 10 分钟极速复现指南、架构、截图、部署）
- `docs/`（全部设计文档、`17–20` 国赛材料、`assets/screenshots/` 新截图）
- 源码：`src/`、`server/`、`shared/`、`public/`、`tests/`、`scripts/`、`deploy/`、`.github/`、配置文件
- `Dockerfile`、`package.json`、`pnpm-lock.yaml`、`.env.example`（占位符，无真实 Key）
- `docs/00–16` 设计文档与 `docs/19-national-tech-doc.md` 技术文档（可打印为 PDF）

> 公开仓库 <https://github.com/Bronsan/mujian> 会同步最新源码与提交历史，网盘包与仓库内容保持一致即可。

## 4. 视频要求（AI 创新应用挑战赛）

- 时长 **5–8 分钟**，MP4，1080p；其中至少 **2 分钟** 展示「AI 协同过程复现」：现场输入 Prompt 生成模块，或引导 AI 修复 Bug 的过程。
- 脚本见 [docs/10-demo-pitch.md](10-demo-pitch.md) §7「国赛版 6 分钟脚本」与 [docs/16-teleprompter.md](16-teleprompter.md)「国赛版提词卡」。
- 上传到 B 站 / 抖音等公开视频平台，**公开可见**，把视频页 URL 填入表单；不要放网盘链接。
- 录屏前确认：完整版本机实例在跑（`http://127.0.0.1:8795`，`deploy/start-online.ps1`），或 `pnpm dev` → `http://localhost:5173`；静态备份页 `https://mujian.lokumi.cloud/?demo=1`。关闭通知、隐藏书签栏、1920×1080。

## 5. 原创性与合规核对

- [x] 作品为个人原创；五部种子剧本 + 三部课堂实例剧本（《岳阳楼记》《木兰诗》《论语·侍坐》）、SVG 场景 / 剪影 / 道具、前端与服务端代码均在本项目内创作。
- [x] 第三方开源依赖与字体许可保留：`public/fonts/OFL-*.txt`、README「边界与说明」。
- [x] 视觉排版参考 Winc（<https://github.com/DEEIX-AI/Winc> / <https://winc.si>）的配色与排版语言，**未使用其 GPL 代码或资产**。
- [x] 仓库与网盘包均不含 `.env`、真实 API Key、个人密钥；`.env.example` 仅为占位符。
- [x] `holo_work/`、`holo_cards/`（含用户素材）已忽略，未入库。
- [x] 不包含不健康内容；校园心理题材固定展示学校心理中心引导提示。

## 6. 评分维度对照（省赛 / 公开评审标准）

| 维度 | 权重 | 本项目对应证据 |
|---|---:|---|
| 过程可复现性与演进链路 | 25% | `pnpm verify` 一键验收；`docs/18-ai-collaboration.md` 真实 Prompt 快照；Git 提交记录；`README` 10 分钟复现指南；假 LLM E2E |
| 解题有效性与实用价值 | 25% | 明确落地场景：中小学语文 / 编剧课堂的情景化教学与课程思政（首页「课堂剧场」三个课例、40 分钟课堂流程、评价量规，见 `docs/21-classroom-teaching.md`）；一句话 → 三幕可玩 → 海报 / 分享文案闭环；五部种子离线可玩；静态站与 Node 完整版双形态 |
| 方法创新性与意图控制 | 20% | 固定 schema 五阶段管线；状态外置；一次修复 + 永远兜底；导演视图可观测 |
| 工程质量与架构设计 | 15% | TS strict、zod、单进程 Hono、33 文件 395 项测试、冒烟、bundle 预算、无障碍与错误边界 |
| 用户体验与产品精细度 | 15% | Ink & Ivory 编辑台视觉；纸剧场美术升级；两套皮肤；375px 适配；1080×1440 海报 |

## 7. 提交前 5 分钟检查

- [ ] 网盘链接在无痕窗口可打开，带提取码，文件为最新 zip。
- [ ] `https://mujian.lokumi.cloud/intro.html`（或 GitHub 链接）在无痕窗口可打开，7 项内容与 6 张图完整。
- [ ] 视频在无痕窗口可播放，时长 5–8 分钟、1080p，含 ≥2 分钟 AI 协同复现。
- [ ] 勾选原创确认并提交；提交后再次打开确认链接可访问；以最后一次提交为准，尽量提前于 12-27 15:00。
