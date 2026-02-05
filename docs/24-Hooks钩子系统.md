# 24-Hooks钩子系统

> **原文**: https://docs.openclaw.ai/hooks  
> **最后更新**: 2026-02-04

## Hooks

Hooks 提供了一个可扩展的事件驱动系统，用于自动化代理命令和事件的响应。Hooks 自动从目录中发现，类似于 OpenClaw 中技能的工作方式。

---

## 两种 Hook 类型

1. **Hooks（本文档）**：当代理事件发生时在 Gateway 内部运行
2. **Webhooks**：外部 HTTP webhooks，让其他系统触发 OpenClaw 中的工作

Hooks 也可以捆绑在插件中。

---

## 常用场景

- 重置会话时保存内存快照
- 保存所有命令的审计日志
- 当会话开始或结束时触发自定义自动化
- 将文件写入代理工作区或在事件触发时调用外部 API

---

## 捆绑的 Hooks

OpenClaw 附带四个自动发现的捆绑 Hooks：

| Hook | 功能 |
|------|------|
| 💾 **session-memory** | 当你发出 `/new` 时将会话上下文保存到你的代理工作区 |
| 📝 **command-logger** | 将所有命令事件记录到 `~/.openclaw/logs/commands.log` |
| 🚀 **boot-md** | Gateway 启动时运行 BOOT.md |
| 😈 **soul-evil** | 在清除窗口期间或随机用 SOUL_EVIL.md 替换注入的 SOUL.md 内容 |

---

## CLI 命令

```bash
# 列出所有 Hooks
openclaw hooks list

# 启用 Hook
openclaw hooks enable session-memory

# 查看 Hook 状态
openclaw hooks check

# 获取详细信息
openclaw hooks info session-memory
```

---

## Hook 结构

每个 Hook 是一个目录：

```
my-hook/
├── HOOK.md       # 元数据 + 文档
└── handler.ts    # 处理器实现
```

### HOOK.md 格式

```markdown
---
name: my-hook
description: "Short description"
metadata:
  {
    "openclaw": {
      "emoji": "🔗",
      "events": ["command:new"],
      "requires": {
        "bins": ["node"]
      }
    }
  }
---

# My Hook

详细文档...
```

### 元数据字段

| 字段 | 说明 |
|------|------|
| `emoji` | CLI 显示的表情符号 |
| `events` | 监听的事件数组 |
| `requires.bins` | 必需的二进制文件 |
| `requires.env` | 必需的环境变量 |
| `requires.config` | 必需的配置文件路径 |
| `requires.os` | 必需的操作系统 |

### handler.ts 示例

```typescript
import type { HookHandler } from "../../src/hooks/hooks.js";

const handler: HookHandler = async (event) => {
  // 只在 'new' 命令时触发
  if (event.type !== "command" || event.action !== "new") {
    return;
  }
  
  console.log(`[my-hook] New command triggered`);
  console.log(` Session: ${event.sessionKey}`);
  
  // 你的自定义逻辑
  
  // 可选：向用户发送消息
  event.messages.push("✨ My hook executed!");
};

export default handler;
```

---

## 事件类型

### 命令事件

| 事件 | 说明 |
|------|------|
| `command:new` | 当发出 `/new` 命令时 |
| `command:reset` | 当发出 `/reset` 命令时 |
| `command:stop` | 当发出 `/stop` 命令时 |

### 代理事件

| 事件 | 说明 |
|------|------|
| `agent:bootstrap` | 在工作区引导文件注入之前 |

### Gateway 事件

| 事件 | 说明 |
|------|------|
| `gateway:startup` | Gateway 启动后 |

---

## 创建自定义 Hooks

### 1. 选择位置

| 优先级 | 位置 |
|--------|------|
| 最高 | 工作区 Hooks (`/hooks/`) |
| 中 | 托管 Hooks (`~/.openclaw/hooks/`) |
| 最低 | 捆绑 Hooks |

### 2. 创建目录结构

```bash
mkdir -p ~/.openclaw/hooks/my-hook
cd ~/.openclaw/hooks/my-hook
```

### 3. 创建 HOOK.md

```markdown
---
name: my-hook
description: "Does something useful"
metadata: { "openclaw": { "emoji": "🎯", "events": ["command:new"] } }
---

# My Custom Hook

这个 Hook 在你发出 `/new` 时做一些有用的事情。
```

### 4. 创建 handler.ts

```typescript
import type { HookHandler } from "../../src/hooks/hooks.js";

const handler: HookHandler = async (event) => {
  if (event.type !== "command" || event.action !== "new") {
    return;
  }
  console.log("[my-hook] Running!");
};

export default handler;
```

### 5. 启用并测试

```bash
# 验证 Hook 被发现
openclaw hooks list

# 启用
openclaw hooks enable my-hook

# 重启 Gateway
# 触发事件
```

---

## 捆绑 Hooks 详解

### session-memory

**功能**：当发出 `/new` 时将会话上下文保存到内存。

```bash
openclaw hooks enable session-memory
```

输出位置：`<工作区>/memory/YYYY-MM-DD-slug.md`

### command-logger

**功能**：将所有命令事件记录到集中审计文件。

```bash
openclaw hooks enable command-logger
```

输出文件：`~/.openclaw/logs/commands.log`

### soul-evil

**功能**：在清除窗口期间或随机用 SOUL_EVIL.md 替换注入的 SOUL.md 内容。

```bash
openclaw hooks enable soul-evil
```

配置：
```json
{
  "hooks": {
    "internal": {
      "entries": {
        "soul-evil": {
          "enabled": true,
          "file": "SOUL_EVIL.md",
          "chance": 0.1,
          "purge": { "at": "21:00", "duration": "15m" }
        }
      }
    }
  }
}
```

### boot-md

**功能**：Gateway 启动时运行 BOOT.md。

```bash
openclaw hooks enable boot-md
```

---

## 最佳实践

### 保持处理器快速

```typescript
// ✓ 好 - 异步工作，立即返回
const handler: HookHandler = async (event) => {
  void processInBackground(event);
};

// ✗ 坏 - 阻塞命令处理
const handler: HookHandler = async (event) => {
  await slowDatabaseQuery(event);
};
```

### 优雅处理错误

```typescript
const handler: HookHandler = async (event) => {
  try {
    await riskyOperation(event);
  } catch (err) {
    console.error("[my-handler] Failed:", err);
  }
};
```

### 早期过滤事件

```typescript
const handler: HookHandler = async (event) => {
  if (event.type !== "command" || event.action !== "new") {
    return;
  }
  // 你的逻辑
};
```

### 使用特定事件键

```markdown
metadata: { "openclaw": { "events": ["command:new"] } }  # 具体
metadata: { "openclaw": { "events": ["command"] } }           # 通用 - 更多开销
```

---

## 故障排除

### Hook 未被发现

```bash
ls -la ~/.openclaw/hooks/my-hook/
# 应该显示：HOOK.md, handler.ts

openclaw hooks list
```

### Hook 不符合条件

```bash
openclaw hooks info my-hook
# 查看缺少的要求
```

### Hook 未执行

1. 验证 Hook 已启用：
```bash
openclaw hooks list
```

2. 重启 Gateway

3. 检查日志：
```bash
tail -f ~/.openclaw/gateway.log | grep hook
```

---

## 架构

### 核心组件

- `src/hooks/types.ts`：类型定义
- `src/hooks/workspace.ts`：目录扫描和加载
- `src/hooks/frontmatter.ts`：HOOK.md 元数据解析
- `src/hooks/config.ts`：合格性检查
- `src/hooks/loader.ts`：动态模块加载器

### 发现流程

```
Gateway 启动
    ↓
扫描目录
    ↓
解析 HOOK.md
    ↓
检查合格性
    ↓
加载处理器
    ↓
注册事件
```

---

## 相关文档

- [CLI 参考：hooks](/cli/hooks)
- [捆绑 Hooks README](https://github.com/openclaw/openclaw/tree/main/src/hooks/bundled)
- [Webhook Hooks](/automation/webhook)
- [配置](/gateway/configuration#hooks)
