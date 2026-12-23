# Historical Defect Post-Mortem & Self-Review Checklist

Every entry below is a **real bug** that occurred during *Bashful KV-2* development and required user correction. Run through this entire checklist during **Stage 5 (Agent Self-Review)** before presenting any new or rebuilt model!

---

## 1. KV-2 Baseline Lessons
| Defect Caught | Root Cause | Permanent Fix / Rule |
| :--- | :--- | :--- |
| Continuous sloped frontal glacis | Modeled generic Russian tank nose from memory | Check dead-on front & side photos: KV-2 has a distinct **stepped** frontal armor profile. |
| Tiger-style two-section main gun | Copied stepped barrel geometry indiscriminately | Match exact gun profile (152 mm M-10T is a stout single-section howitzer). |
| Flat IS-tank rear engine grate | Confused KV-2 deck with late-war IS-2 | Check overhead rear photos: KV-2 has **two rounded engine deck radiator domes**. |

---

## 2. First German Vehicle Batch (`Pz. II–IV`, `Panther`, `Tiger II`, `Sturmtiger`, `Wespe`, `E 100`, `Ratte`)
| Defect Caught | Root Cause | Permanent Fix / Rule |
| :--- | :--- | :--- |
| Vehicles hard to recognize (`Tiger II` looked like `Tiger I`) | Boxy generic hull/turret proportions without photo references | Research real museum/WoT reference photos for every vehicle; nail exact armor slope, turret planform, and L:W ratio. |
| `Wespe` barrel looked bent at the tip | Misaligned muzzle collar / tube transform | Keep all barrel segments coaxial inside one `barrelGroup` along `+Z`. |
| `Tiger II` gun had a weird middle band | Faked two-section gun with a collar ring | Build two distinct stepped `CylinderGeometry` sections for the 8.8 cm KwK 43 L/71. |
| `Sturmtiger` 38 cm barrel looked plugged | Closed solid cylinder face at muzzle | Always add a dark recessed hollow bore (`CircleGeometry` or hollow sleeve) at the muzzle tip. |
| `StuH 42` gun too large & too long | Reused long-gun proportions on a short `L/28` howitzer | Compute exact exposed barrel length and bore radius from caliber & L-ratio. |
| `E 100` barrel shorter than `E 75` | Didn't cross-check adjacent tier guns side-by-side | Compare new vehicles side-by-side against KV-2 and peer-tier tanks in `tank-preview.html`. |
| Boss shells didn't exit from the barrel | Fired from hull center or stale world matrix | Place `muzzle` / `twinMuzzles` / `rearMuzzle` at exact barrel tips and call `root.updateMatrixWorld(true)` before `getWorldPosition()`. |

---

## 3. Repeated StuG III Ausf. G & StuH 42 Fixes (3 Iterations)
| Defect Caught | Root Cause | Permanent Fix / Rule |
| :--- | :--- | :--- |
| Casemate looked like a blocky SU-152 & mantlet shape off | Modeled casemate from rough side estimate | Always sculpt the signature cast *Saukopf* (pig's head) mantlet and low-slung StuG superstructure separately. |
| Top-down casemate silhouette was **hexagonal** | Used symmetric chamfered polygon without overhead reference | **Inspect a true top-down overhead photo first!** StuG III G casemate is **rectangular** from above with angled cheek protrusions flanking the gun. |
| *Schürzen* side skirts too short & rectangular | Used generic flat side boxes | Real StuG III G *Schürzen* stand as tall as the casemate and **taper cleanly at both front and rear** across 4 segmented plates. |

---

## 4. Emplacements (`8.8 cm FlaK 36`, `600 mm Karl-Gerät`, `PaK 40`)
| Defect Caught | Root Cause | Permanent Fix / Rule |
| :--- | :--- | :--- |
| Both `FlaK 36` and `Karl-Gerät` looked too small next to KV-2 | Guessed unit sizes instead of converting meters at `1.65 m/u` | Always convert real-world meters using `meters / 1.65` and verify with **`Compare vs KV-2: ON`**. |
| Fused `8.8 cm FlaK 36` + `PaK 43` into a hybrid | Added a PaK gun shield onto a FlaK with twin upper recuperator tubes | **Lock one exact variant in Stage 1** — never mix two distinct gun carriages. |
| `Karl-Gerät` gun faced backward & elevation gear hidden | Flipped Z orientation and enclosed sides with tall walls | Verify firing direction is `+Z` (away from rear engine deck) and keep side elevation mechanisms fully exposed. |
| `PaK 40` rear blind spot hard to read in combat | Circular symmetrical sandbag ring | Shape sandbags into an unmistakable front horseshoe parapet so the open rear clearly signals the ±90° firing arc limit. |

---

## 5. BT-7 Model 1937 & Il-2M3 Improvement Process (5 Iterations)
| Defect Caught | Root Cause | Permanent Fix / Rule |
| :--- | :--- | :--- |
| BT-7 turret too tall relative to length; no gap before rear deck | Over-tall cone without side-profile measurement | Verify turret `H : L` (`~1 : 2.5`) and confirm a clear deck gap ahead of the engine grates. |
| BT-7 chassis too wide (looked like a T-34) | Guessed width instead of checking a dead-on front photo | Check dead-on front museum photo: BT-7 has a **tall narrow `1.07 : 1` H:W stance** (`hull ±0.44`, tracks flush with zero gap, high `y = 0.30` belly clearance). |
| Abrupt step below driver visor on front glacis | Used a cylinder at the front prow | Sculpt continuous curved prows with a tangent-continuous multi-station `BufferGeometry` (`createBt7FrontNoseGeo`). |
| Missing twin rear exhaust pipes | Modeled off Khabarovsk museum BT-7 (stripped specimen) | Always cross-check **at least 2 museum walkarounds** (e.g., Togliatti "112" + Net-Maquettes "781") to catch missing/restored museum parts. |
| Bright white patches on rear engine deck | Passed `map` into `makeStyledMaterial()` which drops `map` | Use `new THREE.MeshStandardMaterial({ map, ... })` when a texture is needed — never pass `map` to `makeStyledMaterial()`. |
| Fine wire-mesh rear grate clashed with KV-2 style | High-frequency tiled `CanvasTexture` on a small tank | Keep engine grates clean solid matte dark `meshMat` + chunky armor ribs matching the KV-2's cartoon-realism language. |
| 45 mm L/46 barrel felt too long | Modeled full `2.07 m` length *outside* the mantlet | Subtract `~0.45 m` recessed breech/cradle length → `1.62 m` exposed (`28.6%` of hull), muzzle stops just past front nose. |
| Fire Recoil & Hit Flinch broken in `tank-preview.html` | Used a stub `mockEntity` missing `recoilProfile` & `takeDamage()` | Wire the **live entity class** (`AlliedBt7Entity` / `EnemyEntity`) directly into `tank-preview.html`. |
| Il-2M3 left/right blue split & left trailing-edge wing step | Rotated `LatheGeometry` sideways; `ExtrudeGeometry` earcut asymmetry | Split fuselage camo strictly by post-rotation `y`; build dihedral swept wings as a strictly mirror-symmetric structured airfoil grid. |

---

## Quick Stage-5 Pre-Delivery Gate Checklist
Before showing any model to the user, verify **ALL** boxes:
- [ ] Locked to 1 exact historical variant (no fused variants).
- [ ] All 4 reference angles checked (Front, Side, Top-Down, 3/4 Rear) across 2+ specimens.
- [ ] Exact `L × W × H` & `H:W` front stance match real meters at `1.65 m/u` (verified with `Compare vs KV-2: ON`).
- [ ] Exposed barrel length subtracts mantlet recess and matches side-profile overhang past front nose.
- [ ] Gun bore is dark & hollow; barrel step/taper/muzzle brake match reference.
- [ ] Zero micro-texture noise; no `makeStyledMaterial(..., { map })` white fallbacks; all normals face outward.
- [ ] Live entity wired in `tank-preview.html`: `Test Fire Recoil` (0° & 90° Broadside) and `Test Hit Flinch` both work with muzzle flash at exact barrel tip and `0` console errors.
