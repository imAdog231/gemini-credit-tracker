[English](./README.md) | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md)

# Google AI API Credit & Quota Monitor (`gemini-credit-tracker`)

A lightweight, agent-native **$10/month Google Gemini API credit & custom billing cycle monitor** across **OpenCode**, **Claude Code**, and **Codex CLI**.

<p align="center">
  <img src="./assets/preview-en.svg" alt="Gemini Credit Tracker Preview" width="760" />
</p>

---

## Install with Your AI Agent (1-Line Prompt)

No `install.sh` or `install.ps1` needed—just copy & paste this prompt to your AI coding agent (OpenCode, Claude Code, or Codex CLI):

```text
Please follow AGENT_INSTALL.md to install and configure https://github.com/RyanBNB/gemini-credit-tracker for my current environment.
```

---

## Key Features

- **Gemini-Only Filtering by Default**: Tracks only `provider: "google"` or models containing `gemini` so your OpenAI (ChatGPT plan), Anthropic, or free models never eat into your Gemini credit budget. (Switchable to `"all"` in config.)
- **Custom Monthly Reset Day (`1`–`31`)**: Google AI Pro's $10/month Gemini API credit resets on **the monthly anniversary of your first claim date**—not the 1st of the month. `gemini-credit init` defaults `resetDay` to today's date and automatically clamps day `29`–`31` on shorter months (e.g., Feb 28/29, Apr 30).
- **Trilingual Auto-Detection (`en` / `zh-TW` / `zh-CN`)**: Automatically detects OS/terminal locale (`locale: "auto"`), or can be overridden manually.
- **USD + Optional Local Currency**: Defaults to USD (`$10.00`), with optional `displayCurrency` conversion (e.g., `TWD`, `CNY`, `JPY`).
- **Unified CLI (`gemini-credit` / `gct`)**: Check remaining cycle days, progress bar, per-model/per-platform breakdown, and update settings from any terminal.

---

## Supported Platforms

| Platform | Integration Method | Real-time / Sync |
| --- | --- | --- |
| **OpenCode (V2)** | Native plugin (`dist/adapters/opencode.js`, `./tui`, `./gui-experimental`) | Real-time event tracking + TUI Toast + Desktop bottom bar |
| **Claude Code** | `Stop` hook + `statusLine` command (`gemini-credit hook claude-stop`) | Parses `~/.claude/projects/**/*.jsonl` |
| **Codex CLI** | `notify` hook (`gemini-credit hook codex-notify`) | Parses `~/.codex/sessions/**/*.jsonl` |

---

## Configuration Example (`~/.config/gemini-credit-tracker/config.json`)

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

> **Tip**: Update your billing reset day anytime with `gemini-credit config set resetDay 15`, or disable local currency with `gemini-credit config set displayCurrency none`.

---

## CLI Quick Reference

```bash
gemini-credit                 # Show current billing cycle status
gemini-credit init            # Initialize config.json (sets resetDay to today)
gemini-credit models          # Breakdown by model and platform
gemini-credit config show     # Print current configuration
gemini-credit config set resetDay 15
gemini-credit config set displayCurrency TWD:NT$:33
```

---

## License & Acknowledgments

- **MIT License** — see [LICENSE](./LICENSE).
- Adapted from [tongsh6/opencode-token-tracker](https://github.com/tongsh6/opencode-token-tracker) with multi-platform adapters, custom billing cycle reset logic, trilingual i18n, and Gemini-only credit filtering.
