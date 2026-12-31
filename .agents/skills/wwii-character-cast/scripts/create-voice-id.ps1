<#
.SYNOPSIS
  Creates a persistent Gemini 3.8 Flash TTS Voice Design ID (store=true)
  using the locally encrypted Windows DPAPI Gemini API key.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-character-cast\scripts\create-voice-id.ps1" `
    -DisplayName "Bashful KV-2 Il-2 Pilot v1 (Bold Ace)" `
    -Prompt "A spirited, confident 28-year-old male Soviet ground-attack pilot..." `
    -ManifestPath "d:\AGY\fox-tank\assets\audio\voice\_audition\voice_ids.json" `
    -KeyName "il2_pilot_v1"
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$DisplayName,

  [Parameter(Mandatory = $true)]
  [string]$Prompt,

  [string]$LanguageCode = "en-US",

  [string]$ManifestPath = "",

  [string]$KeyName = ""
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Security

function Get-DpapiGeminiApiKey {
  $keyFile = Join-Path $env:LOCALAPPDATA "BashfulKV2\gemini_api_key.dpapi"
  if (-not (Test-Path -LiteralPath $keyFile)) {
    throw "Encrypted Gemini API key not found at '$keyFile'. See references/gemini-tts-api-and-mixing.md for one-time DPAPI setup."
  }
  $encBytes = [System.IO.File]::ReadAllBytes($keyFile)
  $decBytes = [System.Security.Cryptography.ProtectedData]::Unprotect(
    $encBytes, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser
  )
  try {
    return [System.Text.Encoding]::UTF8.GetString($decBytes).Trim()
  } finally {
    [Array]::Clear($decBytes, 0, $decBytes.Length)
  }
}

$apiKey = Get-DpapiGeminiApiKey
$headers = @{
  "x-goog-api-key" = $apiKey
  "Content-Type"   = "application/json; charset=utf-8"
}

$bodyObj = @{
  store = $true
  voice = @{
    model         = "gemini-3.8-flash-tts"
    type          = "prompted"
    display_name  = $DisplayName
    language_code = $LanguageCode
    prompted      = @{
      input = $Prompt
    }
  }
}

$bodyJson = $bodyObj | ConvertTo-Json -Depth 6
$bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($bodyJson)

$resp = Invoke-RestMethod `
  -Uri "https://generativelanguage.googleapis.com/v1beta/voices" `
  -Method Post `
  -Headers $headers `
  -Body $bodyBytes

$voiceId = $resp.id
if (-not $voiceId) {
  throw "Gemini Voices API succeeded but returned no 'id' field."
}
$expireTime = if ($resp.expire_time) { $resp.expire_time } else { "" }

Write-Host "Created persistent Voice Design ID:" -ForegroundColor Green
Write-Host "  ID:           $voiceId"
Write-Host "  Display Name: $DisplayName"
Write-Host "  Language:     $LanguageCode"
if ($expireTime) {
  Write-Host "  Expire Time:  $expireTime"
}

if ($ManifestPath -and $KeyName) {
  $manifestDir = Split-Path -Parent $ManifestPath
  if ($manifestDir -and -not (Test-Path -LiteralPath $manifestDir)) {
    New-Item -ItemType Directory -Force -Path $manifestDir | Out-Null
  }

  $manifest = [ordered]@{}
  if (Test-Path -LiteralPath $ManifestPath) {
    $existing = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($existing) {
      foreach ($p in $existing.PSObject.Properties) {
        $manifest[$p.Name] = $p.Value
      }
    }
  }

  $manifest[$KeyName] = [ordered]@{
    id           = $voiceId
    display_name = $DisplayName
    language     = $LanguageCode
    created_utc  = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    expire_time  = $expireTime
    prompt       = $Prompt
  }

  $outJson = $manifest | ConvertTo-Json -Depth 6
  [System.IO.File]::WriteAllText($ManifestPath, $outJson, (New-Object System.Text.UTF8Encoding($false)))
  Write-Host "  Manifest:     $ManifestPath (key: $KeyName)" -ForegroundColor Cyan
}
