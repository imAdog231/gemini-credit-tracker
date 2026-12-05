import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { calculateCostUsd, matchesFilter } from "../src/core/pricing.js"
import type { FilterConfig } from "../src/core/types.js"

describe("model filter and pricing", () => {
  const geminiFilter: FilterConfig = {
    mode: "gemini",
    providers: ["google"],
    modelPattern: "gemini",
  }

  it("matches only Google/Gemini in gemini mode", () => {
    assert.equal(matchesFilter("gemini-2.5-pro", "google", geminiFilter), true)
    assert.equal(matchesFilter("gemini-3.1-pro-preview", "google-vertex", geminiFilter), false)
    assert.equal(matchesFilter("gemini-2.5-flash", "openrouter", geminiFilter), false)
    assert.equal(matchesFilter("gpt-5.3-codex", "openai", geminiFilter), false)
    assert.equal(matchesFilter("claude-sonnet-4.6", "anthropic", geminiFilter), false)
  })

  it("matches all models when mode is all", () => {
    const allFilter: FilterConfig = { ...geminiFilter, mode: "all" }
    assert.equal(matchesFilter("gpt-5.3-codex", "openai", allFilter), true)
    assert.equal(matchesFilter("claude-sonnet-4.6", "anthropic", allFilter), true)
  })

  it("calculates Gemini 2.5 Pro cost accurately", () => {
    // 1M input ($1.25) + 1M output ($10.00) = $11.25
    const cost = calculateCostUsd("gemini-2.5-pro", "google", 1_000_000, 1_000_000)
    assert.equal(cost, 11.25)
  })
})
