import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { detectSystemLocale, getMessages, resolveLocale } from "../src/core/i18n.js"

describe("i18n locale detection and messages", () => {
  it("detects zh-TW, zh-CN, and en from environment", () => {
    assert.equal(detectSystemLocale({ LANG: "zh_TW.UTF-8" }), "zh-TW")
    assert.equal(detectSystemLocale({ LC_ALL: "zh_HK.UTF-8" }), "zh-TW")
    assert.equal(detectSystemLocale({ LANG: "zh_CN.UTF-8" }), "zh-CN")
    assert.equal(detectSystemLocale({ LANG: "en_US.UTF-8" }), "en")
  })

  it("respects manual locale override", () => {
    assert.equal(resolveLocale("zh-TW", { LANG: "en_US.UTF-8" }), "zh-TW")
    assert.equal(resolveLocale("en", { LANG: "zh_TW.UTF-8" }), "en")
  })

  it("returns localized strings for all 3 locales", () => {
    assert.equal(getMessages("en").cycleBudgetLabel, "Monthly Gemini Credit")
    assert.equal(getMessages("zh-TW").cycleBudgetLabel, "本期 Gemini 贈金預算")
    assert.equal(getMessages("zh-CN").cycleBudgetLabel, "本期 Gemini 赠金预算")
  })
})
