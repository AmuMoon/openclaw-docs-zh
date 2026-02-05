# 23-Zalo个人插件

> **原文**: https://docs.openclaw.ai/plugins/zalouser  
> **最后更新**: 2026-02-04

## Zalo Personal 插件

Zalo Personal 插件为 OpenClaw 添加 Zalo 即时通讯支持。

---

## 安装

```bash
openclaw plugins install @openclaw/zalouser
```

---

## 配置

在 `plugins.entries.zalouser.config` 下配置：

```json
{
  "plugins": {
    "entries": {
      "zalouser": {
        "enabled": true,
        "config": {
          "phoneNumber": "+841234567890"
        }
      }
    }
  }
}
```

---

## 使用

插件启用后，Zalo Personal 会作为消息渠道出现，你可以像使用其他渠道一样发送和接收消息。

---

## 注意事项

- 需要有效的 Zalo 账户
- 某些功能可能因 Zalo API 限制而有所不同
- 建议测试消息发送和接收功能
