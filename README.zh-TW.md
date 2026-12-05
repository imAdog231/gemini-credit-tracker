<div align="center">

<h1>Gemini Credit Tracker</h1>

<p><strong>專為 Google AI Pro 每月 $10 USD 贈金與自訂月重置日打造的跨平台額度監測工具（支援 OpenCode / Claude Code / Codex / Antigravity）</strong></p>

<p>
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT" />
  <img src="https://img.shields.io/badge/Platforms-OpenCode%20%7C%20Claude%20Code%20%7C%20Codex%20%7C%20Antigravity-2ea44f?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/i18n-EN%20%7C%20%E7%B9%81%E4%B8%AD%20%7C%20%E7%AE%80%E4%B8%AD-8957e5?style=flat-square" alt="Languages" />
  <a href="https://www.virustotal.com/gui/file/620cb00669d2daad10ce474678cdbdcc3466ef92df6bf8322712fc9f494b45af"><img src="https://img.shields.io/badge/VirusTotal%20v1.1.2-0%2F62%20Clean-2ea44f?style=flat-square" alt="VirusTotal v1.1.2: 0/62 Clean" /></a>
</p>

<p>
  <a href="./README.md">English</a> · <strong>繁體中文</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<br />

<img src="./assets/preview-zh-TW.svg" alt="Gemini 贈金額度追蹤器預覽" width="780" />

</div>

---

## 讓 AI Agent 自動幫你安裝

不需要手動執行安裝腳本，直接將這兩行提示詞複製貼給你的 AI 助手（OpenCode、Claude Code 或 Codex CLI）：

```text
請依照 AGENT_INSTALL.md，幫我把以下專案安裝並適配到目前環境：
https://github.com/imAdog231/gemini-credit-tracker
```

---

## 核心特色

| 功能特色 | 說明 |
| --- | --- |
| 🎯 **預設僅計入 Gemini** | 預設只計入 Google 官方 API 的 Gemini 用量，排除第三方及免費模型。 |
| 📅 **自訂每月重置日（`1`–`31`）** | `init` 預設以安裝當天為重置日，遇到 2 月或 30 天小月會自動對齊該月最後一天。 |
| 🌐 **三語系自動偵測** | 預設 `locale: "auto"`，依作業系統與終端機環境自動切換繁中、簡中或英文。 |
| 💱 **選填當地幣別換算** | 預設顯示美元（`$10.00`），可設定 `displayCurrency` 同步顯示台幣（如 `NT$`）。 |
| 🧩 **三大平台共用帳本** | OpenCode、Claude Code、Codex CLI 與 Antigravity 寫入同一份本機用量紀錄，統一累計額度。 |
| ⚡ **統一查詢指令（`gct`）** | 隨時透過 `gemini-credit` 或 `gct` 查看本期進度條、剩餘天數與模型明細。 |

---

## 支援平台

| 平台 | 整合方式 | 追蹤機制 | 狀態 |
| --- | --- | --- | --- |
| **OpenCode (V2)** | 原生插件（`opencode`、`tui`、`gui-experimental`） | 即時事件累計 + TUI Toast + Desktop 底部狀態列 | ✅ 支援 |
| **Claude Code** | `Stop` Hook + `statusLine` 指令 | 解析本機 `~/.claude/projects/**/*.jsonl` | ✅ 支援 |
| **Codex CLI** | `notify` Hook（`codex-notify`） | 解析本機 `~/.codex/sessions/**/*.jsonl` | ✅ 支援 |
| **Antigravity CLI (`agy`)** | `agy-pro` / `agy-api` / `agy-auto` 範本 | 非互動提示詞支援 Pro 優先與配額備援；僅在 API／備援模式成功時記帳 | ✅ 支援 |
| **Antigravity Desktop** | 共用 `gemini-credit` / `gct` 指令 | 透過 CLI 查詢統一帳本（桌面版無原生計費切換 Hook） | 🟡 CLI |

---

## 設定檔與欄位說明

設定檔路徑：`~/.config/gemini-credit-tracker/config.json`

```json
{
  "locale": "auto",
  "monthlyBudgetUsd": 10.0,
  "warnAt": 0.8,
  "resetDay": 6,
  "displayCurrency": { "code": "TWD", "symbol": "NT$", "rate": 33 },
  "filter": { "mode": "gemini", "providers": ["google"], "modelPattern": "gemini" }
}
```

| 欄位名稱 | 預設值 | 說明 |
| --- | --- | --- |
| `resetDay` | 當天日期（`1`–`31`） | 每月贈金重置日；遇到小月或 2 月會自動對齊月底。 |
| `monthlyBudgetUsd` | `10.0` | 每期預算上限（美元）。 |
| `displayCurrency` | *（未啟用）* | 選填當地幣別換算（例如 `TWD:NT$:33`）。 |
| `locale` | `"auto"` | 顯示語系：`"auto"`、`"zh-TW"`、`"zh-CN"` 或 `"en"`。 |

> [!TIP]
> Google AI Pro 的每月 $10 贈金是依照「**首次領取贈金的每月對應日**」計算完整一個月（非每月 1 號）。若發放日不同，可隨時執行 `gemini-credit config set resetDay <日期>` 調整。

---

## 常用 CLI 指令

```bash
gemini-credit                 # 查看目前計費週期額度狀態
gemini-credit init            # 以今日日期初始化設定檔（resetDay）
gemini-credit models          # 依模型與平台查看用量明細
gemini-credit config set resetDay 15
gemini-credit config set displayCurrency TWD:NT$:33
```

---

## 安全與驗證

- **依賴套件稽核**：`npm audit --omit=dev` — `0 vulnerabilities`
- **防毒掃描（`v1.1.2`）**：`gemini-credit-tracker-1.1.2.tgz` 檢出率 `0/62`（Clean）— [查看 VirusTotal 公開掃描報告](https://www.virustotal.com/gui/file/620cb00669d2daad10ce474678cdbdcc3466ef92df6bf8322712fc9f494b45af)
- **發布包 SHA-256（`v1.1.2`）**：`620cb00669d2daad10ce474678cdbdcc3466ef92df6bf8322712fc9f494b45af`（可對照 [v1.1.2 Release](https://github.com/imAdog231/gemini-credit-tracker/releases/tag/v1.1.2) 的 `gemini-credit-tracker-1.1.2.tgz.sha256` 校驗）

---

## 授權與致謝

- 本專案採用 **MIT License** 授權 — 詳見 [LICENSE](./LICENSE)。
- 改編自 [tongsh6/opencode-token-tracker](https://github.com/tongsh6/opencode-token-tracker)，在此基礎上重構為支援多平台適配器、自訂月結重置日、三語系自動切換與 Gemini 專用額度篩選。
