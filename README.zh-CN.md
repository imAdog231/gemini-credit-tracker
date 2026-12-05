<div align="center">

<h1>Gemini Credit Tracker</h1>

<p><strong>专为 Google AI Pro 每月 $10 USD 赠金与自定义月重置日打造的跨平台额度监测工具（支持 OpenCode / Claude Code / Codex / Antigravity）</strong></p>

<p>
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT" />
  <img src="https://img.shields.io/badge/Platforms-OpenCode%20%7C%20Claude%20Code%20%7C%20Codex%20%7C%20Antigravity-2ea44f?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/i18n-EN%20%7C%20%E7%B9%81%E4%B8%AD%20%7C%20%E7%AE%80%E4%B8%AD-8957e5?style=flat-square" alt="Languages" />
</p>

<p>
  <a href="./README.md">English</a> · <a href="./README.zh-TW.md">繁體中文</a> · <strong>简体中文</strong>
</p>

<br />

<img src="./assets/preview-zh-CN.svg" alt="Gemini 赠金额度追踪器预览" width="780" />

</div>

---

## 让 AI Agent 自动帮你安装

无需手动运行安装脚本，直接将这两行提示词复制粘贴给你的 AI 助手（OpenCode、Claude Code 或 Codex CLI）：

```text
请依照 AGENT_INSTALL.md，帮我将以下项目安装并适配到当前环境：
https://github.com/imAdog231/gemini-credit-tracker
```

---

## 核心特性

| 功能特性 | 说明 |
| --- | --- |
| 🎯 **默认仅统计 Gemini** | 仅计入 `google` / `gemini` 用量，避免 OpenAI（ChatGPT 方案）或 Claude 误占赠金。 |
| 📅 **自定义每月重置日（`1`–`31`）** | `init` 默认以安装当天为重置日，遇到 2 月或 30 天小月时自动对齐当月最后一天。 |
| 🌐 **三语系自动检测** | 默认 `locale: "auto"`，根据操作系统与终端环境自动切换简中、繁中或英文。 |
| 💱 **可选本地货币换算** | 默认显示美元（`$10.00`），可配置 `displayCurrency` 同步显示人民币（如 `¥`）。 |
| 🧩 **三大平台共用账本** | OpenCode、Claude Code 与 Codex CLI 写入同一份本地用量记录，统一累计额度。 |
| ⚡ **统一查询命令（`gct`）** | 随时通过 `gemini-credit` 或 `gct` 查看本期进度条、剩余天数与模型明细。 |

---

## 支持平台

| 平台 | 集成方式 | 追踪机制 | 状态 |
| --- | --- | --- | --- |
| **OpenCode (V2)** | 原生插件（`opencode`、`tui`、`gui-experimental`） | 实时事件累计 + TUI Toast + Desktop 底部状态栏 | ✅ 支持 |
| **Claude Code** | `Stop` Hook + `statusLine` 命令 | 解析本地 `~/.claude/projects/**/*.jsonl` | ✅ 支持 |
| **Codex CLI** | `notify` Hook（`codex-notify`） | 解析本地 `~/.codex/sessions/**/*.jsonl` | ✅ 支持 |
| **Antigravity CLI (`agy`)** | `agy-pro` / `agy-api` / `agy-auto` 模板 | Pro 优先＋API Key 自动备援（仅记录赠金消耗；无法获取精确 Token 时按字符数估算） | ✅ 支持 |
| **Antigravity Desktop** | 共用 `gemini-credit` / `gct` 命令 | 通过 CLI 查询统一账本（桌面版无原生计费切换 Hook） | 🟡 CLI |

---

## 配置文件与字段说明

配置文件路径：`~/.config/gemini-credit-tracker/config.json`

```json
{
  "locale": "auto",
  "monthlyBudgetUsd": 10.0,
  "warnAt": 0.8,
  "resetDay": 6,
  "displayCurrency": { "code": "CNY", "symbol": "¥", "rate": 7.2 },
  "filter": { "mode": "gemini", "providers": ["google"], "modelPattern": "gemini" }
}
```

| 字段名称 | 默认值 | 说明 |
| --- | --- | --- |
| `resetDay` | 当天日期（`1`–`31`） | 每月赠金重置日；遇到小月或 2 月自动对齐月底。 |
| `monthlyBudgetUsd` | `10.0` | 每期预算上限（美元）。 |
| `displayCurrency` | *（未启用）* | 可选本地货币换算（例如 `CNY:¥:7.2`）。 |
| `locale` | `"auto"` | 显示语言：`"auto"`、`"zh-CN"`、`"zh-TW"` 或 `"en"`。 |

> [!TIP]
> Google AI Pro 的每月 $10 赠金按“**首次领取赠金的每月对应日**”计算完整一个月（非每月 1 号）。若发放日不同，可随时运行 `gemini-credit config set resetDay <日期>` 调整。

---

## 常用 CLI 命令

```bash
gemini-credit                 # 查看当前计费周期额度状态
gemini-credit init            # 以今日日期初始化配置文件（resetDay）
gemini-credit models          # 按模型与平台查看用量明细
gemini-credit config set resetDay 15
gemini-credit config set displayCurrency CNY:¥:7.2
```

---

## 开源协议与致谢

- 本项目采用 **MIT License** 开源协议 — 详见 [LICENSE](./LICENSE)。
- 改编自 [tongsh6/opencode-token-tracker](https://github.com/tongsh6/opencode-token-tracker)，在此基础上重构为支持多平台适配器、自定义月结重置日、三语系自动切换与 Gemini 专用额度筛选。
