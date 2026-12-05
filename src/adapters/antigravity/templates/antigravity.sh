#!/usr/bin/env bash
# Antigravity CLI (agy) Bash/Zsh integration for gemini-credit-tracker
# Source this file in ~/.bashrc or ~/.zshrc:
#   source "$HOME/.config/gemini-credit-tracker/app/src/adapters/antigravity/templates/antigravity.sh"

GCT_AGY_KEY_FILE="${HOME}/.gemini/antigravity-cli/.gemini_api_key"

_gct_read_agy_key() {
  if [ -f "$GCT_AGY_KEY_FILE" ]; then
    tr -d '[:space:]' < "$GCT_AGY_KEY_FILE"
  fi
}

agy-pro() {
  # Uses Google AI Pro subscription quota (NOT billed to $10 API credit)
  env -u GEMINI_API_KEY agy "$@"
}

agy-api() {
  local api_key
  api_key="$(_gct_read_agy_key)"
  if [ -z "$api_key" ]; then
    echo "API key file not found: $GCT_AGY_KEY_FILE" >&2
    return 1
  fi
  local tmp_out
  tmp_out="$(mktemp)"
  GEMINI_API_KEY="$api_key" agy "$@" 2>&1 | tee "$tmp_out"
  local exit_code=${PIPESTATUS[0]}
  local resp_chars
  resp_chars=$(wc -c < "$tmp_out" | tr -d ' ')
  rm -f "$tmp_out"
  if command -v gemini-credit >/dev/null 2>&1; then
    gemini-credit hook agy-record --mode api --prompt-chars "${#*}" --response-chars "$resp_chars" >/dev/null 2>&1 || true
  fi
  return "$exit_code"
}

agy-auto() {
  local tmp_out
  tmp_out="$(mktemp)"
  env -u GEMINI_API_KEY agy "$@" 2>&1 | tee "$tmp_out"
  local exit_code=${PIPESTATUS[0]}
  if [ "$exit_code" -ne 0 ] || grep -qiE "429|RESOURCE_EXHAUSTED|quota exceeded|rate limit" "$tmp_out"; then
    rm -f "$tmp_out"
    local api_key
    api_key="$(_gct_read_agy_key)"
    if [ -z "$api_key" ]; then
      echo "Pro quota reached and no API key found at $GCT_AGY_KEY_FILE" >&2
      return 1
    fi
    echo "[gemini-credit-tracker] Pro quota limited, falling back to API Key..." >&2
    tmp_out="$(mktemp)"
    GEMINI_API_KEY="$api_key" agy "$@" 2>&1 | tee "$tmp_out"
    exit_code=${PIPESTATUS[0]}
    local resp_chars
    resp_chars=$(wc -c < "$tmp_out" | tr -d ' ')
    rm -f "$tmp_out"
    if command -v gemini-credit >/dev/null 2>&1; then
      gemini-credit hook agy-record --mode auto --fallback --prompt-chars "${#*}" --response-chars "$resp_chars" >/dev/null 2>&1 || true
    fi
    return "$exit_code"
  fi
  rm -f "$tmp_out"
  return "$exit_code"
}
