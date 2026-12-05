import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs"
import { dirname } from "node:path"
import { getConfigPath, getUsageLogPath, loadConfig } from "./config.js"
import { getCycleStart, getDaysRemaining, getNextCycleReset } from "./cycle.js"
import { BUILTIN_PRICING, calculateCostUsd, findPricing, isFreeModel, matchesFilter } from "./pricing.js"
import type { BudgetStatus, PlatformSource, TrackerConfig, UsageEntry } from "./types.js"

export interface RecordUsageInput {
  source: PlatformSource
  sessionId: string
  messageId: string
  model: string
  provider: string
  input: number
  output: number
  reasoning?: number
  cacheRead?: number
  cacheWrite?: number
  cost?: number
  timestamp?: number
  tokenSource?: UsageEntry["tokenSource"]
}

export function appendUsage(
  input: RecordUsageInput,
  logPath: string = getUsageLogPath(),
  config: TrackerConfig = loadConfig(getConfigPath()),
): UsageEntry | null {
  const inTokens = input.input ?? 0
  const outTokens = input.output ?? 0
  const cacheRead = input.cacheRead ?? 0
  const cacheWrite = input.cacheWrite ?? 0

  if (inTokens <= 0 && outTokens <= 0 && cacheRead <= 0 && cacheWrite <= 0) {
    return null
  }

  const cost = isFreeModel(input.model) ? 0 : input.cost !== undefined
    ? input.cost
    : calculateCostUsd(
        input.model,
        input.provider,
        inTokens,
        outTokens,
        cacheRead,
        cacheWrite,
        config.customPricing,
      )

  const entry: UsageEntry = {
    type: "usage",
    source: input.source,
    sessionId: input.sessionId,
    messageId: input.messageId,
    model: input.model,
    provider: input.provider,
    input: inTokens,
    output: outTokens,
    reasoning: input.reasoning,
    cacheRead,
    cacheWrite,
    cost,
    costSource: isFreeModel(input.model) || input.cost !== undefined ? "reported"
      : ["google", "anthropic", "openai"].includes(input.provider.toLowerCase()) &&
        findPricing(input.model, config.customPricing) !== BUILTIN_PRICING._default ? "priced" : "unverified",
    tokenSource: input.tokenSource ?? "actual",
    _ts: input.timestamp ?? Date.now(),
  }

  const dir = dirname(logPath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  appendFileSync(logPath, JSON.stringify(entry) + "\n", "utf-8")
  return entry
}

export function usageKey(entry: Pick<UsageEntry, "source" | "sessionId" | "messageId">): string {
  return JSON.stringify([entry.source, entry.sessionId, entry.messageId])
}

export function readUsageEntries(
  sinceMs: number = 0,
  logPath: string = getUsageLogPath(),
): UsageEntry[] {
  if (!existsSync(logPath)) return []
  const content = readFileSync(logPath, "utf-8")
  const entries: UsageEntry[] = []
  const entryIndexes = new Map<string, number>()

  for (const line of content.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const parsed = JSON.parse(trimmed) as UsageEntry
      if (parsed.type !== "usage" || typeof parsed._ts !== "number") continue
      if (parsed._ts < sinceMs || typeof parsed.model !== "string" || typeof parsed.provider !== "string") continue
      const inferredProvider = !parsed.costSource &&
        (parsed.source === "codex" || (parsed.source === "claude-code" && parsed.provider === "google"))
      if (isFreeModel(parsed.model)) {
        parsed.cost = 0
        parsed.costSource = "reported"
      }
      // Old imports could infer a provider without retaining its provenance.
      if (inferredProvider) {
        parsed.provider = "unknown"
        parsed.costSource = "unverified"
      }
      const dedupKey = usageKey(parsed)
      const existingIndex = entryIndexes.get(dedupKey)
      if (existingIndex !== undefined) {
        // Explicit Codex reimports supersede old rows without rewriting the append-only log.
        if (parsed.source === "codex" && entries[existingIndex].provider === "unknown" &&
            parsed.provider !== "unknown" && parsed.costSource) {
          entries[existingIndex] = parsed
        }
        continue
      }
      entryIndexes.set(dedupKey, entries.length)
      entries.push(parsed)
    } catch {
      // Skip malformed lines
    }
  }
  return entries
}

export function computeBudgetStatus(
  config: TrackerConfig,
  now: Date = new Date(),
  logPath: string = getUsageLogPath(),
): BudgetStatus {
  const cycleStart = getCycleStart(now, config.resetDay, config.resetHour)
  const nextReset = getNextCycleReset(now, config.resetDay, config.resetHour)
  const daysRemaining = getDaysRemaining(now, nextReset)
  const entries = readUsageEntries(cycleStart, logPath)
    .filter((e) => e._ts < nextReset && matchesFilter(e.model, e.provider, config.filter))

  const spentUsd = entries.reduce((sum, e) => sum + (e.cost || 0), 0)
  const limitUsd = config.monthlyBudgetUsd
  const remainingUsd = Math.max(0, limitUsd - spentUsd)
  const percentage = limitUsd > 0 ? spentUsd / limitUsd : 0

  return {
    spentUsd,
    limitUsd,
    remainingUsd,
    percentage,
    warning: percentage >= config.warnAt && percentage < 1,
    exceeded: percentage >= 1,
    cycleStart,
    nextReset,
    daysRemaining,
    entryCount: entries.length,
  }
}
