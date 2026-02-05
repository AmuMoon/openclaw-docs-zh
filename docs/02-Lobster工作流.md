# 02-Lobster工作流

> **原文**: https://docs.openclaw.ai/tools/lobster  
> **最后更新**: 2026-02-04

## 什么是 Lobster？

Lobster 是一个工作流壳，允许 OpenClaw 将多步工具序列作为单个确定性操作来运行，包含明确的审批检查点。

### 🪝 核心价值

你的助手可以构建管理自己的工具。请求一个工作流，30 分钟后你就能得到一个 CLI 加上作为单次调用运行的管道。

**Lobster 是缺失的那一块**：确定性管道、明确审批、可恢复状态。

---

## 为什么需要 Lobster？

当前，复杂工作流需要多次来回的工具调用。每次调用都消耗 token，且 LLM 必须编排每一步。

Lobster 将编排移入类型化运行时：

| 特性 | 说明 |
|------|------|
| **一次调用代替多次** | OpenClaw 运行一次 Lobster 工具调用并获得结构化结果 |
| **内置审批** | 副作用（发送邮件、发布评论）会暂停工作流直到明确审批 |
| **可恢复** | 暂停的工作流返回 token；批准后即可恢复，无需重新运行一切 |

---

## 为什么用 DSL 而不是普通程序？

Lobster 是有意设计得很小的。目标不是"一种新语言"，而是可预测的、AI 友好的管道规范，带有一级审批和恢复 token。

| 优势 | 说明 |
|------|------|
| **内置审批/恢复** | 普通程序可以提示人类，但无法暂停并用持久 token 恢复 |
| **确定性 + 可审计** | 管道是数据，易于日志、差异、重放和审查 |
| **AI 约束表面** | 小型语法 + JSON 管道减少"创造性"代码路径 |
| **安全策略内置** | 超时、输出限制，沙箱检查由运行时强制执行 |
| **仍可编程** | 每步可以调用任何 CLI 或脚本 |

---

## 工作原理

OpenClaw 在工具模式下启动本地 lobster CLI 并从 stdout 解析 JSON 信封。如果管道暂停等待审批，工具返回 resumeToken 以便稍后继续。

### 模式：小 CLI + JSON 管道 + 审批

```bash
inbox list --json | inbox categorize --json | inbox apply --json
```

```json
{
  "action": "run",
  "pipeline": "exec --json --shell 'inbox list --json' | exec --stdin json --shell 'inbox categorize --json' | exec --stdin json --shell 'inbox apply --json' | approve --preview-from-stdin --limit 5 --prompt 'Apply changes?'",
  "timeoutMs": 30000
}
```

如果管道请求审批，使用 token 恢复：

```json
{
  "action": "resume",
  "token": "<resumeToken>",
  "approve": true
}
```

---

## JSON-only LLM 步骤 (llm-task)

对于需要结构化 LLM 步骤的工作流，启用可选的 llm-task 插件工具并从 Lobster 调用它。

### 启用工具

```json
{
  "plugins": {
    "entries": {
      "llm-task": { "enabled": true }
    }
  },
  "agents": {
    "list": [
      {
        "id": "main",
        "tools": { "allow": ["llm-task"] }
      }
    ]
  }
}
```

---

## 工作流文件 (.lobster)

Lobster 可以运行 YAML/JSON 工作流文件：

```yaml
name: inbox-triage
args:
  tag:
    default: "family"
steps:
  - id: collect
    command: inbox list --json
  - id: categorize
    command: inbox categorize --json
    stdin: $collect.stdout
  - id: approve
    command: inbox apply --approve
    stdin: $categorize.stdout
    approval: required
  - id: execute
    command: inbox apply --execute
    stdin: $categorize.stdout
    condition: $approve.approved
```

---

## 安装 Lobster

在与 OpenClaw Gateway 相同的主机上安装 Lobster CLI，确保 lobster 在 PATH 上。

---

## 启用工具

**推荐方式**（累加，安全）：
```json
{
  "tools": {
    "alsoAllow": ["lobster"]
  }
}
```

---

## 示例：邮件分类

### 没有 Lobster

```
用户: "检查我的邮件并草拟回复"
→ openclaw 调用 gmail.list
→ LLM 总结
→ 用户: "回复 #2 和 #5"
→ LLM 草拟
→ 用户: "发送 #2"
→ openclaw 调用 gmail.send
```

### 使用 Lobster

```json
{
  "action": "run",
  "pipeline": "email.triage --limit 20",
  "timeoutMs": 30000
}
```

返回：

```json
{
  "ok": true,
  "status": "needs_approval",
  "output": [{ "summary": "5 need replies, 2 need action" }],
  "requiresApproval": {
    "type": "approval_request",
    "prompt": "Send 2 draft replies?",
    "items": [],
    "resumeToken": "..."
  }
}
```

用户批准 → 恢复：

```json
{
  "action": "resume",
  "token": "<resumeToken>",
  "approve": true
}
```

**一个工作流。确定性。安全。**
