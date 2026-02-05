# 13. Cron 定时任务

> **原文**: https://docs.openclaw.ai/automation/cron-jobs  
> **最后更新**: 2026-02-04

## 概述

Cron 是 Gateway 的内置调度器。它持久化作业，在正确的时间唤醒代理，并且可以选择性地将输出传回聊天。

如果你想要"每天早上运行这个"或"20 分钟后提醒代理"，Cron 就是机制。

> **Cron vs Heartbeat**？见 [Cron vs Heartbeat](/automation/cron-vs-heartbeat) 了解何时使用。

---

## TL;DR

- Cron 在 Gateway 内部运行（不在模型内部）。
- 作业在 `~/.openclaw/cron/` 下持久化，所以重启不会丢失计划。
- 两种执行风格：
  - **主会话**：入队系统事件，然后在下次心跳运行
  - **隔离会话**：在 `cron:` 中运行专用代理轮次，可选择传送到聊天

---

## 快速开始（可操作）

### 创建一次性提醒

```bash
openclaw cron add \
  --name "Reminder" \
  --at "2026-02-01T16:00:00Z" \
  --session main \
  --system-event "Reminder: check the cron docs draft" \
  --wake now \
  --delete-after-run
```

### 查看并运行

```bash
# 列出所有定时任务
openclaw cron list

# 立即运行
openclaw cron run <job-id> --force

# 查看运行历史
openclaw cron runs --id <job-id>
```

### 创建周期性隔离任务

```bash
openclaw cron add \
  --name "Morning brief" \
  --cron "0 7 * * *" \
  --tz "America/Los_Angeles" \
  --session isolated \
  --message "Summarize overnight updates." \
  --announce \
  --channel slack \
  --to "channel:C1234567890"
```

---

## 核心概念

### 作业（Jobs）

定时任务是一个存储的记录，包含：

| 字段 | 说明 |
|------|------|
| schedule | 何时运行 |
| payload | 做什么 |
| delivery | 传送到聊天的模式 |
| agentId | 运行的代理（可选） |

作业由稳定的 `jobId` 标识（CLI/Gateway API 使用）。工具调用中 `jobId` 是规范形式；为兼容性也接受旧版 `id`。

### 计划类型

Cron 支持三种计划类型：

| 类型 | 说明 | 示例 |
|------|------|------|
| `at` | 一次性时间戳 | `--at "2026-02-01T16:00:00Z"` |
| `every` | 固定间隔（毫秒） | `--every "1h"` |
| `cron` | 5字段 cron 表达式 | `--cron "0 7 * * *"` |

Cron 表达式使用 croner。如果省略时区，使用 Gateway 主机的本地时区。

### 主会话 vs 隔离执行

#### 主会话作业（系统事件）

主作业入队系统事件并可选择唤醒心跳运行器：
- `wakeMode: "next-heartbeat"`：事件等待下次计划心跳
- `wakeMode: "now"`：事件触发立即心跳运行

这是你想要正常心跳提示 + 主会话上下文时的最佳选择。

#### 隔离作业（专用 cron 会话）

隔离作业在会话 `cron:<jobId>` 中运行专用代理轮次：
- 提示带有 `[cron: ]` 前缀以便于追踪
- 每次运行从新会话 ID 开始（无先前对话延续）
- 默认行为：如果省略 delivery，隔离作业会公告摘要（`delivery.mode = "announce"`）

**delivery.mode 选项**：
| 模式 | 说明 |
|------|------|
| `announce` | 传送到目标频道并向主会话发布摘要 |
| `none` | 仅内部运行（无传送，无主会话摘要） |

### 有效载荷形状

两种有效载荷类型：

| 类型 | 说明 | 适用会话 |
|------|------|----------|
| `systemEvent` | 系统事件 | 仅主会话 |
| `agentTurn` | 专用代理轮次 | 仅隔离会话 |

#### agentTurn 公共字段

| 字段 | 说明 |
|------|------|
| `message` | 必需的文本提示 |
| `model` | 模型覆盖（可选） |
| `thinking` | 思维级别覆盖（可选） |
| `timeoutSeconds` | 超时覆盖（可选） |

#### 公告传送流程

当 `delivery.mode = "announce"` 时，cron 直接通过出站频道适配器传送：
- 内容使用隔离运行的出站载荷（文本/媒体），带有正常分块和频道格式化
- 心跳-only 响应（HEARTBEAT_OK 无实际内容）不传送
- 如果隔离运行已经通过 message 工具发送到相同目标，传送被跳过以避免重复
- 缺失或无效的传送目标会使作业失败，除非 `delivery.bestEffort = true`

---

## JSON 模式（工具调用）

### cron.add 参数

**一次性主会话作业**：
```json
{
  "name": "Reminder",
  "schedule": { "kind": "at", "at": "2026-02-01T16:00:00Z" },
  "sessionTarget": "main",
  "wakeMode": "now",
  "payload": { "kind": "systemEvent", "text": "Reminder text" },
  "deleteAfterRun": true
}
```

**周期性隔离作业（带传送）**：
```json
{
  "name": "Morning brief",
  "schedule": { "kind": "cron", "expr": "0 7 * * *", "tz": "America/Los_Angeles" },
  "sessionTarget": "isolated",
  "wakeMode": "next-heartbeat",
  "payload": {
    "kind": "agentTurn",
    "message": "Summarize overnight updates."
  },
  "delivery": {
    "mode": "announce",
    "channel": "slack",
    "to": "channel:C1234567890",
    "bestEffort": true
  }
}
```

### cron.update 参数

```json
{
  "jobId": "job-123",
  "patch": {
    "enabled": false,
    "schedule": { "kind": "every", "everyMs": 3600000 }
  }
}
```

### cron.run 和 cron.remove

```json
{ "jobId": "job-123", "mode": "force" }
{ "jobId": "job-123" }
```

---

## 存储与历史

| 类型 | 位置 |
|------|------|
| 作业存储 | `~/.openclaw/cron/jobs.json` |
| 运行历史 | `~/.openclaw/cron/runs/.jsonl` |

覆盖存储路径：`cron.store` 在配置中。

---

## 配置

```json
{
  "cron": {
    "enabled": true,
    "store": "~/.openclaw/cron/jobs.json",
    "maxConcurrentRuns": 1
  }
}
```

**完全禁用 Cron**：
- `cron.enabled: false`（配置）
- `OPENCLAW_SKIP_CRON=1`（环境变量）

---

## CLI 快速参考

### 一次性提醒

```bash
# UTC ISO，自动成功后删除
openclaw cron add \
  --name "Send reminder" \
  --at "2026-01-12T18:00:00Z" \
  --session main \
  --system-event "Reminder: submit expense report." \
  --wake now \
  --delete-after-run

# 20分钟后，主会话，立即唤醒
openclaw cron add \
  --name "Calendar check" \
  --at "20m" \
  --session main \
  --system-event "Next heartbeat: check calendar." \
  --wake now
```

### 周期性隔离作业

```bash
# 公告到 WhatsApp
openclaw cron add \
  --name "Morning status" \
  --cron "0 7 * * *" \
  --tz "America/Los_Angeles" \
  --session isolated \
  --message "Summarize inbox + calendar for today." \
  --announce \
  --channel whatsapp \
  --to "+15551234567"

# 传送到 Telegram 话题
openclaw cron add \
  --name "Nightly summary (topic)" \
  --cron "0 22 * * *" \
  --tz "America/Los_Angeles" \
  --session isolated \
  --message "Summarize today; send to the nightly topic." \
  --announce \
  --channel telegram \
  --to "-1001234567890:topic:123"
```

### 高级选项

```bash
# 带模型和思维级别覆盖
openclaw cron add \
  --name "Deep analysis" \
  --cron "0 6 * * 1" \
  --tz "America/Los_Angeles" \
  --session isolated \
  --message "Weekly deep analysis of project progress." \
  --model "opus" \
  --thinking high \
  --announce \
  --channel whatsapp \
  --to "+15551234567"

# 代理选择（多代理设置）
openclaw cron add \
  --name "Ops sweep" \
  --cron "0 6 * * *" \
  --session isolated \
  --message "Check ops queue" \
  --agent ops
```

### 管理和调试

```bash
# 手动运行（调试）
openclaw cron run <jobId> --force

# 编辑现有作业
openclaw cron edit <jobId> \
  --message "Updated prompt" \
  --model "opus" \
  --thinking low

# 查看运行历史
openclaw cron runs --id <jobId> --limit 50

# 立即发送系统事件（无需创建作业）
openclaw system event --mode now --text "Next heartbeat: check battery."
```

---

## Gateway API

| API | 说明 |
|-----|------|
| `cron.list` | 列出作业 |
| `cron.status` | 状态 |
| `cron.add` | 添加作业 |
| `cron.update` | 更新作业 |
| `cron.remove` | 删除作业 |
| `cron.run` | 运行作业 |
| `cron.runs` | 查看运行历史 |

---

## 故障排除

### "Nothing runs"

| 检查项 | 说明 |
|--------|------|
| Cron 启用 | 检查 `cron.enabled` 和 `OPENCLAW_SKIP_CRON` |
| Gateway 运行 | Cron 在 Gateway 进程内运行 |
| 时区确认 | 确认时区（`--tz`）vs 主机时区 |

### Telegram 传送到错误位置

- 对于论坛话题，使用 `-100…:topic:` 以便明确无误
- 如果你在日志或存储的"最后路由"目标中看到 `telegram:...` 前缀，这是正常的；cron 传送接受它们并仍正确解析话题 ID
