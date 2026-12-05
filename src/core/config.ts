import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import type { DisplayCurrency, LocaleSetting, TrackerConfig } from "./types.js"

export function getTrackerDir(homeDir: string = homedir()): string {
  return process.env.GEMINI_CREDIT_TRACKER_DIR || join(homeDir, ".config", "gemini-credit-tracker")
}

export function getConfigPath(homeDir: string = homedir()): string {
  return join(getTrackerDir(homeDir), "config.json")
}

export function getUsageLogPath(homeDir: string = homedir()): string {
  return join(getTrackerDir(homeDir), "usage.jsonl")
}

export function createDefaultConfig(now: Date = new Date()): TrackerConfig {
  return {
    locale: "auto",
    monthlyBudgetUsd: 10.0,
    warnAt: 0.8,
    resetDay: now.getDate(),
    resetHour: 0,
    filter: {
      mode: "gemini",
      providers: ["google"],
      modelPattern: "gemini",
    },
    toast: {
      enabled: true,
      duration: 3000,
      showOnIdle: true,
    },
    customPricing: {},
  }
}

function isPositiveFinite(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v > 0
}

function validateLocale(v: unknown): LocaleSetting {
  if (v === "auto" || v === "en" || v === "zh-TW" || v === "zh-CN") return v
  return "auto"
}

function validateDisplayCurrency(raw: unknown): DisplayCurrency | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined
  const obj = raw as Record<string, unknown>
  if (typeof obj.code !== "string" || typeof obj.symbol !== "string" || !isPositiveFinite(obj.rate)) {
    return undefined
  }
  return {
    code: obj.code.trim(),
    symbol: obj.symbol.trim(),
    rate: obj.rate,
  }
}

export function normalizeConfig(raw: unknown, now: Date = new Date()): TrackerConfig {
  const defaults = createDefaultConfig(now)
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaults

  const obj = raw as Record<string, unknown>
  const filterRaw = obj.filter && typeof obj.filter === "object" && !Array.isArray(obj.filter)
    ? (obj.filter as Record<string, unknown>)
    : {}
  const toastRaw = obj.toast && typeof obj.toast === "object" && !Array.isArray(obj.toast)
    ? (obj.toast as Record<string, unknown>)
    : {}

  const resetDay = typeof obj.resetDay === "number" && Number.isInteger(obj.resetDay) && obj.resetDay >= 1 && obj.resetDay <= 31
    ? obj.resetDay
    : defaults.resetDay

  const resetHour = typeof obj.resetHour === "number" && Number.isInteger(obj.resetHour) && obj.resetHour >= 0 && obj.resetHour <= 23
    ? obj.resetHour
    : defaults.resetHour

  const warnAt = typeof obj.warnAt === "number" && Number.isFinite(obj.warnAt) && obj.warnAt > 0 && obj.warnAt <= 1
    ? obj.warnAt
    : defaults.warnAt

  return {
    locale: validateLocale(obj.locale),
    monthlyBudgetUsd: isPositiveFinite(obj.monthlyBudgetUsd) ? obj.monthlyBudgetUsd : defaults.monthlyBudgetUsd,
    warnAt,
    resetDay,
    resetHour,
    displayCurrency: validateDisplayCurrency(obj.displayCurrency),
    filter: {
      mode: filterRaw.mode === "all" ? "all" : "gemini",
      providers: Array.isArray(filterRaw.providers)
        ? filterRaw.providers.filter((p): p is string => typeof p === "string")
        : defaults.filter.providers,
      modelPattern: typeof filterRaw.modelPattern === "string"
        ? filterRaw.modelPattern
        : defaults.filter.modelPattern,
    },
    toast: {
      enabled: typeof toastRaw.enabled === "boolean" ? toastRaw.enabled : defaults.toast.enabled,
      duration: isPositiveFinite(toastRaw.duration) ? toastRaw.duration : defaults.toast.duration,
      showOnIdle: typeof toastRaw.showOnIdle === "boolean" ? toastRaw.showOnIdle : defaults.toast.showOnIdle,
    },
    customPricing: obj.customPricing && typeof obj.customPricing === "object" && !Array.isArray(obj.customPricing)
      ? (obj.customPricing as TrackerConfig["customPricing"])
      : {},
  }
}

export function loadConfig(configPath: string = getConfigPath()): TrackerConfig {
  if (!existsSync(configPath)) return createDefaultConfig()
  try {
    const raw = JSON.parse(readFileSync(configPath, "utf-8"))
    return normalizeConfig(raw)
  } catch {
    return createDefaultConfig()
  }
}

export function saveConfig(config: TrackerConfig, configPath: string = getConfigPath()): void {
  const dir = dirname(configPath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n", "utf-8")
}
