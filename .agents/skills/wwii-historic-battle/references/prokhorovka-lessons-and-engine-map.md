# Historic Battles — Engine Map & Prokhorovka Lessons Learned

Concrete architectural map of what exists in `d:\AGY\fox-tank` today plus real bugs and balance pitfalls solved during the creation of Historic Battle #1 (*Battle of Prokhorovka, July 12, 1943*).

---

## 1. Engine Architecture Map

### Already Reusable Across Any Historic Battle
| File | Reusable Capability |
| :--- | :--- |
| `src/battles/catalog.js` | Battle registry (`HISTORIC_BATTLES`, `getHistoricBattleById`) — plug new battle configs in here. |
| `src/ui/briefing.js` | Pre-battle intelligence briefing modal: renders Fog-of-War minimap with `mapArrows` (`ally_attack`, `ally_reserve`, `ally_arty`, `enemy_known`), `fogMarkers` (`?`), recon intel, and objectives. |
| `src/world/forest.js` | Procedural biome/terrain builder supporting raised hills/elevation height queries, rivers, railway speed-bump berms, roads, static fortifications (Czech hedgehogs, Dragon's Teeth), and dug-in collapsible 3D trapezoidal AT ditches. |
| `src/gameplay/alliedUnits.js` | Allied Soviet armored AI (`HistoricAlliedUnit`): respects `F1–F4` / `F5–F7` class stances (`push`, `rally`, `defend_hq`), dynamic seasonal `camoTheater` overrides, and autonomous AT-ditch breaching for `150mm+` heavy units (`sourceKind === 'ally152'`; Axis `150mm+` heavies share the same mechanic in `src/models/enemies.js`). *(See Prokhorovka-coupled directional leash note below.)* |
| `src/gameplay/battleNav.js` | Battlefield navigation helper (`routeAroundBattleObstacles`) steering units through designated or collapsed AT-ditch breaches and softly preferring paved railway level crossings (`railwayEmbankment.crossings`). *(Does not route around rivers; currently assumes a north–south AT ditch at fixed `x = ditchX`.)* |
| `src/gameplay/supportSystem.js` | Foxhole HQ support skills (`SUPPORT_CONFIG`: `il2.length = 26`, `il2.width = 6.5`, `katyusha`, and battle-themed `foxholeHq.tier1` escort override). |
| `src/ui/hud.js` & `styles.css` | Mount & Blade Allied Command Deck (`F1–F4` Light/Med/Heavy/All + silhouettes, `F5–F7` Push/Rally/HQ), `#radio-dispatch` portrait toast with speaker themes (`papa_bear`, `comrade_vixen`, `urgent`), cinematic letterbox caption, and gold pulsing objective / minimap beacon support. |
| `src/audio/voiceManager.js` | Priority-queued Web Audio voice engine (`volume = 0.46`, Clean Studio `0.92×`, 1943 9-RM Radio `0.82×`, BGM voice ducking `0.60×`). Reusable `order_*` and `select_*` Comrade Vixen cues work in every Soviet Historic Battle. |

### Currently Prokhorovka-Coupled (Generalize Cleanly When Adding Battle #2)
| File | Current Coupling to Generalize |
| :--- | :--- |
| `src/gameplay/battleDirector.js` | Assumes Prokhorovka's 3-phase flow and sector IDs (`farm`, `hill`, `hq`), `phase2HoldElapsed`, `ditchBreached`, and `commandEnemies` + `summitHoldHighlight`. Refactor phase objectives/events into scenario-driven hooks or per-battle director subclasses when Battle #2 uses a different battle flow. |
| `src/gameplay/alliedUnits.js` & `src/gameplay/battleNav.js` | `alliedUnits.js` embeds Prokhorovka's east→west Phase 1–2 village leash (`holdVillageLeash = ditchX !== undefined && phaseIndex < 2`, `leashWestX = ditchX + 26`, `mustCrossDitchWest`), and `battleNav.js` assumes a north–south AT ditch along fixed `x = ditchX` (E↔W crossing). Generalize front-axis / phase-leash rules if Battle #2 advances along a different axis or uses a non-north–south ditch. |
| `src/audio/voiceManager.js` | Hardcodes `PROKHOROVKA_VOICE_CLIPS` as a single flat registry. Split into shared command cues (`order_*`, `select_*`) + per-battle clip maps loaded by `battleCfg.id`. |
| `src/ui/hud.js` & `index.html` | Some HUD labels reference `"PROKHOROVKA HQ INTEGRITY"` directly in markup/strings — pull HQ/objective titles dynamically from `battleCfg`. |
| `src/main.js` | Debug jump params (`&holdtest=1`, `&ditch=1`, `&victory=1`) and HQ-under-fire fallback copy reference Prokhorovka directly — scope battle-specific debug helpers per `battleCfg.id`. |

---

## 2. Hard-Won Prokhorovka Pitfalls & Fixes

| Category | Real Problem We Hit | What Actually Fixed It |
| :--- | :--- | :--- |
| **Map Scale & Crowding** | Allied tanks piled up, bumped constantly, and jammed in a tiny central village after spawning from a single eastern point. | Scaled battlefield up to `300×300`, widened village (`R = 32`), added `48u` no-man's-land buffer before the AT ditch, and launched initial allies from **3 wide lanes**. |
| **Terrain Obstacles** | Solid railway walls felt clunky and broke flank flow; raised hills hid the aiming reticle underneath the ground mesh. | Turned railways and hill slopes into **speed modifiers** (`0.45×` berm, `~0.62×` uphill, `+12%` roads) with paved crossings, and synced aiming cursor `Y` to terrain elevation. |
| **Collapsible AT Ditches** | Dug-in ditch cutouts showed sky-blue backfaces on south cheek seams, and AI tanks jammed indefinitely at intact ditch walls. | Set `cheekMat.side = THREE.DoubleSide` on ditch ramps, gave collapsed segments `0.40×` muddy trough crossing, and taught both Soviet (`alliedUnits.js`) and Axis (`enemies.js`) `150mm+` heavy AI to blast their own breach when blocked. |
| **Opening Barrage Timing** | Initial Katyusha salvo killed most village defenders before the player even arrived, making Phase 1 feel empty; delaying blindly hit empty ground. | Timed the opening barrage with a **cinematic camera pan** while mobile German defenders **sally out / disperse** to meet the Soviet spearhead, leaving static gunpits/fortifications to absorb the visual rocket rain. |
| **Off-Mark Air Strikes** | After enlarging the map, Phase 3's Il-2 strike (`from: [-24,-24]`) used `SUPPORT_CONFIG.il2.length = 26u` and strafed empty steppe `55u` short of Hill 252.2 (`[-106,-36]`). | Always check `from → to` against the **actual `26u` sweep length** (`[-88,-34] → [-114,-38]` directly across Hill 252.2 during Beat 3's reveal + a 2nd plane hitting the AT ditch redoubts). |
| **Enemy Off-Map Strikes** | German artillery/Stukas aimed at fixed map coords and mostly hit empty dirt. | Targeted enemy off-map strikes dynamically onto **live allied unit concentrations** with clear red telegraph zones and Vixen radio warnings. |
| **Allied AI Passivity & Control** | Allies parked statically in the village after Phase 1, wouldn't push past the ditch in Phase 3, and ignored flanks against HQ. | Added phase-gated advance rules (patrol village in Phase 2, storm ridge in Phase 3) + Mount & Blade **`F1–F4` / `F5–F7`** division command deck with voiced Comrade Vixen selection & order cues. |
| **Balance: Upgrades & HQ Points** | `12` pre-battle upgrade stars made KV-2 overpowered against mid-war tanks; allied kills fed Foxhole HQ points too fast; HQ had too much HP to ever feel threatened. | Reduced pre-battle budget to **`4` stars**, discounted non-summoned ally kills for Foxhole HQ points, tuned HQ HP lower, and strengthened the southern flank column so defending HQ actually matters. |
| **Late-Game Waves & Cleanup** | Endless spawning felt exhausting; slowing summit capture left players confused once the last wave died while capture was still `< 100%`. | Replaced endless waves with **capped timed reserves (`12` max)** + *"reserves exhausted"* callout; once ridge threats hit `0`, trigger Vixen's **hold-summit cue**, pulse objective + minimap ring gold (`HOLD!`), and speed up uncontested capture **`2×`**. |
| **HUD / Voice Sync & Audio Mix** | Opening queued banners delayed urgent voiced dispatches; raw Gemini WAVs (`-13` to `-17 dBFS` RMS) felt startlingly loud over `0.42` SFX / `0.30` BGM; `briefing` clip skipped on fast clicks `< 2 s`. | Added `{ immediate: true }` priority option to `pushRadio(...)`, calibrated `VoiceManager.volume = 0.46` (`0.92×` clean / `0.82×` radio, `0.60×` BGM duck), and fixed cooldown check to `lastMs !== undefined`. |
| **Visual Consistency** | Duplicate Soviet units showed identical painted hull numbers; winter camo appeared on summer maps. | Added `camoTheater` seasonal override pools + `sovietHideMarkings: true` per battle config. |

---

## 3. Existing QA URL Debug Hooks (`src/main.js`)

Use these patterns (and add scenario-specific ones for new battles) during Chrome playtesting:

- `?battle=prokhorovka_1943&briefing=1` — Open directly to Pre-Battle Intelligence Briefing.
- `?battle=prokhorovka_1943&garage=1` — Open directly to Pre-Battle Upgrade Garage.
- `?battle=prokhorovka_1943&god=1` — Start battle in invulnerable debug mode.
- `&phase=2` or `&phase=3` — Jump straight to Phase 2 or Phase 3 (triggers phase spawns, cinematics, and scripted strikes).
- `&hqpts=200` — Pre-fill Foxhole HQ support meter.
- `&stuka=1` — Trigger an immediate enemy Ju-87G Stuka dive near player.
- `&ditch=1` / `&ditch=ai` — Jump to AT ditch breaching / heavy AI breach test.
- `&holdtest=1` — Jump to ridge-cleared summit-hold endgame cue test.
- `&victory=1` — Jump straight to Beat 4 Victory Orbit cinematic & Victory screen.
