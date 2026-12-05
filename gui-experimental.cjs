const { Plugin, Slot } = require("@opencode/plugin/gui")
const { createSignal, createEffect, onCleanup } = require("solid-js")

const TrackerRpc = {
  id: "gemini-credit-tracker",
  methods: {
    status: {
      input: { type: "null" },
      output: {
        type: "object",
        properties: {
          spentUsd: { type: "number" },
          limitUsd: { type: "number" },
          remainingUsd: { type: "number" },
          percentage: { type: "number" },
          warning: { type: "boolean" },
          exceeded: { type: "boolean" },
          nextReset: { type: "number" },
          daysRemaining: { type: "number" },
        },
        required: ["spentUsd", "limitUsd", "remainingUsd", "percentage", "warning", "exceeded", "nextReset", "daysRemaining"],
        additionalProperties: false,
      },
    },
  },
  events: {
    budget: {
      schema: {
        type: "object",
        properties: {
          spentUsd: { type: "number" },
          limitUsd: { type: "number" },
          remainingUsd: { type: "number" },
          percentage: { type: "number" },
          warning: { type: "boolean" },
          exceeded: { type: "boolean" },
          nextReset: { type: "number" },
          daysRemaining: { type: "number" },
        },
        required: ["spentUsd", "limitUsd", "remainingUsd", "percentage", "warning", "exceeded", "nextReset", "daysRemaining"],
        additionalProperties: false,
      },
    },
  },
}

function formatUsd(cost) {
  if (cost < 0.01 && cost > 0) return `$${cost.toFixed(3)}`
  return `$${cost.toFixed(2)}`
}

function formatReset(ts) {
  if (!ts) return "-"
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:00`
}

exports.default = Plugin.define({
  setup(ctx) {
    const [summary, setSummary] = createSignal(null)
    const rpc = ctx.client.rpc(TrackerRpc)

    const currentDirectory = () => {
      const session = ctx.sessions.current()
      if (session && session.server && session.server.builtin && session.directory) {
        return session.directory
      }
      try {
        const proj = ctx.projects && typeof ctx.projects.current === "function" ? ctx.projects.current() : null
        if (proj && proj.worktree) return proj.worktree
        const list = ctx.projects && typeof ctx.projects.list === "function" ? ctx.projects.list() : null
        if (Array.isArray(list) && list[0] && list[0].worktree) return list[0].worktree
      } catch {}
      return undefined
    }

    async function refresh() {
      const dir = currentDirectory()
      const opts = dir ? { location: { directory: dir } } : undefined
      try {
        const res = await rpc.status(null, opts)
        if (res && typeof res.spentUsd === "number") {
          setSummary(res)
        }
      } catch {
        // Silent when server is not ready
      }
    }

    const unsubscribe = rpc.events.on("budget", (event) => {
      const data = event && event.data ? event.data : event
      if (data && typeof data.spentUsd === "number") {
        setSummary(data)
      }
    })

    createEffect(() => {
      currentDirectory()
      void refresh()
    })

    const timer = setInterval(() => void refresh(), 30_000)
    onCleanup(() => {
      clearInterval(timer)
      if (typeof unsubscribe === "function") unsubscribe()
    })

    ctx.add(Slot, {
      at: "window.bottom",
      render: () => {
        const bar = document.createElement("div")
        bar.style.cssText = "display:flex;align-items:center;justify-content:center;width:100%;padding:2px 12px 6px 12px;"

        const btn = document.createElement("button")
        btn.type = "button"
        btn.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:6px;font-size:12px;line-height:16px;background:transparent;border:none;cursor:pointer;white-space:nowrap;color:var(--text-weak,#9ca3af);"

        const dot = document.createElement("span")
        dot.style.cssText = "width:7px;height:7px;border-radius:9999px;display:inline-block;flex-shrink:0;"

        const text = document.createElement("span")
        btn.appendChild(dot)
        btn.appendChild(text)
        bar.appendChild(btn)

        btn.addEventListener("click", async () => {
          await refresh()
          const s = summary()
          if (!s) return
          const pct = Math.round(s.percentage * 100)
          ctx.toast.show({
            variant: s.exceeded ? "error" : s.warning ? "warning" : "info",
            title: `Gemini Credit (${pct}%)`,
            message: `${formatUsd(s.spentUsd)} / ${formatUsd(s.limitUsd)} · Remaining ${formatUsd(s.remainingUsd)} · Reset ${formatReset(s.nextReset)}`,
          })
        })

        createEffect(() => {
          const s = summary()
          if (!s || !s.limitUsd) {
            bar.style.display = "none"
            return
          }
          bar.style.display = "flex"
          const pct = Math.round(s.percentage * 100)
          if (s.exceeded) {
            dot.style.backgroundColor = "#ef4444"
            btn.style.color = "#f87171"
          } else if (s.warning) {
            dot.style.backgroundColor = "#f59e0b"
            btn.style.color = "#fbbf24"
          } else {
            dot.style.backgroundColor = "#22c55e"
            btn.style.color = "var(--text-weak,#9ca3af)"
          }
          text.textContent = `Gemini ${formatUsd(s.spentUsd)} / ${formatUsd(s.limitUsd)} · ${pct}% · Reset ${formatReset(s.nextReset)}`
        })

        return bar
      },
    })
  },
})
