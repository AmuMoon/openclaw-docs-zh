# 26-Cron定时任务

> **原文**: https://docs.openclaw.ai/automation/cron-jobs  
> **最后更新**: 2026-02-04

## 概述

Cron 是 Gateway 的内置调度器。它持久化作业，在正确的时间唤醒代理，并且可以选择性地将输出传回聊天。

---

## TL;DR

- Cron 在 Gateway 内部运行
- 作业在 `~/.openclaw/cron/` 下持久化
- 两种执行风格：主会话 和 隔离会话

---

## 快速开始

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

### 列出并运行

```bash
# 列出所有定时任务
openclaw cron list

# 立即运行
openclaw cron run <job-id> --force

# 查看运行历史
openclaw cron runs --id <job-id>
```

### 周期性隔离作业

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
- schedule：何时运行
- payload：做什么
- delivery：传送到聊天的模式
- agentId：运行的代理（可选）

### 计划类型

| 类型 | 说明 | 示例 |
|------|------|------|
| `at` | 一次性时间戳 | `--at "2026-02-01T16:00:00Z"` |
| `every` | 固定间隔（毫秒） | `--every "1h"` |
| `cron` | 5字段 cron 表达式 | `--cron "0 7 * * *"` |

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

**完全禁用 Cron**：`cron.enabled: false`

---

## 常见问题

### "Nothing runs"

| 检查项 | 说明 |
|--------|------|
| Cron 启用 | 检查 `cron.enabled` |
| Gateway 运行 | Cron 在 Gateway 进程内运行 |
| 时区确认 | 确认时区 vs 主机时区 |

---

## Gateway API

| API | 说明 |
|-----|------|
| `cron.list` | 列出作业 |
| `cron.add` | 添加作业 |
| `cron.update` | 更新作业 |
| `cron.remove` | 删除作业 |
| `cron.run` | 运行作业 |
| `cron.runs` | 查看运行历史 |
