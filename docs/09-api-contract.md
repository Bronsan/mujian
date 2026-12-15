# 09 · API 契约

## 1. 通用约定

- Base URL：`/api`；生产与前端同源。
- 编码：UTF-8；请求/响应均为 JSON（SSE 除外）。
- 五个故事端点全部使用 `POST` + `text/event-stream`。
- 请求体上限 64KB；服务端对请求体做 zod 校验。
- 单次 LLM 超时 45s；服务端在超时后返回 `LLM_TIMEOUT`。
- 默认使用服务端环境变量中的 Key；也接受 `x-llm-key` 头（自填 Key 模式），仅用于当次请求，不落盘、不记日志。

## 2. 端点

| 方法 | 路径 | 作用 | 典型耗时 |
|---|---|---|---|
| GET | `/api/health` | 健康检查 | <10ms |
| GET | `/api/config` | 前端可用的配置（不含 Key） | <10ms |
| POST | `/api/story/brief` | 读本 | 2–4s |
| POST | `/api/story/cast` | 选角 | 3–5s |
| POST | `/api/story/outline` | 分幕 | 4–6s |
| POST | `/api/story/act` | 写一幕 | 4–7s |
| POST | `/api/story/ending` | 写结局 | 3–5s |

## 3. 请求体

### 3.1 `/api/story/brief`

```json
{
  "premise": "保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。",
  "tone": "克制"
}
```

约束：`premise` 1–120 字；`tone ∈ {克制, 温暖, 悬疑}`。

### 3.2 `/api/story/cast`

```json
{ "brief": { "...": "Brief 对象" } }
```

### 3.3 `/api/story/outline`

```json
{ "brief": { "...": "..." }, "cast": [ { "...": "..." } ] }
```

### 3.4 `/api/story/act`

```json
{
  "brief": { "...": "..." },
  "cast": [ { "...": "..." } ],
  "outline": { "...": "..." },
  "index": 2,
  "state": { "trust": 62, "pressure": 40, "truth": 56 },
  "path": [
    {
      "actIndex": 1,
      "choiceId": "c1b",
      "text": "坐下来，听完这首曲子",
      "effects": { "trust": 12, "pressure": -10 },
      "stateAfter": { "trust": 62, "pressure": 40, "truth": 56 }
    }
  ],
  "previousSummary": "第一幕：你在天台找到弹琴的周野，选择听完曲子；他脚边有你申请表的一角。"
}
```

约束：`index ∈ {1,2,3}`；`state` 三项 0–100；`path` ≤3 条；`previousSummary` ≤200 字。

### 3.5 `/api/story/ending`

```json
{
  "brief": { "...": "..." },
  "cast": [ { "...": "..." } ],
  "outline": { "...": "..." },
  "state": { "trust": 87, "pressure": 31, "truth": 86 },
  "path": [ { "...": "..." } ],
  "archetype": "坦白",
  "endingId": "e_confess"
}
```

`archetype` 由客户端调用 `resolveEnding` 判定后传入；服务端会用 `state` 与 `outline.endings` 重新判定命中骨架，若 `archetype` 或传入的 `endingId` 与判定结果不一致，返回 `400 BAD_REQUEST`（`detail` 指出应为何值）。`ending` 提示词只接收命中的那一个骨架。

## 4. SSE 协议

响应头：

```
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache, no-transform
Connection: keep-alive
X-Accel-Buffering: no
```

事件序列：

```
event: stage
data: {"stage":"act","status":"start"}

event: delta
data: {"text":"{\"id\":\"act2\","}

event: delta
data: {"text":"\"index\":2,..."}

event: done
data: {"data":{...},"meta":{"ms":4210,"attempts":1,"model":"deepseek-chat","promptVersion":"2026-12-14.3"}}

event: error
data: {"code":"SCHEMA_INVALID","message":"模型输出不符合结构","detail":["choices.0.effects.0.delta: 超出范围"],"fallback":true}
```

- `stage`：阶段开始（`status: start`）。
- `delta`：模型原始文本片段，只用于导演轨迹；可能为空。
- `done`：最终对象，已通过 zod。客户端只用这个。
- `error`：错误后立即关闭连接；`fallback: true` 表示可以走种子。
- 心跳：每 15s 发送一行 `: ping`，防止代理断连。

### 客户端解析示例

```ts
const res = await fetch('/api/story/act', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
if (!res.ok || !res.body) throw new ApiError(await res.text())

const reader = res.body.getReader()
const decoder = new TextDecoder()
let buffer = ''

while (true) {
  const { done, value } = await reader.read()
  if (done) break
  buffer += decoder.decode(value, { stream: true })
  const chunks = buffer.split('\n\n')
  buffer = chunks.pop() ?? ''
  for (const chunk of chunks) parseSSEChunk(chunk)
}
```

`parseSSEChunk` 处理 `event:` / `data:` 行；`data` JSON 解析失败时忽略该块（心跳或半包）。

## 5. 错误码

| HTTP | code | 含义 | 可重试 | 前端动作 |
|---|---|---|---|---|
| 400 | `BAD_REQUEST` | 请求体不合法 | 否 | 提示并回首页 |
| 401 | `NO_KEY` | 服务端未配置 Key | 否 | 打开设置 / 演示模式 |
| 422 | `BAD_JSON` | 模型输出无法解析 | 是（已自动修复） | 重试 / 种子 |
| 422 | `SCHEMA_INVALID` | 结构不符合 schema | 是（已自动修复） | 重试 / 种子 |
| 429 | `RATE_LIMITED` | 超出限流 | 是（8s 后） | 自动重试一次 |
| 502 | `LLM_HTTP` | 上游返回错误 | 是 | 重试 / 种子 |
| 504 | `LLM_TIMEOUT` | 上游超时 | 是 | 重试 / 种子 |
| 500 | `INTERNAL` | 未预期错误 | 是 | 重试 / 种子 |

限流响应头：

```
Retry-After: 8
X-RateLimit-Remaining: 12
```

## 6. 配置接口

`GET /api/config`：

```json
{
  "model": "deepseek-chat",
  "demoMode": false,
  "hasServerKey": true,
  "promptVersion": "2026-12-14.3"
}
```

不返回 baseURL、Key、任何环境变量原文。

## 7. 服务端环境变量

```env
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_API_KEY=sk-...
LLM_MODEL=deepseek-chat
PORT=8787
DEMO_MODE=0
RATE_LIMIT_PER_10MIN=30
# 可选：直接 HTTPS（两者同时配置时 server/index.ts 以 node:https 启动）；不配则由反代终止 TLS
TLS_CERT_PATH=/etc/ssl/mujian/fullchain.pem
TLS_KEY_PATH=/etc/ssl/mujian/privkey.pem
# 可选：监听地址（默认监听全部网卡；反代方案建议 127.0.0.1）
HOST=127.0.0.1
```

部署方式、HTTPS、健康检查与冒烟脚本见 [14-deployment.md](14-deployment.md)。

## 8. curl 示例

```bash
curl -N -X POST http://localhost:8787/api/story/brief \
  -H "Content-Type: application/json" \
  -d '{"premise":"保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。","tone":"克制"}'
```

```bash
curl -N -X POST http://localhost:8787/api/story/act \
  -H "Content-Type: application/json" \
  -d @act2.json
```

`-N` 关闭缓冲，才能看到流式事件。

## 9. 开发代理与 CORS

- 开发：Vite `server.proxy['/api'] = 'http://localhost:8787'`，前端只请求同源 `/api`。
- 生产：Hono 同时托管 `dist/` 与 `/api`，无跨域。
- 不开放 `Access-Control-Allow-Origin: *`；如需外部调用，显式白名单。

## 10. 版本与兼容

- 路径不带版本号；破坏性变更时升 `/api/v2`。
- `promptVersion` 随 `done.meta` 返回，便于对比生成质量。
- 客户端对未知字段宽容（zod `.passthrough()` 仅用于服务端响应包装，不用于生成内容）。
