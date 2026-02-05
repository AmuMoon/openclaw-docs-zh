# 25-SOUL_Evil钩子

> **原文**: https://docs.openclaw.ai/hooks/soul-evil  
> **最后更新**: 2026-02-04

## SOUL Evil Hook

SOUL Evil hook 在清除窗口期间或随机用 SOUL_EVIL.md 替换注入的 SOUL.md 内容。

**它不修改磁盘上的文件**。

---

## 工作原理

当 `agent:bootstrap` 运行时，hook 可以替换内存中的 SOUL.md 内容（在系统提示组装之前）。

如果 `SOUL_EVIL.md` 缺失或为空，OpenClaw 记录警告并保留正常的 SOUL.md。

**子代理运行不包括 SOUL.md** 在其引导文件中，所以这个 hook 对子代理没有影响。

---

## 启用

```bash
openclaw hooks enable soul-evil
```

然后设置配置：

```json
{
  "hooks": {
    "internal": {
      "enabled": true,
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

在代理工作区根目录创建 `SOUL_EVIL.md`（在 `SOUL.md` 旁边）。

---

## 选项

| 选项 | 说明 | 默认值 |
|------|------|--------|
| `file` | 备用 SOUL 文件名 | SOUL_EVIL.md |
| `chance` | 每次运行使用 SOUL_EVIL.md 的随机概率（0-1） | 0.1 |
| `purge.at` | 每日清除开始时间（HH:mm，24小时制） | - |
| `purge.duration` | 窗口长度（如 30s, 10m, 1h） | - |

**优先级**：清除窗口优先于概率。

**时区**：当设置时使用 `agents.defaults.userTimezone`；否则使用主机时区。

---

## 示例配置

### 随机概率

```json
{
  "soul-evil": {
    "enabled": true,
    "file": "SOUL_EVIL.md",
    "chance": 0.1
  }
}
```

### 清除窗口

```json
{
  "soul-evil": {
    "enabled": true,
    "file": "SOUL_EVIL.md",
    "purge": {
      "at": "21:00",
      "duration": "15m"
    }
  }
}
```

### 两者结合

```json
{
  "soul-evil": {
    "enabled": true,
    "file": "SOUL_EVIL.md",
    "chance": 0.1,
    "purge": {
      "at": "21:00",
      "duration": "15m"
    }
  }
}
```

---

## 注意事项

- 不会在磁盘上写入或修改任何文件
- 如果 SOUL.md 不在引导列表中，hook 不执行任何操作
- 子代理不受影响
- 清除窗口优先于随机概率

---

## 相关文档

- [Hooks](/hooks)
