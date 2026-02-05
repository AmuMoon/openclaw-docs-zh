# Gmail PubSub - OpenClaw

> 原文链接: https://docs.openclaw.ai/automation/gmail-pubsub

## 目标

Gmail watch → Pub/Sub push → gog gmail watch serve → OpenClaw webhook

## 前提条件

- 安装并登录 gcloud（[安装指南](https://docs.cloud.google.com/sdk/docs/install-sdk)）
- 安装并授权 gog (gogcli) 用于 Gmail 账户（[gogcli.sh](https://gogcli.sh/)）
- 启用 OpenClaw 钩子（请参阅 [Webhooks](/automation/webhook)）
- 登录 Tailscale（[tailscale.com](https://tailscale.com/)）。支持的设置使用 Tailscale Funnel 作为公共 HTTPS 端点。

## 向导（推荐）

使用 OpenClaw 帮助程序连接所有内容（在 macOS 上通过 brew 安装依赖项）：

**默认设置：**

- 使用 Tailscale Funnel 作为公共推送端点
- 写入 `hooks.gmail` 配置以进行 openclaw Webhooks gmail 运行
- 启用 Gmail 钩子预设（`hooks.presets: ["gmail"]`）

## 配置示例

```json
{
  "hooks": {
    "enabled": true,
    "token": "OPENCLAW_HOOK_TOKEN",
    "presets": ["gmail"]
  }
}
```

要将 Gmail 摘要传送到聊天表面，使用设置传递和可选 channel/to 的映射覆盖预设：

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
        "messageTemplate": "New email from {{messages[0].from}}\nSubject: {{messages[0].subject}}\n{{messages[0].snippet}}\n{{messages[0].body}}",
        "model": "openai/gpt-5.2-mini",
        "deliver": true,
        "channel": "last"
      }
    ]
  }
}
```

## 一次性设置

1. **选择拥有 gog 使用的 OAuth 客户端的 GCP 项目：**

```bash
gcloud auth login
gcloud config set project <project-id>
```

2. **启用 API：**

```bash
gcloud services enable gmail.googleapis.com pubsub.googleapis.com
```

3. **创建主题：**

```bash
gcloud pubsub topics create gog-gmail-watch
```

4. **允许 Gmail push 发布：**

```bash
gcloud pubsub topics add-iam-policy-binding gog-gmail-watch \
  --member=serviceAccount:gmail-api-push@system.gserviceaccount.com \
  --role=roles/pubsub.publisher
```

## 启动 watch

```bash
gog gmail watch start \
  --account you@example.com \
  --label INBOX \
  --topic projects/<project-id>/topics/gog-gmail-watch
```

保存输出中的 history_id（用于调试）。

## 运行推送处理程序

**本地示例（共享令牌认证）：**

```bash
gog gmail watch serve \
  --account you@example.com \
  --bind 127.0.0.1 \
  --port 8788 \
  --path /gmail-pubsub \
  --token <shared> \
  --hook-url http://127.0.0.1:18789/hooks/gmail \
  --hook-token OPENCLAW_HOOK_TOKEN \
  --include-body \
  --max-bytes 20000
```

**网关自动启动（推荐）：**

当 `hooks.enabled=true` 和 `hooks.gmail.account` 设置时，网关启动 `gog gmail watch serve` 并自动续订 watch。

**手动守护进程：**

```bash
openclaw webhooks gmail run
```

## 测试

向监视的收件箱发送一条消息，然后检查 watch 状态和历史记录。

## 故障排除

- **Invalid topicName**：项目不匹配（主题不在 OAuth 客户端项目中）
- **User not authorized**：在主题上缺少 roles/pubsub.publisher
- **Empty messages**：Gmail push 仅提供 historyId；通过 gog gmail history 获取

## 清理

```bash
gog gmail watch stop --account you@example.com
gcloud pubsub subscriptions delete gog-gmail-watch-push
gcloud pubsub topics delete gog-gmail-watch
```
