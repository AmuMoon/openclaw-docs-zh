# Cron Jobs - OpenClaw

> 原文链接: https://docs.openclaw.ai/automation/cron

Cron 是网关的内置调度器。它持久化作业，在正确的时间唤醒代理，并可选择将输出传递回聊天。

## Cron vs 心跳

请参阅 [Cron vs Heartbeat](/automation/cron-vs-heartbeat) 了解何时使用每种方法的指导。

## TL;DR

- Cron 在网关内运行（不在模型内）。
- 作业在 `~/.openclaw/cron/` 下持久化，因此重启不会丢失计划。
- 两种执行样式：
  - **主会话**：将系统事件加入队列，然后在下次心跳时运行
  - **隔离**：在 cron: 中运行专用代理轮次，传递（默认宣布或无）

## 快速入门

**创建一次性提醒：**

```bash
openclaw cron add \
  --name "Reminder" \
  --at "2026-02-01T16:00:00Z" \
  --session main \
  --system-event "Reminder: check the cron docs draft" \
  --wake now \
  --delete-after-run

openclaw cron list
openclaw cron run <job-id> --force
openclaw cron runs --id <job-id>
```

**安排重复的隔离作业并传递：**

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

## 作业存储

- **作业存储**：`~/.openclaw/cron/jobs.json`（网关管理的 JSON）
- **运行历史**：`~/.openclaw/cron/runs/.jsonl`（JSONL，自动修剪）
- 覆盖存储路径：`cron.store` 在配置中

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

**完全禁用 Cron：**

- `cron.enabled: false`（配置）
- `OPENCLAW_SKIP_CRON=1`（环境变量）

## 概念

### 作业

Cron 作业是带有以下内容的存储记录：

- 计划（何时运行）
- 负载（做什么）
- 可选的传递模式（宣布或无）
- 可选的代理绑定：代理在特定代理下运行作业；如果缺失或未知，网关回退到默认代理

### 计划

Cron 支持三种计划类型：

- **at**：通过 `schedule.at` 的一次性时间戳（ISO 8601）
- **every**：固定间隔（毫秒）
- **cron**：带有可选 IANA 时区的 5 字段 cron 表达式

### 主会话 vs 隔离执行

**主会话作业（系统事件）：**

- 将系统事件加入队列，并可选唤醒心跳运行器
- 必须使用 `payload.kind: "systemEvent"`
- `wakeMode: "next-heartbeat"`（默认）：事件等待下一次计划心跳
- `wakeMode: "now"`：事件触发立即心跳运行

**隔离作业（专用 cron 会话）：**

- 在会话 `cron:<jobId>` 中运行专用代理轮次
- 提示以 `[cron: ]` 为前缀以实现可追溯性
- 每次运行启动一个新的会话 ID（没有先前的对话延续）
- 默认行为：如果省略传递，隔离作业宣布摘要（`delivery.mode: "announce"`）

## CLI 快速参考

**一次性提醒：**

```bash
openclaw cron add \
  --name "Send reminder" \
  --at "2026-01-12T18:00:00Z" \
  --session main \
  --system-event "Reminder: submit expense report." \
  --wake now \
  --delete-after-run
```

**重复的隔离作业（宣布到 WhatsApp）：**

```bash
openclaw cron add \
  --name "Morning status" \
  --cron "0 7 * * *" \
  --tz "America/Los_Angeles" \
  --session isolated \
  --message "Summarize inbox + calendar for today." \
  --announce \
  --channel whatsapp \
  --to "+15551234567"
```

**手动运行（调试）：**

```bash
openclaw cron run <job-id> --force
```

**运行历史：**

```bash
openclaw cron runs --id <job-id> --limit 50
```

## 故障排除

### "Nothing runs"

- 检查 cron 是否启用：`cron.enabled` 和 `OPENCLAW_SKIP_CRON`
- 检查网关是否持续运行（Cron 在网关进程内运行）
- 对于 cron 计划：确认时区（`--tz`）vs 主机时区

### Telegram 传递到错误的位置

- 对于论坛主题，使用 `-100…:topic:...` 以使其明确且明确
