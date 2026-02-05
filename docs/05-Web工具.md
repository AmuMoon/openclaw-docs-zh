# 05-Web工具

> **原文**: https://docs.openclaw.ai/tools/web  
> **最后更新**: 2026-02-04

## 概述

OpenClaw 提供两个轻量级 Web 工具：

| 工具 | 功能 |
|------|------|
| **web_search** | 通过 Brave Search API（或 Perplexity Sonar）搜索网络 |
| **web_fetch** | HTTP 获取 + 可读内容提取（HTML → markdown/text） |

> **注意**：这些不是浏览器自动化。对于 JS 密集型网站或登录，请使用 Browser 工具。

---

## 工作原理

| 工具 | 流程 |
|------|------|
| **web_search** | 调用配置的提供者并返回结果。Brave 返回结构化结果。Perplexity 返回 AI 综合答案。结果按查询缓存 15 分钟。 |
| **web_fetch** | 执行普通 HTTP GET 并提取可读内容（HTML → markdown/text）。不执行 JavaScript。默认启用。 |

---

## 选择搜索提供者

| 提供者 | 优点 | 缺点 | API 密钥 |
|--------|------|------|----------|
| **Brave** (默认) | 快速、结构化结果、免费层级 | 传统搜索结果 | BRAVE_API_KEY |
| **Perplexity** | AI 综合答案、引文、实时搜索 | 需要访问 | OPENROUTER_API_KEY |

### Brave Search 设置

1. 在 [Brave Search API](https://brave.com/search/api/) 创建账户
2. 选择"Data for Search"计划并生成 API 密钥
3. 运行 `openclaw configure --section web` 存储密钥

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

---

## web_search

### 要求

- `tools.web.search.enabled` 必须为 true
- 需要 API 密钥（Brave 或 Perplexity）

### 参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `query` | 字符串 (必需) | 搜索查询 |
| `count` | 数字 | 结果数量 1-10 |
| `country` | 字符串 | 2字母国家代码 |
| `search_lang` | 字符串 | 搜索结果语言 |
| `freshness` | 字符串 | 按发现时间过滤 |

### 示例

```javascript
// 德语特定搜索
await web_search({
  query: "TV online schauen",
  count: 10,
  country: "DE",
  search_lang: "de"
});
```

---

## web_fetch

### 要求

- `tools.web.fetch.enabled` 必须为 true
- 可选 Firecrawl 回退

### 参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `url` | 字符串 (必需) | 目标 URL |
| `extractMode` | 字符串 | 提取模式：`markdown` 或 `text` |
| `maxChars` | 数字 | 截断长页面 |

### 行为说明

- 首先使用 Readability（主内容提取），然后是 Firecrawl
- Firecrawl 使用防机器人规避模式并默认缓存结果
- 响应默认缓存 15 分钟
