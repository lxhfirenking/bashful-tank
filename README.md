# Bashful KV-2: Woodland Patrol

A 2.5D top-down cartoon-meets-realism WWII tank shooter built with Three.js and Web Audio — zero build step, runs directly in the browser.

Command a bashful plush fox driving a 52-ton Soviet **KV-2 (Model 1940)** across five destructible fronts, from sunlit forests to the Kummersdorf Iron Proving Grounds, battling 26 historic & blueprint WWII German vehicles culminating in the colossal 1,000-ton **Landkreuzer P. 1000 "Ratte"**.

## Play Online
- **Play the Game:** https://lxhfirenking.github.io/bashful-tank/
- **3D Vehicle Preview Gallery (All 26 German Vehicles + KV-2):** https://lxhfirenking.github.io/bashful-tank/tank-preview.html

## Controls
| Input | Action |
| --- | --- |
| `W` `A` `S` `D` or `↑` `↓` `←` `→` | Drive & steer KV-2 hull |
| `SPACE` | Fire 152 mm M-10T howitzer |
| `J` / `K` or **Mouse** | Rotate turret (auto-switches between hull-lock & aim) |
| `R` (or `L`) | Re-center turret to hull |
| `P` | Pause patrol |

## Highlights
- **Directional Armor & Caliber Ballistics:** Angle your KV-2's thick frontal armor to bounce light 20–50 mm rounds, protect your softer side/rear plates, and ram-crush light scout cars.
- **5-Stage Campaign & Destructible Terrain:** Smash through trees, boulders, and concrete Dragon's Teeth across 5 distinct biomes, upgrading your KV-2 up to **Lv. 5** in the between-stage Field Garage.
- **27 Detailed 3D Vehicles:** Soviet KV-2 + 26 Axis vehicles ranging from the Sd.Kfz. 222, Panzer II–IV, StuG III, Panther, Tiger I, Ferdinand, Wirbelwind, Hummel, Jagdtiger, E 50, E 75, and Jagdpanzer E 100 to 5 towering stage bosses (**Tiger II**, **Sturmtiger**, **Maus**, **E 100**, and **P. 1000 "Ratte"**).
- **Zero-Dependency Local Setup:** Vendored Three.js module and 100% procedural textures, models, and Web Audio sound effects.

## Run Locally (Windows)
Double-click `play.bat` (or run `serve.ps1`), which starts a lightweight local HTTP server on `http://localhost:8080/` and opens Chrome automatically — no Node.js or Python installation required.

## License
Copyright © 2026 `lxhfirenking`

- **Source Code:** Licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see [LICENSE](./LICENSE).
- **Original Portraits & Voice Assets** (`assets/portraits/`, `assets/audio/voice/`): Licensed under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** — see [LICENSE-ASSETS](./LICENSE-ASSETS).
- **Third-Party Library & Excluded MIDI Files:** Vendored `vendor/three.module.min.js` (Three.js, MIT License) and third-party historical scores in `assets/midi/*.mid` (excluded from the licenses above) are documented in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
