# Bashful KV-2 — Historic Battles Cast & Voice Bible (Canonical)

Single source of truth for all locked **Historic Battles** characters: their persistent **Gemini 3.8 Flash TTS Voice Style IDs (`store=True`)**, Voice Design prompts, writing personas, 2D portraits, HUD dispatch styling, Web Audio DSP chains, and canonical clip inventories.

> **Pipeline Runbook:** Always follow [.agents/skills/wwii-character-cast/SKILL.md](../../../.agents/skills/wwii-character-cast/SKILL.md) when expanding lines for existing characters or auditioning new characters.

---

## Global TTS & Mix Configuration

- **TTS Model:** `models/gemini-3.8-flash-tts` (`v1beta`)
- **API Key Location:** Encrypted locally outside git via Windows DPAPI (`CurrentUser`) at `%LOCALAPPDATA%\BashfulKV2\gemini_api_key.dpapi` (never print or commit plaintext).
- **Generation Rule:** Send pure spoken dialogue only in `contents[0].parts[0].text` (zero bracketed stage directions; never pass `systemInstruction`); pass the character's locked `voice_...` ID in `generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`.
- **Voice ID Persistence:** All locked IDs were created with `store: true` (valid 1 year from last use, auto-refreshes whenever used to generate new lines).
- **Global Audio Mix (`src/audio/voiceManager.js`):** `VoiceManager.volume = 0.46`, Clean Studio output multiplier `0.92×`, Radio DSP output multiplier `0.82×`, BGM voice ducking `0.60×` (tuned so voice-overs cut through clearly without startling over SFX/BGM).

### Locked Cast Summary

| Speaker Key | Character | Role | Locked Gemini Voice ID | Audio Chain | Portrait Asset (`256×256`) | HUD Accent |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `papa_bear` | **🐻 Papa Bear** | 5th Guards Brigade Commander & Story Narrator | `voice_5wyw44lzw6f4` | Clean 24kHz Studio (`radioFx: false`) | `assets/portraits/papa_bear.jpg` | Gold `#ffd166` (no ON-AIR dot) |
| `comrade_vixen` | **🦊 Comrade Vixen** | Guards Signals Officer (Tactical Radio) | `voice_0wbwfl6tjekl` | 1943 9-RM Tank Intercom (`radioFx: true`) | `assets/portraits/comrade_vixen.jpg` | Radio Green `#72de84` + pulsing ON-AIR dot (Urgent `#ff6b52`) |

---

## 1. Papa Bear (`papa_bear`) — 5th Guards Brigade Commander & Story Narrator

### Voice Style Specification (LOCKED v3)
- **Locked Gemini TTS Voice Style ID (`store=True`):** `voice_5wyw44lzw6f4` *(valid through `2027-12-30`, auto-refreshes on use)*
- **Display Name:** `Bashful KV-2 Papa Bear v3 (Energetic Grandfather)`
- **Language Code:** `en-US`
- **Voice Design Prompt:**
  > A hearty, spirited 70-year-old grandfather male voice with a deep, weathered, gravelly bass-baritone timbre and booming old-guard vigor. Speaks English with a light, warm, natural Russian accent—clearly intelligible, enthusiastic, and inspiring, never heavy or cartoonish. Lively, robust, commanding battlefield energy like a jovial, fiercely proud veteran tank general rallying his crew—brisker, punchier, and much more dynamic than a quiet fireside narrator.

### Audio Chain & Mix (`src/audio/voiceManager.js`)
- `radioFx: false`, `studioEq: false`, `playbackRate: 1.0`, `priority: 3`, `cooldownSec: 2`
- Per-clip `gain`: `0.98`–`1.0` (multiplied by `0.92` clean studio stage × `0.46` master = clean, warm, non-startling broadcast level).
- Used exclusively for **story milestones**: Pre-Battle Briefing, major Phase shifts, and Victory Orbit commendations (never raw combat spam).

### Writing Style & Dialogue Guidelines
- **Address Player As:** `"little Fox"` (affectionate mentor-to-hero bond).
- **Tone & Cadence:** Warm, proud, hearty veteran general; 2–3 crisp sentences (`~12–17 s` for briefings, `~9–13 s` for phase shifts and victory). Uses vivid historical phrasing (`"steel spearhead"`, `"fierce counter-attack"`, `"Fifth Guards"`).
- **Pronunciation Rules:** Spell out tricky numeric/military phrases naturally in the TTS input: `"152-millimeter"`, `"Second SS Panzer Corps"`, `"Fifth Guards"`, `"Hill 252.2"`, `"July 12th, 1943"`.
- **HUD Copy Alignment:** Keep `#radio-dispatch` text punchy and faithful to the spoken beat; pass `{ speaker: 'papa_bear', immediate: true }` when paired with a story beat or Victory Orbit letterbox.

### Portrait & HUD Styling
- **Portrait File:** `assets/portraits/papa_bear.jpg` (`256×256` JPEG, Option B crisp 2D cel-shaded style)
- **Visual Identity:** Warm, kindly 70-year-old brown bear with full silver-white grandfather beard, thick mustache, bushy silver eyebrows, cozy gray 1943 Soviet fur ushanka with red star emblem, olive-drab Red Army general tunic with crimson-and-gold collar tabs and gold shoulder boards, dark olive-slate background with warm gold rim glow.
- **HUD Class & Colors:** `.radio-dispatch.speaker-papa_bear` — border `#ffd166`, warm gold glow, no pulsing radio dot. Also displayed in Pre-Battle Briefing, Victory Orbit letterbox commendation, and Historic Victory screen.

### Battle of Prokhorovka Clips (4 Clips)
| Clip Key | File (`assets/audio/voice/prokhorovka/`) | Spoken Text |
| :--- | :--- | :--- |
| `briefing` | `pb_briefing.wav` | Listen closely, little Fox. Dawn, July 12th, 1943, southwest of Prokhorovka. The Second SS Panzer Corps holds Oktyabrskiy Village and Hill 252.2. Check your 152-millimeter howitzer, rally your tank divisions, and push them back! |
| `phase2` | `pb_phase2.wav` | Well fought, little Fox! Oktyabrskiy Village is ours! Now dig in and hold your ground—the panzers are preparing a fierce counter-attack! |
| `phase3` | `pb_phase3.wav` | The German counter-stroke is broken! Fifth Guards heavy reserves are rolling forward! Cross the anti-tank ditch, smash their Command Tigers, and take Hill 252.2! |
| `victory` | `pb_victory.wav` | Splendid work, little Fox! Hill 252.2 belongs to Fifth Guards! The steel spearhead is shattered, and Prokhorovka is saved! |

---

## 2. Comrade Vixen (`comrade_vixen`) — Guards Signals Officer

### Voice Style Specification (LOCKED v3)
- **Locked Gemini TTS Voice Style ID (`store=True`):** `voice_0wbwfl6tjekl` *(valid through `2027-12-30`, auto-refreshes on use)*
- **Display Name:** `Bashful KV-2 Comrade Vixen v3 (Firm Feminine Radio)`
- **Language Code:** `en-US`
- **Voice Design Prompt:**
  > A clearly feminine, mid-20s woman's voice with a bright-mezzo pitch—distinctly female and crisp, yet delivered with firm, assertive, battle-hardened military radio operator authority. Speaks English with a light, natural Russian accent—tight, clipped, decisive articulation with zero softness or breathiness, projecting urgent tactical confidence and sharp battlefield command.

### Audio Chain & Mix (`src/audio/voiceManager.js`)
- `radioFx: true`, `playbackRate: 1.0`
- **1943 Soviet 9-RM Tank Intercom DSP Chain:**
  - Highpass `300 Hz` (`Q=0.8`) → Mid Peak `1750 Hz` (`+2.8 dB`, `Q=1.1`) → Lowpass `3650 Hz` (`Q=0.9`) → Soft-clip waveshaper (`drive=1.7`, `2x` oversample).
  - PTT squelch in/out clicks + subtle bandpass static bed (`1650 Hz`, gain `0.02`).
- Per-clip `gain`: `0.94`–`0.98` for alerts (`priority: 2–3`, `cooldownSec: 4–14`); `0.88` for rapid division order acks (`priority: 1`, `cooldownSec: 2.0`), multiplied by `0.82` radio stage × `0.46` master.

### Writing Style & Dialogue Guidelines
- **Address Player As:** `"Commander"` or `"Commander Fox"`.
- **Tone & Cadence:** Firm, clipped, urgent, battle-tested military radio operator. Zero fluff or hesitation:
  - **Tactical Alerts (`priority: 2–3`):** 1–2 punchy sentences (`~4.5–7.5 s`): `[Threat / Situation] + [Immediate Action]`.
  - **Division Order Acks (`priority: 1`, F5/F6/F7):** 1 crisp confirmation sentence (`~2.9–3.7 s`) starting with `"Copy that"`, `"Understood"`, or `"Roger"`.
- **Pronunciation Rules:** Spell out percentages and compound callouts clearly (`"one hundred percent"`, `"KV-2"`, `"Hill 252.2"`, `"Prokhorovka HQ"`).
- **HUD Copy Alignment:** Match the spoken alert cleanly in `#radio-dispatch`; use `{ speaker: 'comrade_vixen', urgent: true }` for direct danger (HQ attack, artillery, Stuka, Das Reich flank) and `{ immediate: true }` for critical phase/objective calls like `hold_summit`.

### Portrait & HUD Styling
- **Portrait File:** `assets/portraits/comrade_vixen.jpg` (`256×256` JPEG, Option B crisp 2D cel-shaded style)
- **Visual Identity:** Sharp, confident, clearly feminine young russet-orange red fox (vixen) with creamy white cheek fur, focused amber eyes, firm determined expression, 1943 olive-green Soviet pilotka side-cap with red star emblem, classic black 1943 tank-radio headset with mic, olive-drab signals officer collar, dark olive-slate background with crisp radio-green rim highlight.
- **HUD Class & Colors:** `.radio-dispatch.speaker-comrade_vixen` — border `#72de84`, sender `#8cf09c`, pulsing green ON-AIR dot (switches to `.speaker-urgent` `#ff6b52` red-amber border/dot during urgent combat warnings).

### Battle of Prokhorovka Clips (20 Clips)
| Clip Key | File (`assets/audio/voice/prokhorovka/`) | Priority | Spoken Text |
| :--- | :--- | :---: | :--- |
| `katyusha` | `vx_katyusha.wav` | 3 | Heads down, Commander! Friendly Katyushas screaming into Oktyabrskiy Square—roll forward right behind the smoke! |
| `das_reich` | `vx_das_reich.wav` | 3 | Commander Fox, urgent! Das Reich panzers just crossed the southern railway toward Prokhorovka HQ! Divert a division back! |
| `hq_attack` | `vx_hq_attack.wav` | 2 | Prokhorovka HQ is under direct fire! Send a tank division to defend headquarters now! |
| `village_lost` | `vx_village_lost.wav` | 2 | German panzers are pushing into Oktyabrskiy Village! Our hold timer is paused—drive them back out! |
| `artillery` | `vx_artillery.wav` | 2 | Incoming German artillery on our tank formation! Keep moving and clear the red zone! |
| `stuka` | `vx_stuka.wav` | 2 | Luftwaffe alert! Tank-buster Stuka diving over the battlefield—scatter! |
| `ditch_breach` | `vx_ditch_breach.wav` | 3 | We crossed the anti-tank ditch! Watch the western ridge—German reserves are counter-attacking Hill 252.2! |
| `reserves_done` | `vx_reserves_done.wav` | 3 | Recon confirms that's the last of their local armor reserves! Finish the Command Group and hold the summit! |
| `hold_summit` | `vx_hold_summit.wav` | 3 | All German armor on the ridge is neutralized, Commander! Move onto Hill 252.2 and hold the summit until capture reaches one hundred percent! |
| `order_push` | `vx_order_push.wav` | 1 | Copy that, Commander! Armor pushing the front line! |
| `order_rally` | `vx_order_rally.wav` | 1 | Understood! Forming an armored wedge on your KV-2! |
| `order_hq` | `vx_order_hq.wav` | 1 | Roger! Falling back to shield Prokhorovka HQ! |
| `select_light` | `vx_select_light.wav` | 1 | Light armor on the line, Commander! |
| `select_medium` | `vx_select_medium.wav` | 1 | Medium armor standing by, Commander! |
| `select_heavy` | `vx_select_heavy.wav` | 1 | Heavy armor ready for orders, Commander! |
| `select_all` | `vx_select_all.wav` | 1 | All armored divisions listening, Commander! |
| `select_light_empty` | `vx_select_light_empty.wav` | 1 | No light armor active on the field, Commander. |
| `select_medium_empty` | `vx_select_medium_empty.wav` | 1 | No medium armor active on the field, Commander. |
| `select_heavy_empty` | `vx_select_heavy_empty.wav` | 1 | No heavy armor available right now, Commander. |
| `select_all_empty` | `vx_select_all_empty.wav` | 1 | No allied armor active on the field, Commander! |

---

## Template for Adding Future Characters

When locking a new Historic Battles character (e.g., German Commander, Air Support Pilot, Artillery Spotter), append a new numbered section copying the fields above:
1. **Locked Gemini TTS Voice Style ID (`store=True`)** + Display Name + exact Voice Design Prompt.
2. **Audio Chain & Mix** (`radioFx`, `playbackRate`, `gain`, priority/cooldown defaults).
3. **Writing Style & Dialogue Guidelines** (how they address the player, cadence, phonetic spelling notes, HUD alignment).
4. **Portrait & HUD Styling** (`assets/portraits/<speaker_key>.jpg`, visual traits, `.speaker-<speaker_key>` accent hex).
5. **Battle Clip Inventory Table** (Clip Key, WAV filename, priority, exact spoken text).
