import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { clampResetDay, getCycleStart, getDaysRemaining, getNextCycleReset } from "../src/core/cycle.js"

describe("custom resetDay billing cycle", () => {
  it("clamps resetDay=31 to Feb 28 in non-leap year and Feb 29 in leap year", () => {
    assert.equal(clampResetDay(2026, 1, 31), 28) // Feb 2026
    assert.equal(clampResetDay(2024, 1, 31), 29) // Feb 2024 (leap)
    assert.equal(clampResetDay(2026, 3, 31), 30) // Apr 2026
  })

  it("handles mid-month before and after resetDay", () => {
    const before = new Date(2026, 11, 5, 10, 0, 0, 0) // Dec 5 10:00
    const startBefore = new Date(getCycleStart(before, 15, 0))
    assert.equal(startBefore.getFullYear(), 2026)
    assert.equal(startBefore.getMonth(), 10) // Nov 15
    assert.equal(startBefore.getDate(), 15)

    const after = new Date(2026, 11, 20, 10, 0, 0, 0) // Dec 20 10:00
    const startAfter = new Date(getCycleStart(after, 15, 0))
    assert.equal(startAfter.getFullYear(), 2026)
    assert.equal(startAfter.getMonth(), 11) // Dec 15
    assert.equal(startAfter.getDate(), 15)
  })

  it("handles resetDay=31 across Jan -> Feb -> Mar boundaries", () => {
    const feb15 = new Date(2026, 1, 15, 12, 0, 0, 0)
    const start = new Date(getCycleStart(feb15, 31, 0))
    const next = new Date(getNextCycleReset(feb15, 31, 0))
    assert.equal(start.getMonth(), 0) // Jan
    assert.equal(start.getDate(), 31)
    assert.equal(next.getMonth(), 1) // Feb
    assert.equal(next.getDate(), 28)
    assert.equal(getDaysRemaining(feb15, next.getTime()), 13)
  })

  it("handles year boundary (Jan 3 -> Dec 5 of previous year)", () => {
    const jan3 = new Date(2027, 0, 3, 12, 0, 0, 0)
    const start = new Date(getCycleStart(jan3, 5, 21))
    assert.equal(start.getFullYear(), 2026)
    assert.equal(start.getMonth(), 11) // Dec
    assert.equal(start.getDate(), 5)
    assert.equal(start.getHours(), 21)
  })
})
