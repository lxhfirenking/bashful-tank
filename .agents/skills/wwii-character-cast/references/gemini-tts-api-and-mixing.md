# Gemini 3.8 Flash TTS API & Audio Mix Reference

Exact REST schemas, credential security, quirks, and Web Audio calibration verified in `Bashful KV-2`.

---

## 1. Local API Key Security (Windows DPAPI)

The Gemini API key is **never** stored inside `d:\AGY\fox-tank`, never printed to stdout/logs, and never passed inline in git-tracked files.

- **Encrypted Key File:** `%LOCALAPPDATA%\BashfulKV2\gemini_api_key.dpapi`
- **Protection Scope:** Windows DPAPI (`System.Security.Cryptography.DataProtectionScope::CurrentUser`) — only readable by the local Windows user account.

### One-Time Setup on a New Machine (Interactive Prompt — Zero Shell History Leak)
```powershell
Add-Type -AssemblyName System.Security
$sec = Read-Host "Paste Gemini API key" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
try {
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($plain)
  $enc = [System.Security.Cryptography.ProtectedData]::Protect($bytes, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser)
  $dir = Join-Path $env:LOCALAPPDATA "BashfulKV2"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  [System.IO.File]::WriteAllBytes((Join-Path $dir "gemini_api_key.dpapi"), $enc)
  [Array]::Clear($bytes, 0, $bytes.Length)
  Write-Host "Saved encrypted key to $dir\gemini_api_key.dpapi"
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
```

Both helper scripts (`scripts/create-voice-id.ps1` and `scripts/generate-voice-line.ps1`) decrypt this file in memory, immediately zero the plaintext byte buffer, and pass `x-goog-api-key` over HTTPS only.

---

## 2. REST API Reference (`models/gemini-3.8-flash-tts`)

### A. Create a Persistent Voice Style ID (`POST /v1beta/voices`)

Creates a reusable Voice Design ID stored server-side for **1 year from last use** (auto-refreshes whenever referenced by `:generateContent`).

- **URL:** `https://generativelanguage.googleapis.com/v1beta/voices`
- **Headers:** `x-goog-api-key: <key>`, `Content-Type: application/json; charset=utf-8`
- **Request Body:**
  ```json
  {
    "store": true,
    "voice": {
      "model": "gemini-3.8-flash-tts",
      "type": "prompted",
      "display_name": "Bashful KV-2 Character v1 (Short Trait)",
      "language_code": "en-US",
      "prompted": {
        "input": "Detailed natural-language voice timbre, age, gender, pitch, accent, and energy description..."
      }
    }
  }
  ```
- **Response:** Returns `{ "id": "voice_xxxxxxxxxxxx", ... }`. Save `id` immediately to `_audition/voice_ids.json` during A/B testing, and to `assets/audio/voice/VOICE_BIBLE.md` once locked.

### B. Synthesize Dialogue WAV (`POST /v1beta/models/gemini-3.8-flash-tts:generateContent`)

- **URL:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent`
- **Request Body:**
  ```json
  {
    "contents": [
      {
        "role": "user",
        "parts": [
          { "text": "Pure spoken dialogue line only. No stage directions." }
        ]
      }
    ],
    "generationConfig": {
      "responseModalities": ["AUDIO"],
      "speechConfig": {
        "voiceConfig": {
          "prebuiltVoiceConfig": {
            "voiceName": "voice_0wbwfl6tjekl"
          }
        }
      }
    }
  }
  ```
- **Response Audio Extraction:** Find the first `candidates[0].content.parts[]` item with `inlineData`, Base64-decode `inlineData.data`, and write directly to `.wav`.
  - Gemini 3.8 Flash TTS typically returns complete `24 kHz` 16-bit mono **RIFF WAV** bytes (`mimeType: "audio/wav"` or similar).
  - Our `scripts/generate-voice-line.ps1` checks the first 4 bytes for `RIFF`; if raw PCM (`audio/L16;rate=24000`) is ever returned instead, it automatically prepends a valid 44-byte RIFF/WAVE header so every output `.wav` plays reliably in browsers and `read_file`.

---

## 3. Hard-Won Gemini 3.8 Flash TTS Gotchas

| Gotcha | What Happens | Required Rule |
| :--- | :--- | :--- |
| **`systemInstruction` field** | Returns HTTP `400 INVALID_ARGUMENT` on `gemini-3.8-flash-tts`. | Never send `systemInstruction`. Bake all persona/accent/energy into the persistent `voice_...` ID. |
| **Prose stage directions in `text`** | Prose acting instructions like `"Speak warmly:"`, `[gravelly]`, or `(shouting)` are read out loud literally! | Send pure spoken dialogue ONLY in `parts[0].text` (bake acting persona into the `voice_...` ID; only use documented angle-bracket tags like `<short pause>` if ever needed). |
| **Vague gender/age prompt** | Can drift younger or even flip gender (e.g., neutral "firm voice" turning male). | Explicitly state gender, exact age decade, pitch register (`bass-baritone`, `bright-mezzo`), accent lightness, and delivery energy in the Voice Design prompt. |
| **Abbreviations & numbers** | `"152mm"`, `"100%"`, `"2nd SS"` can read awkwardly or clip. | Spell out `"152-millimeter"`, `"one hundred percent"`, `"Second SS Panzer Corps"`, `"Fifth Guards"`. |
| **Ephemeral vs. Persistent IDs** | Re-prompting per clip causes subtle timbre/accent drift across updates. | Always create and lock a `store: true` `voice_...` ID before producing battle lines. |
| **Hot output loudness (`-0.8` to `-1.6 dBFS` peak)** | Gemini WAVs arrive studio-hot (`-13.2` to `-17.0 dBFS` RMS), which startles players if played at `0.8+` gain over `0.42` SFX / `0.30` BGM. | Keep `VoiceManager`'s calibrated loudness headroom below — never crank raw WAV gain back up! |

---

## 4. Calibrated Web Audio Mix & DSP Sheet (`src/audio/voiceManager.js`)

Our game mixes 3 layers in parallel:
- **SFX (`SoundEngine`):** Master `0.42`
- **BGM (`MusicEngine`):** Default `0.30`, ducked to **`0.60×`** (`setVoiceDuck(true)`) while a voice line speaks
- **Voice (`VoiceManager`):** Master **`0.46`**

### Clean 24kHz Studio Chain (`radioFx: false, studioEq: false`)
- Used for **Papa Bear** (and future HQ/story narrators).
- Output stage multiplier: **`0.92×`** (`perClipGain` `0.98`–`1.0`).
- Zero artificial EQ/static — preserves native 24kHz Gemini TTS warmth and clarity.

### 1943 Soviet 9-RM Tank Intercom Chain (`radioFx: true`)
- Used for **Comrade Vixen** (and future live field radio operators).
- Output stage multiplier: **`0.82×`** (`perClipGain` `0.94–0.98` for alerts, `0.88` for rapid order acks).
- Signal chain:
  1. `BiquadFilter` Highpass: `300 Hz`, `Q = 0.8`
  2. `BiquadFilter` Peaking: `1750 Hz`, `Q = 1.1`, `gain = +2.8 dB`
  3. `BiquadFilter` Lowpass: `3650 Hz`, `Q = 0.9`
  4. `WaveShaper` warm soft-clip: `tanh(x * 1.7) / tanh(1.7)`, `oversample = '2x'`
  5. PTT Squelch (`_playSquelch('in')` before `+0.08 s` voice start, `_playSquelch('out')` on end) + subtle static bed (`1650 Hz` bandpass, `Q = 1.4`, gain `0.02`).

### Priority & Cooldown Tiers
- **`priority: 3`** (`cooldownSec: 2–12`): Major story beats, phase transitions, Beat 1–4 cinematics, ridge-cleared summit cues. Interrupts lower-priority chatter.
- **`priority: 2`** (`cooldownSec: 12–14`): Repeating tactical warnings (HQ under fire, artillery, Stuka, village contested). Won't interrupt active priority 2/3 lines.
- **`priority: 1`** (`cooldownSec: 2.0`): Rapid player command acknowledgments (F5/F6/F7). Never interrupts story beats or urgent warnings; newer order clicks cleanly replace an older order ack.
