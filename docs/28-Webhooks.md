# 28-Webhooks

> **原文**: https://docs.openclaw.ai/automation/webhook  
> **最后更新**: 2026-02-04

## Webhooks

Gateway 可以为外部触发器暴露一个小型 HTTP webhook 端点。

---

## 启用

```json
{
  "hooks": {
    "enabled": true,
    "token": "shared-secret",
    "path": "/hooks"
  }
}
```

**注意**：`hooks.token` 在 `hooks.enabled=true` 时是必需的。

---

## 认证

每个请求必须包含 hook 令牌。

**首选头部**：
- `Authorization: Bearer`（推荐）
- `x-openclaw-token:`
- `?token=`（已弃用）

---

## 端点

### POST /hooks/wake

**载荷**：
```json
{
  "text": "System line",
  "mode": "now"
}
```

- `text`（必需）：事件的描述
- `mode`（可选）：`now` | `next-heartbeat`

**效果**：
- 为主会话入队系统事件
- 如果 `mode=now`，触发立即心跳

### POST /hooks/agent

**载荷**：
```json
{
  "message": "Run this",
  "name": "Email",
  "sessionKey": "hook:email:msg-123",
  "wakeMode": "now",
  "deliver": true,
  "channel": "last",
  "to": "+15551234567",
  "model": "openai/gpt-5.2-mini",
  "thinking": "low",
  "timeoutSeconds": 120
}
```

- `message`（必需）：代理处理的提示
- `name`（可选）：人工可读的 hook 名称
- `sessionKey`（可选）：会话密钥
- `wakeMode`（可选）：now | next-heartbeat
- `deliver`（可选）：是否传送回复
- `channel`（可选）：目标频道
- `to`（可选）：收件人标识符
- `model`（可选）：模型覆盖
- `thinking`（可选）：思考级别覆盖
- `timeoutSeconds`（可选）：代理超时秒数

**效果**：
- 运行隔离的代理轮次（自己的会话密钥）
- 总是向主会话发布摘要
- 如果 `wakeMode=now`，触发立即心跳

---

## 响应

| 状态码 | 说明 |
|--------|------|
| 200 | /hooks/wake |
| 202 | /hooks/agent（异步运行已开始） |
| 401 | 认证失败 |
| 400 | 无效载荷 |
| 413 | 载荷过大 |

---

## 示例

```bash
# 唤醒
curl -X POST http://127.0.0.1:18789/hooks/wake \
  -H 'Authorization: Bearer SECRET' \
  -H 'Content-Type: application/json' \
  -d '{"text":"New email received","mode":"now"}'

# 运行代理
curl -X POST http://127.0.0.1:18789/hooks/agent \
  -H 'x-openclaw-token: SECRET' \
  -H 'Content-Type: application/json' \
  -d '{"message":"Summarize inbox","name":"Email","wakeMode":"next-heartbeat"}'

# 使用不同模型
curl -X POST http://127.0.0.1:18789/hooks/agent \
  -H 'x-openclaw-token: SECRET' \
  -H 'Content-Type: application/json' \
  -d '{"message":"Summarize inbox","name":"Email","model":"openai/gpt-5.2-mini"}'
```

---

## 安全

- 将 hook 端点保持在环回、tailnet 或受信任的反向代理后面
- 使用专用的 hook 令牌；不要重用 gateway 认证令牌
- 避免在 webhook 日志中包含敏感原始载荷
- Hook 载荷被视为不受信任并默认用安全边界包装

---

## 映射（自定义 Hooks）

自定义 hook 名称通过 `hooks.mappings` 解析：

```json
{
  "hooks": {
    "presets": ["gmail"],
    "mappings": [
      {
        "match": { "source": "gmail" },
        "action": "agent",
        "name": "Gmail",
        "message": "{{messages[0].subject}}",
        "model": "openai/gpt-5.2-mini"
      }
    ]
  }
}
```
