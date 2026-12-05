import type * as Plugin from "@opencode/plugin/promise/plugin"
import {
  appendUsage,
  computeBudgetStatus,
  formatMoney,
  formatResetDateShort,
  formatTokens,
  getConfigPath,
  getMessages,
  getUsageLogPath,
  loadConfig,
  resolveLocale,
  type TrackerConfig,
  type BudgetStatus,
} from "../core/index.js"
import { TrackerRpc } from "./opencode-rpc.js"

export function desktopStatus(cfg: TrackerConfig, status: BudgetStatus) {
  const { cycleStart, entryCount, ...numbers } = status
  const locale = resolveLocale(cfg.locale)
  const msg = getMessages(locale)
  const money = (value: number) => formatMoney(value, cfg.displayCurrency, locale)
  const display = `${money(status.spentUsd)} / ${money(status.limitUsd)}`
  return {
    ...numbers,
    label: cfg.filter.mode === "all" ? msg.cycleBudgetAllLabel : msg.cycleBudgetLabel,
    display,
    detail: `${display} · ${msg.remaining}: ${money(status.remainingUsd)} · ${msg.resetSchedule(cfg.resetDay, cfg.resetHour, formatResetDateShort(status.nextReset), status.daysRemaining)}`,
  }
}

type ServerEvent = ReturnType<Plugin.Context["event"]["subscribe"]> extends AsyncIterable<infer Event> ? Event : never
type StepStarted = Extract<ServerEvent, { type: "session.step.started" }>["data"]

export const GeminiCreditPlugin: Plugin.Plugin = {
  id: "gemini-credit-tracker",
  async setup(ctx) {
    const controller = new AbortController()
    const steps = new Map<string, Pick<StepStarted, "agent" | "model">>()
    const seen = new Set<string>()

    const registration = await ctx.rpc.register(TrackerRpc, {
      status: async () => {
        const cfg = loadConfig()
        return desktopStatus(cfg, computeBudgetStatus(cfg))
      },
    })

    async function stepInfo(sessionID: string, messageID: string) {
      const step = steps.get(messageID)
      if (step) return step
      try {
        const messages = await ctx.session.context({ sessionID }, { signal: controller.signal })
        const message = messages.find((item) => item.id === messageID && item.type === "assistant")
        if (message?.type === "assistant") {
          steps.set(messageID, message)
          return message
        }
      } catch {
        // Fallback to unknown model when context unavailable
      }
      return undefined
    }

    async function recordAndNotify(
      sessionID: string,
      messageID: string,
      model: string,
      provider: string,
      input: number,
      output: number,
      reasoning: number,
      cacheRead: number,
      cacheWrite: number,
    ) {
      const dedupKey = `${sessionID}:${messageID}`
      if (seen.has(dedupKey)) return
      const cfg = loadConfig(getConfigPath())
      const entry = appendUsage(
        {
          source: "opencode",
          sessionId: sessionID,
          messageId: messageID,
          model,
          provider,
          input,
          output,
          reasoning,
          cacheRead,
          cacheWrite,
        },
        getUsageLogPath(),
        cfg,
      )
      if (!entry) return
      seen.add(dedupKey)
      if (seen.size > 10_000) {
        for (const k of Array.from(seen).slice(0, 5_000)) seen.delete(k)
      }

      const status = computeBudgetStatus(cfg, new Date(), getUsageLogPath())
      await registration.events.emit("budget", desktopStatus(cfg, status))

      if (!cfg.toast.enabled) return
      const locale = resolveLocale(cfg.locale)
      const msg = getMessages(locale)
      const pct = Math.round(status.percentage * 100)
      const costStr = formatMoney(entry.cost, cfg.displayCurrency, locale)
      const nextStr = formatResetDateShort(status.nextReset)

      await registration.events.emit("toast", {
        title: status.exceeded
          ? msg.toastExceededTitle
          : msg.toastTitle(formatTokens(input + output)),
        message: msg.toastSummary(costStr, pct, nextStr),
        variant: status.exceeded ? "error" : status.warning ? "warning" : "info",
        duration: status.exceeded ? 5000 : cfg.toast.duration,
        sessionID,
      })
    }

    async function handle(event: ServerEvent): Promise<void> {
      if (event.location?.directory !== ctx.location.directory) return
      switch (event.type) {
        case "session.step.started":
          if (steps.size >= 10_000) steps.delete(steps.keys().next().value!)
          steps.set(event.data.assistantMessageID, event.data)
          return
        case "session.step.ended":
        case "session.step.failed": {
          const data = event.data
          if (!data.tokens) return
          const step = await stepInfo(data.sessionID, data.assistantMessageID)
          await recordAndNotify(
            data.sessionID,
            event.id,
            step?.model.id ?? "unknown",
            step?.model.providerID ?? "unknown",
            data.tokens.input,
            data.tokens.output + data.tokens.reasoning,
            data.tokens.reasoning,
            data.tokens.cache.read,
            data.tokens.cache.write,
          )
          return
        }
        case "session.compaction.ended":
        case "session.compaction.failed": {
          const data = event.data
          if (!data.tokens) return
          const model = "model" in data ? data.model : undefined
          await recordAndNotify(
            data.sessionID,
            event.id,
            model?.id ?? "unknown",
            model?.providerID ?? "unknown",
            data.tokens.input,
            data.tokens.output + data.tokens.reasoning,
            data.tokens.reasoning,
            data.tokens.cache.read,
            data.tokens.cache.write,
          )
          return
        }
      }
    }

    const consume = (async () => {
      try {
        for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
          if (controller.signal.aborted) break
          try {
            await handle(event)
          } catch (error) {
            console.error("[gemini-credit-tracker] event error:", error)
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("[gemini-credit-tracker] subscription failed:", error)
        }
      }
    })()

    let cleanup: Promise<void> | undefined
    return () => (cleanup ??= (async () => {
      controller.abort()
      await consume
      await registration.dispose()
      steps.clear()
      seen.clear()
    })())
  },
}

export default GeminiCreditPlugin
