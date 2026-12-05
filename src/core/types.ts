export type SupportedLocale = "en" | "zh-TW" | "zh-CN"
export type LocaleSetting = "auto" | SupportedLocale
export type PlatformSource = "opencode" | "claude-code" | "codex" | "antigravity" | "manual"

export interface DisplayCurrency {
  code: string
  symbol: string
  rate: number
}

export interface ModelPricing {
  input: number
  output: number
  cacheRead?: number
  cacheWrite?: number
}

export interface FilterConfig {
  mode: "gemini" | "all"
  providers: string[]
  modelPattern: string
}

export interface ToastConfig {
  enabled: boolean
  duration: number
  showOnIdle: boolean
}

export interface TrackerConfig {
  locale: LocaleSetting
  monthlyBudgetUsd: number
  warnAt: number
  resetDay: number
  resetHour: number
  displayCurrency?: DisplayCurrency
  filter: FilterConfig
  toast: ToastConfig
  customPricing: Record<string, ModelPricing>
}

export interface UsageEntry {
  type: "usage"
  source: PlatformSource
  sessionId: string
  messageId: string
  model: string
  provider: string
  input: number
  output: number
  reasoning?: number
  cacheRead: number
  cacheWrite: number
  cost: number
  costSource?: "reported" | "priced" | "unverified"
  tokenSource?: "actual" | "estimated"
  _ts: number
}

export interface BudgetStatus {
  spentUsd: number
  limitUsd: number
  remainingUsd: number
  percentage: number
  warning: boolean
  exceeded: boolean
  cycleStart: number
  nextReset: number
  daysRemaining: number
  entryCount: number
}
