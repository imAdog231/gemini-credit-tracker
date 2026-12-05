import { randomUUID } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import {
  appendUsage,
  getConfigPath,
  getUsageLogPath,
  loadConfig,
  type UsageEntry,
} from "../../core/index.js"

export type AntigravityMode = "pro" | "api" | "auto"

export interface AntigravityRecordInput {
  mode: AntigravityMode
  fallbackTriggered?: boolean
  model?: string
  sessionId?: string
  messageId?: string
  inputTokens?: number
  outputTokens?: number
  cacheReadTokens?: number
  promptChars?: number
  responseChars?: number
  logPath?: string
  configPath?: string
  timestamp?: number
}

export function getDefaultAntigravityKeyPath(homeDir: string = homedir()): string {
  return join(homeDir, ".gemini", "antigravity-cli", ".gemini_api_key")
}

export function resolveApiKeyFromFile(keyPath: string = getDefaultAntigravityKeyPath()): string | null {
  if (!existsSync(keyPath)) return null
  try {
    const key = readFileSync(keyPath, "utf-8").trim()
    return key.length > 0 ? key : null
  } catch {
    return null
  }
}

export function isQuotaExceededError(output: string): boolean {
  return /^(?:error(?:[: ]+))?(?:(?:HTTP\s+)?429\b(?=\s|:|$)|RESOURCE_EXHAUSTED\b|quota exceeded\b|rate limit (?:reached|exceeded)\b)/im.test(output.trim())
}

export function shouldBillToCredit(mode: AntigravityMode, fallbackTriggered: boolean = false): boolean {
  if (mode === "pro") return false
  if (mode === "api") return true
  return fallbackTriggered
}

export function estimateTokensFromChars(chars: number, fallbackTokens: number = 500): number {
  if (!Number.isFinite(chars) || chars <= 0) return fallbackTokens
  return Math.max(1, Math.ceil(chars / 4))
}

/**
 * Record Antigravity CLI usage into the unified gemini-credit-tracker ledger.
 * Only `api` mode or `auto` mode with `fallbackTriggered: true` is billed to the $10 credit.
 * `pro` subscription usage is intentionally excluded.
 */
export function recordAntigravityUsage(input: AntigravityRecordInput): UsageEntry | null {
  if (!shouldBillToCredit(input.mode, input.fallbackTriggered)) {
    return null
  }

  const configPath = input.configPath ?? getConfigPath()
  const logPath = input.logPath ?? getUsageLogPath()
  const cfg = loadConfig(configPath)

  const inputTokens = input.inputTokens !== undefined
    ? input.inputTokens
    : estimateTokensFromChars(input.promptChars ?? 0, 500)

  const outputTokens = input.outputTokens !== undefined
    ? input.outputTokens
    : estimateTokensFromChars(input.responseChars ?? 0, 500)

  const ts = input.timestamp ?? Date.now()
  const sessionId = input.sessionId ?? `agy-${ts}`
  const messageId = input.messageId ?? randomUUID()

  return appendUsage(
    {
      source: "antigravity",
      sessionId,
      messageId,
      model: input.model ?? "gemini (unspecified)",
      provider: "google",
      input: inputTokens,
      output: outputTokens,
      cacheRead: input.cacheReadTokens ?? 0,
      tokenSource: input.inputTokens === undefined || input.outputTokens === undefined ? "estimated" : "actual",
      timestamp: ts,
    },
    logPath,
    cfg,
  )
}
