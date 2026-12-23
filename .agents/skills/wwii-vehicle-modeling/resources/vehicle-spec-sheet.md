# Pre-Modeling Vehicle Spec Sheet

Fill out every section **before writing any 3D geometry**. This prevents proportion drift, fused variants, and multi-round reworks.

---

## 1. Historical Identity & Variant Lock
- **Vehicle Name & Exact Variant:** *(e.g., `Soviet BT-7 Model 1937 (Conical Turret)` — lock ONE variant!)*
- **Role / Category:** *(Light Tank / Medium Tank / Heavy Tank / Casemate TD / SPG / Static Emplacement / Aircraft)*
- **Key Features to INCLUDE:** *(e.g., continuous curved Christie prow, twin rear exhaust pipes, arched cooling grate, fender toolboxes)*
- **Features from OTHER Variants to EXCLUDE:** *(e.g., do NOT add PaK 43 gun shield to FlaK 36; do NOT use IS-2 engine grate on KV-2)*

## 2. Reference Photos Verified (Minimum 4 Orthogonal Angles, 2+ Specimens)
- **Dead-On Front:** `<URL or museum specimen>`
- **Pure Side Profile:** `<URL or museum specimen>`
- **Top-Down / High Overhead:** `<URL or museum specimen>`
- **3/4 Rear:** `<URL or museum specimen>`
- **Museum Completeness Note:** *(Are exhausts, skirts, headlights, or stowage missing on any specimen? Cross-check with a 2nd reference!)*

## 3. Hard Dimensions (`1 game unit = 1.65 m`)
| Measurement | Real World (m) | Game Units (`m / 1.65`) | Notes |
| :--- | :---: | :---: | :--- |
| **Hull Length** | | | `z = -halfL .. +halfL` |
| **Total Width (outer fenders/tracks)** | | | `x = ±halfW` |
| **Central Hull Tub Width** | | | Must sit flush against inner tracks (`0` gap!) |
| **Total Height (ground to turret roof)** | | | Verify front `H : W` ratio! |
| **Belly Ground Clearance** | | | `yBot` visible from dead-on front |
| **Track Centerline (`trackX`) & Width (`trackW`)** | | | Road wheel count & radius |
| **Turret / Casemate `L × W × H`** | | | Verify `H : L` ratio & gap ahead of engine deck |

## 4. Armament & Exposed Barrel Math
- **Main Gun:** *(e.g., `45 mm 20-K L/46`)*
- **Total Barrel Length (`caliber × L`):** `___ m`
- **Recessed Inside Mantlet / Cradle:** `~0.45 m` *(adjust `0.40–0.85 m` by gun class)*
- **Target Exposed Barrel Length (ahead of mantlet face):** `___ m` = `___ u` (`___ %` of hull length)
- **Side-Profile Overhang Check:** *(Where does the muzzle tip stop relative to the front hull nose/mudguard?)*
- **Barrel Shape:** *(Single taper / Stepped 2-section / Recuperator sleeve / Muzzle brake / Open hollow bore)*

## 5. Recoil & Suspension Physics Profile
- **Combat Mass:** `___ tons`
- **Gun Caliber:** `___ mm`
- **Traversing Mode:** *(360° Turret / Casemate `isCasemate: true` / Limited Traverse `maxTraverse: ±___°`)*
- **Barrel Kick (`barrelKick`):** `___ u` *(must stay tucked inside mantlet at max recoil!)*
- **Hull Kick & Suspension (`hullKickVel`, `suspK`, `suspDamp`, `hitFlinch`):** *(Heavier hull = lower kick/flinch; higher caliber = stronger kick)*
