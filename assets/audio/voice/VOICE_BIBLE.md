# Bashful KV-2 — Historic Battles Voice Bible (LOCKED v3 CAST)

Canonical **Gemini 3.8 Flash TTS** character voice styles locked via **persistent Voice Design IDs (`store=True`)** so all Historic Battle narration & tactical radio lines stay 100% consistent across Prokhorovka and future Historic Battles (Stalingrad, Moscow, Berlin, etc.).

- **Model:** `models/gemini-3.8-flash-tts` (`v1beta`)
- **API Key Location:** Encrypted locally outside git via Windows DPAPI (`CurrentUser`) at `%LOCALAPPDATA%\BashfulKV2\gemini_api_key.dpapi`.
- **Generation Rule:** Send pure dialogue text in `contents[0].parts[0].text` (no spoken stage directions); pass the locked `voice_...` ID in `speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`.

---

## 1. Papa Bear — 5th Guards Brigade Commander & Story Narrator (LOCKED v3)

- **Locked Persistent Voice ID (`store=True`):** `voice_5wyw44lzw6f4` *(valid through `2027-12-30`, refreshes on use)*
- **Display Name:** `Bashful KV-2 Papa Bear v3 (Energetic Grandfather)`
- **Voice Design Prompt:**
  > A hearty, spirited 70-year-old grandfather male voice with a deep, weathered, gravelly bass-baritone timbre and booming old-guard vigor. Speaks English with a light, warm, natural Russian accent—clearly intelligible, enthusiastic, and inspiring, never heavy or cartoonish. Lively, robust, commanding battlefield energy like a jovial, fiercely proud veteran tank general rallying his crew—brisker, punchier, and much more dynamic than a quiet fireside narrator.
- **Audio Chain:** Clean native 24kHz studio audio (`radioFx: false`, `studioEq: false`, `playbackRate: 1.0`).

### Battle of Prokhorovka Lines (4 Clips)
1. `pb_briefing.wav`:
   > Listen closely, little Fox. Dawn, July 12th, 1943, southwest of Prokhorovka. The Second SS Panzer Corps holds Oktyabrskiy Village and Hill 252.2. Check your 152-millimeter howitzer, rally your tank divisions, and push them back!
2. `pb_phase2.wav`:
   > Well fought, little Fox! Oktyabrskiy Village is ours! Now dig in and hold your ground—the panzers are preparing a fierce counter-attack!
3. `pb_phase3.wav`:
   > The German counter-stroke is broken! Fifth Guards heavy reserves are rolling forward! Cross the anti-tank ditch, smash their Command Tigers, and take Hill 252.2!
4. `pb_victory.wav`:
   > Splendid work, little Fox! Hill 252.2 belongs to Fifth Guards! The steel spearhead is shattered, and Prokhorovka is saved!

---

## 2. Comrade Vixen — Guards Signals Officer (LOCKED v3)

- **Locked Persistent Voice ID (`store=True`):** `voice_0wbwfl6tjekl` *(valid through `2027-12-30`, refreshes on use)*
- **Display Name:** `Bashful KV-2 Comrade Vixen v3 (Firm Feminine Radio)`
- **Voice Design Prompt:**
  > A clearly feminine, mid-20s woman's voice with a bright-mezzo pitch—distinctly female and crisp, yet delivered with firm, assertive, battle-hardened military radio operator authority. Speaks English with a light, natural Russian accent—tight, clipped, decisive articulation with zero softness or breathiness, projecting urgent tactical confidence and sharp battlefield command.
- **Audio Chain:** 1943 Soviet 9-RM tank-intercom bandpass EQ (`300–3650 Hz`), warm soft-clip, and PTT squelch (`radioFx: true`, `playbackRate: 1.0`).

### Battle of Prokhorovka Lines (12 Clips)
1. `vx_katyusha.wav`:
   > Heads down, Commander! Friendly Katyushas screaming into Oktyabrskiy Square—roll forward right behind the smoke!
2. `vx_das_reich.wav`:
   > Commander Fox, urgent! Das Reich panzers just crossed the southern railway toward Prokhorovka HQ! Divert a division back!
3. `vx_hq_attack.wav`:
   > Prokhorovka HQ is under direct fire! Send a tank division to defend headquarters now!
4. `vx_village_lost.wav`:
   > German panzers are pushing into Oktyabrskiy Village! Our hold timer is paused—drive them back out!
5. `vx_artillery.wav`:
   > Incoming German artillery on our tank formation! Keep moving and clear the red zone!
6. `vx_stuka.wav`:
   > Luftwaffe alert! Tank-buster Stuka diving over the battlefield—scatter!
7. `vx_ditch_breach.wav`:
   > We crossed the anti-tank ditch! Watch the western ridge—German reserves are counter-attacking Hill 252.2!
8. `vx_reserves_done.wav`:
   > Recon confirms that's the last of their local armor reserves! Finish the Command Group and hold the summit!
9. `vx_hold_summit.wav`:
   > All German armor on the ridge is neutralized, Commander! Move onto Hill 252.2 and hold the summit until capture reaches one hundred percent!
10. `vx_order_push.wav`:
    > Copy that, Commander! Armor pushing the front line!
11. `vx_order_rally.wav`:
    > Understood! Forming an armored wedge on your KV-2!
12. `vx_order_hq.wav`:
    > Roger! Falling back to shield Prokhorovka HQ!
