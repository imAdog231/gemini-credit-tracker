<div align="center">

<h1>Gemini Credit Tracker</h1>

<p><strong>Google Gemini API $10/month credit &amp; custom billing cycle monitor for OpenCode, Claude Code, Codex &amp; Antigravity</strong></p>

<p>
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT" />
  <img src="https://img.shields.io/badge/Platforms-OpenCode%20%7C%20Claude%20Code%20%7C%20Codex%20%7C%20Antigravity-2ea44f?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/i18n-EN%20%7C%20%E7%B9%81%E4%B8%AD%20%7C%20%E7%AE%80%E4%B8%AD-8957e5?style=flat-square" alt="Languages" />
  <a href="https://www.virustotal.com/gui/file/620cb00669d2daad10ce474678cdbdcc3466ef92df6bf8322712fc9f494b45af"><img src="https://img.shields.io/badge/VirusTotal%20v1.1.2-0%2F62%20Clean-2ea44f?style=flat-square" alt="VirusTotal v1.1.2: 0/62 Clean" /></a>
</p>

<p>
  <strong>English</strong> · <a href="./README.zh-TW.md">繁體中文</a> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<br />

<img src="./assets/preview-en.svg" alt="Gemini Credit Tracker Preview" width="780" />

</div>

---

## Install with Your AI Agent

No `install.sh` or `install.ps1` needed. Copy and paste this 2-line prompt to your AI coding agent:

```text
Follow AGENT_INSTALL.md to install and configure
https://github.com/imAdog231/gemini-credit-tracker for my environment.
```

---

## Key Features

| Feature | Description |
| --- | --- |
| 🎯 **Gemini-Only Filtering** | Counts Gemini models on the official Google API by default; third-party and free usage is excluded. |
| 📅 **Custom Reset Day (`1`–`31`)** | Defaults `resetDay` to your install date and automatically clamps days `29`–`31` on shorter months (e.g., Feb 28/29). |
| 🌐 **Trilingual Auto-Detect** | Auto-detects OS/terminal locale (`en`, `zh-TW`, `zh-CN`) or accepts manual override. |
| 💱 **Optional Local Currency** | Displays USD (`$10.00`) by default, with optional `displayCurrency` conversion (e.g., `TWD`, `CNY`, `JPY`). |
| 🧩 **Multi-Platform Adapters** | Shares one unified ledger and config across OpenCode, Claude Code, Codex CLI, and Antigravity. |
| ⚡ **Unified CLI (`gct`)** | Check remaining days, progress bar, and per-model/per-platform stats via `gemini-credit` or `gct`. |

---

## Supported Platforms

| Platform | Integration | How It Tracks | Status |
| --- | --- | --- | --- |
| **OpenCode (V2)** | Native plugin (`opencode`, `tui`, `gui-experimental`) | Real-time events + TUI Toast + Desktop bottom bar | ✅ Ready |
| **Claude Code** | `Stop` hook + `statusLine` command | Parses `~/.claude/projects/**/*.jsonl` | ✅ Ready |
| **Codex CLI** | `notify` hook (`codex-notify`) | Parses `~/.codex/sessions/**/*.jsonl` | ✅ Ready |
| **Antigravity CLI (`agy`)** | `agy-pro` / `agy-api` / `agy-auto` templates | Pro-first quota fallback for headless prompts; only successful API/fallback runs are recorded | ✅ Ready |
| **Antigravity Desktop** | Shared `gemini-credit` / `gct` CLI | Monitors unified ledger via CLI (no native billing-switch hook in Desktop app) | 🟡 CLI |

---

## Configuration

Config file location: `~/.config/gemini-credit-tracker/config.json`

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

| Field | Default | Description |
| --- | --- | --- |
| `resetDay` | Today (`1`–`31`) | Monthly billing reset day; clamps to month-end on short months. |
| `monthlyBudgetUsd` | `10.0` | Monthly credit limit in USD. |
| `displayCurrency` | *(omitted)* | Optional local currency display (e.g., `TWD:NT$:33`). |
| `locale` | `"auto"` | UI language: `"auto"`, `"en"`, `"zh-TW"`, or `"zh-CN"`. |

> [!TIP]
> Google AI Pro's $10/month Gemini API credit resets on the **monthly anniversary of your first claim date**—not on the 1st of the month. Update it anytime with `gemini-credit config set resetDay <day>`.

---

## CLI Quick Reference

```bash
gemini-credit                 # Show current billing cycle status
gemini-credit init            # Initialize config (sets resetDay to today)
gemini-credit models          # Breakdown by model and platform
gemini-credit config set resetDay 15
gemini-credit config set displayCurrency TWD:NT$:33
```

---

## Security & Verification

- **Dependency Audit**: `npm audit --omit=dev` — `0 vulnerabilities`
- **Antivirus Scan (`v1.1.2`)**: `0/62` detections (Clean) on `gemini-credit-tracker-1.1.2.tgz` — [View Public VirusTotal Report](https://www.virustotal.com/gui/file/620cb00669d2daad10ce474678cdbdcc3466ef92df6bf8322712fc9f494b45af)
- **Package SHA-256 (`v1.1.2`)**: `620cb00669d2daad10ce474678cdbdcc3466ef92df6bf8322712fc9f494b45af` (verify against `gemini-credit-tracker-1.1.2.tgz.sha256` on the [v1.1.2 Release](https://github.com/imAdog231/gemini-credit-tracker/releases/tag/v1.1.2))

---

## License & Acknowledgments

- Licensed under the **MIT License** — see [LICENSE](./LICENSE).
- Adapted from [tongsh6/opencode-token-tracker](https://github.com/tongsh6/opencode-token-tracker), re-architected with multi-platform adapters, custom billing cycle resets, trilingual i18n, and Gemini-only credit filtering.
