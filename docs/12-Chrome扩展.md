# 12-Chrome扩展

> **原文**: https://docs.openclaw.ai/tools/chrome-extension  
> **最后更新**: 2026-02-04

## Chrome 扩展（浏览器中继）

OpenClaw Chrome 扩展让代理控制你现有的 Chrome 标签页（你正常的 Chrome 窗口），而不是启动单独的 openclaw 管理的 Chrome 配置文件。

**连接/断开**通过单个 Chrome 工具栏按钮完成。

---

## 工作原理

有三个部分：

1. **浏览器控制服务**（Gateway 或节点）：API，代理/工具调用
2. **本地中继服务器**（环回 CDP）：在控制服务器和中继之间桥接
3. **Chrome MV3 扩展**：使用 chrome.debugger 附加到活动标签页并将 CDP 消息管道传输到中继

OpenClaw 然后通过正常的浏览器工具界面控制附加的标签页（选择正确的配置文件）。

---

## 安装/加载（解压）

```bash
# 安装扩展到稳定的本地路径
openclaw browser extension install

# 打印安装的扩展目录路径
openclaw browser extension path
```

然后在 Chrome 中：
1. 打开 `chrome://extensions`
2. 启用"开发者模式"
3. 点击"加载解压的扩展"
4. 选择上面打印的目录
5. 固定扩展

---

## 更新（无构建步骤）

扩展随 OpenClaw 版本一起提供（作为静态文件）。没有单独的"构建"步骤。

升级 OpenClaw 后：
1. 重新运行 `openclaw browser extension install` 刷新安装的文件
2. 在 Chrome 中点击扩展上的"重新加载"

OpenClaw 附带一个名为 chrome 的内置浏览器配置文件，指向默认端口上的扩展中继。

---

## 使用方式

```bash
# CLI
openclaw browser --browser-profile chrome tabs

# 代理工具
browser with profile="chrome"
```

如果你想要不同的名称或不同的中继端口，创建你自己的配置文件：
```bash
openclaw browser create-profile \
  --name my-chrome \
  --driver extension \
  --cdp-url http://127.0.0.1:18792 \
  --color "#00AA00"
```

---

## 附加/断开（工具栏按钮）

1. 打开你想让 OpenClaw 控制的标签页
2. 点击扩展图标
3. 徽章显示 ON 时表示已附加
4. 再次点击以断开

---

## 徽章状态

| 状态 | 说明 |
|------|------|
| ON | 已附加；OpenClaw 可以控制该标签页 |
| … | 正在连接到本地中继 |
| ! | 中继不可达（最常见：此机器上未运行浏览器中继服务器） |

---

## 远程 Gateway（使用节点主机）

如果 Gateway 和 Chrome 在同一台机器上运行，它会在环回上启动浏览器控制服务并自动启动中继服务器。扩展与本地中继对话；CLI/工具调用去 Gateway。

**如果 Gateway 在另一台机器上运行**：在运行 Chrome 的机器上启动一个节点主机。Gateway 会将浏览器操作代理到该节点；扩展 + 中继保持在浏览器机器上本地。

---

## 沙箱（工具容器）

如果你的代理会话是沙箱化的（`agents.defaults.sandbox.mode != "off"`），浏览器工具可能受限：

- 默认情况下，沙箱会话通常以沙箱为目标（`target="sandbox"`），而不是你的主机 Chrome
- Chrome 扩展中继接管需要控制主机浏览器控制服务器

**选项**：

1. **最简单**：从非沙箱会话/代理使用扩展
2. **或者**允许沙箱会话的主机浏览器控制：

```json
{
  "agents": {
    "defaults": {
      "sandbox": {
        "browser": {
          "allowHostControl": true
        }
      }
    }
  }
}
```

---

## 安全影响（阅读）

这是强大且有风险的。把它想象成给模型"手控制你的浏览器"。

**扩展使用 Chrome 的调试器 API (`chrome.debugger`)**。附加时，模型可以：

- 在该标签页中点击/输入/导航
- 读取页面内容
- 访问标签页登录会话可以访问的任何内容

这不像专用的 openclaw 管理配置文件那样隔离。如果你附加到你的日常驱动程序配置文件/标签页，你就在授予对该账户状态的访问权限。

**建议**：

- 首选专用的 Chrome 配置文件（与你的个人浏览分开）
- 保持 Gateway 和任何节点主机仅限 tailnet；依赖 Gateway auth + 节点配对
- 避免通过 LAN (0.0.0.0) 暴露中继端口，避免 Funnel（公开）
- 中继阻止非扩展来源并要求内部认证令牌用于 CDP 客户端
