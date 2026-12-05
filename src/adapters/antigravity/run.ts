import { spawn } from "node:child_process"
import { isQuotaExceededError, recordAntigravityUsage, resolveApiKeyFromFile, type AntigravityMode } from "./index.js"

interface Result {
  status?: string
  error?: string
  response?: string
  conversation_id?: string
  model?: string
  usage?: Record<string, number>
}

interface Attempt {
  code: number
  stderr: string
  result?: Result
  responseChars: number
}

const executable = process.platform === "win32" ? "agy.exe" : "agy"

function run(args: string[], apiKey: string | undefined, capture: boolean, jsonOutput: boolean): Promise<Attempt> {
  const env = { ...process.env }
  for (const name of Object.keys(env)) {
    if (["GEMINI_API_KEY", "AGY_ADC_AUTH", "GOOGLE_GEMINI_BASE_URL"].includes(name.toUpperCase())) delete env[name]
  }
  if (apiKey) env.GEMINI_API_KEY = apiKey
  const settings = JSON.stringify({ modelProvider: apiKey ? "gemini" : "", useG1Credits: false })
  return new Promise((resolve, reject) => {
    const child = spawn(executable, ["--settings", settings, ...args], {
      env, stdio: capture ? ["inherit", "pipe", "pipe"] : "inherit",
    })
    let stderr = ""
    let stdout = ""
    let overflow = false
    let responseChars = 0
    child.stderr?.setEncoding("utf8").on("data", chunk => {
      stderr = (stderr + chunk).slice(-16384)
      process.stderr.write(chunk)
    })
    child.stdout?.setEncoding("utf8").on("data", chunk => {
      responseChars += chunk.length
      if (!overflow && stdout.length + chunk.length <= 8_388_608) stdout += chunk
      else {
        overflow = true
        process.stdout.write(stdout + chunk)
        stdout = ""
      }
    })
    child.once("error", reject)
    child.once("close", (code, signal) => {
      let result: Result | undefined
      try {
        const parsed = JSON.parse(stdout)
        if (parsed && typeof parsed.status === "string") result = parsed
      } catch { /* Older clients may return plain text. */ }
      if (jsonOutput || !result) process.stdout.write(stdout)
      else if (result.response) console.log(result.response)
      else if (result.error && !stderr.includes(result.error)) console.error(result.error)
      resolve({ code: code || (signal ? 130 : result?.status && result.status !== "SUCCESS" ? 1 : 0), stderr, result, responseChars })
    })
  })
}

export async function runAntigravity(
  mode: AntigravityMode,
  args: string[],
  io = { run, readKey: resolveApiKeyFromFile, record: recordAntigravityUsage },
): Promise<number> {
  if (args.some(arg => /^--?settings(?:=|$)/.test(arg))) {
    throw new Error("agy wrappers manage --settings; remove the conflicting argument.")
  }
  const promptIndex = args.findIndex(arg => /^(?:-p|--print|--prompt)(?:=|$)/.test(arg))
  const headless = promptIndex !== -1
  const prompt = args[promptIndex]?.match(/^[^=]+=(.*)$/s)?.[1] ?? args[promptIndex + 1]
  if (mode === "pro" || (mode === "auto" && !headless)) return (await io.run(args, undefined, false, false)).code
  if (!headless || !prompt || (args[promptIndex]?.indexOf("=") === -1 && prompt.startsWith("-"))) throw new Error("API tracking requires a single explicit -p or --print prompt.")
  if (args.some(arg => /^--input-format(?:=|$)/.test(arg))) throw new Error("Streaming input is not supported by the API tracking wrapper.")
  const format = args.find(arg => arg.startsWith("--output-format="))?.split("=")[1]
    ?? (args.includes("--output-format") ? args[args.indexOf("--output-format") + 1] : undefined)
  if (format && format !== "json") throw new Error("The API tracking wrapper supports --output-format json or the default text display.")
  const runArgs = format ? args : [...args, "--output-format", "json"]
  if (mode === "auto") {
    const first = await io.run(runArgs, undefined, true, format === "json")
    if (!first.code || first.code === 130 || (first.result && first.result.status !== "ERROR") ||
        !isQuotaExceededError(first.result ? first.result.error ?? "" : first.stderr)) return first.code
  }
  const key = io.readKey()
  if (!key) throw new Error("Place your Gemini API key in ~/.gemini/antigravity-cli/.gemini_api_key.")
  if (mode === "auto") console.error("[gemini-credit] Pro quota reached; retrying once with Gemini API.")
  const response = await io.run(runArgs, key, true, format === "json")
  if (!response.code) {
    const usage = response.result?.usage
    const count = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined
    const input = count(usage?.input_tokens)
    const output = count(usage?.output_tokens)
    const cached = count(usage?.cache_read_tokens) ?? 0
    const model = response.result?.model ?? args.find(arg => arg.startsWith("--model="))?.slice(8)
      ?? (args.includes("--model") ? args[args.indexOf("--model") + 1] : undefined)
    io.record({
      mode, fallbackTriggered: mode === "auto", model,
      sessionId: response.result?.conversation_id,
      inputTokens: input === undefined ? undefined : Math.max(0, input - cached),
      outputTokens: output,
      cacheReadTokens: cached, promptChars: prompt.length,
      responseChars: response.result?.response?.length ?? response.responseChars,
    })
  }
  return response.code
}
