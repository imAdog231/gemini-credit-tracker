import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import {
  appendUsage,
  computeBudgetStatus,
  formatMoney,
  formatResetDateShort,
  getConfigPath,
  getUsageLogPath,
  readUsageEntries,
  usageKey,
  loadConfig,
  resolveLocale,
} from "../core/index.js"

interface ClaudeRawLine {
  type?: string
  uuid?: string
  sessionId?: string
  timestamp?: string
  message?: {
    id?: string
    model?: string
    provider?: string
    usage?: {
      input_tokens?: number
      output_tokens?: number
      cache_read_input_tokens?: number
      cache_creation_input_tokens?: number
    }
  }
}

function collectJsonlFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    try {
      const st = statSync(full)
      if (st.isDirectory()) collectJsonlFiles(full, out)
      else if (entry.endsWith(".jsonl")) out.push(full)
    } catch {
      // Ignore unreadable entries
    }
  }
  return out
}

export function ingestClaudeTranscript(
  filePath: string,
  logPath: string = getUsageLogPath(),
  configPath: string = getConfigPath(),
  seen = new Set(readUsageEntries(0, logPath).map(usageKey)),
): number {
  if (!existsSync(filePath)) return 0
  const cfg = loadConfig(configPath)
  const content = readFileSync(filePath, "utf-8")
  let count = 0

  for (const line of content.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const rec = JSON.parse(trimmed) as ClaudeRawLine
      const usage = rec.message?.usage
      if (!usage) continue
      const model = rec.message?.model ?? "unknown"
      const provider = rec.message?.provider ?? (model.toLowerCase().startsWith("claude-") ? "anthropic" : "unknown")
      const msgId = rec.message?.id ?? rec.uuid
      if (!msgId) continue
      const sessionId = rec.sessionId ?? filePath.split(/[\\/]/).pop() ?? "unknown"
      const key = usageKey({ source: "claude-code", sessionId, messageId: msgId })
      if (seen.has(key)) continue

      const entry = appendUsage(
        {
          source: "claude-code",
          sessionId,
          messageId: msgId,
          model,
          provider,
          input: usage.input_tokens ?? 0,
          output: usage.output_tokens ?? 0,
          cacheRead: usage.cache_read_input_tokens ?? 0,
          cacheWrite: usage.cache_creation_input_tokens ?? 0,
          timestamp: rec.timestamp ? Date.parse(rec.timestamp) || Date.now() : Date.now(),
        },
        logPath,
        cfg,
      )
      if (entry) {
        seen.add(key)
        count++
      }
    } catch {
      // Skip malformed JSONL lines
    }
  }
  return count
}

export function syncClaudeProjects(
  projectsDir: string = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects"),
  logPath: string = getUsageLogPath(),
  configPath: string = getConfigPath(),
): number {
  let total = 0
  const seen = new Set(readUsageEntries(0, logPath).map(usageKey))
  for (const file of collectJsonlFiles(projectsDir)) {
    total += ingestClaudeTranscript(file, logPath, configPath, seen)
  }
  return total
}

export function formatClaudeStatusLine(
  configPath: string = getConfigPath(),
  logPath: string = getUsageLogPath(),
): string {
  const cfg = loadConfig(configPath)
  const locale = resolveLocale(cfg.locale)
  const status = computeBudgetStatus(cfg, new Date(), logPath)
  const pct = Math.round(status.percentage * 100)
  const spent = formatMoney(status.spentUsd, cfg.displayCurrency, locale)
  const limit = formatMoney(status.limitUsd, cfg.displayCurrency, locale)
  const reset = formatResetDateShort(status.nextReset)
  const dot = status.exceeded ? "🔴" : status.warning ? "🟡" : "🟢"
  return `${dot} Gemini ${spent} / ${limit} (${pct}%) · ↻ ${reset}`
}
