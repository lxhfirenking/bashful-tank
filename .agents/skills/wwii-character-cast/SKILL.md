---
name: wwii-character-cast
description: >-
  End-to-end pipeline for creating Historic Battles character profiles, 2D
  cel-shaded character portraits, persistent Gemini 3.8 Flash TTS Voice Design
  IDs, A/B voice auditions on voice-audition.html, and calibrated in-game voice
  lines for Bashful KV-2. Use whenever adding new voice lines for Papa Bear or
  Comrade Vixen, auditioning or locking a new character (portrait + voice), or
  tuning voice audio mix and HUD radio dispatches in this repository.
---

# WWII Character Cast & Voice Line Pipeline (`Bashful KV-2`)

Follow this pipeline whenever expanding dialogue for an existing Historic Battles character or creating a brand-new character (portrait + persistent voice style + in-game wiring) in `d:\AGY\fox-tank`.

> **Core Principles:**
> 1. **Single Cast Source of Truth:** Always read [assets/audio/voice/VOICE_BIBLE.md](../../../assets/audio/voice/VOICE_BIBLE.md) first for locked Gemini Voice Style IDs (`voice_...`), exact Voice Design prompts, writing personas, portraits, and DSP settings.
> 2. **Locked Persistent Voice IDs Only:** Never rely on ephemeral voice prompting or manual web UI downloads—always use persistent `store: true` Voice Design IDs via `models/gemini-3.8-flash-tts` so timbre stays identical across battles.
> 3. **Mandatory By-Ear & Visual QA:** Always listen to every generated `.wav` with `read_file` and inspect every generated portrait / Chrome screenshot with `read_file` before presenting to the user.
> 4. **Keep `voice-preview.html` Pure:** All A/B candidate voice experiments live on a separate sandbox page (`voice-audition.html` reading `assets/audio/voice/_audition/`), never polluting `voice-preview.html`.

---

## Quick Decision: Which Path Are You Running?

- **Path A — Add / Replace Lines for an Existing Character (Papa Bear or Comrade Vixen):**
  Skip straight to **Stage 1 (Script)** → **Stage 4 (Generate + By-Ear QA)** → **Stage 5 (Wire & Verify)**.
- **Path B — Create a Brand-New Character (Portrait + Voice Style):**
  Run all 5 stages: **Stage 1 (Profile & Test Lines)** → **Stage 2 (Portrait A/B)** → **Stage 3 (Voice Design A/B on `voice-audition.html`)** → **Stage 4 (Full Batch & Cleanup)** → **Stage 5 (Wire & Verify)**.

---

## Stage 1 — Character Profile & Dialogue Scripting

1. **For Existing Characters:** Read the character's section in [assets/audio/voice/VOICE_BIBLE.md](../../../assets/audio/voice/VOICE_BIBLE.md) and match:
   - Exact **Locked Gemini Voice Style ID** (`voice_5wyw44lzw6f4` for Papa Bear; `voice_0wbwfl6tjekl` for Comrade Vixen).
   - **Persona & address rules** (`"little Fox"` warm grandfatherly narration vs. `"Commander"` clipped military radio brevity).
2. **For New Characters:** Define and confirm with the user (or propose 2–3 clear choices):
   - **Role, Faction & Archetype:** e.g., Soviet Il-2 Wingman, Artillery Spotter, or Axis Panzer Commander (species/animal motif matching our stylized WWII woodland cast).
   - **Audio Channel:** Clean 24kHz Studio (story/briefing narrator) vs. 1943 9-RM Tank Intercom DSP (live tactical radio).
   - **HUD Accent Color:** Distinct border/glow hex for `#radio-dispatch` (e.g., Gold `#ffd166`, Radio Green `#72de84`, Urgent Red `#ff6b52`, Sky Blue, etc.).
   - **2 Audition Test Lines:** One longer dramatic/tactical line (~12–18 words, testing cadence, accent, and military numbers) + one short punchy battle callout (~6–9 words).
3. **TTS Scripting Rules (Critical for `gemini-3.8-flash-tts`):**
   - **Pure spoken dialogue ONLY** in `text`. Never put prose acting directions like `"Speak warmly:"`, `[gravelly]`, or `(urgently)`—the model reads prose directions literally and rejects `systemInstruction`.
   - **Spell out tricky tokens phonetically** so pronunciation never stumbles: `"152-millimeter"`, `"one hundred percent"`, `"Second SS Panzer Corps"`, `"Fifth Guards"`, `"July 12th, 1943"`.
   - **Match HUD copy to spoken meaning:** Keep the HUD `#radio-dispatch` text concise while aligning accurately with what is spoken.

---

## Stage 2 — New Character Portrait A/B Exploration (Skip for Existing Cast)

All game portraits must match our locked **Option B: Crisp 2D Tactical Strategy Portrait** style. See [references/portrait-style-guide.md](./references/portrait-style-guide.md) for full prompt templates and resize code.

1. **Generate 2–3 Visual Variants in Parallel:** Invoke `image-generator` subagents in parallel, explicitly passing [assets/portraits/papa_bear.jpg](../../../assets/portraits/papa_bear.jpg) and [assets/portraits/comrade_vixen.jpg](../../../assets/portraits/comrade_vixen.jpg) as **visual style references**:
   - Bold clean dark ink outlines, vibrant 2D cel-shading (no photorealism, no soft gouache blur, no plush stitching).
   - Centered 1:1 head-and-shoulders bust readable at `60×60` px (`56×56` px inner image) in the HUD.
   - Solid dark olive-slate background with a subtle rim highlight matching the character's HUD accent color.
   - Historically inspired 1943 headwear/uniform details; zero text, borders, or watermarks.
2. **Inspect & Present Side-by-Side:** Inspect every generated image via `read_file`, then write a markdown artifact (`portrait_options.md`) showing each variant side-by-side **next to Papa Bear and Comrade Vixen** so the user checks visual cast cohesion.
3. **Lock & Export:** Once the user picks a winner (or requests a redraw combining traits), resize it cleanly to **`256×256` high-quality JPEG** at `assets/portraits/<speaker_key>.jpg` using the `System.Drawing` snippet in [references/portrait-style-guide.md](./references/portrait-style-guide.md) and visually verify the exported file.

---

## Stage 3 — New Character Voice Design & A/B Audition (Skip for Existing Cast)

See [references/gemini-tts-api-and-mixing.md](./references/gemini-tts-api-and-mixing.md) for exact REST schemas, DPAPI key setup, and pitfalls.

1. **Create Candidate Persistent Voice IDs (`v1`, `v2`, ...):**
   Always use [scripts/create-voice-id.ps1](./scripts/create-voice-id.ps1) (`store: true`) so any candidate the user likes is already permanently lockable with zero timbre drift:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-character-cast\scripts\create-voice-id.ps1" `
     -DisplayName "Bashful KV-2 <Character> v1 (<Short Trait>)" `
     -Prompt "<Detailed age, gender, pitch, accent, energy, and delivery prompt>" `
     -ManifestPath "d:\AGY\fox-tank\assets\audio\voice\_audition\voice_ids.json" `
     -KeyName "<character>_v1"
   ```
   - **Be explicit on gender, age, pitch, accent strength, and energy** in `-Prompt` (vague prompts can drift in age or even flip gender!).
   - **Never delete earlier candidates when iterating (`v1 → v2 → v3`)**: keep `v1` and `v2` intact in `_audition/voice_ids.json` so the user can A/B compare versions side-by-side.
2. **Generate Identical Test Lines for Every Candidate:**
   Generate the exact same 2 test lines per candidate into `assets/audio/voice/_audition/` using [scripts/generate-voice-line.ps1](./scripts/generate-voice-line.ps1).
3. **Mandatory Agent By-Ear QA (`read_file`):**
   Call `read_file` on **every** generated audition `.wav` before building the audition page. Reject and regenerate immediately if you hear wrong gender/age, overly thick cartoonish accent, mispronounced numbers/places, dead energy, or clipped endings.
4. **Present on Standalone `voice-audition.html` (NOT `voice-preview.html`!):**
   - Copy [resources/voice-audition-template.html](./resources/voice-audition-template.html) to `d:\AGY\fox-tank\voice-audition.html` and populate its `AUDITION_GROUPS` array with the candidate versions (`v1` vs `v2` vs `v3`), their `voice_...` IDs, portraits, and `_audition/*.wav` paths.
   - Verify `http://localhost:8080/voice-audition.html` in Chrome (`0` errors, all WAVs HTTP `200`), then send the link to the user for ear selection (the page includes live **Clean Studio vs. 1943 9-RM Radio** toggle and a **152mm SFX Balance Test** button).
5. **Iterate Until Locked:** Tune prompts non-destructively (`v2`, `v3`) based on user feedback (e.g., older/younger, higher energy, firmer authority) until the user explicitly locks a `voice_...` ID.

---

## Stage 4 — Production Voice Batch Generation & Audition Cleanup

1. **Generate Production WAVs with the Locked `voice_...` ID:**
   - Single line (expanding an existing character):
     ```powershell
     powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-character-cast\scripts\generate-voice-line.ps1" `
       -VoiceId "voice_0wbwfl6tjekl" `
       -Text "All German armor on the ridge is neutralized, Commander! Move onto Hill 252.2 and hold the summit until capture reaches one hundred percent!" `
       -OutFile "d:\AGY\fox-tank\assets\audio\voice\prokhorovka\vx_hold_summit.wav"
     ```
   - Multi-line batch (new battle or full character cast): pass `-BatchJson` pointing to a scratch JSON array `[{ "voiceId": "...", "text": "...", "outFile": "..." }]`.
2. **Listen to EVERY Production WAV via `read_file`:**
   Confirm natural pacing, clean endings, accurate pronunciation of every place/unit/number, and consistent character timbre across the whole batch. Re-roll any outlier clip individually.
3. **Clean Up Temporary Audition Files (Path B only):**
   Once locked and verified, delete `d:\AGY\fox-tank\assets\audio\voice\_audition\` and `d:\AGY\fox-tank\voice-audition.html` so no throwaway audition audio or sandbox HTML gets committed to git.

---

## Stage 5 — Game Integration, Cast Bible Update & Live Chrome QA

Update all 5 integration points cleanly:

1. **Canonical Cast Bible:** Update [assets/audio/voice/VOICE_BIBLE.md](../../../assets/audio/voice/VOICE_BIBLE.md) with any new lines — and for a new character, add their full section including **Locked Gemini Voice Style ID (`voice_...`)**, Voice Design prompt, DSP chain, writing persona, portrait path, and HUD accent color.
2. **Voice Registry (`src/audio/voiceManager.js`):**
   - Register each clip with calibrated `radioFx`, `studioEq: false`, `playbackRate: 1.0`, `priority` (`3` = story/major beat, `2` = urgent combat alert, `1` = rapid order ack), `cooldownSec`, and per-clip `gain` (`0.88–1.0`).
   - Do **not** alter global `VoiceManager.volume` (`0.46`), clean/radio multipliers (`0.92×` / `0.82×`), or BGM voice ducking (`0.60×`) unless deliberately rebalancing the whole mix.
3. **HUD & Portrait Wiring (`src/ui/hud.js`, `styles.css`, `src/gameplay/battleDirector.js`):**
   - For a new character: add `<speaker_key>` to `portraitMap` in `showRadioDispatch(...)` (`src/ui/hud.js`) and add `.radio-dispatch.speaker-<speaker_key>` styling in `styles.css`.
   - When triggering a voiced dispatch in `battleDirector.js`, pair `this.voice.play(clipKey)` with `this.pushRadio(sender, text, duration, { speaker, urgent, immediate })` — set **`immediate: true`** on high-priority voiced events so the portrait banner pops immediately in sync with the audio.
4. **Canonical Cast Studio (`voice-preview.html`):** Add the locked character/lines to `CAST` in [voice-preview.html](../../../voice-preview.html) (showing portrait, locked `voice_...` ID badge, and exact spoken quote).
5. **Live Chrome QA:**
   - Verify `http://localhost:8080/voice-preview.html` (`0` console errors, all `.wav` and `.jpg` HTTP `200`, click Play on new lines).
   - Verify the live in-game trigger in `http://localhost:8080/?battle=<battle_id>&god=1...`, visually inspecting the rendered portrait dispatch banner via `read_file` on a Chrome screenshot before reporting completion.

---

## Reference & Tool Index

- [assets/audio/voice/VOICE_BIBLE.md](../../../assets/audio/voice/VOICE_BIBLE.md) — Canonical Cast Bible (locked `voice_...` IDs, Voice Design prompts, writing personas, portraits, DSP & clip lists).
- [references/gemini-tts-api-and-mixing.md](./references/gemini-tts-api-and-mixing.md) — Gemini 3.8 Flash TTS REST schemas, DPAPI key setup, API quirks, and calibrated Web Audio mix sheet.
- [references/portrait-style-guide.md](./references/portrait-style-guide.md) — Locked Option B 2D portrait prompting guide, A/B artifact format, and `256×256` JPEG export script.
- [scripts/create-voice-id.ps1](./scripts/create-voice-id.ps1) — DPAPI-authenticated persistent Voice Design ID creator (`store: true`).
- [scripts/generate-voice-line.ps1](./scripts/generate-voice-line.ps1) — DPAPI-authenticated single/batch WAV generator with RIFF WAV validation.
- [resources/voice-audition-template.html](./resources/voice-audition-template.html) — Standalone A/B voice audition studio template (`voice-audition.html`).
