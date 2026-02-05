# 4. LLM Task 任务工具

> **原文**: https://docs.openclaw.ai/tools/llm-task  
> **最后更新**: 2026-02-04

## 概述

llm-task 是一个可选插件工具，运行 JSON-only LLM 任务并返回结构化输出（可选 JSON Schema 验证）。

这非常适合工作流引擎（如 Lobster）：你可以添加单个 LLM 步骤，而无需为每个工作流编写自定义 OpenClaw 代码。

---

## 启用插件

### 1. 启用插件

```json
{
  "plugins": {
    "entries": {
      "llm-task": { "enabled": true }
    }
  }
}
```

### 2. 添加到白名单

```json
{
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

## 配置（可选）

```json
{
  "plugins": {
    "entries": {
      "llm-task": {
        "enabled": true,
        "config": {
          "defaultProvider": "openai-codex",
          "defaultModel": "gpt-5.2",
          "defaultAuthProfileId": "main",
          "allowedModels": ["openai-codex/gpt-5.2"],
          "maxTokens": 800,
          "timeoutMs": 30000
        }
      }
    }
  }
}
```

### 配置字段

| 字段 | 说明 |
|------|------|
| `defaultProvider` | 默认提供者 |
| `defaultModel` | 默认模型 |
| `allowedModels` | 允许的模型列表（白名单） |
| `maxTokens` | 最大 token 数 |
| `timeoutMs` | 超时毫秒数 |

---

## 工具参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `prompt` | 字符串 (必需) | LLM 提示 |
| `input` | 任意 | 输入数据 |
| `schema` | 对象 | JSON Schema 验证 |
| `provider` | 字符串 | 提供者覆盖 |
| `model` | 字符串 | 模型覆盖 |
| `authProfileId` | 字符串 | 认证配置覆盖 |
| `temperature` | 数字 | 温度参数 |
| `maxTokens` | 数字 | 最大 token 数 |
| `timeoutMs` | 数字 | 超时毫秒数 |

---

## 输出

返回 `details.json` 包含解析后的 JSON（提供时根据 schema 验证）。

---

## 使用示例

### 在 Lobster 中使用

```bash
openclaw.invoke --tool llm-task --action json --args-json '{
  "prompt": "Given the input email, return intent and draft.",
  "input": {
    "subject": "Hello",
    "body": "Can you help?"
  },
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

---

## 安全说明

| 规则 | 说明 |
|------|------|
| **JSON-only** | 指示模型只输出 JSON |
| **无工具暴露** | 模型无法访问工具 |
| **输出信任** | 未验证时视为不可信 |
| **审批** | 副作用步骤前添加审批 |
