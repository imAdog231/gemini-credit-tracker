import type { LocaleSetting, SupportedLocale } from "./types.js"

export function detectSystemLocale(env: NodeJS.ProcessEnv = process.env): SupportedLocale {
  const raw = (
    env.LC_ALL ||
    env.LC_MESSAGES ||
    env.LANG ||
    Intl.DateTimeFormat().resolvedOptions().locale ||
    "en"
  ).toLowerCase()

  if (
    raw.includes("zh-tw") ||
    raw.includes("zh_tw") ||
    raw.includes("zh-hk") ||
    raw.includes("zh_hk") ||
    raw.includes("zh-hant") ||
    raw.includes("zh_hant")
  ) {
    return "zh-TW"
  }

  if (
    raw.includes("zh-cn") ||
    raw.includes("zh_cn") ||
    raw.includes("zh-sg") ||
    raw.includes("zh_sg") ||
    raw.includes("zh-hans") ||
    raw.includes("zh_hans") ||
    raw.startsWith("zh")
  ) {
    return "zh-CN"
  }

  return "en"
}

export function resolveLocale(setting: LocaleSetting, env?: NodeJS.ProcessEnv): SupportedLocale {
  if (setting === "auto") return detectSystemLocale(env)
  return setting
}

export interface Messages {
  title: string
  cycleBudgetLabel: string
  cycleBudgetAllLabel: string
  spent: string
  remaining: string
  limit: string
  resetSchedule: (day: number, hour: number, nextDateStr: string, daysLeft: number) => string
  statusOk: string
  statusWarn: (pct: number) => string
  statusExceeded: string
  toastTitle: (tokens: string) => string
  toastExceededTitle: string
  toastSummary: (costStr: string, pct: number, nextDateStr: string) => string
  initSaved: (path: string) => string
  initResetReminder: (day: number) => string
  noUsageYet: string
  byModel: string
  byPlatform: string
  configUpdated: (key: string, val: string) => string
  helpText: string
}

const MESSAGES: Record<SupportedLocale, Messages> = {
  en: {
    title: "Gemini Credit Tracker",
    cycleBudgetLabel: "Monthly Gemini Credit",
    cycleBudgetAllLabel: "Monthly AI Credit (All Models)",
    spent: "Spent",
    remaining: "Remaining",
    limit: "Limit",
    resetSchedule: (day, hour, nextDateStr, daysLeft) =>
      `Cycle: Day ${day} at ${String(hour).padStart(2, "0")}:00 (Next reset: ${nextDateStr}, ${daysLeft}d left)`,
    statusOk: "OK",
    statusWarn: (pct) => `Warning (>=${pct}%)`,
    statusExceeded: "Exceeded",
    toastTitle: (tokens) => `Used ${tokens} tokens`,
    toastExceededTitle: "Gemini Credit Limit Reached!",
    toastSummary: (costStr, pct, nextDateStr) =>
      `${costStr} · Cycle ${pct}% · Resets ${nextDateStr}`,
    initSaved: (path) => `Config initialized at ${path}`,
    initResetReminder: (day) =>
      `Note: Monthly resetDay is set to today (day ${day}). Google AI Pro $10 credits reset on your initial claim anniversary day—not the 1st of the month. Update resetDay (1-31) anytime via 'gemini-credit config set resetDay <day>'.`,
    noUsageYet: "No matching usage recorded in the current billing cycle yet.",
    byModel: "By Model",
    byPlatform: "By Platform",
    configUpdated: (key, val) => `Updated ${key} = ${val}`,
    helpText: `gemini-credit (gct) - Google Gemini API Credit & Billing Cycle Monitor

Usage:
  gemini-credit [command] [options]

Commands:
  status        Show current billing cycle credit status (default)
  init          Initialize missing config; --force resets settings
  models        Show usage breakdown by model and platform
  config        View or update config (get / set)
  hook <type>   Run adapter hook (claude-stop | claude-statusline | codex-notify | agy-run | agy-record)
  help          Show this help message

Examples:
  gemini-credit status
  gemini-credit init
  gemini-credit config set resetDay 15
  gemini-credit config set locale zh-TW
  gemini-credit config set monthlyBudgetUsd 10
  gemini-credit config set displayCurrency TWD:NT$:33
  gemini-credit config set filter.mode all`,
  },
  "zh-TW": {
    title: "Gemini 贈金額度追蹤器",
    cycleBudgetLabel: "本期 Gemini 贈金預算",
    cycleBudgetAllLabel: "本期 AI 預算（全部模型）",
    spent: "已使用",
    remaining: "剩餘額度",
    limit: "本期上限",
    resetSchedule: (day, hour, nextDateStr, daysLeft) =>
      `重置週期：每月 ${day} 號 ${String(hour).padStart(2, "0")}:00（下次重置：${nextDateStr}，剩 ${daysLeft} 天）`,
    statusOk: "正常",
    statusWarn: (pct) => `預警 (>=${pct}%)`,
    statusExceeded: "已達上限",
    toastTitle: (tokens) => `本次消耗 ${tokens} tokens`,
    toastExceededTitle: "⚠️ Gemini 贈金已達本期上限！",
    toastSummary: (costStr, pct, nextDateStr) =>
      `${costStr} · 本期 ${pct}% · 重置 ${nextDateStr}`,
    initSaved: (path) => `已建立設定檔：${path}`,
    initResetReminder: (day) =>
      `提醒：已預設將每月重置日設為今日（${day} 號）。Google AI Pro 每月 $10 贈金是依「首次領取贈金的每月對應日」重置（非每月 1 號），若您的發放日不同，請隨時執行 gemini-credit config set resetDay <1-31> 或直接修改設定檔。`,
    noUsageYet: "目前計費週期尚無符合條件的用量紀錄。",
    byModel: "依模型分類",
    byPlatform: "依平台分類",
    configUpdated: (key, val) => `已更新 ${key} = ${val}`,
    helpText: `gemini-credit (gct) - Google Gemini API 贈金額度與自訂月重置監測工具

用法：
  gemini-credit [指令] [選項]

指令：
  status        顯示目前計費週期額度狀態（預設）
  init          初始化缺少的設定檔；--force 重設
  models        顯示依模型與平台分類的用量明細
  config        檢視或修改設定（get / set）
  hook <類型>   執行平台 Hook（claude-stop | claude-statusline | codex-notify | agy-run | agy-record）
  help          顯示此說明

常用範例：
  gemini-credit status
  gemini-credit init
  gemini-credit config set resetDay 15
  gemini-credit config set locale zh-TW
  gemini-credit config set monthlyBudgetUsd 10
  gemini-credit config set displayCurrency TWD:NT$:33
  gemini-credit config set filter.mode all`,
  },
  "zh-CN": {
    title: "Gemini 赠金额度追踪器",
    cycleBudgetLabel: "本期 Gemini 赠金预算",
    cycleBudgetAllLabel: "本期 AI 预算（全部模型）",
    spent: "已使用",
    remaining: "剩余额度",
    limit: "本期上限",
    resetSchedule: (day, hour, nextDateStr, daysLeft) =>
      `重置周期：每月 ${day} 号 ${String(hour).padStart(2, "0")}:00（下次重置：${nextDateStr}，剩 ${daysLeft} 天）`,
    statusOk: "正常",
    statusWarn: (pct) => `预警 (>=${pct}%)`,
    statusExceeded: "已达上限",
    toastTitle: (tokens) => `本次消耗 ${tokens} tokens`,
    toastExceededTitle: "⚠️ Gemini 赠金已达本期上限！",
    toastSummary: (costStr, pct, nextDateStr) =>
      `${costStr} · 本期 ${pct}% · 重置 ${nextDateStr}`,
    initSaved: (path) => `已创建配置文件：${path}`,
    initResetReminder: (day) =>
      `提示：已默认将每月重置日设为今日（${day} 号）。Google AI Pro 每月 $10 赠金按“首次领取赠金的每月对应日”重置（非每月 1 号），若您的发放日不同，请随时运行 gemini-credit config set resetDay <1-31> 或直接修改配置文件。`,
    noUsageYet: "当前计费周期暂无符合条件的用量记录。",
    byModel: "按模型分类",
    byPlatform: "按平台分类",
    configUpdated: (key, val) => `已更新 ${key} = ${val}`,
    helpText: `gemini-credit (gct) - Google Gemini API 赠金额度与自定义月重置监测工具

用法：
  gemini-credit [命令] [选项]

命令：
  status        显示当前计费周期额度状态（默认）
  init          初始化缺少的配置文件；--force 重置
  models        显示按模型与平台分类的用量明细
  config        查看或修改配置（get / set）
  hook <类型>   运行平台 Hook（claude-stop | claude-statusline | codex-notify | agy-run | agy-record）
  help          显示此帮助信息

常用示例：
  gemini-credit status
  gemini-credit init
  gemini-credit config set resetDay 15
  gemini-credit config set locale zh-CN
  gemini-credit config set monthlyBudgetUsd 10
  gemini-credit config set displayCurrency CNY:¥:7.2
  gemini-credit config set filter.mode all`,
  },
}

export function getMessages(locale: SupportedLocale): Messages {
  return MESSAGES[locale]
}
