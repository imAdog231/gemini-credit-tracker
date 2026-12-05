export function daysInMonth(year: number, monthIndex: number): number {
  // monthIndex is 0-based (0 = Jan, 11 = Dec)
  return new Date(year, monthIndex + 1, 0).getDate()
}

export function clampResetDay(year: number, monthIndex: number, resetDay: number): number {
  const safeDay = Math.max(1, Math.min(31, Math.floor(resetDay)))
  return Math.min(safeDay, daysInMonth(year, monthIndex))
}

export function buildCycleBoundary(
  year: number,
  monthIndex: number,
  resetDay: number,
  resetHour: number = 0,
): Date {
  // Normalize year/monthIndex across year boundaries cleanly
  const normalized = new Date(year, monthIndex, 1)
  const targetYear = normalized.getFullYear()
  const targetMonth = normalized.getMonth()
  const clamped = clampResetDay(targetYear, targetMonth, resetDay)
  const safeHour = Math.max(0, Math.min(23, Math.floor(resetHour)))
  return new Date(targetYear, targetMonth, clamped, safeHour, 0, 0, 0)
}

export function getCycleStart(
  now: Date = new Date(),
  resetDay: number = 1,
  resetHour: number = 0,
): number {
  const candidate = buildCycleBoundary(now.getFullYear(), now.getMonth(), resetDay, resetHour)
  if (now.getTime() >= candidate.getTime()) {
    return candidate.getTime()
  }
  return buildCycleBoundary(now.getFullYear(), now.getMonth() - 1, resetDay, resetHour).getTime()
}

export function getNextCycleReset(
  now: Date = new Date(),
  resetDay: number = 1,
  resetHour: number = 0,
): number {
  const candidate = buildCycleBoundary(now.getFullYear(), now.getMonth(), resetDay, resetHour)
  if (now.getTime() < candidate.getTime()) {
    return candidate.getTime()
  }
  return buildCycleBoundary(now.getFullYear(), now.getMonth() + 1, resetDay, resetHour).getTime()
}

export function getDaysRemaining(now: Date = new Date(), nextResetMs: number): number {
  const diff = nextResetMs - now.getTime()
  if (diff <= 0) return 0
  return Math.ceil(diff / 86_400_000)
}
