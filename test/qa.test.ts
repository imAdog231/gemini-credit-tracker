import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { test, type TestContext } from "node:test"
import plugin, { desktopStatus } from "../src/adapters/opencode.js"
import { runAntigravity } from "../src/adapters/antigravity/run.js"
import { type AntigravityRecordInput } from "../src/adapters/antigravity/index.js"
import { appendUsage, computeBudgetStatus, createDefaultConfig, readUsageEntries } from "../src/core/index.js"

const cli = fileURLToPath(new URL("../src/cli/index.js", import.meta.url))

function sandbox(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "gct-qa-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const env = { ...process.env, GEMINI_CREDIT_TRACKER_DIR: root, CODEX_HOME: join(root, "codex"), CLAUDE_CONFIG_DIR: join(root, "claude") }
  return {
    root, env,
    config: join(root, "config.json"),
    ledger: join(root, "usage.jsonl"),
    command: (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { env, encoding: "utf8" }),
  }
}

test("init preserves even unknown settings and only --force resets the file", (t) => {
  const { config, command } = sandbox(t)
  const original = '{"locale":"zh-TW","resetDay":5,"displayCurrency":{"code":"TWD","symbol":"NT$","rate":33},"extra":true}'
  writeFileSync(config, original)
  const kept = command("init")
  assert.equal(kept.status, 0, kept.stderr)
  assert.match(kept.stdout, /已保留/)
  assert.equal(readFileSync(config, "utf8"), original)
  assert.match(command("config", "set", "resetDay", "5abc").stderr, /必須/)
  assert.equal(command("init", "--force").status, 0)
  assert.equal(JSON.parse(readFileSync(config, "utf8")).locale, "auto")
})

test("third-party Gemini, free and reported zero cost never increase credit spend", (t) => {
  const { ledger } = sandbox(t)
  const cfg = createDefaultConfig()
  const usage = { source: "manual" as const, sessionId: "fixture", input: 1_000_000, output: 0, model: "gemini-2.5-flash" }
  appendUsage({ ...usage, provider: "openrouter", messageId: "paid-third-party" }, ledger, cfg)
  appendUsage({ ...usage, provider: "openrouter", model: "gemini-2.5-flash:free", messageId: "free" }, ledger, cfg)
  appendUsage({ ...usage, provider: "google", messageId: "zero", cost: 0 }, ledger, cfg)
  const [thirdParty, free, zero] = readUsageEntries(0, ledger)
  assert.equal(thirdParty.costSource, "unverified")
  assert.equal(free.cost, 0)
  assert.equal(zero.cost, 0)
  assert.equal(computeBudgetStatus(cfg, new Date(), ledger).spentUsd, 0)
})

test("status twice imports Claude and Codex once; notify only imports its thread", (t) => {
  const { env, ledger, command } = sandbox(t)
  const projects = join(env.CLAUDE_CONFIG_DIR, "projects")
  const sessions = join(env.CODEX_HOME, "sessions")
  mkdirSync(projects, { recursive: true })
  mkdirSync(sessions, { recursive: true })
  const timestamp = new Date().toISOString()
  const jsonl = (rows: unknown[]) => rows.map(row => JSON.stringify(row)).join("\n") + "\n"
  writeFileSync(join(projects, "fixture.jsonl"), jsonl([{ sessionId: "claude", timestamp, message: { id: "m", model: "claude-sonnet-4.6", usage: { input_tokens: 100 } } }]))
  for (const id of ["thread-one", "thread-two"]) {
    writeFileSync(join(sessions, "rollout-" + id + ".jsonl"), jsonl([
      { type: "session_meta", payload: { id, model_provider: "openrouter" } },
      { type: "turn_context", payload: { model: "gemini-2.5-flash" } },
      { type: "event_msg", timestamp, payload: { info: { last_token_usage: { input_tokens: 100, cached_input_tokens: 10 } } } },
    ]))
  }
  assert.equal(command("hook", "codex-notify", JSON.stringify({ "thread-id": "thread-one" })).status, 0)
  const [entry] = readUsageEntries(0, ledger)
  assert.equal(entry.provider, "openrouter")
  assert.equal(entry.input, 90)
  assert.equal(entry.sessionId, "thread-one")
  assert.equal(readUsageEntries(0, ledger).length, 1)
  assert.equal(command("status").status, 0)
  const first = readFileSync(ledger, "utf8")
  assert.equal(first.trim().split("\n").length, 3)
  assert.equal(command("status").status, 0)
  assert.equal(readFileSync(ledger, "utf8"), first)
})

test("Codex corrects a legacy Google row only when its original session identifies the provider", (t) => {
  const { env, ledger, command } = sandbox(t)
  const sessions = join(env.CODEX_HOME, "sessions")
  mkdirSync(sessions, { recursive: true })
  const now = new Date()
  const cfg = createDefaultConfig(now)
  const id = "legacy-thread"
  const jsonl = (rows: unknown[]) => rows.map(row => JSON.stringify(row)).join("\n") + "\n"
  writeFileSync(ledger, jsonl([{
    type: "usage", source: "codex", sessionId: id, messageId: `${id}:3`,
    model: "gemini-2.5-pro", provider: "google", input: 1_000_000, output: 0, cost: 1.25, _ts: now.getTime(),
  }]))
  const session = join(sessions, `rollout-${id}.jsonl`)
  const writeSession = (modelProvider?: string) => writeFileSync(session, jsonl([
    { type: "session_meta", payload: { id, model_provider: modelProvider } },
    { type: "turn_context", payload: { model: "gemini-2.5-pro" } },
    { type: "event_msg", timestamp: now.toISOString(), payload: { info: { last_token_usage: { input_tokens: 1_000_000 } } } },
  ]))
  writeSession()
  assert.equal(command("status").status, 0)
  const [unverified] = readUsageEntries(0, ledger)
  assert.equal(unverified.provider, "unknown")
  assert.equal(unverified.costSource, "unverified")
  assert.equal(computeBudgetStatus(cfg, now, ledger).spentUsd, 0)

  writeSession("openrouter")
  const result = command("status")
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /\$0\.00 \/ \$10\.00/)
  const corrected = readUsageEntries(0, ledger)
  assert.equal(corrected.length, 1)
  assert.equal(corrected[0].provider, "openrouter")
  const first = readFileSync(ledger, "utf8")
  assert.equal(first.trim().split("\n").length, 2)
  assert.equal(command("status").status, 0)
  assert.equal(readFileSync(ledger, "utf8"), first)
})

test("OpenCode records unique steps sharing one assistant message ID", async (t) => {
  const { root, ledger } = sandbox(t)
  const previous = process.env.GEMINI_CREDIT_TRACKER_DIR
  process.env.GEMINI_CREDIT_TRACKER_DIR = root
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_CREDIT_TRACKER_DIR
    else process.env.GEMINI_CREDIT_TRACKER_DIR = previous
  })
  const location = { directory: "fixture" }
  const data = { assistantMessageID: "same", sessionID: "fixture" }
  const event = (id: string) => ({
    id, location, type: "session.step.ended",
    data: { ...data, tokens: { input: 10, output: 5, reasoning: 0, cache: { read: 0, write: 0 } } },
  })
  let completed!: () => void
  const done = new Promise<void>(resolve => { completed = resolve })
  const ctx = {
    location,
    event: { async *subscribe() {
      yield { location, type: "session.step.started", data: { ...data, model: { id: "gemini-2.5-flash", providerID: "google" } } }
      yield event("step-a")
      yield event("step-b")
      yield event("step-a")
      completed()
    } },
    rpc: { async register() { return { events: { async emit() {} }, async dispose() {} } } },
  }
  const dispose = await plugin.setup(ctx as unknown as Parameters<typeof plugin.setup>[0])
  await done
  await dispose?.()
  assert.deepEqual(readUsageEntries(0, ledger).map(entry => entry.messageId), ["step-a", "step-b"])
  const cfg = { ...createDefaultConfig(), locale: "zh-TW" as const, displayCurrency: { code: "TWD", symbol: "NT$", rate: 33 } }
  const display = desktopStatus(cfg, computeBudgetStatus(cfg, new Date(), ledger))
  assert.match(display.detail, /剩餘額度.*NT\$330/)
})

test("Antigravity retries only confirmed quota errors and only records success", async () => {
  for (const fixture of [
    { first: 0, error: "", api: 0, calls: 1, records: 0, exit: 0 },
    { first: 2, error: "Unknown flag --limit=429", api: 0, calls: 1, records: 0, exit: 2 },
    { first: 1, error: "HTTP 429: quota exceeded", api: 3, calls: 2, records: 0, exit: 3 },
    { first: 1, error: "RESOURCE_EXHAUSTED: limit reached", api: 0, calls: 2, records: 1, exit: 0 },
  ]) {
    const keys: Array<string | undefined> = []
    const recorded: AntigravityRecordInput[] = []
    const exit = await runAntigravity("auto", ["-p", "fixture"], {
      async run(_args, key) {
        keys.push(key)
        return key
          ? { code: fixture.api, stderr: "", responseChars: 4, result: { usage: { input_tokens: 100, output_tokens: 20, cache_read_tokens: 40 } } }
          : { code: fixture.first, stderr: fixture.error, responseChars: 0 }
      },
      readKey: () => "fixture",
      record(entry) { recorded.push(entry); return null },
    })
    assert.equal(exit, fixture.exit)
    assert.equal(keys.length, fixture.calls)
    assert.equal(keys[0], undefined)
    assert.equal(recorded.length, fixture.records)
    if (recorded[0]) {
      assert.equal(recorded[0].fallbackTriggered, true)
      assert.equal(recorded[0].inputTokens, 60)
      assert.equal(recorded[0].outputTokens, 20)
    }
  }
})

test("Antigravity JSON fallback keeps the Pro failure off stdout", (t) => {
  const { root, env } = sandbox(t)
  const keyDir = join(root, ".gemini", "antigravity-cli")
  mkdirSync(keyDir, { recursive: true })
  writeFileSync(join(keyDir, ".gemini_api_key"), "synthetic-fixture")
  const mock = join(root, "mock-agy.mjs")
  writeFileSync(mock, `
import childProcess from "node:child_process"
import { EventEmitter } from "node:events"
import { syncBuiltinESMExports } from "node:module"
import { PassThrough } from "node:stream"

childProcess.spawn = (_file, _args, options) => {
  const child = new EventEmitter()
  child.stdout = new PassThrough()
  child.stderr = new PassThrough()
  queueMicrotask(() => {
    const api = Boolean(options.env.GEMINI_API_KEY)
    const result = api ? { status: "SUCCESS", response: "fixture" }
      : { status: "ERROR", error: "RESOURCE_EXHAUSTED" }
    child.stdout.end(JSON.stringify(result) + "\\n")
    child.stderr.end()
    child.emit("close", api ? 0 : 1, null)
  })
  return child
}
syncBuiltinESMExports()
`)
  const result = spawnSync(process.execPath, [
    "--import", pathToFileURL(mock).href, cli, "hook", "agy-run", "auto", "-p", "fixture", "--output-format", "json",
  ], { env: { ...env, HOME: root, USERPROFILE: root }, encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout), { status: "SUCCESS", response: "fixture" })
  assert.match(result.stderr, /RESOURCE_EXHAUSTED/)
})
