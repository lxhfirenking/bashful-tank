---
name: wwii-midi-music
description: >-
  End-to-end pipeline for sourcing, verifying, normalizing, slicing, and
  integrating authentic WWII Standard MIDI (.mid) music scores into Bashful
  KV-2's 16-bit Web Audio Brass & Accordion Band synthesizer. Use whenever
  adding, replacing, fixing, balancing, or transitioning background patrol
  scores, reinforcement stingers, or boss battle marches in this repository.
---

# WWII MIDI Music Pipeline (`Bashful KV-2`)

Follow this 6-stage pipeline whenever adding, replacing, or tuning any music score in `d:\AGY\fox-tank`. Every rule here comes from real defects uncovered and solved while building the 12-score Soviet Patrol, Foxhole HQ Support Stinger, and German Boss soundtrack.

> **Core Principle:** Never invent or transcribe multi-bar historical melodies from memory, and never ship a `.mid` file without inspecting its binary melody notes, pitch register, and dynamic velocity curve first. Always audition in `music-preview.html` before wiring into `src/main.js`.

---

## Stage 1 — Source Genuine Standard MIDI (`.mid`) Files

**Zero hand-guessed melodies.** Every track in `src/audio/tracks/catalog.js` must point to a real, verified Standard MIDI File stored under `assets/midi/<track_id>.mid` with clickable `sourceLabel` and `sourceUrl` provenance.

1. **Search verified public MIDI archives first** (see [references/midi-sourcing-and-catalog.md](./references/midi-sourcing-and-catalog.md)):
   - **GitHub multi-track collections** (`Pattis77/ss14-midi-dump`, `Raylative/SS14MIDI_Collection`, `Wohlstand/MyMusic`, `KiyoEditz/Maestro`, SS14/Mordhau/Holdfast MIDI repos).
   - **OnlineSequencer** (`onlinesequencer.net` — client-side `.mid` export via browser, rich multi-track band arrangements).
   - **Historical folk/march archives** (`ingeb.org/Lieder/*.mid` for German marches, `midifind.com` for Russian war/folk songs, `furbnet.com` for military band MIDIs).
2. **Search in all relevant languages/transliterations** — Russian marches often appear under Cyrillic (`Марш советских танкистов`, `На поле танки грохотали`, `Авиамарш`), Latin transliterations (`Slavianka`/`Slavyanka`/`Slavjanki`, `Budyonny`/`Budenny`), or Chinese titles (`布琼尼骑兵进行曲`, `斯大林空军进行曲`).
3. **Never trust web-search "piano letter note" summaries or AI-generated ABC blocks** — search summaries frequently fabricate generic scale patterns that do not match the real song.
4. **Prefer clean multi-track band/piano MIDIs** over bloated "black MIDI" trill files (e.g. >10k notes in 60 s) or rock covers with 10-second guitar intros before the recognizable theme begins.

---

## Stage 2 — Binary Verification, False-Positive Check & Sheet Music Audit

**Run [scripts/inspect-midi.ps1](./scripts/inspect-midi.ps1) on EVERY downloaded `.mid` file before writing any JS code.**

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-midi-music\scripts\inspect-midi.ps1" -Path "d:\AGY\fox-tank\assets\midi\your_track.mid" -Dynamics
```

Check all 4 gates:
1. **Valid `MThd` header & sane tempo/length** — verify Format 0/1, track count, note count, BPM, and duration.
2. **Catch same-name false positives immediately** by reading the dumped opening melody notes:
   - Example: `Across the Field.mid` (`343 BPM`, Flute/Horn/Sax) was Ohio State's fight song, NOT *Across the Field Tanks Thundered*.
   - Example: `ingeb.org/Lieder/preussen.mid` (`E-E-E-C#-A-G#-A-B`) is *Preußenlied*, NOT Piefke's *Preußens Gloria*.
3. **Cross-check against real published sheet music when anything sounds off:**
   - Pull up Page 1 of the published score on **MuseScore** or **IMSLP** in the browser, take a high-res screenshot, and **visually read the staff notation with `read_file`** measure-by-measure against the MIDI's top voice (e.g., verifying Piefke's *Preußens Gloria* in original D♭ major: `A♭–A♭ | D♭–A♭–F–A♭ | F–A♭–D♭–F | E♭–E♭–E♭–E♭ | D♭–E♭–F–E♭–D♭`).
4. **Compare alternate arrangements** when multiple `.mid` files exist (e.g., `ingeb.org/Lieder/aufderhe.mid` starts cleanly on *Erika*'s melody at `0.0 s`, whereas a rock cover hid the melody behind a 9 s intro).

---

## Stage 3 — Register, Voice Routing & Protecting the Main Melody

Our synth (`src/audio/midiParser.js` + `src/audio/musicEngine.js`) routes each MIDI event into 4 military band roles: **Lead Brass (`lead`)**, **Bayan/Accordion Chords (`chords`)**, **Tuba Bass (`bass`, lowpass `220–420 Hz`)**, and **GM Channel-10 March Drums (`drums`)**.

Follow these strict melody-protection rules (see [references/audio-pitfalls-checklist.md](./references/audio-pitfalls-checklist.md)):

1. **NEVER shift individual tracks by different octaves:**
   - Independent per-track octave shifting can drop a high melody track *below* unshifted piano chord doublings (inverting intervals and burying the tune — our original *Preußens Gloria* bug).
   - Always preserve exact relative octaves across all tracks using a single global register check (`globalShift` + explicit `track.transpose`), only folding extreme outliers (`> MIDI 89` / `< MIDI 28`).
2. **NEVER let the main melody fall into the muffled Tuba Bass channel:**
   - Check the `-Dynamics` pitch range (`[min..max]`) for every 10-second window!
   - If a whole track is written low in octave 3 (e.g., `march_soviet_tankmen.mid` starting at `E3–G#3`), set `transpose: 12` in `catalog.js` so it sings brightly in brass octave 4–5.
   - If only the opening verse sits in muddy octave 2–3 while later verses repeat an octave higher (e.g., `across_the_field.mid` Verse 1 at `A2–E3` vs Verse 2+ at `A3–G5`), trim past the low intro using `startSec` (e.g., `startSec: 19.20`) so the tune starts bright and unmistakable on beat 1!
   - Keep the exposed top-voice lead threshold at `MIDI >= 50` (`D3`) in `midiParser.js` so baritone pickup notes stay on Lead Brass instead of muted Tuba.
3. **Prevent dense-chord polyphony starvation:**
   - `midiParser.js` groups notes into ~`35 ms` onset buckets, deduplicates unison orchestra doublings across 15–22 tracks, and keeps at most **`1 top lead + 1 clean bass + 3 inner harmony voices + drums`** per bucket.
   - `musicEngine.js` enforces a `44`-node safety cap while **never dropping `lead` or `bass` notes**.

---

## Stage 4 — Loudness Normalization & Dynamic Range Balance

Raw MIDI files vary wildly in authored velocity (`0.29` on *Preußens Gloria* vs `0.95` on *Katyusha*) and internal dynamic swings (classical `piano` Trio sections dipping to `0.15`).

1. **Always check `-Dynamics` velocity stats** before finalizing a track.
2. **Rely on the built-in 3-stage normalizer in `src/audio/midiParser.js`** (do NOT hand-fudge `gainScale` wildly unless fine-tuning ±`0.05–0.10`):
   - **Gentle BGM Dynamic Compression (`~2.4:1` downward):** Lifts quiet `piano` passages relative to the track's 75th-percentile velocity (`refVel`) so mid-song Trios retain pleasant musical contrast (~2.5 dB) instead of disappearing (-10 dB) in combat.
   - **75th-Percentile 2-Second Window RMS Normalization:** Computes real acoustic energy weighted by synth role gains (`lead: 0.25`, `bass: 0.28`, `chords: 0.14`) to target RMS `0.26` (`normGain` clamped `0.45..3.2`), automatically matching quiet and loud MIDIs.
   - **Independent Drum Normalization (`drumNormGain`):** Normalizes channel-10 drums separately (`target avg vel 0.75`) so boosting a quiet brass MIDI never over-drives its drum kit.
3. **Preserve SFX Headroom:** Default game music volume is **`30%`** (`MusicEngine.volume = 0.30`, scaling gently beneath `SoundEngine`'s `0.42` master gain) so 152 mm cannon booms, ricochets, Il-2 flybys, and Katyusha salvos always cut through cleanly.

---

## Stage 5 — Stinger Slicing & Battle Phase Transitions

1. **Time Support Stingers to the Actual In-Game Action Duration:**
   - Use `inspect-midi.ps1 -WindowStart <s0> -WindowEnd <s1>` to see exact beat-by-beat note timestamps down to `0.01 s`.
   - Slice `startSec` right before the iconic hook's pickup note (zero dead lead-in) and `endSec` right on a musical climax or cadence matching the visual effect duration:
     - BT-7 cavalry charge (`stinger_bt7`): `0.0 – 25.15 s` (complete fanfare + first chorus resolving on held `B5` tonic cadence)
     - Il-2M3 strafing pass (~`5.2 s` on screen) (`stinger_il2`): `0.0 – 5.75 s` (ends on soaring `F6` climax!)
     - BM-13 Katyusha salvo (`stinger_katyusha`): `6.90 – 13.85 s` (exact 7.0 s chorus)
2. **Use the Right Transition Per Battle Event (never hard-cut!):**
   - **BGM ↔ Support Stinger:** `0.90 s` BGM fade-out + `0.85 s` stinger fade-in (`+0.18 s` start offset); exit uses a `0.95 s` stinger tail fade-out overlapping a `1.45 s` BGM fade-back (`0.70 s` pre-end lead).
   - **Soviet Patrol → German Boss Roll-In (`mode: 'dramatic'`):** `1.4 s` Soviet fade-out → **`1.0 s` tense silence** (letting `playBossWarning()` siren & KV-2 engine rumble breathe) → `1.2 s` German Boss march fade-in. Never overlap two opposing marches in different keys!
   - **Same-category BGM switches:** `1.15 s` dual-track overlapping crossfade via per-player `ownGain` nodes.
   - **Pause / Victory / Game Over / Title:** Soft-pause music to ~`25%` (`setPaused(true)`); smooth `0.6–0.9 s` `fadeOutAndStop()` on Boss defeat, Game Over, and Title return.

---

## Stage 6 — Preview Studio Gate & Live Chrome QA

Before wiring any new track into `src/main.js` (or after tuning any existing score):

1. Add or update the entry in `src/audio/tracks/catalog.js` (and keep `music-preview.html` synced).
2. Run Chrome QA on **`http://localhost:8080/music-preview.html`** (`1440×1050`):
   - Verify **`0` console errors** and **`0` failed network requests** (all `.mid` files HTTP `200`).
   - Verify every card preloads cleanly (`notes`, `BPM`, `duration · ×normGain` with zero `"Load Error"`).
   - Click Play on the new/edited track and confirm **`BRASS` VU bar lights up immediately** from beat 1 (verifying the melody is NOT muted or buried in Tuba!).
   - Test **live transitions**: `[1]/[2]/[3]` ducking + **`⚠️ Test Boss Roll-In`** + **SFX Overlay** buttons (`152mm Boom`, `Ricochet`, `Il-2 Flyby`).
3. Present `http://localhost:8080/music-preview.html` to the user for ear sign-off before committing or wiring new gameplay triggers.

---

## Reference Index

- [references/midi-sourcing-and-catalog.md](./references/midi-sourcing-and-catalog.md) — Verified MIDI archives, `catalog.js` field reference, and the 12-track benchmark table.
- [references/audio-pitfalls-checklist.md](./references/audio-pitfalls-checklist.md) — Complete post-mortem checklist of real bugs encountered and how to avoid them.
- [scripts/inspect-midi.ps1](./scripts/inspect-midi.ps1) — Reusable Windows PowerShell Standard MIDI File binary inspector (melody notes, 10s dynamic velocity/pitch curves, and stinger cut window timestamps).
