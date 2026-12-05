import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { ingestClaudeTranscript } from "../src/adapters/claude-code.js"
import { ingestCodexSessionFile } from "../src/adapters/codex.js"
import { computeBudgetStatus, createDefaultConfig } from "../src/core/index.js"

describe("platform adapters ingestion", () => {
  it("ingests Claude Code transcript and deduplicates", () => {
    const dir = mkdtempSync(join(tmpdir(), "gct-claude-"))
    try {
      const transcript = join(dir, "session.jsonl")
      const logPath = join(dir, "usage.jsonl")
      const cfgPath = join(dir, "config.json")
      const cfg = createDefaultConfig(new Date())
      writeFileSync(cfgPath, JSON.stringify(cfg))
      writeFileSync(
        transcript,
        JSON.stringify({
          sessionId: "s1",
          timestamp: new Date().toISOString(),
          message: {
            id: "m1",
            model: "gemini-2.5-pro",
            usage: { input_tokens: 1_000_000, output_tokens: 0 },
          },
        }) + "\n",
      )

      const first = ingestClaudeTranscript(transcript, logPath, cfgPath)
      const second = ingestClaudeTranscript(transcript, logPath, cfgPath)
      assert.equal(first, 1)
      assert.equal(second, 1) // append happens, readUsageEntries deduplicates

      const status = computeBudgetStatus(cfg, new Date(), logPath)
      assert.equal(status.entryCount, 1)
      assert.equal(status.spentUsd, 1.25)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it("ingests Codex session log and ignores non-Gemini in default filter", () => {
    const dir = mkdtempSync(join(tmpdir(), "gct-codex-"))
    try {
      const sessionFile = join(dir, "codex.jsonl")
      const logPath = join(dir, "usage.jsonl")
      const cfgPath = join(dir, "config.json")
      const cfg = createDefaultConfig(new Date())
      writeFileSync(cfgPath, JSON.stringify(cfg))
      writeFileSync(
        sessionFile,
        [
          JSON.stringify({ type: "session_meta", payload: { id: "cx1" } }),
          JSON.stringify({ type: "turn_context", payload: { model: "gpt-5.3-codex", provider: "openai" } }),
          JSON.stringify({
            type: "event_msg",
            timestamp: new Date().toISOString(),
            payload: { info: { last_token_usage: { input_tokens: 500_000, output_tokens: 100_000 } } },
          }),
        ].join("\n") + "\n",
      )

      const ingested = ingestCodexSessionFile(sessionFile, logPath, cfgPath)
      assert.equal(ingested, 1)

      const geminiStatus = computeBudgetStatus(cfg, new Date(), logPath)
      assert.equal(geminiStatus.spentUsd, 0) // OpenAI excluded from Gemini credit budget!
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
