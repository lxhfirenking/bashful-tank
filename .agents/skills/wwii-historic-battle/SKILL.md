---
name: wwii-historic-battle
description: >-
  Non-prescriptive process, engine architecture map, and hard-won pacing,
  balance, AI, and visual QA lessons for designing and building new Historic
  Battles in Bashful KV-2 (e.g., Moscow 1941, Stalingrad 1942, Berlin 1945).
  Use whenever brainstorming, architecting, implementing, balancing, or
  debugging a new Historic Battle scenario in this repository.
---

# WWII Historic Battle Creation Guide (`Bashful KV-2`)

Use this guide when creating a brand-new Historic Battle scenario in `d:\AGY\fox-tank`. It captures reusable workflow stages, engine seams, and real pitfalls discovered while building the Battle of Prokhorovka — **without** locking future battles into Prokhorovka's specific scenario structure.

> **Core Principle — Brainstorm Fresh, Never Clone Prokhorovka:**
> Every historic battle has its own geography, season, and tactical dilemma (urban house-to-house defense, winter counter-offensive, river bridgehead, encirclement breakout, convoy defense). Start from history and fresh gameplay mechanics first — use [src/battles/prokhorovka.js](../../../src/battles/prokhorovka.js) as a **reference implementation**, never as a rigid 3-phase template.

---

## Stage 1 — Historical Brainstorm & Design Lock (Before Coding)

Do **not** write battle code until the user approves the scenario concept and key design decisions:

1. **Ground in Real History (Authenticity Over Pedantry):**
   - Research the real battlefield's signature terrain landmarks, season/weather, participating Soviet & Axis unit tiers, and dramatic turning points.
   - Aim for unmistakable **era authenticity** (e.g., no King Tigers in 1941 Moscow, no winter whitewash in July summer steppe) while freely adjusting map scale, distances, and force ratios for fun 10–15 minute arcade-tactical gameplay.
2. **Invent Scenario-Specific Mechanics:**
   - Ask what makes *this* battle play differently from Prokhorovka (e.g., destructible city blocks / rubble bottlenecks, frozen river ice, night flares, escorting supply trucks, holding shrinking perimeter rings, multi-front breakthroughs).
3. **Define the Pre-Battle Briefing & Fog of War:**
   - Decide what Reconnaissance **confirms** (known terrain, initial allied plan, visible enemy lines) vs. what stays **hidden (`?`)** to create real battlefield surprises.
   - Define explicit **Victory** and **Defeat** conditions with genuine tension (avoid unkillable HQ pools or consequence-free defense timers).
4. **Prompt the User on Key Decisions:** Present a short design proposal (scenario beats, new mechanics, vehicle roster, pre-battle upgrade budget, cast/voice plan) and settle open design choices before implementing.

---

## Stage 2 — Engine Reuse Audit & Clean Generalization

Before building Battle #2+, read [references/prokhorovka-lessons-and-engine-map.md](./references/prokhorovka-lessons-and-engine-map.md) to check:

1. **What Is Already Reusable:**
   - Battle registry (`src/battles/catalog.js`), dynamic seasonal `camoTheater` overrides, battle-themed Foxhole HQ Tier 1 call-ins, Mount & Blade `F1–F4` / `F5–F7` division command deck, terrain speed modifiers, collapsible AT ditches + `150mm+` AI ditch-breaching, Fog-of-War briefing map (`src/ui/briefing.js`), cinematic camera beats, and `VoiceManager` + portrait HUD dispatches.
2. **What Still Has Prokhorovka Assumptions to Generalize:**
   - `src/gameplay/battleDirector.js` currently contains Prokhorovka-specific sector IDs (`farm`, `hill`, `hq`), Phase 2 hold-timer logic, and Phase 3 Command Group / hill-capture logic; `src/gameplay/alliedUnits.js` also contains an east→west Phase 1–2 AT-ditch village leash.
   - `src/audio/voiceManager.js` currently maps `PROKHOROVKA_VOICE_CLIPS` directly rather than loading per-battle clip registries (while sharing reusable `F1–F7` command cues).
   - **Rule:** When a new battle introduces different phase types or objectives, refactor those hooks into clean data-driven handlers or per-battle scenario controllers rather than bolting `if (battleId === ...)` hacks into Prokhorovka code.

---

## Stage 3 — Asset, Audio & Cast Dependencies (Sibling Skills)

Identify any missing content early and delegate to the dedicated project skills rather than improvising:

- **Missing 3D Vehicles, Emplacements, or Aircraft:** Follow [wwii-vehicle-modeling](../wwii-vehicle-modeling/SKILL.md).
- **New Battle Music or Support Stingers:** Follow [wwii-midi-music](../wwii-midi-music/SKILL.md).
- **New Narration / Radio Characters or Battle Voice Lines:** Follow [wwii-character-cast](../wwii-character-cast/SKILL.md) and read [assets/audio/voice/VOICE_BIBLE.md](../../../assets/audio/voice/VOICE_BIBLE.md) (reuse locked `F1–F7` Comrade Vixen cues across battles automatically).

---

## Stage 4 — Spatial Pacing, Combat Balance & 3D Guardrails

Keep these non-prescriptive lessons in mind while designing the map, spawns, and AI (full post-mortem in [references/prokhorovka-lessons-and-engine-map.md](./references/prokhorovka-lessons-and-engine-map.md)):

1. **Map Scale & Movement Flow:**
   - Give capture zones generous room and separate major defensive belts with real maneuver space so allied tanks don't pile up and collide constantly.
   - Launch allied assaults across **wide multi-lane fronts** rather than a single crowded spawn point.
   - Prefer **terrain speed modifiers** (slopes, railway berms, mud/rubble, collapsed ditches) over frustrating invisible walls, and test pathfinding (`src/gameplay/battleNav.js`) around every obstacle.
2. **Scripted Strikes & Cinematics:**
   - **Check exact strike math whenever map coordinates change** — e.g., Il-2 strafing runs cover `SUPPORT_CONFIG.il2.length` (`26u` in `src/gameplay/supportSystem.js`); placing `from → to` too far from the target strafes empty ground.
   - Make **enemy off-map strikes target live allied clusters**, not static empty coordinates.
   - Ensure opening allied barrages **don't wipe the first fight before the player arrives** (let mobile defenders disperse/sally out, or time/frame the barrage visually with a cinematic camera pan).
   - Give cinematic camera pans enough dwell time to read cleanly, and pair high-priority voiced beats with `{ immediate: true }` portrait dispatches so text, portrait, and voice stay synchronized.
3. **Combat Balance & Endgame Clarity:**
   - Scale **pre-battle upgrade stars** to the battle's enemy tier (too many stars trivialize early/mid-war armor; too few make heavy late-war fights punishing).
   - **Discount non-summoned ally kills** toward Foxhole HQ points so player support call-ins don't snowball effortlessly.
   - **Prefer capped timed reserves over endless waves**, announce when reserves are exhausted, and **accelerate uncontested cleanup capture (`~2×`) with clear audio + gold HUD/minimap cues** so players never wonder what to do after the last enemy falls.
   - Keep **seasonal camo authentic** (`camoTheater` + `sovietHideMarkings: true` so duplicate units don't share identical hull numbers).
4. **3D Visual Pitfalls to Check Immediately:**
   - Verify aiming cursor height stays cleanly above raised terrain/hills.
   - Verify carved terrain cutouts (ditches, craters, trenches) render cleanly from all camera angles (`THREE.DoubleSide` on cheek skirts).

---

## Stage 5 — Debug Jump Hooks & Live Chrome QA Loop

Never rely on playing a full 12-minute battle from scratch to test a late-game event:

1. **Wire Fast URL Debug Hooks in `src/main.js` From Day 1:**
   - Always support `?battle=<battle_id>&god=1`, `&briefing=1`, `&garage=1`, `&phase=N`, and targeted jump flags for signature mechanics / climax / victory cinematics.
2. **Live Chrome Verification Before User Playtest:**
   - Verify **briefing screen** (Fog-of-War map arrows, audio trigger on open), **pre-battle garage**, **every major phase/beat**, **scripted strikes & cinematics**, and **victory/defeat screens** in Chrome with **`0` console errors** and **`0` failed network requests**.
   - Visually inspect captured screenshots via `read_file` to catch HUD overlaps, invisible reticles, off-mark air strikes, or tank pileups before handing off.
3. **Plan for Iterative Playtest Tuning:**
   - First-pass battle balance is almost never final — expect 2–3 tight user playtest rounds tuning wave strength, drop-box cadence, AI aggression, and objective timers.

---

## Reference Index

- [references/prokhorovka-lessons-and-engine-map.md](./references/prokhorovka-lessons-and-engine-map.md) — Complete file-by-file engine map (reusable vs. Prokhorovka-coupled hooks), Prokhorovka pitfalls post-mortem table, and URL QA hook cheat sheet.
- [src/battles/prokhorovka.js](../../../src/battles/prokhorovka.js) — Reference implementation of Historic Battle #1.
- [wwii-vehicle-modeling](../wwii-vehicle-modeling/SKILL.md) · [wwii-midi-music](../wwii-midi-music/SKILL.md) · [wwii-character-cast](../wwii-character-cast/SKILL.md) — Sibling production skills.
