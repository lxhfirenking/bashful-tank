import * as THREE from 'three';
import { createGroundTexture, makeStyledMaterial } from '../engine/scene.js';

export const STAGE_CONFIGS = [
  {
    id: 0,
    title: 'Stage 1 · Sunlit Pine Glade',
    shortName: 'Sunlit Pine Glade',
    mapHalfSize: 64,
    seed: 101,
    skyFog: 0x7cb072,
    fogDensity: 0.0072,
    hemiSky: 0xe6f8ff,
    hemiGround: 0x3b502a,
    hemiIntensity: 1.0,
    sunColor: 0xfff3d1,
    sunIntensity: 1.9,
    fillColor: 0x99c6e8,
    isTwilight: false,
    hasSnow: false,
    hasCreek: false,
    groundBase: '#4f7a3e',
    groundPatches: ['#426932', '#5f8b47', '#6c7c40', '#7e6643'],
    groundSpecks: ['#3a5e2c', '#74a353', '#b5b864'],
    trackColor: 0x3b2c1d,
    treeType: 'pine',
    foliageColors: [0x2d5e31, 0x366d39, 0x244f28, 0x437c42],
    trunkColor: 0x654328,
    rockColor: 0x70756b,
    outposts: [
      { x: -28, z: 12 },
      { x: 26, z: -2 },
      { x: -12, z: -28 },
    ],
    // Prepositioned defenders placed at stage start (including ALL static PaK 40 AT nests!)
    prepositionedEnemies: [
      { type: 'sdkfz222', x: -8, z: 22, yaw: 0.25 },
      { type: 'pak40', x: -22, z: 16, yaw: 0.7 },
      { type: 'pz2_luchs', x: -33, z: 7, yaw: 0.4 },
      { type: 'pz3_j', x: 20, z: 4, yaw: -0.6 },
      { type: 'pz4_f1', x: 32, z: -7, yaw: -0.4 },
      { type: 'pak40', x: -6, z: -23, yaw: 0.15 },
      { type: 'stug3_g', x: -19, z: -32, yaw: 0.35 },
      { type: 'opel_supply', x: -10, z: -35, yaw: 1.2 },
    ],
    // Border road entry points where mobile reinforcements & bosses drive onto the map!
    entryPoints: [
      { x: 0, z: -64, targetX: 0, targetZ: -44, yaw: 0 },
      { x: -64, z: -12, targetX: -40, targetZ: -12, yaw: Math.PI / 2 },
      { x: 64, z: -16, targetX: 40, targetZ: -16, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_tiger2',
      name: 'General Badger · Tiger II "Königstiger"',
      x: 0,
      z: -64,
      targetX: 0,
      targetZ: -40,
      hp: 460,
    },
    playerStart: { x: 0, z: 46, yaw: Math.PI },
    // Mobile-only edge reinforcements (NEVER static AT emplacements!)
    reinforcementPool: ['sdkfz222', 'pz2_luchs', 'pz3_j', 'pz4_f1', 'stug3_g'],
  },
  {
    id: 1,
    title: 'Stage 2 · Autumn Birch Woods',
    shortName: 'Autumn Birch Woods',
    mapHalfSize: 68,
    seed: 202,
    skyFog: 0xc28956,
    fogDensity: 0.0076,
    hemiSky: 0xffe4bc,
    hemiGround: 0x5c3e26,
    hemiIntensity: 0.95,
    sunColor: 0xffc680,
    sunIntensity: 1.95,
    fillColor: 0xa488b8,
    isTwilight: false,
    hasSnow: false,
    hasCreek: true,
    creekZ: 4,
    bridgesX: [-22, 22],
    groundBase: '#7c6538',
    groundPatches: ['#8e6a32', '#6c5a30', '#a96228', '#5e502d'],
    groundSpecks: ['#d97b29', '#e3b23c', '#9e471c', '#5b4b28'],
    trackColor: 0x3e2a17,
    treeType: 'birch',
    foliageColors: [0xd97d2b, 0xe8a832, 0xc7522a, 0xd49635],
    trunkColor: 0xe6e0d2,
    rockColor: 0x797268,
    outposts: [
      { x: -30, z: 26 },
      { x: 30, z: 22 },
      { x: -24, z: -20 },
      { x: 26, z: -24 },
    ],
    prepositionedEnemies: [
      { type: 'pz2_luchs', x: -10, z: 28, yaw: 0.2 },
      { type: 'pz3_n', x: -25, z: 31, yaw: 0.5 },
      { type: 'pak40', x: 24, z: 26, yaw: -0.6 },
      { type: 'wespe', x: 36, z: 18, yaw: -0.4 },
      { type: 'pak40', x: -20, z: -12, yaw: 0.1 },
      { type: 'stuh42', x: -30, z: -24, yaw: 0.4 },
      { type: 'opel_supply', x: -16, z: -26, yaw: 1.1 },
      { type: 'pz4_h', x: 20, z: -18, yaw: -0.4 },
      { type: 'jpz4_70', x: 32, z: -29, yaw: -0.3 },
      { type: 'panther_g', x: 0, z: -34, yaw: 0 },
    ],
    entryPoints: [
      { x: 0, z: -68, targetX: 0, targetZ: -44, yaw: 0 },
      { x: -68, z: -16, targetX: -42, targetZ: -16, yaw: Math.PI / 2 },
      { x: 68, z: -16, targetX: 42, targetZ: -16, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_sturmtiger',
      name: 'Brigadier Boar · Sturmtiger (38cm RW 61)',
      x: 0,
      z: -68,
      targetX: 0,
      targetZ: -42,
      hp: 640,
    },
    playerStart: { x: 0, z: 50, yaw: Math.PI },
    reinforcementPool: ['pz2_luchs', 'pz3_n', 'pz4_h', 'stug3_g', 'stuh42', 'jpz4_70'],
  },
  {
    id: 2,
    title: 'Stage 3 · Misty Winter Timberland',
    shortName: 'Misty Winter Timberland',
    mapHalfSize: 70,
    seed: 303,
    skyFog: 0x5a738c,
    fogDensity: 0.0086,
    hemiSky: 0xbfd8f2,
    hemiGround: 0x3b4a59,
    hemiIntensity: 0.9,
    sunColor: 0xdbeeff,
    sunIntensity: 1.45,
    fillColor: 0x7ea2cc,
    isTwilight: true,
    hasSnow: true,
    hasCreek: false,
    groundBase: '#d6e3ec',
    groundPatches: ['#c4d5e3', '#e7f0f7', '#b2c6d6', '#9fb3c4'],
    groundSpecks: ['#ffffff', '#94acc0', '#708496'],
    trackColor: 0x7c8e9e,
    treeType: 'snow_pine',
    foliageColors: [0x294842, 0x31574f, 0x203b36],
    trunkColor: 0x543c2a,
    rockColor: 0x677582,
    outposts: [
      { x: -32, z: 18 },
      { x: 32, z: 14 },
      { x: -26, z: -20 },
      { x: 28, z: -24 },
    ],
    prepositionedEnemies: [
      { type: 'pz4_h', x: -12, z: 26, yaw: 0.2 },
      { type: 'pak40', x: -25, z: 22, yaw: 0.6 },
      { type: 'stuh42', x: -36, z: 12, yaw: 0.4 },
      { type: 'jpz4_70', x: 25, z: 18, yaw: -0.5 },
      { type: 'wespe', x: 38, z: 10, yaw: -0.3 },
      { type: 'panther_g', x: -22, z: -14, yaw: 0.25 },
      { type: 'opel_supply', x: -32, z: -26, yaw: 0.9 },
      { type: 'pak40', x: 22, z: -18, yaw: -0.4 },
      { type: 'panther_g', x: 33, z: -29, yaw: -0.25 },
      // Stage 3 Elite Super-Heavy Guardian: Jagdtiger!
      { type: 'jagdtiger', x: 0, z: -36, yaw: 0 },
    ],
    entryPoints: [
      { x: 0, z: -70, targetX: 0, targetZ: -46, yaw: 0 },
      { x: -70, z: -14, targetX: -44, targetZ: -14, yaw: Math.PI / 2 },
      { x: 70, z: -14, targetX: 44, targetZ: -14, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_maus',
      name: 'Marshal Bear · Panzer VIII "Maus"',
      x: 0,
      z: -70,
      targetX: 0,
      targetZ: -44,
      hp: 880,
    },
    playerStart: { x: 0, z: 52, yaw: Math.PI },
    reinforcementPool: ['pz4_h', 'stuh42', 'jpz4_70', 'panther_g'],
  },
  {
    id: 3,
    title: 'Stage 4 · Siegfried Highland Line',
    shortName: 'Siegfried Highland Line',
    mapHalfSize: 72,
    seed: 404,
    skyFog: 0x7c6858,
    fogDensity: 0.0078,
    hemiSky: 0xf7dfc4,
    hemiGround: 0x453d34,
    hemiIntensity: 0.96,
    sunColor: 0xffd09e,
    sunIntensity: 1.75,
    fillColor: 0x9aaec2,
    isTwilight: false,
    hasSnow: false,
    hasCreek: false,
    hasDragonsTeeth: true,
    groundBase: '#5d5946',
    groundPatches: ['#4d4a3a', '#6d6650', '#79684e', '#48523d'],
    groundSpecks: ['#8c8472', '#4a5c3c', '#9c8662'],
    trackColor: 0x342c24,
    treeType: 'pine',
    foliageColors: [0x2a4d2c, 0x355c33, 0x3d4d2c],
    trunkColor: 0x563d28,
    rockColor: 0x7d7a72,
    outposts: [
      { x: -34, z: 20 },
      { x: 34, z: 16 },
      { x: -28, z: -22 },
      { x: 28, z: -24 },
    ],
    prepositionedEnemies: [
      { type: 'wirbelwind', x: -10, z: 28, yaw: 0.25 },
      { type: 'pak40', x: -26, z: 25, yaw: 0.65 },
      { type: 'tiger1_e', x: -36, z: 12, yaw: 0.35 },
      { type: 'ferdinand', x: 26, z: 20, yaw: -0.5 },
      { type: 'hummel', x: 40, z: 10, yaw: -0.35 },
      { type: 'e50', x: -22, z: -15, yaw: 0.2 },
      { type: 'opel_supply', x: -35, z: -28, yaw: 1.0 },
      { type: 'pak40', x: 22, z: -18, yaw: -0.45 },
      { type: 'tiger1_e', x: 34, z: -30, yaw: -0.3 },
      { type: 'ferdinand', x: 0, z: -36, yaw: 0 },
    ],
    entryPoints: [
      { x: 0, z: -72, targetX: 0, targetZ: -46, yaw: 0 },
      { x: -72, z: -12, targetX: -46, targetZ: -12, yaw: Math.PI / 2 },
      { x: 72, z: -12, targetX: 46, targetZ: -12, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_e100',
      name: 'Oberst Badger · E 100 (15cm KwK 44)',
      x: 0,
      z: -72,
      targetX: 0,
      targetZ: -44,
      hp: 1050,
    },
    playerStart: { x: 0, z: 54, yaw: Math.PI },
    reinforcementPool: ['wirbelwind', 'panther_g', 'tiger1_e', 'e50'],
  },
  {
    id: 4,
    title: 'Stage 5 · Kummersdorf Iron Proving Grounds',
    shortName: 'Kummersdorf Proving Grounds',
    mapHalfSize: 76,
    seed: 505,
    skyFog: 0x434d59,
    fogDensity: 0.0082,
    hemiSky: 0xaec4db,
    hemiGround: 0x2d333b,
    hemiIntensity: 0.92,
    sunColor: 0xffe0b8,
    sunIntensity: 1.5,
    fillColor: 0x7c97b8,
    isTwilight: true,
    hasSnow: false,
    hasCreek: false,
    hasDragonsTeeth: true,
    hasProvingApron: true,
    groundBase: '#5c6163',
    groundPatches: ['#4f5457', '#6c7173', '#495244', '#7a7870'],
    groundSpecks: ['#8c9194', '#3f4447', '#a69e8e'],
    trackColor: 0x2a2d2e,
    treeType: 'pine',
    foliageColors: [0x243e2d, 0x2d4a36, 0x1e3326],
    trunkColor: 0x4b3828,
    rockColor: 0x74797d,
    outposts: [
      { x: -36, z: 22 },
      { x: 36, z: 18 },
      { x: -30, z: -22 },
      { x: 30, z: -24 },
    ],
    prepositionedEnemies: [
      { type: 'wirbelwind', x: -12, z: 30, yaw: 0.2 },
      { type: 'e50', x: -28, z: 26, yaw: 0.5 },
      { type: 'tiger1_e', x: -40, z: 14, yaw: 0.35 },
      { type: 'pak40', x: 28, z: 22, yaw: -0.55 },
      { type: 'hummel', x: 42, z: 12, yaw: -0.3 },
      { type: 'e75', x: -24, z: -15, yaw: 0.25 },
      { type: 'opel_supply', x: -36, z: -28, yaw: 0.9 },
      { type: 'ferdinand', x: 24, z: -18, yaw: -0.4 },
      { type: 'e75', x: 36, z: -30, yaw: -0.25 },
      // Stage 5 Blueprint Super-Heavy Elite Guardian: Jagdpanzer E 100!
      { type: 'jpe100', x: 0, z: -36, yaw: 0 },
    ],
    entryPoints: [
      { x: 0, z: -76, targetX: 0, targetZ: -46, yaw: 0 },
      { x: -76, z: -14, targetX: -48, targetZ: -14, yaw: Math.PI / 2 },
      { x: 76, z: -14, targetX: 48, targetZ: -14, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_ratte',
      name: 'Feldmarschall Bear · Landkreuzer P. 1000 "Ratte"',
      x: 0,
      z: -76,
      targetX: 0,
      targetZ: -44,
      hp: 1650,
    },
    playerStart: { x: 0, z: 58, yaw: Math.PI },
    reinforcementPool: ['wirbelwind', 'tiger1_e', 'e50', 'e75'],
  },
];

export class ForestWorld {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.stage = null;
    this.trees = [];
    this.fences = [];
    this.rocks = [];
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
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(full + 60, full + 60), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Winding dirt/snow patrol road from south start up toward north boss clearing
    this._buildRoadPath(cfg);

    // Optional creek & wooden bridges (Stage 2)
    if (cfg.hasCreek) {
      this._buildCreekAndBridges(cfg);
    }

    // Optional Kummersdorf armored concrete proving apron (Stage 5)
    if (cfg.hasProvingApron) {
      this._buildProvingGroundApron(cfg);
    }

    // Map border dense wall of impassable timber/boulders
    this._buildPerimeter(cfg, rand);

    // Optional destructible concrete Dragon's Teeth anti-tank lines (Stages 4 & 5)
    if (cfg.hasDragonsTeeth) {
      this._buildDragonsTeethLines(cfg);
    }

    // Build Outposts first so trees don't spawn inside them
    for (let i = 0; i < cfg.outposts.length; i++) {
      const op = cfg.outposts[i];
      this.outposts.push(this._createOutpost(op, i, cfg));
    }

    // Reserve clearings: start, outposts, boss clearing, prepositioned enemies, entry roads & bridges
    const clearings = [
      { x: cfg.playerStart.x, z: cfg.playerStart.z, r: 11 },
      { x: cfg.boss.targetX, z: cfg.boss.targetZ, r: 14 },
      ...cfg.outposts.map((o) => ({ x: o.x, z: o.z, r: 10.5 })),
      ...cfg.prepositionedEnemies.map((e) => ({ x: e.x, z: e.z, r: 5.5 })),
      ...cfg.entryPoints.map((ep) => ({ x: ep.x, z: ep.z, r: 9.5 })),
    ];
    if (cfg.hasCreek) {
      for (const bx of cfg.bridgesX) {
        clearings.push({ x: bx, z: cfg.creekZ, r: 9 });
      }
    }

    const isNearClearing = (x, z, extra = 0) => {
      if (cfg.hasCreek && Math.abs(z - cfg.creekZ) < 6.2 + extra) return true;
      for (const c of clearings) {
        const dx = x - c.x;
        const dz = z - c.z;
        if (dx * dx + dz * dz < (c.r + extra) * (c.r + extra)) return true;
      }
      return false;
    };

    // Place solid mossy boulders (tactical cover)
    const rockCount = 26;
    for (let i = 0; i < rockCount; i++) {
      const x = (rand() * 2 - 1) * (half - 7);
      const z = (rand() * 2 - 1) * (half - 7);
      if (isNearClearing(x, z, 2.5)) continue;
      if (Math.abs(x) < 4.5 && z > -20) continue; // Keep central trail drivable
      this._spawnRock(x, z, 1.3 + rand() * 1.4, cfg, rand);
    }

    // Place destructible trees across the forest (fewer trees on Kummersdorf proving tarmac!)
    const treeCount = cfg.hasProvingApron ? 115 : 195;
    for (let i = 0; i < treeCount; i++) {
      const x = (rand() * 2 - 1) * (half - 4);
      const z = (rand() * 2 - 1) * (half - 4);
      if (cfg.hasProvingApron && Math.abs(x) < 28 && z > -50 && z < 46) continue;
      if (isNearClearing(x, z, 0.8)) continue;
      if (this._collidesRock(x, z, 2.2)) continue;
      this._spawnTree(x, z, cfg, rand);
    }

    // Place destructible wooden fence lines near roads & clearings
    for (let i = 0; i < 16; i++) {
      const fx = (rand() * 2 - 1) * (half - 12);
      const fz = (rand() * 2 - 1) * (half - 12);
      if (isNearClearing(fx, fz, 2)) continue;
      if (this._collidesRock(fx, fz, 2.5)) continue;
      this._spawnFence(fx, fz, rand() * Math.PI, cfg);
    }

    // Stage 3 drifting snow particles
    if (cfg.hasSnow) {
      this._buildSnowParticles(half);
    }

    return cfg;
  }

  _buildRoadPath(cfg) {
    const roadColor = cfg.hasSnow ? 0xaabccc : cfg.id === 1 ? 0x8f7147 : 0x8a704c;
    const roadMat = new THREE.MeshStandardMaterial({
      color: roadColor,
      roughness: 0.96,
    });
    // Central north-south road extends smoothly out through the North border entry gap!
    const segs = 54;
    const roadHalfWidth = 3.9;
    const positions = [];
    const indices = [];

    for (let i = 0; i < segs; i++) {
      const t = i / (segs - 1);
      const z = cfg.playerStart.z + 4 - t * (cfg.playerStart.z + cfg.mapHalfSize + 14);
      const x = Math.sin(t * Math.PI * 2.0) * 5.2 * Math.sin(Math.min(1, (1 - t) * 3.5) * (Math.PI / 2));
      const w = roadHalfWidth + Math.sin(t * Math.PI * 6) * 0.45;
      positions.push(x - w, 0.02, z);
      positions.push(x + w, 0.02, z);

      if (i < segs - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const ribbon = new THREE.Mesh(geo, roadMat);
    ribbon.receiveShadow = true;
    this.group.add(ribbon);
  }

  _buildProvingGroundApron(cfg) {
    // Wide armored concrete proving-ground courtyard & hazard perimeter strips (Stage 5)
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x73787a, roughness: 0.9 });
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(54, 92), concreteMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, 0.015, -2);
    apron.receiveShadow = true;
    this.group.add(apron);

    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc2a24a, roughness: 0.85 });
    for (const sx of [-26.2, 26.2]) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 90), stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(sx, 0.025, -2);
      this.group.add(stripe);
    }
  }

  _buildDragonsTeethLines(cfg) {
    // Iconic WWII Siegfried Line concrete anti-tank pyramid barriers ("Höckerlinie")
    // Destructible just like rocks (2 standard 152mm hits or 1 Super-HE shatters them!)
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
        if (Math.hypot(x - ep.x, z - ep.z) < 7.5) return true;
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
      // Autumn birch: fluffy rounded clusters
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 0), leafMat);
      c1.position.set(0, 2.7 * scale, 0);
      c1.castShadow = true;
      g.add(c1);

      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 * scale, 0), leafMat);
      c2.position.set(0.65 * scale, 3.35 * scale, 0.35 * scale);
      c2.castShadow = true;
      g.add(c2);
    } else {
      // Layered stylized cartoon pine cones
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

    // Subtle dark fracture scar shown once damaged (1st 152mm blast cracks it!)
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
      hp: 165, // Takes 2 standard 152mm hits (or 1 Super-HE shell) to shatter!
      maxHp: 165,
      alive: true,
      hitFlash: 0,
    });
  }

  /**
   * Damages a solid boulder; cracks visibly on hit 1 and shatters into gravel rubble at 0 HP!
   */
  damageRock(rock, amount, onStoneDebris) {
    if (!rock.alive) return false;
    rock.hp -= amount;
    rock.hitFlash = 0.22;

    if (rock.hp <= 0) {
      rock.alive = false;
      this.group.remove(rock.mesh);
      // Leave flat shattered stone rubble on the forest floor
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

    // Cracked state after 1st heavy hit!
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

    const wood = makeStyledMaterial(0x7c5733, { roughness: 0.88 });
    const tentMat = makeStyledMaterial(stageCfg.hasSnow ? 0x627a8a : 0x6f5a38, { roughness: 0.85 });
    const flagMat = makeStyledMaterial(0xd94336, { roughness: 0.65 });
    const bagMat = makeStyledMaterial(0xa89268, { roughness: 0.94 });

    // Wooden critter command bunker / watchtower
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

    // Rival critter flag waving on top
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), wood);
    pole.position.set(0, 4.4, 0);
    g.add(pole);

    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.08), flagMat);
    flag.position.set(0.7, 5.1, 0);
    g.add(flag);

    // Sandbag bunker ring around outpost
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.9, 5, 8), bagMat);
      bag.rotation.z = Math.PI / 2;
      bag.rotation.y = -a;
      bag.position.set(Math.cos(a) * 2.8, 0.35, Math.sin(a) * 2.8);
      bag.castShadow = true;
      g.add(bag);
    }

    // Glowing objective ring on ground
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
      enemyRoster: opCfg.enemies,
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

  /**
   * Resolves solid world collisions (map borders, boulders, creek water outside bridges, intact outposts).
   */
  resolveTankCollisions(pos, radius) {
    const limit = this.stage.mapHalfSize - radius - 1.5;
    pos.x = Math.max(-limit, Math.min(limit, pos.x));
    pos.z = Math.max(-limit, Math.min(limit, pos.z));

    // Creek collision in Stage 2 (passable on wooden bridges!)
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

    // Solid intact boulders (destroyed boulders become drive-through rubble!)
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

    // Intact outposts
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
   * Topples destructible trees & smashes wooden fences touched by tank or blast!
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

        // Push direction away from impact
        const len = Math.hypot(dx, dz) || 1;
        const dirX = dx / len;
        const dirZ = dz / len;
        // Rotation axis perpendicular to fall direction
        tree.fallAxis.set(dirZ, 0, -dirX).normalize();

        // Leave a cute little wooden stump
        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28 * tree.scale, 0.36 * tree.scale, 0.45, 7),
          makeStyledMaterial(this.stage.trunkColor, { roughness: 0.92 })
        );
        stump.position.set(tree.x, 0.22, tree.z);
        this.group.add(stump);

        if (onDebris) onDebris(tree.x, tree.z, tree.leafColor);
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
        if (onDebris) onDebris(fence.x, fence.z, 0x9b6b3e);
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
    // Animate falling trees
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

    // Animate intact outpost flags & beacon rings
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

    // Rock hit-flash decay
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

    // Drifting snow in Stage 3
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
