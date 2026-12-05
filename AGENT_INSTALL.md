# Agent-Native Installation Guide (`gemini-credit-tracker`)

This document is designed for AI coding agents (OpenCode, Claude Code, Codex CLI) to automatically install, build, and configure `gemini-credit-tracker` for the user's environment.

## Prerequisites
- Git, Node.js 22.19 or later, and npm on `PATH`. Verify with `git --version`, `node --version`, and `npm --version`.
- After linking, verify `gemini-credit --help` in the shell that will run hooks. If the npm global bin directory is not on that shell's `PATH`, use the absolute paths to Node and `dist/cli/index.js` in the hook.
- Quote paths containing spaces. In Bash/Zsh use `node "$HOME/path with spaces/dist/cli/index.js" --help`; in PowerShell use `& node "$env:USERPROFILE/path with spaces/dist/cli/index.js" --help`.

## Step 1: Detect Environment
1. **Detect OS**:
   - Windows: use `%USERPROFILE%\.config\...` (or `$env:USERPROFILE\.config\...` in PowerShell).
   - macOS / Linux: use `~/.config/...`.
2. **Detect Active AI Tool(s)**:
   - **OpenCode**: check if `~/.config/opencode/opencode.json` (or `opencode.jsonc`) exists, or run `opencode --version` (or check Desktop CLI path).
     - Note: `gemini-credit-tracker` targets OpenCode V2 (`>= 2.0.25`).
   - **Claude Code**: check if `~/.claude/settings.json` exists or `claude --version` succeeds.
   - **Codex CLI**: check if `~/.codex/config.toml` exists or `codex --version` succeeds.
   - **Antigravity CLI (`agy`)**: check if `agy --version` succeeds or `~/.gemini/antigravity-cli` exists.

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
If the file exists, `init` keeps it unchanged. Report its current reset day instead of saying it was set to today. Only run `init --force` with explicit permission to reset all settings.

On first run this creates `~/.config/gemini-credit-tracker/config.json` with:
- `monthlyBudgetUsd`: `10.0`
- `warnAt`: `0.8`
- `locale`: `"auto"` (auto-detects `zh-TW`, `zh-CN`, or `en`)
- `resetDay`: **today's day of month** (`1`–`31`)
- `filter.mode`: `"gemini"` (counts only official `google` provider entries whose model contains `gemini`; free model suffixes are excluded)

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
Edit `~/.claude/settings.json` (merge without overwriting existing hooks or settings). Append the Stop entry once. If `statusLine` already exists, keep it or, with consent, wrap it in a local command that tees the original stdin in memory to both commands, prints both outputs, and preserves the original exit status. Do not replace a custom status line with the sample below.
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
Edit `~/.codex/config.toml` (merge without overwriting existing settings). If `notify` already exists, leave it in place or, with consent, point it to a wrapper that forwards the original JSON argument to both commands and preserves the original exit status. Do not add a second TOML key or concatenate two argv arrays.
```toml
notify = ["gemini-credit", "hook", "codex-notify"]
```

### D. Antigravity CLI (`agy`)
Do **not** overwrite existing `$PROFILE` / shell rc files—only append a source line if `agy-pro` / `agy-api` / `agy-auto` are not already defined:
- **Windows (PowerShell `$PROFILE`)**:
  ```powershell
  . "<install-dir>\src\adapters\antigravity\templates\antigravity.ps1"
  ```
- **macOS / Linux (`~/.bashrc` or `~/.zshrc`)**:
  ```bash
  source "<install-dir>/src/adapters/antigravity/templates/antigravity.sh"
  ```
- Remind the user to place their Gemini API Key inside `~/.gemini/antigravity-cli/.gemini_api_key` (Windows: `%USERPROFILE%\.gemini\antigravity-cli\.gemini_api_key`).
- See the [Antigravity CLI reference](https://antigravity.google/docs/cli/reference/) for session flags and the [headless output reference](https://antigravity.google/docs/cli/headless/) for usage fields.
- `agy-pro` uses account authentication without writing to the credit ledger. Use an `agy` release that supports session-only `--settings` (check `agy --help`); the wrappers manage `modelProvider` and `useG1Credits` there and never edit persistent preferences. Keep the key file readable only by the user. Do not read or print its contents during installation.
- Use `agy-api -p "Summarize this project"` for a direct API request or `agy-auto -p "Summarize this project"` to try Pro first. Automatic paid fallback applies only to a single headless prompt after a recognized quota error. Interactive `agy-auto` remains in Pro mode. The wrappers don't accept a competing `--settings`, streaming input, or streaming output.
- Successful API runs use Antigravity's JSON usage totals when available (`tokenSource: "actual"`); otherwise only character counts are used (`"estimated"`). Prices are local estimates unless reported by a source. When the CLI does not report a model, pass its Gemini model with `--model` for more meaningful pricing; otherwise the ledger uses an unverified default rate. Failed runs are not recorded. The tracker does not save prompts or responses.

## Step 5: Verify & Notify User
1. Run `gemini-credit status` to confirm config parsing and output work cleanly.
2. Inform the user in their language:
   - Mention the config path (`~/.config/gemini-credit-tracker/config.json`).
   - **Explicitly state**:
     > 「已預設將每月重置日設為今日（X 號），若您的 Google AI 贈金發放日不同，請直接告訴我或修改設定檔中的 `resetDay`」
     (or the English / Simplified Chinese equivalent matching the user's language).
