# 20-ClawHub

> **原文**: https://docs.openclaw.ai/tools/clawhub  
> **最后更新**: 2026-02-04

## ClawHub

ClawHub 是 OpenClaw 的公共技能注册表。

浏览：https://clawhub.com

---

## 常用命令

```bash
# 安装技能到工作区
clawhub install

# 更新所有安装的技能
clawhub update --all

# 同步
clawhub sync --all
```

---

## 安装位置

默认情况下，ClawHub 安装到 `./skills`（在你当前工作目录下），或回退到配置的 OpenClaw 工作区。OpenClaw 在下一个会话中拾取它作为 `<workspace>/skills`。

---

## 功能

- 浏览可用技能
- 安装/更新技能
- 发布自己的技能
- 同步技能配置
