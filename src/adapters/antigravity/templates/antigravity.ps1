# Antigravity CLI (agy) PowerShell integration for gemini-credit-tracker
# Add to your PowerShell $PROFILE (do not hardcode API keys here):
#   . "$env:USERPROFILE\.config\gemini-credit-tracker\app\src\adapters\antigravity\templates\antigravity.ps1"

$script:GctAgyKeyFile = Join-Path $env:USERPROFILE ".gemini\antigravity-cli\.gemini_api_key"

function Get-AgyApiKey {
  if (Test-Path $script:GctAgyKeyFile) {
    $key = (Get-Content $script:GctAgyKeyFile -Raw).Trim()
    if ($key) { return $key }
  }
  return $null
}

function agy-pro {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)
  # Uses Google AI Pro subscription quota (NOT billed to $10 API credit)
  $prevKey = $env:GEMINI_API_KEY
  $env:GEMINI_API_KEY = $null
  try {
    & agy @Args
  } finally {
    $env:GEMINI_API_KEY = $prevKey
  }
}

function agy-api {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)
  $apiKey = Get-AgyApiKey
  if (-not $apiKey) {
    Write-Warning "API key file not found: $script:GctAgyKeyFile"
    return
  }
  $prevKey = $env:GEMINI_API_KEY
  $env:GEMINI_API_KEY = $apiKey
  try {
    $output = & agy @Args 2>&1 | Tee-Object -Variable captured
    $promptChars = ($Args -join " ").Length
    $respChars = ($captured | Out-String).Length
    if (Get-Command gemini-credit -ErrorAction SilentlyContinue) {
      gemini-credit hook agy-record --mode api --prompt-chars $promptChars --response-chars $respChars | Out-Null
    }
  } finally {
    $env:GEMINI_API_KEY = $prevKey
  }
}

function agy-auto {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)
  $prevKey = $env:GEMINI_API_KEY
  $env:GEMINI_API_KEY = $null
  $captured = @()
  try {
    & agy @Args 2>&1 | Tee-Object -Variable captured
    $text = ($captured | Out-String)
    if ($LASTEXITCODE -ne 0 -or $text -match "429|RESOURCE_EXHAUSTED|quota exceeded|rate limit") {
      $apiKey = Get-AgyApiKey
      if (-not $apiKey) {
        Write-Warning "Pro quota reached and no API key found at $script:GctAgyKeyFile"
        return
      }
      Write-Host "[gemini-credit-tracker] Pro quota limited, falling back to API Key..." -ForegroundColor Yellow
      $env:GEMINI_API_KEY = $apiKey
      $fallbackOut = @()
      & agy @Args 2>&1 | Tee-Object -Variable fallbackOut
      $promptChars = ($Args -join " ").Length
      $respChars = ($fallbackOut | Out-String).Length
      if (Get-Command gemini-credit -ErrorAction SilentlyContinue) {
        gemini-credit hook agy-record --mode auto --fallback --prompt-chars $promptChars --response-chars $respChars | Out-Null
      }
    }
  } finally {
    $env:GEMINI_API_KEY = $prevKey
  }
}
