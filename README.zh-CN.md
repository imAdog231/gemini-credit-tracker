[English](./README.md) | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md)

# Google AI API 赠金额度与自定义月重置监测工具 (`gemini-credit-tracker`)

专为 **Google AI Pro 每月 $10 USD 赠金** 设计的跨平台额度追踪工具，支持 **OpenCode**、**Claude Code** 与 **Codex CLI**。

<p align="center">
  <img src="./assets/preview-zh-CN.svg" alt="Gemini 赠金额度追踪器预览" width="760" />
</p>

---

## 让 AI Agent 自动帮你安装（一句话 Prompt）

无需手动运行安装脚本，直接将这句话复制粘贴给你的 AI 助手（OpenCode、Claude Code 或 Codex CLI）：

```text
请依照 AGENT_INSTALL.md，帮我把 https://github.com/RyanBNB/gemini-credit-tracker 安装并适配到我当前的环境
```

---

## 核心特性

- **默认仅统计 Google Gemini**：仅计入 `provider` 为 `google` 或模型名称包含 `gemini` 的记录，避免使用 OpenAI（ChatGPT 方案）、Claude 或免费模型时误占 Gemini 赠金。（可在配置文件改为 `"all"` 追踪全部模型。）
- **自定义每月重置日（`1`–`31` 号）**：
  > **重要提示**：Google AI Pro 的每月 $10 赠金按“**首次领取赠金的每月对应日**”发放重置（并非每月 1 号）。
  - 运行 `gemini-credit init` 时会自动将 `resetDay` 设为**安装当天的日期**。
  - 若设为 `29`–`31` 号，遇到 2 月（28/29 天）或 30 天小月时会自动对齐当月最后一天。
- **三语系自动检测（`en` / `zh-TW` / `zh-CN`）**：默认 `locale: "auto"`，根据系统／终端语系自动切换英文、繁体中文或简体中文。
- **美元 + 可选本地货币换算**：默认仅显示美元（`$10.00`）；配置 `displayCurrency`（例如人民币 `CNY` / `¥` / `7.2`）后可同步显示换算金额。
- **统一 CLI 命令（`gemini-credit` / `gct`）**：随时查询本期已用额度、剩余天数、进度条、各模型与各平台明细。

---

## 支持平台

| 平台 | 集成方式 | 追踪机制 |
| --- | --- | --- |
| **OpenCode (V2)** | 原生插件（`dist/adapters/opencode.js`、`./tui`、`./gui-experimental`） | 实时事件累计 + TUI Toast 通知 + Desktop 底部状态栏 |
| **Claude Code** | `Stop` Hook + `statusLine`（`gemini-credit hook claude-stop`） | 解析本地 `~/.claude/projects/**/*.jsonl` |
| **Codex CLI** | `notify` Hook（`gemini-credit hook codex-notify`） | 解析本地 `~/.codex/sessions/**/*.jsonl` |

---

## 配置文件示例（`~/.config/gemini-credit-tracker/config.json`）

```json
{
  "locale": "auto",
  "monthlyBudgetUsd": 10.0,
  "warnAt": 0.8,
  "resetDay": 6,
  "resetHour": 0,
  "displayCurrency": {
    "code": "CNY",
    "symbol": "¥",
    "rate": 7.2
  },
  "filter": {
    "mode": "gemini",
    "providers": ["google"],
    "modelPattern": "gemini"
  }
}
```

> **提示**：随时可用 `gemini-credit config set resetDay 15` 修改每月重置日，或用 `gemini-credit config set displayCurrency none` 关闭本地货币换算。

---

## 常用 CLI 命令

```bash
gemini-credit                 # 查看当前计费周期额度状态
gemini-credit init            # 以今日日期初始化 config.json（resetDay）
gemini-credit models          # 按模型与平台查看用量明细
gemini-credit config show     # 查看当前配置
gemini-credit config set resetDay 15
gemini-credit config set displayCurrency CNY:¥:7.2
```

---

## 开源协议与致谢

- **MIT License** — 详见 [LICENSE](./LICENSE)。
- 本项目改编自 [tongsh6/opencode-token-tracker](https://github.com/tongsh6/opencode-token-tracker)，在此基础上重构为支持多平台适配器、自定义月结重置日、三语系自动切换与 Gemini 专用额度筛选。
