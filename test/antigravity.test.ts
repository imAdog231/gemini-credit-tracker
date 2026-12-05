import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import {
  isQuotaExceededError,
  recordAntigravityUsage,
  resolveApiKeyFromFile,
  shouldBillToCredit,
} from "../src/adapters/antigravity/index.js"
import { computeBudgetStatus, createDefaultConfig } from "../src/core/index.js"

describe("antigravity adapter", () => {
  it("detects Pro quota exhaustion errors", () => {
    assert.equal(isQuotaExceededError("Error 429 RESOURCE_EXHAUSTED"), true)
    assert.equal(isQuotaExceededError("Rate limit reached"), true)
    assert.equal(isQuotaExceededError("Completed successfully"), false)
  })

  it("excludes pro mode and non-fallback auto mode from $10 credit", () => {
    assert.equal(shouldBillToCredit("pro", false), false)
    assert.equal(shouldBillToCredit("auto", false), false)
    assert.equal(shouldBillToCredit("api", false), true)
    assert.equal(shouldBillToCredit("auto", true), true)
  })

  it("records usage only for api mode and auto fallback", () => {
    const dir = mkdtempSync(join(tmpdir(), "gct-agy-"))
    try {
      const logPath = join(dir, "usage.jsonl")
      const cfgPath = join(dir, "config.json")
      const cfg = createDefaultConfig(new Date())
      writeFileSync(cfgPath, JSON.stringify(cfg))

      // Pro mode -> not billed
      const proEntry = recordAntigravityUsage({
        mode: "pro",
        model: "gemini-2.5-pro",
        inputTokens: 1_000_000,
        outputTokens: 0,
        logPath,
        configPath: cfgPath,
      })
      assert.equal(proEntry, null)

      // Auto without fallback -> not billed
      const autoOk = recordAntigravityUsage({
        mode: "auto",
        fallbackTriggered: false,
        model: "gemini-2.5-pro",
        inputTokens: 1_000_000,
        outputTokens: 0,
        logPath,
        configPath: cfgPath,
      })
      assert.equal(autoOk, null)

      // API mode -> billed
      const apiEntry = recordAntigravityUsage({
        mode: "api",
        model: "gemini-2.5-pro",
        inputTokens: 1_000_000,
        outputTokens: 0,
        logPath,
        configPath: cfgPath,
      })
      assert.equal(apiEntry?.tokenSource, "actual")

      // Auto with fallback -> billed
      const fallbackEntry = recordAntigravityUsage({
        mode: "auto",
        fallbackTriggered: true,
        model: "gemini-2.5-pro",
        inputTokens: 1_000_000,
        outputTokens: 0,
        logPath,
        configPath: cfgPath,
      })
      assert.equal(fallbackEntry?.tokenSource, "actual")

      const status = computeBudgetStatus(cfg, new Date(), logPath)
      assert.equal(status.entryCount, 2)
      assert.equal(status.spentUsd, 2.5) // 2 * $1.25
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it("reads API key dynamically from key file", () => {
    const dir = mkdtempSync(join(tmpdir(), "gct-key-"))
    try {
      const keyFile = join(dir, ".gemini_api_key")
      assert.equal(resolveApiKeyFromFile(keyFile), null)
      writeFileSync(keyFile, "  demo-placeholder-key  \n")
      assert.equal(resolveApiKeyFromFile(keyFile), "demo-placeholder-key")
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
