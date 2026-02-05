# 27-Cron_vs_Heartbeat

> **原文**: https://docs.openclaw.ai/automation/cron-vs-heartbeat  
> **最后更新**: 2026-02-04

## Cron vs Heartbeat

Cron 和 Heartbeat 是两种不同的定时执行机制。

---

## Heartbeat（心跳）

**适用场景**：
- 当你需要代理检查消息并回复时
- 周期性的自动化任务
- 等待消息后触发响应

**特点**：
- 由消息触发
- 在主会话上下文中运行
- 适合响应式任务

---

## Cron

**适用场景**：
- 精确的时间调度
- 固定时间间隔的任务
- 独立的定时运行

**特点**：
- 精确的时间控制
- 独立于消息
- 可以创建隔离的运行环境

---

## 选择指南

| 需求 | 推荐 |
|------|------|
| 定期检查邮箱 | Heartbeat |
| 每天早上 8 点发送摘要 | Cron |
| 收到消息后触发任务 | Heartbeat |
| 每周报告生成 | Cron |
| 实时消息响应 | Heartbeat |
| 定时数据备份 | Cron |

---

## 组合使用

你可以在 Cron 任务中使用 Heartbeat 来触发代理响应：

```bash
# Cron 触发心跳
openclaw cron add --name "Morning check" \
  --cron "0 8 * * *" \
  --session main \
  --system-event "Morning check triggered" \
  --wake now
```

---

## 性能考虑

- Heartbeat 会增加消息处理的延迟
- Cron 可以运行在隔离的环境中
- 频繁的 Heartbeat 会增加系统负载
