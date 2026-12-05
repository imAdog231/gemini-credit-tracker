import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { appendUsage, getConfigPath, getUsageLogPath, loadConfig } from "../core/index.js"

interface CodexRawLine {
  timestamp?: string
  type?: string
  payload?: {
    id?: string
    model?: string
    provider?: string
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
): number {
  if (!existsSync(filePath)) return 0
  const cfg = loadConfig(configPath)
  const content = readFileSync(filePath, "utf-8")
  let currentModel = "gpt-5.3-codex"
  let currentProvider = "openai"
  let sessionId = "codex-session"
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
      }
      if (rec.type === "turn_context" && rec.payload?.model) {
        currentModel = rec.payload.model
        currentProvider = rec.payload.provider ?? (currentModel.toLowerCase().includes("gemini") ? "google" : "openai")
      }
      const usage = rec.payload?.info?.last_token_usage
      if (!usage) continue

      const entry = appendUsage(
        {
          source: "codex",
          sessionId,
          messageId: `${sessionId}:${lineIndex}`,
          model: currentModel,
          provider: currentProvider,
          input: usage.input_tokens ?? 0,
          output: (usage.output_tokens ?? 0) + (usage.reasoning_output_tokens ?? 0),
          reasoning: usage.reasoning_output_tokens ?? 0,
          cacheRead: usage.cached_input_tokens ?? 0,
          timestamp: rec.timestamp ? Date.parse(rec.timestamp) || Date.now() : Date.now(),
        },
        logPath,
        cfg,
      )
      if (entry) count++
    } catch {
      // Skip malformed JSONL lines
    }
  }
  return count
}

export function syncCodexSessions(
  sessionsDir: string = join(homedir(), ".codex", "sessions"),
  logPath: string = getUsageLogPath(),
  configPath: string = getConfigPath(),
): number {
  let total = 0
  for (const file of collectSessionFiles(sessionsDir)) {
    total += ingestCodexSessionFile(file, logPath, configPath)
  }
  return total
}
