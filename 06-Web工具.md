# 6. Web 工具

> **原文**: https://docs.openclaw.ai/tools/web  
> **最后更新**: 2026-02-04

## 概述

OpenClaw 提供两个轻量级 Web 工具：

| 工具 | 功能 |
|------|------|
| **web_search** | 通过 Brave Search API（或 Perplexity Sonar）搜索网络 |
| **web_fetch** | HTTP 获取 + 可读内容提取（HTML → markdown/text） |

> **注意**：这些不是浏览器自动化。对于 JS 密集型网站或登录，请使用 [Browser 工具](/tools/browser)。

---

## 工作原理

| 工具 | 流程 |
|------|------|
| **web_search** | 调用配置的提供者并返回结果。Brave 返回结构化结果（标题、URL、片段）。Perplexity 返回带有实时网络搜索引用的 AI 综合答案。结果按查询缓存 15 分钟。 |
| **web_fetch** | 执行普通 HTTP GET 并提取可读内容（HTML → markdown/text）。不执行 JavaScript。默认启用（除非显式禁用）。 |

---

## 选择搜索提供者

| 提供者 | 优点 | 缺点 | API 密钥 |
|--------|------|------|----------|
| **Brave** (默认) | 快速、结构化结果、免费层级 | 传统搜索结果 | BRAVE_API_KEY |
| **Perplexity** | AI 综合答案、引文、实时搜索 | 需要 Perplexity 或 OpenRouter 访问 | OPENROUTER_API_KEY 或 PERPLEXITY_API_KEY |

### Brave Search 设置

见 [Brave Search 设置](/brave-search)。

### Perplexity Sonar 设置

```json
{
  "tools": {
    "web": {
      "search": {
        "provider": "perplexity",
        "perplexity": {
          "apiKey": "sk-or-v1-...",
          "baseUrl": "https://openrouter.ai/api/v1",
          "model": "perplexity/sonar-pro"
        }
      }
    }
  }
}
```

### 可用 Perplexity 模型

| 模型 | 说明 | 适合 |
|------|------|------|
| `perplexity/sonar` | 带网络搜索的快速问答 | 快速查找 |
| `perplexity/sonar-pro` (默认) | 带网络搜索的多步推理 | 复杂问题 |
| `perplexity/sonar-reasoning-pro` | 思维链分析 | 深度研究 |

---

## 获取 Brave API 密钥

1. 在 [https://brave.com/search/api/](https://brave.com/search/api/) 创建 Brave Search API 账户
2. 在仪表板中，选择"Data for Search"计划（不是"Data for AI"）并生成 API 密钥
3. 运行 `openclaw configure --section web` 将密钥存储在配置中（推荐），或设置环境变量 `BRAVE_API_KEY`

### 设置密钥位置（推荐）

**推荐**：运行 `openclaw configure --section web`。它将密钥存储在 `~/.openclaw/openclaw.json` 下的 `tools.web.search.apiKey`。

**环境替代方案**：在 Gateway 进程环境中设置 `BRAVE_API_KEY`。对于 gateway 安装，放在 `~/.openclaw/.env`（或你的服务环境）中。

---

## 使用 Perplexity（直接或通过 OpenRouter）

Perplexity Sonar 模型具有内置网络搜索功能，并返回带有引用的 AI 综合答案。

### 获取 OpenRouter API 密钥

1. 在 [https://openrouter.ai/](https://openrouter.ai/) 创建账户
2. 添加积分（支持加密货币、预付或信用卡）
3. 在账户设置中生成 API 密钥

### 设置 Perplexity 搜索

```json
{
  "tools": {
    "web": {
      "search": {
        "enabled": true,
        "provider": "perplexity",
        "perplexity": {
          "apiKey": "sk-or-v1-...",
          "baseUrl": "https://openrouter.ai/api/v1",
          "model": "perplexity/sonar-pro"
        }
      }
    }
  }
}
```

**环境替代方案**：在 Gateway 进程环境中设置 `OPENROUTER_API_KEY` 或 `PERPLEXITY_API_KEY`。

**Base URL 自动选择**：
- `PERPLEXITY_API_KEY` 或 `pplx-...` → `https://api.perplexity.ai`
- `OPENROUTER_API_KEY` 或 `sk-or-...` → `https://openrouter.ai/api/v1`
- 未知密钥格式 → OpenRouter（安全回退）

---

## web_search

使用配置的提供者搜索网络。

### 要求

- `tools.web.search.enabled` 必须不为 false（默认：启用）
- 你的选择提供者的 API 密钥：
  - Brave: `BRAVE_API_KEY` 或 `tools.web.search.apiKey`
  - Perplexity: `OPENROUTER_API_KEY`、`PERPLEXITY_API_KEY` 或 `tools.web.search.perplexity.apiKey`

### 配置

```json
{
  "tools": {
    "web": {
      "search": {
        "enabled": true,
        "apiKey": "BRAVE_API_KEY_HERE",
        "maxResults": 5,
        "timeoutSeconds": 30,
        "cacheTtlMinutes": 15
      }
    }
  }
}
```

### 工具参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `query` | 字符串 (必需) | 搜索查询 |
| `count` | 数字 | 结果数量 1-10（默认从配置） |
| `country` | 字符串 | 2字母国家代码（如 "DE", "US", "ALL"） |
| `search_lang` | 字符串 | 搜索结果的 ISO 语言代码（如 "de", "en", "fr"） |
| `ui_lang` | 字符串 | UI 元素的 ISO 语言代码 |
| `freshness` | 字符串 | 按发现时间过滤（Brave only）：`pd`、`pw`、`pm`、`py` 或 `YYYY-MM-DDtoYYYY-MM-DD` |

### 示例

```javascript
// 德语特定搜索
await web_search({
  query: "TV online schauen",
  count: 10,
  country: "DE",
  search_lang: "de"
});

// 法语搜索 + 法语 UI
await web_search({
  query: "actualités",
  country: "FR",
  search_lang: "fr",
  ui_lang: "fr"
});

// 最近结果（过去一周）
await web_search({
  query: "TMBG interview",
  freshness: "pw"
});
```

---

## web_fetch

获取 URL 并提取可读内容。

### 要求

- `tools.web.fetch.enabled` 必须不为 false（默认：启用）
- 可选 Firecrawl 回退：设置 `tools.web.fetch.firecrawl.apiKey` 或 `FIRECRAWL_API_KEY`

### 配置

```json
{
  "tools": {
    "web": {
      "fetch": {
        "enabled": true,
        "maxChars": 50000,
        "maxCharsCap": 50000,
        "timeoutSeconds": 30,
        "cacheTtlMinutes": 15,
        "maxRedirects": 3,
        "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "readability": true,
        "firecrawl": {
          "enabled": true,
          "apiKey": "FIRECRAWL_API_KEY_HERE",
          "baseUrl": "https://api.firecrawl.dev",
          "onlyMainContent": true,
          "maxAgeMs": 86400000,
          "timeoutSeconds": 60
        }
      }
    }
  }
}
```

### 工具参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `url` | 字符串 (必需) | 目标 URL（仅 http/https） |
| `extractMode` | 字符串 | 提取模式：`markdown` 或 `text` |
| `maxChars` | 数字 | 截断长页面 |

### 行为说明

| 规则 | 说明 |
|------|------|
| **提取流程** | web_fetch 首先使用 Readability（主内容提取），然后是 Firecrawl（如果配置）。如果两者都失败，工具返回错误。 |
| **Firecrawl** | Firecrawl 请求使用防机器人规避模式并默认缓存结果。 |
| **User-Agent** | web_fetch 默认发送类 Chrome User-Agent 和 Accept-Language；需要时覆盖 userAgent。 |
| **安全限制** | web_fetch 阻止私有/内部主机名并重新检查重定向（用 maxRedirects 限制）。 |
| **字符限制** | maxChars 被钳制到 `tools.web.fetch.maxCharsCap`。 |
| **最佳实践** | web_fetch 是尽力提取；某些网站需要 browser 工具。 |
| **缓存** | 响应被缓存（默认 15 分钟）以减少重复获取。 |
| **工具配置** | 如果使用工具配置集/白名单，添加 `web_search`/`web_fetch` 或 `group:web`。 |

见 [Firecrawl](/tools/firecrawl) 了解密钥设置和服务详情。
