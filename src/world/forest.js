import * as THREE from 'three';
import { createGroundTexture, makeStyledMaterial } from '../engine/scene.js';
import { STAGE_CONFIGS } from './stageData.js';

export { STAGE_CONFIGS };

/** Distance from point (px, pz) to line segment (x1, z1)-(x2, z2) */
function distToSegment(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len2 = dx * dx + dz * dz;
  if (len2 < 0.0001) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / len2));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export class ForestWorld {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.stage = null;
    this.trees = [];
    this.fences = [];
    this.barriers = []; // Ram-smashable sandbag walls, timber barricades & Czech hedgehogs!
    this.rocks = [];    // Solid boulders & concrete Dragon's Teeth (require 152mm HE to shatter!)
    this.outposts = [];
    this.craters = [];
    this.tracks = [];
    this.snowSystem = null;
    this.treesToppledCount = 0;

    // Shared reusable geometries for decals
    this.craterGeo = new THREE.CircleGeometry(1, 14);
    this.trackGeo = new THREE.PlaneGeometry(0.55, 0.85);
    this.lastTrackPos = new THREE.Vector3(9999, 0, 9999);
  }

  clear() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.trees = [];
    this.fences = [];
    this.barriers = [];
    this.rocks = [];
    this.outposts = [];
    this.craters = [];
    this.tracks = [];
    this.snowSystem = null;
    this.lastTrackPos.set(9999, 0, 9999);
  }

  buildStage(stageIndex) {
    this.clear();
    const cfg = STAGE_CONFIGS[stageIndex];
    this.stage = cfg;

    let seed = cfg.seed * 997;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const half = cfg.mapHalfSize;
    const full = half * 2;

    // Ground mesh
    const groundTex = createGroundTexture(cfg);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(full + 64, full + 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Optional Kummersdorf Star Fort concrete courtyard apron (Stage 5)
    if (cfg.hasProvingApron) {
      this._buildProvingGroundApron(cfg);
    }

    // Optional Stage 4 Central Supply Cache concrete crossroads pad
    if (cfg.hasCentralSupplyPad) {
      this._buildCentralSupplyPad();
    }

    // Multi-branch WWII tactical road network linking approach, checkpoints, bridges & outposts
    this._buildRoadNetwork(cfg);

    // Optional creek & wooden bridges (Stage 2)
    if (cfg.hasCreek) {
      this._buildCreekAndBridges(cfg);
    }

    // Map border dense wall of impassable timber/boulders
    this._buildPerimeter(cfg, rand);

    // Optional destructible concrete Dragon's Teeth anti-tank lines (Stages 4 & 5)
    if (cfg.hasDragonsTeeth) {
      this._buildDragonsTeethLines(cfg);
    }

    // Hand-placed tactical cover boulders (e.g. Stage 4 central median cover & outer ridges)
    if (cfg.tacticalRocks) {
      for (const tr of cfg.tacticalRocks) {
        this._spawnRock(tr.x, tr.z, tr.r || 2.1, cfg, rand);
      }
    }

    // Hand-placed ram-smashable fortifications: sandbag arcs, timber barricades & Czech hedgehogs!
    if (cfg.barriers) {
      for (const b of cfg.barriers) {
        if (b.kind === 'sandbag') this._spawnSandbagWall(b.x, b.z, b.rotY || 0);
        else if (b.kind === 'timber') this._spawnTimberBarricade(b.x, b.z, b.rotY || 0);
        else if (b.kind === 'hedgehog') this._spawnCzechHedgehog(b.x, b.z, b.rotY || 0);
      }
    }

    // Build Outposts first so random trees/rocks never spawn inside them
    for (let i = 0; i < cfg.outposts.length; i++) {
      const op = cfg.outposts[i];
      this.outposts.push(this._createOutpost(op, i, cfg));
    }

    // Reserve clearings: start, outposts, boss clearing, prepositioned enemies, patrol routes, barriers, pickups & bridges
    const clearings = [
      { x: cfg.playerStart.x, z: cfg.playerStart.z, r: 11.5 },
      { x: cfg.boss.targetX, z: cfg.boss.targetZ, r: 14.5 },
      ...cfg.outposts.map((o) => ({ x: o.x, z: o.z, r: 11.2 })),
      ...cfg.prepositionedEnemies.map((e) => ({
        x: e.x,
        z: e.z,
        r: e.type === 'karl_gerat' ? 12.5 : e.type === 'flak88' ? 6.8 : 5.8,
      })),
      ...cfg.entryPoints.map((ep) => ({ x: ep.x, z: ep.z, r: 10.5 })),
    ];
    if (cfg.staticPickups) {
      for (const sp of cfg.staticPickups) {
        clearings.push({ x: sp.x, z: sp.z, r: 5.5 });
      }
    }
    if (cfg.hasCentralSupplyPad) {
      clearings.push({ x: 0, z: 0, r: 11 });
    }
    if (cfg.barriers) {
      for (const b of cfg.barriers) {
        clearings.push({ x: b.x, z: b.z, r: 3.4 });
      }
    }
    if (cfg.hasCreek) {
      for (const bx of cfg.bridgesX) {
        clearings.push({ x: bx, z: cfg.creekZ, r: 10.5 });
      }
    }

    // Collect patrol route segments so trees/rocks never jam patrolling tanks!
    const patrolSegments = [];
    for (const def of cfg.prepositionedEnemies) {
      if (def.patrolRoute && def.patrolRoute.length >= 2) {
        for (let i = 0; i < def.patrolRoute.length; i++) {
          const a = def.patrolRoute[i];
          const b = def.patrolRoute[(i + 1) % def.patrolRoute.length];
          patrolSegments.push([a[0], a[1], b[0], b[1]]);
        }
      }
    }

    const isNearClearing = (x, z, extra = 0) => {
      if (cfg.hasCreek && Math.abs(z - cfg.creekZ) < 6.4 + extra) return true;
      if (cfg.isStarFort && Math.hypot(x, z) < 52 + extra) return true;
      for (const c of clearings) {
        const dx = x - c.x;
        const dz = z - c.z;
        if (dx * dx + dz * dz < (c.r + extra) * (c.r + extra)) return true;
      }
      if (this._distToRoads(x, z, cfg) < (cfg.roadWidth || 3.8) + 2.4 + extra) return true;
      for (const [x1, z1, x2, z2] of patrolSegments) {
        if (distToSegment(x, z, x1, z1, x2, z2) < 4.2 + extra) return true;
      }
      return false;
    };

    // Place ambient mossy boulders (outside roads, clearings & patrol routes)
    const rockCount = cfg.isStarFort ? 18 : 22;
    for (let i = 0; i < rockCount; i++) {
      const x = (rand() * 2 - 1) * (half - 7);
      const z = (rand() * 2 - 1) * (half - 7);
      if (isNearClearing(x, z, 2.2)) continue;
      if (this._collidesRock(x, z, 3.2)) continue;
      this._spawnRock(x, z, 1.3 + rand() * 1.3, cfg, rand);
    }

    // Place destructible trees across the surrounding woodland
    const treeCount = cfg.isStarFort ? 145 : 185;
    for (let i = 0; i < treeCount; i++) {
      const x = (rand() * 2 - 1) * (half - 4);
      const z = (rand() * 2 - 1) * (half - 4);
      if (isNearClearing(x, z, 0.7)) continue;
      if (this._collidesRock(x, z, 2.3)) continue;
      this._spawnTree(x, z, cfg, rand);
    }

    // Place ambient wooden field fences along forest edges
    for (let i = 0; i < 12; i++) {
      const fx = (rand() * 2 - 1) * (half - 12);
      const fz = (rand() * 2 - 1) * (half - 12);
      if (isNearClearing(fx, fz, 2.0)) continue;
      if (this._collidesRock(fx, fz, 2.5)) continue;
      this._spawnFence(fx, fz, rand() * Math.PI, cfg);
    }

    // Stage 3 drifting snow particles
    if (cfg.hasSnow) {
      this._buildSnowParticles(half);
    }

    return cfg;
  }

  _distToRoads(x, z, cfg) {
    if (!cfg.roads || !cfg.roads.length) return 999;
    let best = 999;
    for (const poly of cfg.roads) {
      for (let i = 0; i < poly.length - 1; i++) {
        const d = distToSegment(x, z, poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
        if (d < best) best = d;
      }
    }
    return best;
  }

  _buildRoadNetwork(cfg) {
    const roadColor = cfg.hasSnow
      ? 0xaabccc
      : cfg.isStarFort
        ? 0x676b6e
        : cfg.id === 3
          ? 0x7a684e
          : cfg.id === 1
            ? 0x8f7147
            : 0x8a704c;
    const roadMat = new THREE.MeshStandardMaterial({
      color: roadColor,
      roughness: 0.96,
    });
    const halfW = cfg.roadWidth || 3.8;
    const paths = cfg.roads || [[[0, cfg.playerStart.z + 4], [0, -cfg.mapHalfSize - 10]]];

    for (const poly of paths) {
      for (let i = 0; i < poly.length - 1; i++) {
        const [x1, z1] = poly[i];
        const [x2, z2] = poly[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 0.2) continue;

        const seg = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, len), roadMat);
        seg.rotation.x = -Math.PI / 2;
        seg.rotation.z = Math.atan2(dx, dz);
        seg.position.set((x1 + x2) * 0.5, 0.022, (z1 + z2) * 0.5);
        seg.receiveShadow = true;
        this.group.add(seg);
      }
      // Smooth rounded junction caps at every waypoint so road bends never show sharp gaps
      for (let i = 0; i < poly.length; i++) {
        const [vx, vz] = poly[i];
        const cap = new THREE.Mesh(new THREE.CircleGeometry(halfW, 14), roadMat);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(vx, 0.021, vz);
        cap.receiveShadow = true;
        this.group.add(cap);
      }
    }
  }

  _buildCentralSupplyPad() {
    // Stage 4 Central Kill-Zone Convoy Supply Depot marker pad at (0, 0)
    const padMat = new THREE.MeshStandardMaterial({ color: 0x6e6a5c, roughness: 0.92 });
    const pad = new THREE.Mesh(new THREE.CircleGeometry(8.5, 24), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.026, 0);
    pad.receiveShadow = true;
    this.group.add(pad);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 8.2, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.032, 0);
    this.group.add(ring);
  }

  _buildProvingGroundApron(cfg) {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x73787a, roughness: 0.9 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc2a24a, roughness: 0.85 });

    if (cfg.isStarFort) {
      // Iconic Pentagonal Kummersdorf Star Fort concrete courtyard centered on the 600mm Karl-Gerät!
      const shape = new THREE.Shape();
      const R = 50;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const px = Math.cos(a) * R;
        const py = -Math.sin(a) * R; // Three.js Shape Y maps to -Z when rotated -PI/2 around X
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      shape.closePath();

      const pentaGeo = new THREE.ShapeGeometry(shape);
      const apron = new THREE.Mesh(pentaGeo, concreteMat);
      apron.rotation.x = -Math.PI / 2;
      apron.position.set(0, 0.016, 0);
      apron.receiveShadow = true;
      this.group.add(apron);

      // Painted golden artillery azimuth ring around the central Karl-Gerät courtyard!
      const azRing = new THREE.Mesh(new THREE.RingGeometry(11.4, 12.1, 40), stripeMat);
      azRing.rotation.x = -Math.PI / 2;
      azRing.position.set(0, 0.025, 0);
      this.group.add(azRing);

      // Subtle painted radial firing-sector guide stripes pointing toward all 5 bastions
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 32), stripeMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.rotation.z = -a;
        stripe.position.set(Math.sin(a) * 26, 0.024, -Math.cos(a) * 26);
        this.group.add(stripe);
      }
      return;
    }

    const apron = new THREE.Mesh(new THREE.PlaneGeometry(54, 92), concreteMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, 0.015, -2);
    apron.receiveShadow = true;
    this.group.add(apron);
  }

  _buildDragonsTeethLines(cfg) {
    // Concrete anti-tank pyramid barriers ("Höckerlinie") — require 152mm HE to crack & shatter!
    if (cfg.dragonsTeethPoints && cfg.dragonsTeethPoints.length) {
      for (const pt of cfg.dragonsTeethPoints) {
        this._spawnDragonsTooth(pt.x, pt.z);
      }
      return;
    }

    const lines = [
      { startX: -24, endX: -10, z: 6 },
      { startX: 10, endX: 24, z: 2 },
      { startX: -22, endX: -10, z: -30 },
      { startX: 10, endX: 22, z: -30 },
    ];
    for (const line of lines) {
      const count = 4;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const x = line.startX + (line.endX - line.startX) * t;
        const z = line.z + (i % 2 === 0 ? 0 : 1.4);
        this._spawnDragonsTooth(x, z);
      }
    }
  }

  _spawnDragonsTooth(x, z) {
    const mat = makeStyledMaterial(0x969994, { roughness: 0.9, flatShading: true });
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.85, 4), mat);
    mesh.position.set(x, 0.88, z);
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const crackMat = makeStyledMaterial(0x232524, { roughness: 0.95 });
    const crack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.22), crackMat);
    crack.position.set(0, 0.15, 0);
    crack.visible = false;
    mesh.add(crack);

    this.rocks.push({
      mesh,
      mat,
      crack,
      x,
      z,
      radius: 1.05,
      origRadius: 1.15,
      hp: 150,
      maxHp: 150,
      alive: true,
      hitFlash: 0,
      isDragonsTooth: true,
    });
  }

  // =========================================================================
  // RAM-SMASHABLE WWII FORTIFICATION PROPS (crushed by KV-2 hull OR 152mm HE!)
  // =========================================================================

  _spawnSandbagWall(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const bagMat = makeStyledMaterial(0xa89268, { roughness: 0.94 });
    const bagAlt = makeStyledMaterial(0x917c56, { roughness: 0.95 });
    const woodMat = makeStyledMaterial(0x5c3e23, { roughness: 0.92 });

    // Bottom course of 3 plump burlap sandbags
    for (let i = -1; i <= 1; i++) {
      const bag = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.32, 0.72, 5, 8),
        i === 0 ? bagAlt : bagMat
      );
      bag.rotation.z = Math.PI / 2;
      bag.position.set(i * 1.05, 0.28, 0);
      bag.scale.set(1, 0.82, 1.08);
      bag.castShadow = true;
      bag.receiveShadow = true;
      g.add(bag);
    }
    // Staggered top course of 2 sandbags
    for (const bx of [-0.52, 0.52]) {
      const topBag = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.68, 5, 8), bagAlt);
      topBag.rotation.z = Math.PI / 2;
      topBag.position.set(bx, 0.72, 0.02);
      topBag.scale.set(1, 0.82, 1.05);
      topBag.castShadow = true;
      topBag.receiveShadow = true;
      g.add(topBag);
    }
    // Flanking timber revetment pickets
    for (const px of [-1.55, 1.55]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.05, 6), woodMat);
      stake.position.set(px, 0.52, 0);
      stake.castShadow = true;
      g.add(stake);
    }

    this.group.add(g);
    this.barriers.push({
      kind: 'sandbag',
      mesh: g,
      x,
      z,
      radius: 1.55,
      debrisColor: 0xa89268,
      isMetal: false,
      alive: true,
    });
  }

  _spawnTimberBarricade(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const logMat = makeStyledMaterial(0x704c2a, { roughness: 0.92 });
    const darkWood = makeStyledMaterial(0x4d331c, { roughness: 0.94 });
    const stripeMat = makeStyledMaterial(0xd94336, { roughness: 0.75 });

    // Heavy crossed timber A-frames
    for (const sx of [-1.1, 1.1]) {
      for (const tilt of [-0.42, 0.42]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.45, 0.22), darkWood);
        leg.position.set(sx, 0.62, tilt * 0.48);
        leg.rotation.x = tilt;
        leg.castShadow = true;
        g.add(leg);
      }
    }
    // Twin thick horizontal timber barrier logs + red-painted warning stripe
    for (const ly of [0.46, 0.98]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 3.1, 8), logMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, ly, 0);
      log.castShadow = true;
      log.receiveShadow = true;
      g.add(log);
    }
    const warn = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.39), stripeMat);
    warn.position.set(0, 0.98, 0);
    g.add(warn);

    this.group.add(g);
    this.barriers.push({
      kind: 'timber',
      mesh: g,
      x,
      z,
      radius: 1.5,
      debrisColor: 0x7c532e,
      isMetal: false,
      alive: true,
    });
  }

  _spawnCzechHedgehog(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const steelMat = makeStyledMaterial(0x3a3f44, { roughness: 0.56, metalness: 0.62 });
    const rustMat = makeStyledMaterial(0x694630, { roughness: 0.82, metalness: 0.34 });

    // Iconic 3 orthogonal riveted steel I-beam girders meeting at center (y = 0.72)
    const dirs = [
      [Math.PI / 4, 0, Math.PI / 4],
      [-Math.PI / 4, 0, Math.PI / 4],
      [0, Math.PI / 4, -Math.PI / 4],
    ];
    for (let i = 0; i < 3; i++) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.19, 2.05, 0.19), i === 0 ? rustMat : steelMat);
      beam.position.y = 0.74;
      beam.rotation.set(dirs[i][0], dirs[i][1], dirs[i][2]);
      beam.castShadow = true;
      beam.receiveShadow = true;
      g.add(beam);
    }
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), steelMat);
    gusset.position.y = 0.74;
    g.add(gusset);

    this.group.add(g);
    this.barriers.push({
      kind: 'hedgehog',
      mesh: g,
      x,
      z,
      radius: 1.25,
      debrisColor: 0x4b5258,
      isMetal: true,
      alive: true,
    });
  }

  _buildCreekAndBridges(cfg) {
    const full = cfg.mapHalfSize * 2 + 40;
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x3b86a8,
      roughness: 0.25,
      metalness: 0.15,
    });
    const bankMat = new THREE.MeshStandardMaterial({
      color: 0x6f5838,
      roughness: 0.95,
    });

    const bank = new THREE.Mesh(new THREE.PlaneGeometry(full, 10.6), bankMat);
    bank.rotation.x = -Math.PI / 2;
    bank.position.set(0, 0.015, cfg.creekZ);
    bank.receiveShadow = true;
    this.group.add(bank);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(full, 7.6), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.035, cfg.creekZ);
    water.receiveShadow = true;
    this.group.add(water);

    // Sturdy wooden plank bridges wide enough for a KV-2!
    const plankMat = makeStyledMaterial(0x7c532e, { roughness: 0.88 });
    const railMat = makeStyledMaterial(0x5b3c1f, { roughness: 0.9 });
    for (const bx of cfg.bridgesX) {
      const bridge = new THREE.Group();
      bridge.position.set(bx, 0, cfg.creekZ);

      for (let p = -5; p <= 5; p++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.22, 0.85), plankMat);
        plank.position.set(0, 0.14, p * 0.92);
        plank.receiveShadow = true;
        plank.castShadow = true;
        bridge.add(plank);
      }

      for (const side of [-4.1, 4.1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 10.4), railMat);
        rail.position.set(side, 0.55, 0);
        rail.castShadow = true;
        bridge.add(rail);
      }
      this.group.add(bridge);
    }
  }

  _buildPerimeter(cfg, rand) {
    const half = cfg.mapHalfSize + 2.5;
    const step = 4.6;
    const isEntryGap = (x, z) => {
      for (const ep of cfg.entryPoints) {
        if (Math.hypot(x - ep.x, z - ep.z) < 7.8) return true;
      }
      return false;
    };
    for (let x = -half; x <= half; x += step) {
      if (!isEntryGap(x, -half)) this._spawnBorderTree(x + (rand() - 0.5) * 1.4, -half, cfg, rand);
      if (!isEntryGap(x, half)) this._spawnBorderTree(x + (rand() - 0.5) * 1.4, half, cfg, rand);
    }
    for (let z = -half + step; z < half; z += step) {
      if (!isEntryGap(-half, z)) this._spawnBorderTree(-half, z + (rand() - 0.5) * 1.4, cfg, rand);
      if (!isEntryGap(half, z)) this._spawnBorderTree(half, z + (rand() - 0.5) * 1.4, cfg, rand);
    }
  }

  _spawnBorderTree(x, z, cfg, rand) {
    const tree = this._buildTreeMesh(cfg, 1.15 + rand() * 0.5, rand);
    tree.position.set(x, 0, z);
    tree.rotation.y = rand() * Math.PI * 2;
    this.group.add(tree);
  }

  _buildTreeMesh(cfg, scale, rand) {
    const g = new THREE.Group();
    const trunkMat = makeStyledMaterial(cfg.trunkColor, { roughness: 0.92 });
    const leafHex = cfg.foliageColors[Math.floor(rand() * cfg.foliageColors.length)];
    const leafMat = makeStyledMaterial(leafHex, { roughness: 0.85, flatShading: true });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 1.8 * scale, 7), trunkMat);
    trunk.position.y = 0.9 * scale;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    if (cfg.treeType === 'birch') {
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 0), leafMat);
      c1.position.set(0, 2.7 * scale, 0);
      c1.castShadow = true;
      g.add(c1);

      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 * scale, 0), leafMat);
      c2.position.set(0.65 * scale, 3.35 * scale, 0.35 * scale);
      c2.castShadow = true;
      g.add(c2);
    } else {
      for (let tier = 0; tier < 3; tier++) {
        const r = (1.65 - tier * 0.38) * scale;
        const h = (1.85 - tier * 0.18) * scale;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), leafMat);
        cone.position.y = (1.9 + tier * 1.1) * scale;
        cone.rotation.y = tier * 0.5;
        cone.castShadow = true;
        cone.receiveShadow = true;
        g.add(cone);

        if (cfg.treeType === 'snow_pine') {
          const snowMat = makeStyledMaterial(0xf0f7fc, { roughness: 0.88, flatShading: true });
          const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.45, 7), snowMat);
          cap.position.y = (1.9 + tier * 1.1 + h * 0.28) * scale;
          cap.rotation.y = tier * 0.5;
          g.add(cap);
        }
      }
    }
    return g;
  }

  _spawnTree(x, z, cfg, rand) {
    const scale = 0.82 + rand() * 0.55;
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z);
    pivot.rotation.y = rand() * Math.PI * 2;

    const mesh = this._buildTreeMesh(cfg, scale, rand);
    pivot.add(mesh);
    this.group.add(pivot);

    this.trees.push({
      pivot,
      mesh,
      x,
      z,
      radius: 0.95 * scale,
      scale,
      alive: true,
      falling: false,
      fallAxis: new THREE.Vector3(1, 0, 0),
      fallAngle: 0,
      sinkTimer: 0,
      leafColor: cfg.foliageColors[Math.floor(rand() * cfg.foliageColors.length)],
    });
  }

  _spawnRock(x, z, radius, cfg, rand) {
    const mat = makeStyledMaterial(cfg.rockColor, { roughness: 0.88, flatShading: true });
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), mat);
    mesh.scale.set(1.15, 0.72, 1.0);
    mesh.position.set(x, radius * 0.45, z);
    mesh.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const crackMat = makeStyledMaterial(0x232524, { roughness: 0.95 });
    const crack = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.55, 0.14, 0.22), crackMat);
    crack.position.set(0, radius * 0.55, 0);
    crack.rotation.y = rand() * Math.PI;
    crack.visible = false;
    mesh.add(crack);

    this.rocks.push({
      mesh,
      mat,
      crack,
      x,
      z,
      radius: radius * 0.95,
      origRadius: radius,
      hp: 165,
      maxHp: 165,
      alive: true,
      hitFlash: 0,
    });
  }

  damageRock(rock, amount, onStoneDebris) {
    if (!rock.alive) return false;
    rock.hp -= amount;
    rock.hitFlash = 0.22;

    if (rock.hp <= 0) {
      rock.alive = false;
      this.group.remove(rock.mesh);
      const rubbleMat = makeStyledMaterial(this.stage.rockColor, { roughness: 0.94, flatShading: true });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.random() * 0.6;
        const dist = 0.35 + Math.random() * rock.origRadius * 0.7;
        const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + Math.random() * 0.24, 0), rubbleMat);
        chip.scale.set(1.2, 0.38, 1.0);
        chip.position.set(rock.x + Math.cos(a) * dist, 0.12, rock.z + Math.sin(a) * dist);
        chip.rotation.y = Math.random() * Math.PI;
        this.group.add(chip);
      }
      if (onStoneDebris) onStoneDebris(rock.x, rock.z, this.stage.rockColor, true);
      return true;
    }

    if (rock.hp < rock.maxHp * 0.72) {
      rock.crack.visible = true;
      rock.mesh.scale.set(1.02, 0.6, 0.9);
      rock.mesh.position.y = rock.origRadius * 0.38;
      rock.mat.color.setHex(this.stage.rockColor).multiplyScalar(0.82);
    }
    if (onStoneDebris) onStoneDebris(rock.x, rock.z, this.stage.rockColor, false);
    return false;
  }

  _spawnFence(x, z, rotY, cfg) {
    const wood = makeStyledMaterial(0x8a613a, { roughness: 0.9 });
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    for (const px of [-1.2, 0, 1.2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.22), wood);
      post.position.set(px, 0.52, 0);
      post.castShadow = true;
      g.add(post);
    }
    for (const py of [0.36, 0.76]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.14), wood);
      rail.position.set(0, py, 0);
      rail.castShadow = true;
      g.add(rail);
    }
    this.group.add(g);

    this.fences.push({ mesh: g, x, z, radius: 1.35, alive: true });
  }

  _createOutpost(opCfg, index, stageCfg) {
    const g = new THREE.Group();
    g.position.set(opCfg.x, 0, opCfg.z);

    const wood = makeStyledMaterial(stageCfg.isStarFort ? 0x626668 : 0x7c5733, { roughness: 0.88 });
    const tentMat = makeStyledMaterial(
      stageCfg.isStarFort ? 0x454a4d : stageCfg.hasSnow ? 0x627a8a : 0x6f5a38,
      { roughness: 0.85 }
    );
    const flagMat = makeStyledMaterial(0xd94336, { roughness: 0.65 });
    const bagMat = makeStyledMaterial(0xa89268, { roughness: 0.94 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 3.4), wood);
    base.position.y = 1.1;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.5, 4), tentMat);
    roof.position.y = 2.95;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), wood);
    pole.position.set(0, 4.4, 0);
    g.add(pole);

    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.08), flagMat);
    flag.position.set(0.7, 5.1, 0);
    g.add(flag);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.9, 5, 8), bagMat);
      bag.rotation.z = Math.PI / 2;
      bag.rotation.y = -a;
      bag.position.set(Math.cos(a) * 2.8, 0.35, Math.sin(a) * 2.8);
      bag.castShadow = true;
      g.add(bag);
    }

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.05, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);

    this.group.add(g);

    return {
      id: index,
      groupId: opCfg.groupId || `op_${index}`,
      groupLabel: opCfg.groupLabel || 'OUTPOST GARRISON',
      alertRadius: opCfg.alertRadius || 28,
      mesh: g,
      flag,
      ring,
      x: opCfg.x,
      z: opCfg.z,
      radius: 2.7,
      hp: 150 + stageCfg.id * 45,
      maxHp: 150 + stageCfg.id * 45,
      alive: true,
      triggered: false,
      hitFlash: 0,
      baseMesh: base,
    };
  }

  _buildSnowParticles(half) {
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() * 2 - 1) * half;
      positions[i * 3 + 1] = Math.random() * 28;
      positions[i * 3 + 2] = (Math.random() * 2 - 1) * half;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.34,
      transparent: true,
      opacity: 0.8,
    });
    this.snowSystem = new THREE.Points(geo, mat);
    this.group.add(this.snowSystem);
  }

  _collidesRock(x, z, r) {
    for (const rock of this.rocks) {
      const dx = x - rock.x;
      const dz = z - rock.z;
      const sum = rock.radius + r;
      if (dx * dx + dz * dz < sum * sum) return true;
    }
    return false;
  }

  resolveTankCollisions(pos, radius) {
    const limit = this.stage.mapHalfSize - radius - 1.5;
    pos.x = Math.max(-limit, Math.min(limit, pos.x));
    pos.z = Math.max(-limit, Math.min(limit, pos.z));

    if (this.stage.hasCreek) {
      const cz = this.stage.creekZ;
      const halfWater = 3.9 + radius;
      if (Math.abs(pos.z - cz) < halfWater) {
        let onBridge = false;
        for (const bx of this.stage.bridgesX) {
          if (Math.abs(pos.x - bx) < 3.45) {
            onBridge = true;
            break;
          }
        }
        if (!onBridge) {
          pos.z = pos.z >= cz ? cz + halfWater : cz - halfWater;
        }
      }
    }

    for (const rock of this.rocks) {
      if (!rock.alive) continue;
      const dx = pos.x - rock.x;
      const dz = pos.z - rock.z;
      const minD = rock.radius + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = minD - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }

    for (const op of this.outposts) {
      if (!op.alive) continue;
      const dx = pos.x - op.x;
      const dz = pos.z - op.z;
      const minD = op.radius + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = minD - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }
  }

  /**
   * Topples destructible trees & smashes wooden fences, sandbag walls, timber barricades
   * and Czech hedgehogs touched by the 52-ton KV-2 hull OR 152mm HE splash!
   */
  crushEnvironmentAt(x, z, radius, onDebris) {
    let hitCount = 0;
    for (const tree of this.trees) {
      if (!tree.alive) continue;
      const dx = tree.x - x;
      const dz = tree.z - z;
      const sum = tree.radius + radius;
      if (dx * dx + dz * dz < sum * sum) {
        tree.alive = false;
        tree.falling = true;
        this.treesToppledCount++;
        hitCount++;

        const len = Math.hypot(dx, dz) || 1;
        const dirX = dx / len;
        const dirZ = dz / len;
        tree.fallAxis.set(dirZ, 0, -dirX).normalize();

        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28 * tree.scale, 0.36 * tree.scale, 0.45, 7),
          makeStyledMaterial(this.stage.trunkColor, { roughness: 0.92 })
        );
        stump.position.set(tree.x, 0.22, tree.z);
        this.group.add(stump);

        if (onDebris) onDebris(tree.x, tree.z, tree.leafColor, false);
      }
    }

    for (const fence of this.fences) {
      if (!fence.alive) continue;
      const dx = fence.x - x;
      const dz = fence.z - z;
      const sum = fence.radius + radius;
      if (dx * dx + dz * dz < sum * sum) {
        fence.alive = false;
        this.group.remove(fence.mesh);
        hitCount++;
        if (onDebris) onDebris(fence.x, fence.z, 0x9b6b3e, false);
      }
    }

    // Ram-smashable sandbag breastworks, timber barricades & Czech hedgehogs!
    for (const bar of this.barriers) {
      if (!bar.alive) continue;
      const dx = bar.x - x;
      const dz = bar.z - z;
      const sum = bar.radius + radius;
      if (dx * dx + dz * dz < sum * sum) {
        bar.alive = false;
        this.group.remove(bar.mesh);
        hitCount++;
        if (onDebris) onDebris(bar.x, bar.z, bar.debrisColor, bar.isMetal);
      }
    }

    return hitCount;
  }

  addCrater(x, z, radius = 2.6) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x1e1812,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.craterGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.045, z);
    mesh.scale.set(radius, radius * 0.92, 1);
    this.group.add(mesh);
    this.craters.push(mesh);

    if (this.craters.length > 65) {
      const old = this.craters.shift();
      this.group.remove(old);
      old.material.dispose();
    }
  }

  stampTankTracks(pos, yaw) {
    const dist = pos.distanceTo(this.lastTrackPos);
    if (dist < 1.15) return;
    this.lastTrackPos.copy(pos);

    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const mat = new THREE.MeshBasicMaterial({
      color: this.stage.trackColor,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    for (const side of [-1.42, 1.42]) {
      const stamp = new THREE.Mesh(this.trackGeo, mat);
      stamp.rotation.x = -Math.PI / 2;
      stamp.rotation.z = yaw;
      stamp.position.set(pos.x + rightX * side, 0.038, pos.z + rightZ * side);
      this.group.add(stamp);
      this.tracks.push(stamp);
    }

    while (this.tracks.length > 200) {
      const old = this.tracks.shift();
      this.group.remove(old);
      old.material.dispose();
    }
  }

  destroyOutpost(op) {
    if (!op.alive) return;
    op.alive = false;
    this.group.remove(op.mesh);
    this.addCrater(op.x, op.z, 3.8);
  }

  update(dt, time) {
    for (const tree of this.trees) {
      if (!tree.falling) continue;
      if (tree.fallAngle < Math.PI / 2 - 0.05) {
        tree.fallAngle += dt * 3.2;
        tree.pivot.setRotationFromAxisAngle(tree.fallAxis, Math.min(Math.PI / 2 - 0.04, tree.fallAngle));
      } else {
        tree.sinkTimer += dt;
        if (tree.sinkTimer > 1.8) {
          tree.pivot.position.y -= dt * 1.4;
          if (tree.pivot.position.y < -2.2) {
            tree.falling = false;
            this.group.remove(tree.pivot);
          }
        }
      }
    }

    for (const op of this.outposts) {
      if (!op.alive) continue;
      op.flag.rotation.y = Math.sin(time * 5 + op.id) * 0.25;
      const pulse = 1 + Math.sin(time * 4 + op.id) * 0.06;
      op.ring.scale.set(pulse, pulse, 1);

      if (op.hitFlash > 0) {
        op.hitFlash = Math.max(0, op.hitFlash - dt);
        op.baseMesh.material.emissive.setRGB(op.hitFlash * 2.2, op.hitFlash * 0.8, 0);
      } else {
        op.baseMesh.material.emissive.setRGB(0, 0, 0);
      }
    }

    for (const rock of this.rocks) {
      if (!rock.alive) continue;
      if (rock.hitFlash > 0) {
        rock.hitFlash = Math.max(0, rock.hitFlash - dt);
        const v = rock.hitFlash / 0.22;
        rock.mat.emissive.setRGB(v * 0.55, v * 0.48, v * 0.35);
      } else if (rock.mat.emissive.r > 0.001) {
        rock.mat.emissive.setRGB(0, 0, 0);
      }
    }

    if (this.snowSystem) {
      const posAttr = this.snowSystem.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * 3.8;
        let x = posAttr.getX(i) + Math.sin(time + i) * dt * 0.8;
        if (y < 0) y = 26;
        posAttr.setXYZ(i, x, y, posAttr.getZ(i));
      }
      posAttr.needsUpdate = true;
    }
  }
}
