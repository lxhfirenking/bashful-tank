---
name: wwii-vehicle-modeling
description: >-
  End-to-end research, scale-math, Three.js 3D modeling, recoil rigging, and
  self-review visual QA pipeline for adding or rebuilding historically accurate
  WWII armored vehicles, static emplacements, and support aircraft in Bashful KV-2.
  Use whenever creating, upgrading, or fixing a tank, tank destroyer, SPG,
  artillery emplacement, or WWII aircraft model in this repository.
---

# WWII Vehicle Modeling Pipeline (`Bashful KV-2`)

Follow this 6-stage pipeline whenever adding or rebuilding any WWII armored vehicle, static emplacement, or aircraft in `d:\AGY\fox-tank`. Every rule here comes from real defects encountered and fixed while building the KV-2, Axis roster, StuG III G / StuH 42, FlaK 36 / Karl-Gerät, Il-2M3, and BT-7 Model 1937.

> **Core Principle:** Complete **all self-checks and visual fixes before** asking the user to review. Never present a first-draft model with obvious proportion, barrel, silhouette, or style errors — run the Agent Self-Review Loop (Stage 5) until the rendered screenshots match the real museum photos across all angles.

---

## Stage 1 — Multi-Angle Reference Research & Variant Lock

**Never model from memory or a single photo.**

1. **Lock ONE exact historical variant** before opening code (e.g., `BT-7 Model 1937 conical turret`, `8.8 cm FlaK 36 unshielded`, `StuG III Ausf. G late`). Never blend features across variants (e.g., FlaK 36 recuperators + PaK 43 gun shield).
2. **Collect & visually inspect at least 4 orthogonal reference angles** via browser screenshot + `read_file`:
   - **Dead-on Front** — verifies **H:W stance**, hull width vs. track width, belly ground clearance, glacis step vs. continuous slope, mudguard arch, headlights.
   - **Pure Side Profile** — verifies hull length, road-wheel count/spacing/interleaving, turret/casemate length-to-height ratio, **exposed barrel overhang past the front nose**, rear engine deck slope, and exhaust routing.
   - **Top-Down / High 3/4 Overhead** — verifies **true plan-view hull/casemate shape** (e.g., rectangular StuG casemate + sloped gun cheeks vs. hexagonal), turret bustle gap ahead of engine deck, radiator grates, and wing planform (aircraft).
   - **3/4 Rear** — verifies rear transom, bolted access plates, exhaust pipes/mufflers, and stowage.
3. **Cross-check at least 2 museum specimens** (or walkaround + blueprint). Single museum tanks are often missing external parts (e.g., the Khabarovsk BT-7 lacked its twin rear exhaust pipes and arched grille, which Togliatti "112" and Net-Maquettes "781" had).
4. **Fill out [resources/vehicle-spec-sheet.md](./resources/vehicle-spec-sheet.md)** (mentally or in scratch notes) before writing any geometry.

---

## Stage 2 — Hard Scale & Proportion Math (`1 unit ≈ 1.65 m`)

Convert real-world millimeter/meter specs into game units **before writing code**. See [references/proportions-and-scale.md](./references/proportions-and-scale.md) for full tables and formulas.

- **Global Scale:** `1 game unit = 1.65 m` (anchored to the finalized KV-2 hull `6.79 m = 4.10 u`).
  - Normal vehicles & emplacements **must** match true 1:1 scale relative to the KV-2.
  - Stage Bosses may scale up slightly for boss readability (e.g., P. 1000 Ratte), keeping external proportions accurate.
- **Verify all 5 critical ratios:**
  1. **Front `H : W` Stance** — check hull tub width, track centerline (`trackX`), track width (`trackW`), fender outer width, and belly height (`yBot`). Zero artificial gap between inner hull wall and tracks.
  2. **Hull `L : W` Footprint** — check total hull length vs. width so light/narrow tanks don't look like wide mediums.
  3. **Turret / Casemate `L : H` & Deck Gap** — check turret height vs. length (e.g., BT-7 `~1 : 2.5`) and confirm a realistic deck gap between turret rear and engine grates where historically present.
  4. **Exposed Barrel Length Formula** — **subtract recessed mantlet/cradle length (`~0.40–0.50 m`)** from total `caliber × L` length! Confirm exact muzzle overhang past the front hull nose on a real side profile.
  5. **Gun Shape & Bore** — match stepped/two-section taper (`KwK 43`, `20-K`), muzzle brake style, and **always add a dark recessed hollow bore** (never a flat plugged cylinder).

---

## Stage 3 — Procedural Geometry & Style Cohesion

Build the model in the appropriate ES module (`src/models/axis/*.js` or `src/models/allies/*.js`) starting from [resources/vehicle-model-template.js](./resources/vehicle-model-template.js).

1. **Choose the right geometry primitive:**
   - **Flat-sided hulls / tracks / mudguards:** `createSideExtrudeGeo(pointsZY, width)` from `src/models/axis/shared.js`.
   - **Sloped/tapered turrets & casemates:** `createLoftedArmorGeo(bottomXZ, topXZ, height)` from `src/models/axis/shared.js`.
   - **Continuous curved noses / complex hulls / wings:** Write a dedicated multi-station `BufferGeometry` mesh (like `createBt7FrontNoseGeo` or the structured 35×12 airfoil in `il2.js`) — **never fake a continuous curved glacis with a cylinder** (creates an abrupt step) and **avoid `ExtrudeGeometry` across concave bends** (earcut creates asymmetric triangulation artifacts).
2. **Match the KV-2 Cartoon-Realism Art Bible** — read [references/style-and-materials.md](./references/style-and-materials.md):
   - Use crisp matte/semi-matte `makeStyledMaterial(...)` painted solids and dark recessed `meshMat` vents/slats.
   - **Avoid high-frequency tiled micro-textures** (e.g., fine diamond wire mesh) on small vehicles — they alias in 2.5D top-down view and look busier than the KV-2.
   - **Codebase gotcha:** `makeStyledMaterial()` does **not** forward `map` or `side`. If a material needs a `CanvasTexture` or `THREE.DoubleSide`, construct `new THREE.MeshStandardMaterial(...)` directly (or set `mat.side = THREE.DoubleSide`).
   - Add tactical visual cues for gameplay mechanics (e.g., unmistakable rear blind-spot silhouette on limited-traverse static emplacements like `PaK 40` ±90°).
3. **Never touch `src/models/kv2Fox.js`** — the KV-2 is the finalized scale and style benchmark.

---

## Stage 4 — Rigging, Recoil Physics & Gallery Wiring

1. **Required hierarchy & anchors:**
   - `root` → `hullPivot` / `hullTilt` (pivots at ground/suspension center for 2-axis pitch + roll).
   - `turret` (rotates around `Y` for turreted vehicles; fixed `0` for casemates).
   - `barrelGroup` (child of `turret` or casemate; translates along `-Z` during recoil).
   - `muzzle` (`THREE.Object3D` placed at the **exact** barrel tip, or `twinMuzzles` / `rearMuzzle` for multi-gun vehicles — never fire shells from hull center!).
   - `wheels` array (every road wheel, idler, and sprocket pushed so treads/wheels spin proportionally to movement speed).
2. **Caliber-vs-Weight Recoil & Hit Flinch:**
   - Define `massTons`, `caliberMm`, `barrelKick`, `barrelReturn`, `hullKickVel`, `suspK`, `suspDamp`, and `hitFlinch` scaled to real gun caliber and vehicle weight.
   - Ensure `barrelKick` slides cleanly inside the mantlet without exposing disconnected barrel ends.
   - Collect `flashMats` for warm hit-impact flash **excluding** already-emissive lights (`emissive.getHex() === 0`) so headlights/taillights don't black out after a hit.
3. **Wire the LIVE entity into `tank-preview.html`** (never a stub mock!):
   - Pin the new vehicle near the top of `VEHICLE_ORDER` while under review.
   - Verify `ENEMY_SPECS[key]` guards if the new key is an ally/non-enemy.
   - Confirm **`🔥 Test Fire Recoil`**, **`💥 Test Hit Flinch`**, **`Turret: 0° / 90° Broadside`**, and **`Compare vs KV-2: ON`** all operate on the live entity.

---

## Stage 5 — Mandatory Agent Self-Review Loop (Before Human Review!)

Run this full verification pass **and fix every issue yourself** before presenting the vehicle to the user:

1. **Static Syntax & Sanity Check (Windows PowerShell):**
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-vehicle-modeling\scripts\check-model-syntax.ps1" -Path "d:\AGY\fox-tank\src\models\..."
   ```
2. **Live Chrome Visual Inspection (`tank-preview.html`, `1440×1050`, Turntable OFF):**
   - Confirm **`0` console errors** and **`0` failed network requests**.
   - Capture and **directly inspect with `read_file`** all 6 shots:
     1. **3/4 Front** — check frontal armor silhouette, glacis continuity, headlight/hooks, mantlet, open hollow bore.
     2. **Side Profile** — compare directly against your Stage 1 side photo: check **exposed barrel length past nose**, turret height/length, wheel spacing, and exhaust length.
     3. **3/4 Rear** — check engine deck grates, exhaust pipes, rear transom, and zero unintended white/untextured patches.
     4. **2.5D Game View** — check top-down casemate/turret planform, wing symmetry (aircraft), and visual simplicity/readability at gameplay zoom.
     5. **`Compare vs KV-2: ON`** (in 2.5D Game View & 3/4 Front) — confirm true 1:1 scale AND cohesive cartoon-realism art style alongside the KV-2.
     6. **Action Rigging Check** — test **`🔥 Test Fire Recoil`** (at `0°` and `90° Broadside`) and **`💥 Test Hit Flinch`**; verify muzzle flash originates at the exact barrel tip and hull rocks directionally.
3. **Check against [references/lessons-learned-pitfalls.md](./references/lessons-learned-pitfalls.md):**
   - If *any* proportion, barrel length, normal, symmetry, or style mismatch shows up in the screenshots, **fix it immediately and re-shoot** until all 6 checks pass cleanly.

---

## Stage 6 — Human Sign-Off & Gameplay Integration

Only **after** Stage 5 passes completely:
1. Present the user a concise summary of exact dimensions (`m` → game units), key reference features implemented, and the direct link to `http://localhost:8080/tank-preview.html` (with `Compare vs KV-2: ON`).
2. Wait for the user's approval on the preview before wiring the vehicle into `stageData.js`, `main.js`, or `supportSystem.js` (and never commit/push until requested).

---

## Reference Index

- [references/proportions-and-scale.md](./references/proportions-and-scale.md) — Exact `1.65 m/unit` conversion math, exposed barrel formula, benchmark vehicles, and aircraft scale/modeling rules.
- [references/style-and-materials.md](./references/style-and-materials.md) — KV-2 cartoon-realism style guide, approved material/camo patterns, and Three.js gotchas.
- [references/lessons-learned-pitfalls.md](./references/lessons-learned-pitfalls.md) — Historical defect post-mortem checklist from KV-2, German Batch 1, StuG III G, FlaK 88 / Karl-Gerät, BT-7, and Il-2M3.
- [resources/vehicle-spec-sheet.md](./resources/vehicle-spec-sheet.md) — Pre-modeling historical spec template.
- [resources/vehicle-model-template.js](./resources/vehicle-model-template.js) — Starter Three.js vehicle builder + recoil/flinch boilerplate.
- [scripts/check-model-syntax.ps1](./scripts/check-model-syntax.ps1) — Fast Windows PowerShell syntax, brace/paren balance, and material-gotcha checker.
