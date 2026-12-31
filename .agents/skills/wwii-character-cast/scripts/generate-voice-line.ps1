<#
.SYNOPSIS
  Synthesizes one or more WAV voice clips using Gemini 3.8 Flash TTS and a
  locked persistent Voice Style ID (voice_...), using the local DPAPI API key.

.DESCRIPTION
  Supports single-line mode (-VoiceId, -Text, -OutFile) or batch JSON mode
  (-BatchJson pointing to a JSON array of { voiceId, text, outFile } objects).
  Automatically validates the RIFF WAV header (or wraps raw 24kHz mono 16-bit
  PCM audio/L16 bytes into a valid RIFF WAV header if returned unwrapped).

.EXAMPLE
  # Single clip
  powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-character-cast\scripts\generate-voice-line.ps1" `
    -VoiceId "voice_0wbwfl6tjekl" `
    -Text "Copy that, Commander! Armor pushing the front line!" `
    -OutFile "d:\AGY\fox-tank\assets\audio\voice\prokhorovka\vx_order_push.wav"

.EXAMPLE
  # Batch JSON
  powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-character-cast\scripts\generate-voice-line.ps1" `
    -BatchJson "C:\path\to\batch.json"
#>
param(
  [string]$VoiceId = "",
  [string]$Text = "",
  [string]$OutFile = "",
  [string]$BatchJson = ""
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

function Convert-RawPcmToWav {
  param(
    [byte[]]$PcmBytes,
    [int]$SampleRate = 24000,
    [int]$Channels = 1,
    [int]$BitsPerSample = 16
  )
  $ms = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter($ms)
  $byteRate = $SampleRate * $Channels * ($BitsPerSample / 8)
  $blockAlign = $Channels * ($BitsPerSample / 8)

  $bw.Write([System.Text.Encoding]::ASCII.GetBytes("RIFF"))
  $bw.Write([uint32](36 + $PcmBytes.Length))
  $bw.Write([System.Text.Encoding]::ASCII.GetBytes("WAVE"))
  $bw.Write([System.Text.Encoding]::ASCII.GetBytes("fmt "))
  $bw.Write([uint32]16)
  $bw.Write([uint16]1)
  $bw.Write([uint16]$Channels)
  $bw.Write([uint32]$SampleRate)
  $bw.Write([uint32]$byteRate)
  $bw.Write([uint16]$blockAlign)
  $bw.Write([uint16]$BitsPerSample)
  $bw.Write([System.Text.Encoding]::ASCII.GetBytes("data"))
  $bw.Write([uint32]$PcmBytes.Length)
  $bw.Write($PcmBytes)
  $bw.Flush()
  $out = $ms.ToArray()
  $bw.Dispose()
  $ms.Dispose()
  return $out
}

function Get-WavDurationSeconds {
  param([byte[]]$WavBytes)
  if ($WavBytes.Length -lt 44) { return 0.0 }
  $byteRate = [System.BitConverter]::ToUInt32($WavBytes, 28)
  if ($byteRate -le 0) { return 0.0 }
  # Scan for 'data' chunk
  $pos = 12
  while ($pos + 8 -le $WavBytes.Length) {
    $cid = [System.Text.Encoding]::ASCII.GetString($WavBytes, $pos, 4)
    $csz = [System.BitConverter]::ToUInt32($WavBytes, $pos + 4)
    if ($cid -eq "data") {
      return [Math]::Round($csz / [double]$byteRate, 2)
    }
    $pos += 8 + $csz
  }
  return [Math]::Round(($WavBytes.Length - 44) / [double]$byteRate, 2)
}

function Invoke-SynthesizeLine {
  param(
    [hashtable]$Headers,
    [string]$Vid,
    [string]$LineText,
    [string]$TargetPath
  )

  if (-not $Vid -or -not $LineText -or -not $TargetPath) {
    throw "Each synthesis job requires non-empty voiceId, text, and outFile."
  }

  $parentDir = Split-Path -Parent $TargetPath
  if ($parentDir -and -not (Test-Path -LiteralPath $parentDir)) {
    New-Item -ItemType Directory -Force -Path $parentDir | Out-Null
  }

  $payloadObj = @{
    contents = @(
      @{
        role  = "user"
        parts = @( @{ text = $LineText } )
      }
    )
    generationConfig = @{
      responseModalities = @("AUDIO")
      speechConfig = @{
        voiceConfig = @{
          prebuiltVoiceConfig = @{
            voiceName = $Vid
          }
        }
      }
    }
  }

  $payloadBytes = [System.Text.Encoding]::UTF8.GetBytes(($payloadObj | ConvertTo-Json -Depth 8))
  $resp = Invoke-RestMethod `
    -Uri "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent" `
    -Method Post `
    -Headers $Headers `
    -Body $payloadBytes

  $part = $resp.candidates[0].content.parts | Where-Object { $_.inlineData } | Select-Object -First 1
  if (-not $part -or -not $part.inlineData.data) {
    throw "No inlineData audio returned for '$TargetPath'."
  }

  $raw = [Convert]::FromBase64String($part.inlineData.data)
  $mime = $part.inlineData.mimeType

  $isRiff = ($raw.Length -ge 12) -and ([System.Text.Encoding]::ASCII.GetString($raw, 0, 4) -eq "RIFF")
  if (-not $isRiff) {
    $sr = 24000
    if ($mime -match "rate=(\d+)") { $sr = [int]$Matches[1] }
    $raw = Convert-RawPcmToWav -PcmBytes $raw -SampleRate $sr -Channels 1 -BitsPerSample 16
  }

  [System.IO.File]::WriteAllBytes($TargetPath, $raw)
  $dur = Get-WavDurationSeconds -WavBytes $raw
  Write-Host ("Saved: {0} ({1:N0} B, {2:F2}s, mime={3})" -f $TargetPath, $raw.Length, $dur, $mime) -ForegroundColor Green
}

$jobs = @()
if ($BatchJson) {
  if (-not (Test-Path -LiteralPath $BatchJson)) {
    throw "BatchJson file not found: $BatchJson"
  }
  $parsed = Get-Content -LiteralPath $BatchJson -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach ($item in $parsed) {
    $jobs += @{
      voiceId = $item.voiceId
      text    = $item.text
      outFile = $item.outFile
    }
  }
} else {
  if (-not $VoiceId -or -not $Text -or -not $OutFile) {
    throw "Provide either -BatchJson OR all three of -VoiceId, -Text, and -OutFile."
  }
  $jobs += @{
    voiceId = $VoiceId
    text    = $Text
    outFile = $OutFile
  }
}

$apiKey = Get-DpapiGeminiApiKey
$headers = @{
  "x-goog-api-key" = $apiKey
  "Content-Type"   = "application/json; charset=utf-8"
}

$idx = 0
foreach ($job in $jobs) {
  $idx++
  Write-Host ("[{0}/{1}] Generating with {2}..." -f $idx, $jobs.Count, $job.voiceId) -ForegroundColor Cyan
  Invoke-SynthesizeLine -Headers $headers -Vid $job.voiceId -LineText $job.text -TargetPath $job.outFile
}
