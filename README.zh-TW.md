[English](./README.md) | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md)

# Google AI API 贈金額度與自訂月重置監測工具 (`gemini-credit-tracker`)

專為 **Google AI Pro 每月 $10 USD 贈金** 設計的跨平台額度追蹤工具，支援 **OpenCode**、**Claude Code** 與 **Codex CLI**。

<p align="center">
  <img src="./assets/preview-zh-TW.svg" alt="Gemini 贈金額度追蹤器預覽" width="760" />
</p>

---

## 讓 AI Agent 自動幫你安裝（一句話 Prompt）

不需要手動執行安裝腳本，直接將這句話複製貼給你的 AI 助手（OpenCode、Claude Code 或 Codex CLI）：

```text
請依照 AGENT_INSTALL.md，幫我把 https://github.com/RyanBNB/gemini-credit-tracker 安裝並適配到我目前的環境
```

---

## 核心特色

- **預設僅計算 Google Gemini**：只統計 `provider` 為 `google` 或模型名稱包含 `gemini` 的紀錄，避免使用 OpenAI（ChatGPT 方案）、Claude 或免費模型時誤佔 Gemini 贈金。（可在設定檔改為 `"all"` 追蹤全部模型。）
- **自訂每月重置日（`1`–`31` 號）**：
  > **重要提醒**：Google AI Pro 的每月 $10 贈金是依照「**首次領取贈金的每月對應日**」發放重置（並非每月 1 號）。
  - 執行 `gemini-credit init` 時會自動將 `resetDay` 設為**安裝當天的日期**。
  - 若設為 `29`–`31` 號，遇到 2 月（28/29 天）或 30 天小月時會自動對齊該月最後一天。
- **三語系自動偵測（`en` / `zh-TW` / `zh-CN`）**：預設 `locale: "auto"`，依系統／終端機語系自動切換繁體中文、簡體中文或英文。
- **美元 + 選填當地幣別換算**：預設僅顯示美元（`$10.00`）；設定 `displayCurrency`（例如台幣 `TWD` / `NT$` / `33`）後即可同步顯示換算金額。
- **統一 CLI 指令（`gemini-credit` / `gct`）**：隨時查詢本期已用額度、剩餘天數、進度條、各模型與各平台明細。

---

## 支援平台

| 平台 | 整合方式 | 追蹤機制 |
| --- | --- | --- |
| **OpenCode (V2)** | 原生插件（`dist/adapters/opencode.js`、`./tui`、`./gui-experimental`） | 即時事件累計 + TUI Toast 通知 + Desktop 底部狀態列 |
| **Claude Code** | `Stop` Hook + `statusLine`（`gemini-credit hook claude-stop`） | 解析本機 `~/.claude/projects/**/*.jsonl` |
| **Codex CLI** | `notify` Hook（`gemini-credit hook codex-notify`） | 解析本機 `~/.codex/sessions/**/*.jsonl` |

---

## 設定檔範例（`~/.config/gemini-credit-tracker/config.json`）

```json
{
  "locale": "auto",
  "monthlyBudgetUsd": 10.0,
  "warnAt": 0.8,
  "resetDay": 6,
  "resetHour": 0,
  "displayCurrency": {
    "code": "TWD",
    "symbol": "NT$",
    "rate": 33
  },
  "filter": {
    "mode": "gemini",
    "providers": ["google"],
    "modelPattern": "gemini"
  }
}
```

> **提示**：隨時可用 `gemini-credit config set resetDay 15` 修改每月重置日，或用 `gemini-credit config set displayCurrency none` 關閉台幣換算。

---

## 常用 CLI 指令

```bash
gemini-credit                 # 查看目前計費週期額度狀態
gemini-credit init            # 以今日日期初始化 config.json（resetDay）
gemini-credit models          # 依模型與平台查看用量明細
gemini-credit config show     # 檢視目前設定
gemini-credit config set resetDay 15
gemini-credit config set displayCurrency TWD:NT$:33
```

---

## 授權與致謝

- **MIT License** — 詳見 [LICENSE](./LICENSE)。
- 本專案改編自 [tongsh6/opencode-token-tracker](https://github.com/tongsh6/opencode-token-tracker)，在此基礎上重構為支援多平台適配器、自訂月結重置日、三語系自動切換與 Gemini 專用額度篩選。
