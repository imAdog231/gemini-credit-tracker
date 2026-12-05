import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { homedir } from "node:os"
import { basename, join } from "node:path"
import { appendUsage, getConfigPath, getUsageLogPath, readUsageEntries, usageKey, loadConfig, type UsageEntry } from "../core/index.js"

interface CodexRawLine {
  timestamp?: string
  type?: string
  payload?: {
    id?: string
    model?: string
    provider?: string
    model_provider?: string
    info?: {
      last_token_usage?: {
        input_tokens?: number
        output_tokens?: number
        reasoning_output_tokens?: number
        cached_input_tokens?: number
      }
    }
  }
}

function collectSessionFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    try {
      const st = statSync(full)
      if (st.isDirectory()) collectSessionFiles(full, out)
      else if (entry.endsWith(".jsonl")) out.push(full)
    } catch {
      // Ignore unreadable entries
    }
  }
  return out
}

export function ingestCodexSessionFile(
  filePath: string,
  logPath: string = getUsageLogPath(),
  configPath: string = getConfigPath(),
  seen = new Map(readUsageEntries(0, logPath).map(entry => [usageKey(entry), entry])),
): number {
  if (!existsSync(filePath)) return 0
  const cfg = loadConfig(configPath)
  const content = readFileSync(filePath, "utf-8")
  let currentModel = "unknown"
  let currentProvider = "unknown"
  let sessionId = basename(filePath)
  let count = 0
  let lineIndex = 0

  for (const line of content.split("\n")) {
    lineIndex++
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const rec = JSON.parse(trimmed) as CodexRawLine
      if (rec.type === "session_meta" && rec.payload?.id) {
        sessionId = rec.payload.id
        currentProvider = rec.payload.model_provider?.trim() || currentProvider
      }
      if (rec.type === "turn_context" && rec.payload?.model) {
        currentModel = rec.payload.model
        currentProvider = rec.payload.model_provider?.trim() || rec.payload.provider?.trim() || currentProvider
      }
      const usage = rec.payload?.info?.last_token_usage
      if (!usage) continue
      const messageId = `${sessionId}:${lineIndex}`
      const key = usageKey({ source: "codex", sessionId, messageId })
      const existing = seen.get(key)
      if (existing && (existing.provider !== "unknown" || currentProvider === "unknown")) continue

      const entry = appendUsage(
        {
          source: "codex",
          sessionId,
          messageId,
          model: currentModel,
          provider: currentProvider,
          input: Math.max(0, (usage.input_tokens ?? 0) - (usage.cached_input_tokens ?? 0)),
          output: usage.output_tokens ?? 0,
          reasoning: usage.reasoning_output_tokens ?? 0,
          cacheRead: usage.cached_input_tokens ?? 0,
          timestamp: (rec.timestamp ? Date.parse(rec.timestamp) : NaN) || existing?._ts || Date.now(),
        },
        logPath,
        cfg,
      )
      if (entry) {
        seen.set(key, entry)
        count++
      }
    } catch {
      // Skip malformed JSONL lines
    }
  }
  return count
}

export function syncCodexSessions(
  sessionsDir: string = join(process.env.CODEX_HOME || join(homedir(), ".codex"), "sessions"),
  logPath: string = getUsageLogPath(),
  configPath: string = getConfigPath(),
): number {
  let total = 0
  const seen = new Map<string, UsageEntry>(readUsageEntries(0, logPath).map(entry => [usageKey(entry), entry]))
  for (const file of collectSessionFiles(sessionsDir)) {
    total += ingestCodexSessionFile(file, logPath, configPath, seen)
  }
  return total
}

export function syncCodexNotification(
  raw: string,
  sessionsDir = join(process.env.CODEX_HOME || join(homedir(), ".codex"), "sessions"),
): number {
  let sessionId: unknown
  try { sessionId = JSON.parse(raw)?.["thread-id"] } catch { return 0 }
  if (typeof sessionId !== "string" || !/^[a-z0-9-]+$/i.test(sessionId)) return 0
  const file = collectSessionFiles(sessionsDir).find(path => basename(path).endsWith(`-${sessionId}.jsonl`))
  return file ? ingestCodexSessionFile(file) : 0
}
