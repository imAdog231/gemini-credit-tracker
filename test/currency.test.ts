import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { formatMoney } from "../src/core/format.js"

describe("currency formatting", () => {
  it("formats USD only when displayCurrency is omitted", () => {
    assert.equal(formatMoney(3.6), "$3.60")
    assert.equal(formatMoney(10), "$10.00")
  })

  it("formats USD + local currency when displayCurrency is configured", () => {
    const twd = { code: "TWD", symbol: "NT$", rate: 33 }
    assert.equal(formatMoney(3.0, twd, "zh-TW"), "$3.00 (約 NT$99)")
    assert.equal(formatMoney(10.0, twd, "en"), "$10.00 (~NT$330)")

    const cny = { code: "CNY", symbol: "¥", rate: 7.2 }
    assert.equal(formatMoney(10.0, cny, "zh-CN"), "$10.00 (约 ¥72)")
  })
})
