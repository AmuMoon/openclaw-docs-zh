# 14. Gmail PubSub 集成

> **原文**: https://docs.openclaw.ai/automation/gmail-pubsub  
> **最后更新**: 2026-02-04

## 概述

目标：Gmail 监听 → Pub/Sub 推送 → gog gmail watch serve → OpenClaw webhook。

---

## 前置条件

| 依赖 | 说明 |
|------|------|
| gcloud | 已安装并登录 |
| gog (gogcli) | 已安装并授权 Gmail 账户 |
| OpenClaw hooks | 已启用 |
| Tailscale | 已登录（用于公共 HTTPS 端点） |

---

## 工作流程

```
Gmail 收到新邮件
    │
    ▼
Pub/Sub 推送通知
    │
    ▼
gog gmail watch serve
    │
    ▼
OpenClaw webhook (/hooks/gmail)
    │
    ▼
AI 代理处理
```

---

## 快速配置

### 1. 启用 Gmail Hook

```json
{
  "hooks": {
    "enabled": true,
    "token": "OPENCLAW_HOOK_TOKEN",
    "path": "/hooks",
    "presets": ["gmail"]
  }
}
```

### 2. 自定义传送目标

```json
{
  "hooks": {
    "enabled": true,
    "token": "OPENCLAW_HOOK_TOKEN",
    "presets": ["gmail"],
    "mappings": [
      {
        "match": { "path": "gmail" },
        "action": "agent",
        "wakeMode": "now",
        "name": "Gmail",
        "sessionKey": "hook:gmail:{{messages[0].id}}",
        "messageTemplate": "New email from {{messages[0].from}}\nSubject: {{messages[0].subject}}\n{{messages[0].snippet}}",
        "model": "openai/gpt-5.2-mini",
        "deliver": true,
        "channel": "last"
      }
    ]
  }
}
```

---

## 模型和思维级别覆盖

```json
{
  "hooks": {
    "gmail": {
      "model": "openrouter/meta-llama/llama-3.3-70b-instruct:free",
      "thinking": "off"
    }
  }
}
```

---

## 向导（推荐）

```bash
# 运行 OpenClaw Gmail 设置向导
openclaw webhooks gmail run

# 向导会自动：
# - 安装依赖（macOS via brew）
# - 配置 Tailscale Funnel
# - 启用 Gmail hook preset
```

---

## 手动设置步骤

### 1. 选择 GCP 项目

```bash
gcloud auth login
gcloud config set project <project-id>
```

### 2. 启用 API

```bash
gcloud services enable gmail.googleapis.com pubsub.googleapis.com
```

### 3. 创建 Pub/Sub 主题

```bash
gcloud pubsub topics create gog-gmail-watch
gcloud pubsub topics add-iam-policy-binding gog-gmail-watch \
  --member=serviceAccount:gmail-api-push@system.gserviceaccount.com \
  --role=roles/pubsub.publisher
```

### 4. 启动监听

```bash
gog gmail watch start \
  --account you@gmail.com \
  --label INBOX \
  --topic projects/<project-id>/topics/gog-gmail-watch
```

### 5. 运行推送处理器

```bash
gog gmail watch serve \
  --account you@gmail.com \
  --bind 127.0.0.1 \
  --port 8788 \
  --path /gmail-pubsub \
  --token <shared> \
  --hook-url http://127.0.0.1:18789/hooks/gmail \
  --hook-token OPENCLAW_HOOK_TOKEN \
  --include-body \
  --max-bytes 20000
```

---

## 故障排除

| 问题 | 解决方案 |
|------|----------|
| Invalid topicName | 检查项目匹配 |
| User not authorized | 添加 roles/pubsub.publisher |
| Empty messages | Gmail 只提供 historyId，需要用 gog gmail history 获取 |
| 端口冲突 | 确保不同时运行手动守护进程 |

---

## 清理

```bash
gog gmail watch stop --account you@gmail.com
gcloud pubsub subscriptions delete gog-gmail-watch-push
gcloud pubsub topics delete gog-gmail-watch
```
