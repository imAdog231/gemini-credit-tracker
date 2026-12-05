import type { FilterConfig, ModelPricing } from "./types.js"

// USD per 1M tokens
export const BUILTIN_PRICING: Record<string, ModelPricing> = {
  // Google Gemini 3.x / 2.5 / 2.0
  "gemini-3.5-flash": { input: 1.5, output: 9, cacheRead: 0.15 },
  "gemini-3.1-pro-preview": { input: 2, output: 12, cacheRead: 0.2 },
  "gemini-3.1-pro": { input: 2, output: 12, cacheRead: 0.2 },
  "gemini-3.1-flash-lite": { input: 0.25, output: 1.5, cacheRead: 0.025 },
  "gemini-3-pro-preview": { input: 2, output: 12, cacheRead: 0.2 },
  "gemini-3-pro": { input: 2, output: 12, cacheRead: 0.2 },
  "gemini-3-flash-preview": { input: 0.5, output: 3, cacheRead: 0.05 },
  "gemini-3-flash": { input: 0.5, output: 3, cacheRead: 0.05 },
  "gemini-2.5-pro": { input: 1.25, output: 10, cacheRead: 0.125 },
  "gemini-2.5-flash": { input: 0.3, output: 2.5, cacheRead: 0.03 },
  "gemini-2.5-flash-lite": { input: 0.1, output: 0.4, cacheRead: 0.01 },
  "gemini-2.0-flash": { input: 0.15, output: 0.6, cacheRead: 0.015 },
  "gemini-2.0-flash-lite": { input: 0.075, output: 0.3, cacheRead: 0.0075 },

  // Anthropic Claude
  "claude-opus-4.6": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  "claude-opus-4.5": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  "claude-sonnet-4.6": { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  "claude-sonnet-4.5": { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  "claude-haiku-4.5": { input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25 },

  // OpenAI GPT
  "gpt-5.4": { input: 2.5, output: 15, cacheRead: 0.25 },
  "gpt-5.4-mini": { input: 0.75, output: 4.5, cacheRead: 0.075 },
  "gpt-5.3-codex": { input: 1.75, output: 14, cacheRead: 0.175 },
  "gpt-5.2": { input: 1.75, output: 14, cacheRead: 0.175 },
  "gpt-5.1-codex": { input: 1.25, output: 10, cacheRead: 0.125 },
  "gpt-5": { input: 1.25, output: 10, cacheRead: 0.125 },
  "gpt-4o": { input: 2.5, output: 10, cacheRead: 1.25 },

  "_default": { input: 1, output: 4 },
}

export function findPricing(
  model: string,
  customPricing: Record<string, ModelPricing> = {},
): ModelPricing {
  if (customPricing[model]) return customPricing[model]
  if (BUILTIN_PRICING[model]) return BUILTIN_PRICING[model]

  const lower = model.toLowerCase()
  const customKey = Object.keys(customPricing)
    .sort((a, b) => b.length - a.length)
    .find((k) => lower.includes(k.toLowerCase()))
  if (customKey) return customPricing[customKey]

  const builtinKey = Object.keys(BUILTIN_PRICING)
    .filter((k) => k !== "_default")
    .sort((a, b) => b.length - a.length)
    .find((k) => lower.includes(k.toLowerCase()))
  if (builtinKey) return BUILTIN_PRICING[builtinKey]

  return BUILTIN_PRICING["_default"]
}

export function calculateCostUsd(
  model: string,
  provider: string,
  input: number,
  output: number,
  cacheRead: number = 0,
  cacheWrite: number = 0,
  customPricing: Record<string, ModelPricing> = {},
): number {
  if (isFreeModel(model)) return 0
  const pricing = findPricing(model, customPricing)
  const isAnthropic = provider.toLowerCase().includes("anthropic") || model.toLowerCase().startsWith("claude-")
  const isGoogle = provider.toLowerCase().includes("google") || model.toLowerCase().includes("gemini")

  const defaultCacheReadRate = isAnthropic || isGoogle ? 0.1 : 0.5
  const defaultCacheWriteRate = isAnthropic ? 1.25 : 0

  const cacheReadPrice = pricing.cacheRead ?? pricing.input * defaultCacheReadRate
  const cacheWritePrice = pricing.cacheWrite ?? pricing.input * defaultCacheWriteRate

  return (
    (input / 1_000_000) * pricing.input +
    (output / 1_000_000) * pricing.output +
    (cacheRead / 1_000_000) * cacheReadPrice +
    (cacheWrite / 1_000_000) * cacheWritePrice
  )
}

export function isFreeModel(model: string): boolean {
  return /:free$/i.test(model.trim())
}

export function matchesFilter(
  model: string,
  provider: string,
  filter: FilterConfig,
): boolean {
  if (filter.mode === "all") return true
  const p = provider.toLowerCase()
  const m = model.toLowerCase()

  const providerMatched = filter.providers.some((target) => {
    const t = target.toLowerCase().trim()
    return t.length > 0 && p === t
  })
  return providerMatched && !isFreeModel(m)
    && m.includes(filter.modelPattern.toLowerCase().trim())
}
