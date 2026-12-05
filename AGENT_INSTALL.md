# Agent-Native Installation Guide (`gemini-credit-tracker`)

This document is designed for AI coding agents (OpenCode, Claude Code, Codex CLI) to automatically install, build, and configure `gemini-credit-tracker` for the user's environment.

## Step 1: Detect Environment
1. **Detect OS**:
   - Windows: use `%USERPROFILE%\.config\...` (or `$env:USERPROFILE\.config\...` in PowerShell).
   - macOS / Linux: use `~/.config/...`.
2. **Detect Active AI Tool(s)**:
   - **OpenCode**: check if `~/.config/opencode/opencode.json` (or `opencode.jsonc`) exists, or run `opencode --version` (or check Desktop CLI path).
     - Note: `gemini-credit-tracker` targets OpenCode V2 (`>= 2.0.25`).
   - **Claude Code**: check if `~/.claude/settings.json` exists or `claude --version` succeeds.
   - **Codex CLI**: check if `~/.codex/config.toml` exists or `codex --version` succeeds.

## Step 2: Clone, Build, and Link CLI
Choose a persistent local directory (for example `~/.config/gemini-credit-tracker/app` on macOS/Linux or `%USERPROFILE%\.config\gemini-credit-tracker\app` on Windows):

```bash
git clone https://github.com/imAdog231/gemini-credit-tracker.git <install-dir>
cd <install-dir>
npm install
npm run build
npm link
```

Verify the CLI is available:
```bash
gemini-credit --help
```

## Step 3: Initialize Configuration (Auto `resetDay`)
Run:
```bash
gemini-credit init
```
This creates `~/.config/gemini-credit-tracker/config.json` with:
- `monthlyBudgetUsd`: `10.0`
- `warnAt`: `0.8`
- `locale`: `"auto"` (auto-detects `zh-TW`, `zh-CN`, or `en`)
- `resetDay`: **today's day of month** (`1`–`31`)
- `filter.mode`: `"gemini"` (counts only `provider: "google"` or models containing `gemini`)

> **Important**: Google AI Pro's $10 monthly Gemini API credit resets on the monthly anniversary of the date the user first claimed the credit—**not** on the 1st of every month.

## Step 4: Register Platform Adapter(s) — Preserve All Existing Settings!

### A. OpenCode (V2)
Edit `~/.config/opencode/opencode.json` (merge into existing JSON without overwriting any existing keys or plugins):
Add the local install path to `"plugins"`:
```json
{
  "plugins": [
    "<existing-plugins...>",
    "<install-dir>"
  ]
}
```
(If `<install-dir>` is `~/.config/opencode/local-plugins/gemini-credit-tracker`, you may use `"./local-plugins/gemini-credit-tracker"`.)

### B. Claude Code
Edit `~/.claude/settings.json` (merge without overwriting existing hooks or settings):
```json
{
  "hooks": {
    "Stop": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "gemini-credit hook claude-stop"
          }
        ]
      }
    ]
  },
  "statusLine": {
    "type": "command",
    "command": "gemini-credit hook claude-statusline"
  }
}
```

### C. Codex CLI
Edit `~/.codex/config.toml` (append or merge without overwriting existing settings):
```toml
notify = ["gemini-credit", "hook", "codex-notify"]
```

## Step 5: Verify & Notify User
1. Run `gemini-credit status` to confirm config parsing and output work cleanly.
2. Inform the user in their language:
   - Mention the config path (`~/.config/gemini-credit-tracker/config.json`).
   - **Explicitly state**:
     > 「已預設將每月重置日設為今日（X 號），若您的 Google AI 贈金發放日不同，請直接告訴我或修改設定檔中的 `resetDay`」
     (or the English / Simplified Chinese equivalent matching the user's language).
