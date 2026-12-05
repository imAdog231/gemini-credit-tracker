import type { Rpc } from "@opencode/plugin/rpc"

export interface TrackerToast {
  title: string
  message: string
  variant: "info" | "success" | "warning" | "error"
  duration: number
  sessionID?: string
}

export const TrackerRpc = {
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
          label: { type: "string" },
          display: { type: "string" },
          detail: { type: "string" },
        },
        required: [
          "spentUsd",
          "limitUsd",
          "remainingUsd",
          "percentage",
          "warning",
          "exceeded",
          "nextReset",
          "daysRemaining", "label", "display", "detail",
        ],
        additionalProperties: false,
      },
    },
  },
  events: {
    toast: {
      schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          message: { type: "string" },
          variant: { enum: ["info", "success", "warning", "error"] },
          duration: { type: "number" },
          sessionID: { type: "string" },
        },
        required: ["title", "message", "variant", "duration"],
        additionalProperties: false,
      },
    },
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
          label: { type: "string" },
          display: { type: "string" },
          detail: { type: "string" },
        },
        required: [
          "spentUsd",
          "limitUsd",
          "remainingUsd",
          "percentage",
          "warning",
          "exceeded",
          "nextReset",
          "daysRemaining", "label", "display", "detail",
        ],
        additionalProperties: false,
      },
    },
  },
} as const satisfies Rpc.Definition

export function isTrackerToast(value: unknown): value is TrackerToast {
  if (!value || typeof value !== "object") return false
  const t = value as Record<string, unknown>
  return typeof t.title === "string"
    && typeof t.message === "string"
    && ["info", "success", "warning", "error"].includes(String(t.variant))
    && typeof t.duration === "number"
    && Number.isFinite(t.duration)
}
