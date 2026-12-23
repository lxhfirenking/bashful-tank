# Art Style, Materials & Detail Cohesion Guide

*Bashful KV-2: Woodland Patrol* uses a **"Cartoon-Realism Diorama"** visual style: historically recognizable WWII silhouettes built from clean, stylized painted solids that stay super readable from a 2.5D angled top-down camera (`FOV 36°`, camera offset `(0, 34, 24)`).

---

## 1. Visual Cohesion Rules (Match the KV-2 Benchmark)

1. **Clean Painted Solids Over Micro-Textures:**
   - Almost all armor, wheels, fenders, turrets, and engine grates should use `makeStyledMaterial(hex, { roughness, metalness })` or the broad organic spray-camo `createAxisPaintMaterial(baseHex, { camo })`.
   - **DO NOT put high-frequency tiled wire-mesh or fine-grid `CanvasTexture`s on small tanks** (e.g., BT-7 engine grate lesson). At 2.5D camera distance, fine repeating patterns alias and look visually "busier" than the 52-ton KV-2 right next to them.
   - Instead, represent engine vents and cooling grilles with **matte dark recessed boxes/shells** (`0x1d211b`–`0x212420`) framed by **3–5 chunky, clean armor louver slats or arch ribs** (`addEngineDeckGrilles` or `createBt7GrilleArchRibGeo`).

2. **Detail Density Parity With KV-2:**
   - Every tank should carry the same curated tier of recognizable mechanical details — no bare flat boxes, and no microscopic clutter:
     - **Tracks & Running Gear:** `addDetailedTrackRun(...)` (or custom Christie road wheels for BT-7) with ribbed track cleats, front/rear mudguards, spinning wheel hubs, and optional tapered 4-plate *Schürzen*.
     - **Hull Hardware:** Headlight (`addNotekHeadlamp` or Soviet lamp), front recovery tow hooks (`addTowHooks`), spare track links (`addSpareTrackRow`), fender stowage toolboxes & pioneer shovel (`addFenderTools`), and rear exhaust mufflers/tailpipes.
     - **Turret Hardware:** Mantlet + coax MG port + sight port, commander cupola/hatch, periscope/vent domes, smoke dischargers where historical (`addSmokeDischargers`), whip antenna (`addWhipAntenna`), and **open dark hollow gun bore** (never a flat plugged cylinder!).
     - **Markings:** Crisp `addBalkenkreuz(...)` for Axis armor or `addSovietRedStar(...)` for Allied armor.

3. **Authentic Palette Guidelines:**
   - **Soviet 4BO Olive Green:** `bodyMat = 0x4d5d38`, `darkOliveMat = 0x3a472b`, `exhaustPipeMat = 0x414d32`.
   - **Early-War German Panzer Grey (*Dunkelgrau*):** `0x4c545c` (with `camo: 'grey_weathered'`).
   - **Mid/Late-War German *Dunkelgelb*:** `0x9c8b5e` (with `camo: 'late_tri'` or `'autumn_ambush'`).
   - **Winter Whitewash:** `0xc8d4dc` (with `camo: 'winter_wash'`).
   - **Dark Steel / Rubber / Recess:** `steelMat = 0x363b39`, `rubberMat = 0x1f2122`, `meshMat = 0x1d211b`, `slitMat = 0x121415`, `sootBoreMat = 0x281710`.

---

## 2. Critical Codebase Material & Geometry Gotchas

1. **`makeStyledMaterial()` DOES NOT Forward `map` or `side`!**
   - In `src/engine/scene.js`, `makeStyledMaterial(color, { roughness, metalness, flatShading, emissive, emissiveIntensity })` ignores `map` and `side`.
   - Passing `makeStyledMaterial(0xffffff, { map: myTex })` silently drops `map` and renders **SOLID BRIGHT WHITE**!
   - **Fix:** Whenever you need a texture `map` or `DoubleSide`, instantiate `new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness, metalness, side: THREE.DoubleSide })` directly (or set `mat.side = THREE.DoubleSide` on the returned material).

2. **Hit-Flash Material Tracking (`flashMats`):**
   - Never include already-emissive materials (headlight lenses, red convoy taillights, muzzle flash glows) in `flashMats` — otherwise zeroing emissive after a hit flash permanently turns off the tank's lights!
   - Guard with: `if (child.isMesh && child.material?.emissive && child.material.emissive.getHex() === 0)`.

3. **Outward Normals & Non-Indexed Flat Armor:**
   - Lofted flat-plate armor (`createLoftedArmorGeo`) calls `.toNonIndexed()` before `.computeVertexNormals()` so armor plates have crisp welded facets instead of blobby smoothed edges.
   - Smooth curved surfaces (like BT-7's continuous boat-nose glacis) share vertices along the curved ribbon and split vertices only at intentional armor creases (visor box edges, flanking cheeks).
   - Always verify positive signed volume / outward normals on custom `BufferGeometry` meshes — inside-out triangles render black!

4. **Floating Labels & Health Bars:**
   - Never call `mesh.lookAt(camera.position)` on a child inside a yaw-rotated tank `root` — it tilts/skews diagonally!
   - Instead, put the HP bar inside a `hpBarGroup` whose `rotation.y = -this.yaw` and tilt planes `rotation.x = -0.58` so bars stay 100% horizontal in 2.5D view.
