# 3. Lobster 工作流引擎

> **原文**: https://docs.openclaw.ai/tools/lobster  
> **最后更新**: 2026-02-04

## 什么是 Lobster？

Lobster 是一个工作流壳（workflow shell），允许 OpenClaw 将多步工具序列作为单个确定性操作来运行，包含明确的审批检查点。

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
| **内置审批/恢复** | 普通程序可以提示人类，但无法暂停并用持久 token 恢复，除非你自己发明运行时 |
| **确定性 + 可审计** | 管道是数据，易于日志、差异、重放和审查 |
| **AI 约束表面** | 小型语法 + JSON 管道减少"创造性"代码路径，使验证可行 |
| **安全策略内置** | 超时、输出限制、沙箱检查、允许列表由运行时强制执行，而非每个脚本 |
| **仍可编程** | 每步可以调用任何 CLI 或脚本。想要 JS/TS？从代码生成 .lobster 文件 |

---

## 工作原理

OpenClaw 在工具模式下启动本地 lobster CLI 并从 stdout 解析 JSON 信封。如果管道暂停等待审批，工具返回 resumeToken 以便稍后继续。

### 模式：小 CLI + JSON 管道 + 审批

构建说 JSON 的微型命令，然后将它们链接成单个 Lobster 调用：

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

AI 触发工作流；Lobster 执行步骤。审批门保持副作用明确且可审计。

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

### 在管道中使用

```bash
openclaw.invoke --tool llm-task --action json --args-json '{
  "prompt": "Given the input email, return intent and draft.",
  "input": { "subject": "Hello", "body": "Can you help?" },
  "schema": {
    "type": "object",
    "properties": {
      "intent": { "type": "string" },
      "draft": { "type": "string" }
    },
    "required": ["intent", "draft"],
    "additionalProperties": false
  }
}'
```

详见 [LLM Task](/tools/llm-task)。

---

## 工作流文件 (.lobster)

Lobster 可以运行带有 name、args、steps、env、condition 和 approval 字段的 YAML/JSON 工作流文件。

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

**注意**：
- `stdin: $step.stdout` 和 `stdin: $step.json` 传递前一步的输出
- `condition`（或 `when`）可以基于 `$step.approved` 门控步骤

---

## 安装 Lobster

在与 OpenClaw Gateway 相同的主机上安装 Lobster CLI（见 [Lobster 仓库](https://github.com/openclaw/lobster)），确保 lobster 在 PATH 上。

如果想使用自定义二进制路径，在工具调用中传递绝对的 lobsterPath。

---

## 启用工具

Lobster 是一个可选插件工具（默认不启用）。

### 推荐方式（累加，安全）

```json
{
  "tools": {
    "alsoAllow": ["lobster"]
  }
}
```

### 或按代理

```json
{
  "agents": {
    "list": [
      {
        "id": "main",
        "tools": {
          "alsoAllow": ["lobster"]
        }
      }
    ]
  }
}
```

**避免**使用 `tools.allow: ["lobster"]`，除非你想在限制性白名单模式下运行。

> **注意**：白名单对可选插件是 opt-in 的。如果你的白名单只命名插件工具（如 lobster），OpenClaw 会保持核心工具启用。要限制核心工具，在白名单中也包含你想要的 core tools 或 groups。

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
（每日重复，没有对已分类内容的记忆）
```

### 使用 Lobster

```json
{
  "action": "run",
  "pipeline": "email.triage --limit 20",
  "timeoutMs": 30000
}
```

返回 JSON 信封（截断）：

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

---

## 工具参数

### run

在工具模式下运行管道：

```json
{
  "action": "run",
  "pipeline": "gog.gmail.search --query 'newer_than:1d' | email.triage",
  "cwd": "/path/to/workspace",
  "timeoutMs": 30000,
  "maxStdoutBytes": 512000
}
```

运行带参数的工作流文件：

```json
{
  "action": "run",
  "pipeline": "/path/to/inbox-triage.lobster",
  "argsJson": "{\"tag\":\"family\"}"
}
```

### resume

审批后继续暂停的工作流：

```json
{
  "action": "resume",
  "token": "<resumeToken>",
  "approve": true
}
```

### 可选输入

| 参数 | 说明 |
|------|------|
| `lobsterPath` | Lobster 二进制文件的绝对路径（省略则使用 PATH） |
| `cwd` | 管道的工作目录（默认为当前进程工作目录） |
| `timeoutMs` | 超时毫秒数（默认：20000） |
| `maxStdoutBytes` | stdout 超过此大小则终止（默认：512000） |
| `argsJson` | 传递给 `lobster run --args-json` 的 JSON 字符串（仅工作流文件） |

---

## 输出信封

Lobster 返回带有三种状态之一的 JSON 信封：

| 状态 | 说明 |
|------|------|
| `ok` | 成功完成 |
| `needs_approval` | 暂停；需要 `requiresApproval.resumeToken` 才能继续 |
| `cancelled` | 明确拒绝或取消 |

工具在内容（格式化的 JSON）和 details（原始对象）中呈现信封。

---

## 审批

如果存在 `requiresApproval`，检查提示并决定：

| 操作 | 说明 |
|------|------|
| `approve: true` | 恢复并继续副作用 |
| `approve: false` | 取消并结束工作流 |

使用 `approve --preview-from-stdin --limit N` 附加 JSON 预览到审批请求，无需自定义 jq/heredoc 粘合代码。

**恢复 token 现在是紧凑的**：Lobster 在其状态目录下存储工作流恢复状态，并返回一个小的 token 密钥。

---

## OpenProse

OpenProse 与 Lobster 配得很好：使用 `/prose` 来编排多代理准备，然后运行 Lobster 管道进行确定性审批。

如果 Prose 程序需要 Lobster，允许 sub-agents 的 lobster 工具通过 `tools.subagents.tools`。

详见 [OpenProse](/prose)。

---

## 安全

| 原则 | 说明 |
|------|------|
| **仅本地子进程** | 插件本身没有网络调用 |
| **无密钥** | Lobster 不管理 OAuth；它调用有 OAuth 的 OpenClaw 工具 |
| **沙箱感知** | 当工具上下文被沙箱化时禁用 |
| **加固** | 如果指定，lobsterPath 必须是绝对的；强制执行超时和输出限制 |

---

## 故障排除

| 问题 | 解决方案 |
|------|----------|
| lobster 子进程超时 | 增加 timeoutMs，或拆分长管道 |
| lobster 输出超过 maxStdoutBytes | 提高 maxStdoutBytes 或减小输出大小 |
| lobster 返回无效 JSON | 确保管道在工具模式下运行且只打印 JSON |
| lobster 失败 (code …) | 在终端中运行相同管道以检查 stderr |

---

## 了解更多

- [插件](/plugin)
- [插件工具创作](/plugins/agent-tools)

### 真实示例

一个"第二大脑"CLI + Lobster 管道，管理三个 Markdown  vault（个人、伴侣、共享）。

CLI 发出 JSON 用于统计、收件箱列表和过期扫描；Lobster 将这些命令链接成工作流，如每周回顾、收件箱分类、内存合并和共享任务同步，每个都有审批门。

- 讨论串: https://x.com/plattenschieber/status/2014508656335770033
- 仓库: https://github.com/bloomedai/brain-cli
