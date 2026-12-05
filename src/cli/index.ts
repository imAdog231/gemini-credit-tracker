#!/usr/bin/env node

import { readFileSync } from "node:fs"
import {
  computeBudgetStatus,
  createDefaultConfig,
  formatMoney,
  formatProgressBar,
  formatResetDateShort,
  formatTokens,
  getConfigPath,
  getCycleStart,
  getMessages,
  getUsageLogPath,
  loadConfig,
  matchesFilter,
  readUsageEntries,
  resolveLocale,
  saveConfig,
} from "../core/index.js"
import { formatClaudeStatusLine, ingestClaudeTranscript, syncClaudeProjects } from "../adapters/claude-code.js"
import { syncCodexSessions } from "../adapters/codex.js"
import { recordAntigravityUsage, type AntigravityMode } from "../adapters/antigravity/index.js"

function cmdInit(): void {
  const now = new Date()
  const configPath = getConfigPath()
  const cfg = createDefaultConfig(now)
  saveConfig(cfg, configPath)
  const locale = resolveLocale(cfg.locale)
  const msg = getMessages(locale)
  console.log(`\n  ${msg.initSaved(configPath)}`)
  console.log(`  ${msg.initResetReminder(cfg.resetDay)}\n`)
}

function cmdStatus(): void {
  const cfg = loadConfig()
  const locale = resolveLocale(cfg.locale)
  const msg = getMessages(locale)

  // Opportunistically sync local Claude Code / Codex logs if present
  syncClaudeProjects()
  syncCodexSessions()

  const status = computeBudgetStatus(cfg)
  const pct = Math.round(status.percentage * 100)
  const dot = status.exceeded ? "🔴" : status.warning ? "🟡" : "🟢"
  const label = cfg.filter.mode === "all" ? msg.cycleBudgetAllLabel : msg.cycleBudgetLabel
  const spentStr = formatMoney(status.spentUsd, cfg.displayCurrency, locale)
  const limitStr = formatMoney(status.limitUsd, cfg.displayCurrency, locale)
  const remStr = formatMoney(status.remainingUsd, cfg.displayCurrency, locale)
  const nextStr = formatResetDateShort(status.nextReset)
  const statusLabel = status.exceeded
    ? msg.statusExceeded
    : status.warning
      ? msg.statusWarn(Math.round(cfg.warnAt * 100))
      : msg.statusOk

  console.log()
  console.log(`  ${msg.title}`)
  console.log(`  ${"═".repeat(58)}`)
  console.log(`  ${dot} ${label} [${statusLabel}]`)
  console.log(`    ${spentStr} / ${limitStr}  [${formatProgressBar(status.percentage)}] ${pct}%`)
  console.log(`    ${msg.remaining}: ${remStr}`)
  console.log(`    ${msg.resetSchedule(cfg.resetDay, cfg.resetHour, nextStr, status.daysRemaining)}`)
  console.log()
}

function cmdModels(): void {
  const cfg = loadConfig()
  const locale = resolveLocale(cfg.locale)
  const msg = getMessages(locale)

  syncClaudeProjects()
  syncCodexSessions()

  const cycleStart = getCycleStart(new Date(), cfg.resetDay, cfg.resetHour)
  const entries = readUsageEntries(cycleStart, getUsageLogPath())
    .filter((e) => matchesFilter(e.model, e.provider, cfg.filter))

  if (entries.length === 0) {
    console.log(`\n  ${msg.noUsageYet}\n`)
    return
  }

  const byModel = new Map<string, { tokens: number; cost: number; count: number }>()
  const byPlatform = new Map<string, { tokens: number; cost: number; count: number }>()

  for (const e of entries) {
    const tokens = e.input + e.output
    const m = byModel.get(e.model) ?? { tokens: 0, cost: 0, count: 0 }
    m.tokens += tokens
    m.cost += e.cost
    m.count += 1
    byModel.set(e.model, m)

    const p = byPlatform.get(e.source) ?? { tokens: 0, cost: 0, count: 0 }
    p.tokens += tokens
    p.cost += e.cost
    p.count += 1
    byPlatform.set(e.source, p)
  }

  console.log(`\n  ${msg.byModel}`)
  console.log(`  ${"─".repeat(54)}`)
  for (const [model, stat] of Array.from(byModel.entries()).sort((a, b) => b[1].cost - a[1].cost)) {
    console.log(`  ${model.padEnd(26)} ${formatTokens(stat.tokens).padStart(8)}  ${formatMoney(stat.cost, cfg.displayCurrency, locale)} (${stat.count})`)
  }

  console.log(`\n  ${msg.byPlatform}`)
  console.log(`  ${"─".repeat(54)}`)
  for (const [platform, stat] of Array.from(byPlatform.entries()).sort((a, b) => b[1].cost - a[1].cost)) {
    console.log(`  ${platform.padEnd(26)} ${formatTokens(stat.tokens).padStart(8)}  ${formatMoney(stat.cost, cfg.displayCurrency, locale)} (${stat.count})`)
  }
  console.log()
}

function cmdConfig(args: string[]): void {
  const action = args[0] ?? "show"
  const cfg = loadConfig()
  const locale = resolveLocale(cfg.locale)
  const msg = getMessages(locale)

  if (action === "show") {
    console.log(`\n  ${getConfigPath()}\n`)
    console.log(JSON.stringify(cfg, null, 2))
    console.log()
    return
  }

  if (action === "get") {
    const key = args[1]
    if (!key) {
      console.error("Usage: gemini-credit config get <key>")
      process.exitCode = 1
      return
    }
    const val = key === "filter.mode" ? cfg.filter.mode : (cfg as unknown as Record<string, unknown>)[key]
    console.log(JSON.stringify(val))
    return
  }

  if (action === "set") {
    const key = args[1]
    const rawVal = args[2]
    if (!key || rawVal === undefined) {
      console.error("Usage: gemini-credit config set <key> <value>")
      process.exitCode = 1
      return
    }

    switch (key) {
      case "locale":
        if (rawVal === "auto" || rawVal === "en" || rawVal === "zh-TW" || rawVal === "zh-CN") {
          cfg.locale = rawVal
        } else {
          console.error("Invalid locale. Use: auto | en | zh-TW | zh-CN")
          process.exitCode = 1
          return
        }
        break
      case "monthlyBudgetUsd": {
        const n = Number(rawVal)
        if (!Number.isFinite(n) || n <= 0) {
          console.error("monthlyBudgetUsd must be a positive number")
          process.exitCode = 1
          return
        }
        cfg.monthlyBudgetUsd = n
        break
      }
      case "warnAt": {
        const n = Number(rawVal)
        if (!Number.isFinite(n) || n <= 0 || n > 1) {
          console.error("warnAt must be between 0 and 1")
          process.exitCode = 1
          return
        }
        cfg.warnAt = n
        break
      }
      case "resetDay": {
        const n = Number.parseInt(rawVal, 10)
        if (!Number.isInteger(n) || n < 1 || n > 31) {
          console.error("resetDay must be an integer between 1 and 31")
          process.exitCode = 1
          return
        }
        cfg.resetDay = n
        break
      }
      case "resetHour": {
        const n = Number.parseInt(rawVal, 10)
        if (!Number.isInteger(n) || n < 0 || n > 23) {
          console.error("resetHour must be an integer between 0 and 23")
          process.exitCode = 1
          return
        }
        cfg.resetHour = n
        break
      }
      case "displayCurrency": {
        if (rawVal === "none" || rawVal === "off" || rawVal === "null") {
          delete cfg.displayCurrency
        } else {
          const parts = rawVal.split(":")
          if (parts.length !== 3 || !Number.isFinite(Number(parts[2])) || Number(parts[2]) <= 0) {
            console.error("Format: CODE:SYMBOL:RATE (e.g. TWD:NT$:33) or 'none'")
            process.exitCode = 1
            return
          }
          cfg.displayCurrency = { code: parts[0], symbol: parts[1], rate: Number(parts[2]) }
        }
        break
      }
      case "filter.mode":
        if (rawVal === "gemini" || rawVal === "all") {
          cfg.filter.mode = rawVal
        } else {
          console.error("filter.mode must be 'gemini' or 'all'")
          process.exitCode = 1
          return
        }
        break
      default:
        console.error(`Unknown config key: ${key}`)
        process.exitCode = 1
        return
    }

    saveConfig(cfg)
    console.log(`\n  ${msg.configUpdated(key, rawVal)}\n`)
    return
  }

  console.error("Usage: gemini-credit config [show|get|set]")
  process.exitCode = 1
}

function cmdHook(args: string[]): void {
  const hookType = args[0]
  if (hookType === "claude-statusline") {
    syncClaudeProjects()
    process.stdout.write(formatClaudeStatusLine() + "\n")
    return
  }
  if (hookType === "claude-stop") {
    try {
      const stdin = readFileSync(0, "utf-8").trim()
      if (stdin) {
        const payload = JSON.parse(stdin) as { transcript_path?: string }
        if (payload.transcript_path) {
          ingestClaudeTranscript(payload.transcript_path)
          return
        }
      }
    } catch {
      // Fallback to scanning projects directory
    }
    syncClaudeProjects()
    return
  }
  if (hookType === "codex-notify") {
    syncCodexSessions()
    return
  }
  if (hookType === "agy-record") {
    const rest = args.slice(1)
    const getArg = (name: string): string | undefined => {
      const idx = rest.indexOf(name)
      return idx !== -1 && idx + 1 < rest.length ? rest[idx + 1] : undefined
    }
    const modeRaw = getArg("--mode") ?? "api"
    const mode: AntigravityMode = modeRaw === "pro" || modeRaw === "auto" ? modeRaw : "api"
    const fallbackTriggered = rest.includes("--fallback")
    const model = getArg("--model")
    const promptChars = Number(getArg("--prompt-chars") ?? "0")
    const responseChars = Number(getArg("--response-chars") ?? "0")
    const inputTokens = getArg("--input") ? Number(getArg("--input")) : undefined
    const outputTokens = getArg("--output") ? Number(getArg("--output")) : undefined
    recordAntigravityUsage({
      mode,
      fallbackTriggered,
      model,
      promptChars,
      responseChars,
      inputTokens,
      outputTokens,
    })
    return
  }
  console.error("Unknown hook type. Use: claude-stop | claude-statusline | codex-notify | agy-record")
  process.exitCode = 1
}

function main(): void {
  const args = process.argv.slice(2)
  const cmd = args[0] ?? "status"

  if (cmd === "--help" || cmd === "-h" || cmd === "help") {
    const cfg = loadConfig()
    console.log("\n" + getMessages(resolveLocale(cfg.locale)).helpText + "\n")
    return
  }

  switch (cmd) {
    case "status":
      cmdStatus()
      return
    case "init":
      cmdInit()
      return
    case "models":
      cmdModels()
      return
    case "config":
      cmdConfig(args.slice(1))
      return
    case "hook":
      cmdHook(args.slice(1))
      return
    default:
      cmdStatus()
  }
}

main()
