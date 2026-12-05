import type { DisplayCurrency, SupportedLocale } from "./types.js"

export function formatUsd(cost: number): string {
  if (cost < 0.01 && cost > 0) return `$${cost.toFixed(4)}`
  if (cost < 1 && cost > 0) return `$${cost.toFixed(3)}`
  return `$${cost.toFixed(2)}`
}

export function formatLocalCurrency(usd: number, currency: DisplayCurrency): string {
  const val = usd * currency.rate
  if (val === 0) return `${currency.symbol}0`
  if (val < 1) return `${currency.symbol}${val.toFixed(1)}`
  return `${currency.symbol}${Math.round(val).toLocaleString("en-US")}`
}

export function formatMoney(
  usd: number,
  displayCurrency?: DisplayCurrency,
  locale: SupportedLocale = "en",
): string {
  const base = formatUsd(usd)
  if (!displayCurrency || !Number.isFinite(displayCurrency.rate) || displayCurrency.rate <= 0) {
    return base
  }
  const converted = formatLocalCurrency(usd, displayCurrency)
  if (locale === "zh-TW") return `${base} (約 ${converted})`
  if (locale === "zh-CN") return `${base} (约 ${converted})`
  return `${base} (~${converted})`
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`
  return String(tokens)
}

export function formatProgressBar(percentage: number, width: number = 24): string {
  const clamped = Math.max(0, Math.min(1, percentage))
  const filled = Math.round(clamped * width)
  return "█".repeat(filled) + "░".repeat(width - filled)
}

export function formatResetDateShort(ts: number): string {
  const d = new Date(ts)
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = String(d.getHours()).padStart(2, "0")
  return `${month}/${day} ${hour}:00`
}
