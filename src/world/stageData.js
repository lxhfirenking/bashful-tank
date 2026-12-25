/**
 * Hand-crafted tactical WWII battlefield layouts for all 5 stages of Bashful KV-2:
 *  - Stage 1: Sunlit Pine Glade — Fortified Outpost Rings (136×136)
 *  - Stage 2: Autumn Birch Woods — Contested Twin Bridgeheads (144×144)
 *  - Stage 3: Misty Winter Timberland — Frozen Ambush Valley (148×148)
 *  - Stage 4: Siegfried Highland Line — Twin Bastion Pockets & Central Supply Kill-Zone (156×156)
 *  - Stage 5: Kummersdorf Star Fort — 5-Bastion Pentagon Star Fort + 600mm Karl-Gerät (176×176)
 */

/** Helper: generates a semicircular arc of ram-smashable sandbag breastworks around an outpost */
function sandbagArc(cx, cz, radius, startDeg, endDeg, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const a = ((startDeg + (endDeg - startDeg) * t) * Math.PI) / 180;
    out.push({
      kind: 'sandbag',
      x: +(cx + Math.sin(a) * radius).toFixed(2),
      z: +(cz + Math.cos(a) * radius).toFixed(2),
      rotY: a,
    });
  }
  return out;
}

/** Helper: generates a double-row staggered belt of concrete Dragon's Teeth between two points */
function teethBelt(x1, z1, x2, z2, countPerRow, rowOffset = 2.6) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  const out = [];
  for (let row = 0; row < 2; row++) {
    const off = row === 0 ? -rowOffset * 0.5 : rowOffset * 0.5;
    for (let i = 0; i < countPerRow; i++) {
      const t = countPerRow === 1 ? 0.5 : (i + (row === 1 ? 0.45 : 0)) / (countPerRow - 1 + (row === 1 ? 0.45 : 0));
      if (t > 1.01) continue;
      out.push({
        x: +(x1 + dx * t + nx * off).toFixed(2),
        z: +(z1 + dz * t + nz * off).toFixed(2),
      });
    }
  }
  return out;
}

/** Helper: shields BOTH sides of a static PaK 40 with flanking concrete Dragon's Teeth */
function flankTeeth(cx, cz, yaw) {
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const out = [];
  for (const side of [-1, 1]) {
    for (const [lat, fwd] of [[2.85, 0.55], [4.15, -0.75]]) {
      out.push({
        x: +(cx + rightX * side * lat + fwdX * fwd).toFixed(2),
        z: +(cz + rightZ * side * lat + fwdZ * fwd).toFixed(2),
      });
    }
  }
  return out;
}

/** Helper: generates a row of Czech hedgehogs / timber barricades between two points */
function barrierRow(kind, x1, z1, x2, z2, count) {
  const out = [];
  const rotY = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    out.push({
      kind,
      x: +(x1 + (x2 - x1) * t).toFixed(2),
      z: +(z1 + (z2 - z1) * t).toFixed(2),
      rotY,
    });
  }
  return out;
}

/** Helper: generates a double-belt offset concrete Dragon's Teeth curtain wall with an optional central sally-port gap */
function buildStarFortPentagonWalls(verts) {
  const teeth = [];
  const barriers = [];
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    // Outward normal (for clockwise vertices around origin)
    let nx = -uz;
    let nz = ux;
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    if (nx * midX + nz * midZ < 0) {
      nx = -nx;
      nz = -nz;
    }

    // Two offset lines along each curtain wall, trimmed 10 units from each bastion center
    // and leaving a narrow 8-unit central sally-port sealed with ram-smashable Czech hedgehogs!
    const trim = 10.5;
    const usable = len - trim * 2;
    const countPerBelt = Math.max(6, Math.floor(usable / 3.6));

    for (let belt = 0; belt < 2; belt++) {
      const normalOff = belt === 0 ? -1.4 : 1.4;
      for (let k = 0; k < countPerBelt; k++) {
        const frac = (k + (belt === 1 ? 0.5 : 0)) / countPerBelt;
        if (frac > 0.99) continue;
        const along = trim + frac * usable;
        const distFromMid = Math.abs(along - len * 0.5);
        if (distFromMid < 4.2) continue; // Narrow sally-port gap
        teeth.push({
          x: +(a.x + ux * along + nx * normalOff).toFixed(2),
          z: +(a.z + uz * along + nz * normalOff).toFixed(2),
        });
      }
    }

    // Seal each sally-port gap with 3 ram-smashable Czech hedgehogs!
    const rotY = Math.atan2(dx, dz) + Math.PI / 2;
    for (const sOff of [-2.4, 0, 2.4]) {
      barriers.push({
        kind: 'hedgehog',
        x: +(midX + ux * sOff).toFixed(2),
        z: +(midZ + uz * sOff).toFixed(2),
        rotY,
      });
    }
  }
  return { teeth, barriers };
}

// Geometric Pentagon Star Fort vertices (R = 46, apex due North at (0, -46))
const STAR_FORT_VERTS = [
  { x: 0, z: -46, groupId: 'sf_north', name: 'North Citadel' },
  { x: 44, z: -14, groupId: 'sf_east', name: 'East Bastion' },
  { x: 27, z: 37, groupId: 'sf_se', name: 'SE Bastion' },
  { x: -27, z: 37, groupId: 'sf_sw', name: 'SW Bastion' },
  { x: -44, z: -14, groupId: 'sf_west', name: 'West Bastion' },
];
const STAR_FORT_CURTAINS = buildStarFortPentagonWalls(STAR_FORT_VERTS);

/** Helper: generates a closed circular convoy ring road & patrol loop around (0, 0) */
function buildCircleLoop(radius, steps = 12) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([+(Math.sin(a) * radius).toFixed(2), +(Math.cos(a) * radius).toFixed(2)]);
  }
  return pts;
}

const STAGE3_CONVOY_RING = buildCircleLoop(23, 12);
const STAGE3_CONVOY_SPECS = [
  { type: 'pz4_h', idx: 0 },
  { type: 'panther_g', idx: 2 },
  { type: 'opel_supply', idx: 4 },
  { type: 'jagdtiger', idx: 6 },
  { type: 'stuh42', idx: 8 },
  { type: 'panther_g', idx: 10 },
];
const STAGE3_CONVOY_UNITS = STAGE3_CONVOY_SPECS.map(({ type, idx }) => {
  const cur = STAGE3_CONVOY_RING[idx];
  const next = STAGE3_CONVOY_RING[(idx + 1) % STAGE3_CONVOY_RING.length];
  return {
    type,
    x: cur[0],
    z: cur[1],
    yaw: +Math.atan2(next[0] - cur[0], next[1] - cur[1]).toFixed(2),
    groupId: 's3_convoy',
    alertRadius: 20, // Tight detection so player can clear outer corner outposts before engaging the column!
    patrolRoute: STAGE3_CONVOY_RING,
    patrolStartIndex: (idx + 1) % STAGE3_CONVOY_RING.length,
    patrolSpeed: 2.35, // Synchronized armored column cruise speed!
  };
});

export const STAGE_CONFIGS = [
  // =========================================================================
  // STAGE 1 · SUNLIT PINE GLADE — "Fortified Outpost Rings" (136 × 136)
  // =========================================================================
  {
    id: 0,
    title: 'Stage 1 · Sunlit Pine Glade',
    shortName: 'Sunlit Pine Glade',
    mapHalfSize: 68,
    seed: 101,
    skyFog: 0x7cb072,
    fogDensity: 0.0068,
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
    roadWidth: 3.6,
    roads: [
      // Main southern approach -> checkpoint -> north redoubt -> north boss highway
      [[0, 62], [0, 26], [0, 2], [-4, -32], [0, -68]],
      // West Watch outpost spur -> west border road
      [[0, 26], [-18, 18], [-32, 8], [-68, -12]],
      // East Supply Depot spur -> east border road
      [[0, 26], [18, 12], [32, -4], [68, -16]],
      // Northern tactical cross-link
      [[-32, 8], [-4, -32], [32, -4]],
    ],
    outposts: [
      { x: -32, z: 8, groupId: 's1_west', groupLabel: 'WEST WATCH OUTPOST' },
      { x: 32, z: -4, groupId: 's1_east', groupLabel: 'EAST SUPPLY DEPOT' },
      { x: -4, z: -32, groupId: 's1_north', groupLabel: 'NORTH REDOUBT' },
    ],
    barriers: [
      // Opening roadblock checkpoint (z = +26): ram-smashable hedgehogs & timber barricades!
      ...barrierRow('hedgehog', -4.2, 26.5, 4.2, 26.5, 4),
      { kind: 'timber', x: -7.5, z: 25.5, rotY: 0.25 },
      { kind: 'timber', x: 7.5, z: 25.5, rotY: -0.25 },
      // West Watch outpost sandbag defense ring
      ...sandbagArc(-32, 8, 8.2, -30, 125, 6),
      ...barrierRow('hedgehog', -23, 18, -19, 14, 2),
      // East Supply Depot sandbag defense ring
      ...sandbagArc(32, -4, 8.2, -135, 25, 6),
      { kind: 'timber', x: 24, z: 7, rotY: -0.55 },
      // North Redoubt frontal defense arc
      ...sandbagArc(-4, -32, 8.6, -55, 55, 5),
      ...barrierRow('timber', -10, -21, 3, -21, 3),
    ],
    tacticalRocks: [
      { x: -14, z: 34, r: 2.1 },
      { x: 14, z: 32, r: 1.9 },
      { x: -12, z: -6, r: 2.3 },
      { x: 12, z: -12, r: 2.1 },
    ],
    prepositionedEnemies: [
      // Opening Checkpoint defenders
      { type: 'mg42_nest', x: -7.5, z: 22.2, yaw: 0.2, groupId: 's1_check', alertRadius: 28 },
      {
        type: 'sdkfz222',
        x: 9,
        z: 24,
        yaw: -1.4,
        groupId: 's1_check',
        alertRadius: 28,
        patrolRoute: [[14, 23], [-14, 23]],
      },

      // West Watch Outpost defense ring (2x PaK 40 + MG 42 + 2 tank patrols)
      { type: 'pak40', x: -24, z: 14, yaw: 0.65, groupId: 's1_west', alertRadius: 30 },
      { type: 'pak40', x: -24, z: 2, yaw: 1.25, groupId: 's1_west', alertRadius: 30 },
      { type: 'mg42_nest', x: -41, z: 12, yaw: -0.35, groupId: 's1_west', alertRadius: 26 },
      {
        type: 'pz2_luchs',
        x: -25,
        z: 16,
        yaw: -0.8,
        groupId: 's1_west',
        alertRadius: 24,
        patrolRoute: [[-24, 16], [-44, 16], [-45, -4], [-24, -4]],
      },
      {
        type: 'pz3_j',
        x: -38,
        z: -5,
        yaw: 0.6,
        groupId: 's1_west',
        alertRadius: 24,
        patrolRoute: [[-43, -6], [-23, -6], [-23, 14]],
      },

      // East Supply Depot defense ring (PaK 40 + MG 42 + Opel Blitz + Pz IV F1 patrol)
      { type: 'pak40', x: 24, z: 3, yaw: -0.75, groupId: 's1_east', alertRadius: 30 },
      { type: 'mg42_nest', x: 39, z: 4, yaw: -0.25, groupId: 's1_east', alertRadius: 26 },
      { type: 'opel_supply', x: 36, z: -12, yaw: 0.9, groupId: 's1_east', alertRadius: 24 },
      {
        type: 'pz4_f1',
        x: 22,
        z: -14,
        yaw: 0.4,
        groupId: 's1_east',
        alertRadius: 28,
        patrolRoute: [[20, 9], [45, 9], [45, -16], [20, -16]],
      },

      // North Redoubt (2x PaK 40 crossfire + hull-down StuG III G + Pz III J patrol)
      { type: 'pak40', x: -12, z: -24, yaw: 0.25, groupId: 's1_north', alertRadius: 31 },
      { type: 'pak40', x: 6, z: -24, yaw: -0.25, groupId: 's1_north', alertRadius: 31 },
      { type: 'stug3_g', x: -14, z: -36, yaw: 0.3, groupId: 's1_north', alertRadius: 30 },
      {
        type: 'pz3_j',
        x: 12,
        z: -38,
        yaw: -1.4,
        groupId: 's1_north',
        alertRadius: 28,
        patrolRoute: [[15, -42], [-22, -42], [-20, -24], [14, -24]],
      },
    ],
    entryPoints: [
      { x: 0, z: -68, targetX: 0, targetZ: -46, yaw: 0 },
      { x: -68, z: -12, targetX: -44, targetZ: -12, yaw: Math.PI / 2 },
      { x: 68, z: -16, targetX: 44, targetZ: -16, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_tiger2',
      name: 'General Badger · Tiger II "Königstiger"',
      x: 0,
      z: -68,
      targetX: 0,
      targetZ: -42,
      hp: 460,
      escorts: ['sdkfz222', 'pz3_j'],
      halfHpWave: ['pz2_luchs', 'pz3_j'],
    },
    playerStart: { x: 0, z: 52, yaw: Math.PI },
    reinforcementPool: ['sdkfz222', 'pz2_luchs', 'pz3_j', 'pz4_f1', 'stug3_g'],
  },

  // =========================================================================
  // STAGE 2 · AUTUMN BIRCH WOODS — "Contested Twin Bridgeheads" (144 × 144)
  // =========================================================================
  {
    id: 1,
    title: 'Stage 2 · Autumn Birch Woods',
    shortName: 'Autumn Birch Woods',
    mapHalfSize: 72,
    seed: 202,
    skyFog: 0xc28956,
    fogDensity: 0.0072,
    hemiSky: 0xffe4bc,
    hemiGround: 0x5c3e26,
    hemiIntensity: 0.95,
    sunColor: 0xffc680,
    sunIntensity: 1.95,
    fillColor: 0xa488b8,
    isTwilight: false,
    hasSnow: false,
    hasCreek: true,
    creekZ: 6,
    bridgesX: [-24, 24],
    groundBase: '#7c6538',
    groundPatches: ['#8e6a32', '#6c5a30', '#a96228', '#5e502d'],
    groundSpecks: ['#d97b29', '#e3b23c', '#9e471c', '#5b4b28'],
    trackColor: 0x3e2a17,
    treeType: 'birch',
    foliageColors: [0xd97d2b, 0xe8a832, 0xc7522a, 0xd49635],
    trunkColor: 0xe6e0d2,
    rockColor: 0x797268,
    roadWidth: 3.7,
    roads: [
      // South Y-fork to West & East Bridges -> North Bank Reserve -> North Boss Highway
      [[0, 64], [0, 38], [-24, 22], [-24, 6], [-24, -28], [0, -44], [0, -72]],
      [[0, 38], [24, 22], [24, 6], [24, -28], [0, -44]],
      // South screening lateral road
      [[-36, 32], [0, 38], [36, 28]],
      // North bank lateral defense road (lets player cross West Bridge & flank East FlaK 88!)
      [[-72, -16], [-38, -18], [-24, -28], [24, -28], [38, -18], [72, -16]],
    ],
    outposts: [
      { x: -36, z: 32, groupId: 's2_sw', groupLabel: 'SW SCREENING POST' },
      { x: 36, z: 28, groupId: 's2_se', groupLabel: 'SE BIRCH OUTPOST' },
      { x: -26, z: -30, groupId: 's2_nw', groupLabel: 'NW SUPPLY DEPOT' },
      { x: 28, z: -32, groupId: 's2_ne', groupLabel: 'NE BRIDGEHEAD HQ' },
    ],
    barriers: [
      // Southern screening outposts
      ...sandbagArc(-36, 32, 8.0, 20, 145, 5),
      ...sandbagArc(36, 28, 8.0, -145, -20, 5),
      // West Bridgehead abutment fortifications (softer assault crossing)
      { kind: 'timber', x: -29, z: -1.5, rotY: 0.2 },
      { kind: 'timber', x: -19, z: -1.5, rotY: -0.2 },
      ...barrierRow('hedgehog', -26.5, -2.5, -21.5, -2.5, 2),
      // East Bridgehead heavy 88mm FlaK abutment fortifications
      ...sandbagArc(24, -8, 6.2, -55, 55, 5),
      ...barrierRow('hedgehog', 20.5, -1.8, 27.5, -1.8, 3),
      // Northern HQ rings
      ...sandbagArc(-26, -30, 8.2, -45, 65, 5),
      ...sandbagArc(28, -32, 8.2, -65, 45, 5),
    ],
    tacticalRocks: [
      { x: -11, z: 18, r: 2.0 },
      { x: 11, z: 18, r: 2.0 },
      { x: 0, z: -14, r: 2.4 },
      { x: -38, z: -12, r: 2.1 },
      { x: 38, z: -12, r: 2.1 },
    ],
    prepositionedEnemies: [
      // Southern Screening Line
      { type: 'mg42_nest', x: -28, z: 36, yaw: 0.45, groupId: 's2_sw', alertRadius: 27 },
      {
        type: 'pz2_luchs',
        x: -14,
        z: 35,
        yaw: -0.8,
        groupId: 's2_sw',
        alertRadius: 28,
        patrolRoute: [[-10, 35], [-34, 42], [-44, 24], [-22, 22]],
      },
      {
        type: 'pz3_n',
        x: -24,
        z: 22,
        yaw: 0.5,
        groupId: 's2_sw',
        alertRadius: 28,
        patrolRoute: [[-26, 20], [4, 34], [-18, 42]],
      },
      { type: 'mg42_nest', x: 28, z: 34, yaw: -0.45, groupId: 's2_se', alertRadius: 27 },
      { type: 'pak40', x: 26, z: 22, yaw: -0.5, groupId: 's2_se', alertRadius: 30 },
      { type: 'wespe', x: 44, z: 22, yaw: -0.35, groupId: 's2_se', alertRadius: 38 },

      // West Bridgehead (softer assault route!)
      { type: 'pak40', x: -30, z: -8, yaw: 0.3, groupId: 's2_wbridge', alertRadius: 31 },
      { type: 'mg42_nest', x: -17, z: -6, yaw: -0.25, groupId: 's2_wbridge', alertRadius: 28 },
      {
        type: 'stuh42',
        x: -28,
        z: -15,
        yaw: 0.2,
        groupId: 's2_wbridge',
        alertRadius: 30,
        patrolRoute: [[-36, -13], [-12, -13], [-18, -22], [-36, -20]],
      },

      // East Bridgehead (DEBUT 8.8cm FlaK 36 staring down the bridge deck!)
      { type: 'flak88', x: 24, z: -8.5, yaw: 0, groupId: 's2_ebridge', alertRadius: 36 },
      { type: 'mg42_nest', x: 16, z: -6, yaw: 0.25, groupId: 's2_ebridge', alertRadius: 28 },
      {
        type: 'pz4_h',
        x: 28,
        z: -16,
        yaw: -0.3,
        groupId: 's2_ebridge',
        alertRadius: 30,
        patrolRoute: [[12, -14], [36, -14], [34, -22], [16, -20]],
      },

      // Northern Bank Reserve
      { type: 'opel_supply', x: -34, z: -36, yaw: 1.0, groupId: 's2_nw', alertRadius: 24 },
      {
        type: 'panther_g',
        x: 0,
        z: -32,
        yaw: 1.5,
        groupId: 's2_nw',
        alertRadius: 31,
        patrolRoute: [[-38, -28], [0, -34], [38, -28], [0, -24]],
      },
      { type: 'jpz4_70', x: 21, z: -24, yaw: -0.25, groupId: 's2_ne', alertRadius: 32 },
      { type: 'pak40', x: 36, z: -24, yaw: -0.35, groupId: 's2_ne', alertRadius: 30 },
    ],
    entryPoints: [
      { x: 0, z: -72, targetX: 0, targetZ: -46, yaw: 0 },
      { x: -72, z: -16, targetX: -44, targetZ: -16, yaw: Math.PI / 2 },
      { x: 72, z: -16, targetX: 44, targetZ: -16, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_sturmtiger',
      name: 'Brigadier Boar · Sturmtiger (38cm RW 61)',
      x: 0,
      z: -72,
      targetX: 0,
      targetZ: -44,
      hp: 640,
      escorts: ['pz4_h', 'stug3_g'],
      halfHpWave: ['stug3_g', 'pz4_h'],
    },
    playerStart: { x: 0, z: 56, yaw: Math.PI },
    reinforcementPool: ['pz2_luchs', 'pz3_n', 'pz4_h', 'stug3_g', 'stuh42', 'jpz4_70'],
  },

  // =========================================================================
  // STAGE 3 · MISTY WINTER TIMBERLAND — "Winter Armored Convoy Ring" (152 × 152)
  //   6-vehicle Axis Armored Convoy circling a central Convoy Command Depot (0, 0),
  //   ringed by 4 outer woodland outposts — pick off outer outposts first before
  //   ambushing the column!
  // =========================================================================
  {
    id: 2,
    title: 'Stage 3 · Misty Winter Timberland',
    shortName: 'Misty Winter Timberland',
    mapHalfSize: 76,
    seed: 303,
    skyFog: 0x5a738c,
    fogDensity: 0.0078,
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
    roadWidth: 3.8,
    roads: [
      // Central Frozen Convoy Ring Road (R = 23) around the Convoy Command Depot!
      [...STAGE3_CONVOY_RING, STAGE3_CONVOY_RING[0]],
      // Outer Snow-Pine Perimeter Trail letting player flank and clear all 4 outer outposts first!
      [[0, 68], [0, 52], [-45, 30], [-44, -32], [0, -54], [44, -32], [45, 28], [0, 52]],
      // North Boss highway & border reinforcement spurs
      [[0, -54], [0, -76]],
      [[-76, -14], [-44, -32]],
      [[76, -14], [44, -32]],
    ],
    outposts: [
      { x: -45, z: 30, groupId: 's3_sw', groupLabel: 'SW SNOW BASTION', alertRadius: 26 },
      { x: 45, z: 28, groupId: 's3_se', groupLabel: 'SE ROCKET HOLLOW', alertRadius: 26 },
      { x: -44, z: -32, groupId: 's3_nw', groupLabel: 'NW AMBUSH POST', alertRadius: 26 },
      { x: 44, z: -32, groupId: 's3_ne', groupLabel: 'NE FLAK BATTERY', alertRadius: 26 },
      // 5th Outpost dead-center inside the circling armored convoy — must break the column to clear the stage!
      { x: 0, z: 0, groupId: 's3_convoy', groupLabel: 'CONVOY COMMAND DEPOT', alertRadius: 22 },
    ],
    barriers: [
      // Central Convoy Command Depot sandbag ring & hedgehogs inside the convoy loop
      ...sandbagArc(0, 0, 7.6, -65, 65, 5),
      ...sandbagArc(0, 0, 7.6, 115, 245, 5),
      { kind: 'hedgehog', x: -8.5, z: 0, rotY: Math.PI / 2 },
      { kind: 'hedgehog', x: 8.5, z: 0, rotY: Math.PI / 2 },
      // Outer corner outpost defense arcs
      ...sandbagArc(-45, 30, 8.2, -25, 115, 5),
      ...sandbagArc(45, 28, 8.2, -115, 25, 5),
      ...sandbagArc(-44, -32, 8.2, -45, 75, 5),
      ...sandbagArc(44, -32, 8.2, -75, 45, 5),
    ],
    // Snow boulders around the outer edge of the convoy ring for ambush cover!
    tacticalRocks: [
      { x: -13, z: 34, r: 2.4 },
      { x: 13, z: 34, r: 2.4 },
      { x: -34, z: 4, r: 2.5 },
      { x: 34, z: 4, r: 2.5 },
      { x: -14, z: -34, r: 2.4 },
      { x: 14, z: -34, r: 2.4 },
      { x: -10, z: 10, r: 2.0 },
      { x: 10, z: -10, r: 2.0 },
    ],
    prepositionedEnemies: [
      // 6-VEHICLE WINTER ARMORED CONVOY circling the central Convoy Command Depot!
      ...STAGE3_CONVOY_UNITS,

      // SW Snow Bastion (outer perimeter)
      { type: 'pak40', x: -36, z: 36, yaw: 0.65, groupId: 's3_sw', alertRadius: 26 },
      { type: 'mg42_nest', x: -53, z: 34, yaw: 0.15, groupId: 's3_sw', alertRadius: 24 },
      { type: 'pz4_h', x: -42, z: 20, yaw: 0.4, groupId: 's3_sw', alertRadius: 25 },

      // SE Rocket Hollow (outer perimeter — DEBUT 15cm Nebelwerfer 41!)
      { type: 'nebelwerfer', x: 52, z: 22, yaw: -0.5, groupId: 's3_se', alertRadius: 34 },
      { type: 'wespe', x: 52, z: 34, yaw: -0.4, groupId: 's3_se', alertRadius: 34 },
      { type: 'jpz4_70', x: 36, z: 34, yaw: -0.55, groupId: 's3_se', alertRadius: 26 },

      // NW Ambush Post (outer perimeter)
      { type: 'pak40', x: -35, z: -26, yaw: 0.5, groupId: 's3_nw', alertRadius: 26 },
      { type: 'stuh42', x: -52, z: -24, yaw: 0.3, groupId: 's3_nw', alertRadius: 26 },
      { type: 'opel_supply', x: -51, z: -38, yaw: 0.9, groupId: 's3_nw', alertRadius: 22 },

      // NE Flak Battery (outer perimeter)
      { type: 'flak88', x: 35, z: -25, yaw: -0.55, groupId: 's3_ne', alertRadius: 32 },
      { type: 'mg42_nest', x: 52, z: -26, yaw: -0.2, groupId: 's3_ne', alertRadius: 24 },
      { type: 'pz4_h', x: 48, z: -40, yaw: -0.35, groupId: 's3_ne', alertRadius: 26 },
    ],
    entryPoints: [
      { x: 0, z: -76, targetX: 0, targetZ: -52, yaw: 0 },
      { x: -76, z: -14, targetX: -50, targetZ: -14, yaw: Math.PI / 2 },
      { x: 76, z: -14, targetX: 50, targetZ: -14, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_maus',
      name: 'Marshal Bear · Panzer VIII "Maus"',
      x: 0,
      z: -76,
      targetX: 0,
      targetZ: -48,
      hp: 880,
      escorts: ['panther_g', 'jpz4_70'],
      halfHpWave: ['panther_g', 'pz4_h'],
    },
    playerStart: { x: 0, z: 62, yaw: Math.PI },
    reinforcementPool: ['pz4_h', 'stuh42', 'jpz4_70', 'panther_g'],
  },

  // =========================================================================
  // STAGE 4 · SIEGFRIED HIGHLAND LINE — "Twin Bastion Pockets + Central Loot"
  //   Two mutually-supporting 2-outpost pockets (West Group A & East Group B)
  //   flanking a central crossfire kill-zone with a guaranteed Super-HE/Shield/
  //   Repair supply cache & direct inner breach roads! (156 × 156)
  // =========================================================================
  {
    id: 3,
    title: 'Stage 4 · Siegfried Highland Line',
    shortName: 'Siegfried Highland Line',
    mapHalfSize: 78,
    seed: 404,
    skyFog: 0x7c6858,
    fogDensity: 0.0072,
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
    hasCentralSupplyPad: true,
    groundBase: '#5d5946',
    groundPatches: ['#4d4a3a', '#6d6650', '#79684e', '#48523d'],
    groundSpecks: ['#8c8472', '#4a5c3c', '#9c8662'],
    trackColor: 0x342c24,
    treeType: 'pine',
    foliageColors: [0x2a4d2c, 0x355c33, 0x3d4d2c],
    trunkColor: 0x563d28,
    rockColor: 0x7d7a72,
    roadWidth: 3.9,
    roads: [
      // Central Kill-Zone Highway right through the Sunken Supply Crossroads!
      [[0, 70], [0, 2], [0, -36], [0, -78]],
      // Direct Inner Breach Roads from central crossroads into BOTH pockets' inner flanks!
      [[0, 2], [-18, 12], [-40, 18], [-34, -22], [0, -36]],
      [[0, 2], [18, 12], [40, 18], [34, -22], [0, -36]],
      // Northern highland reinforcement roads behind both pockets
      [[-28, -78], [-34, -22]],
      [[28, -78], [34, -22]],
    ],
    outposts: [
      // WEST POCKET (Group A — attacking either outpost or defender alerts ALL of pocket_west!)
      { x: -40, z: 18, groupId: 'pocket_west', groupLabel: 'WEST BASTION POCKET (2 OUTPOSTS)' },
      { x: -34, z: -22, groupId: 'pocket_west', groupLabel: 'WEST BASTION POCKET (2 OUTPOSTS)' },
      // EAST POCKET (Group B — attacking either outpost or defender alerts ALL of pocket_east!)
      { x: 40, z: 18, groupId: 'pocket_east', groupLabel: 'EAST BASTION POCKET (2 OUTPOSTS)' },
      { x: 34, z: -22, groupId: 'pocket_east', groupLabel: 'EAST BASTION POCKET (2 OUTPOSTS)' },
    ],
    // Guaranteed persistent high-value supply cache right in the central kill-zone crossroads!
    staticPickups: [
      { type: 'super_he', x: -3.8, z: 1.6 },
      { type: 'shield', x: 3.8, z: 1.6 },
      { type: 'repair', x: 0, z: -4.4 },
    ],
    // Heavy outer highland double-belt Dragon's Teeth pulled tight around BOTH pockets (x = ±54)
    // and extending inward to x = ±22 so there is NO sneak-around gap outside the middle kill-zone!
    dragonsTeethPoints: [
      // South-West outer funnel wall (seals from map edge all the way to x = -22!)
      ...teethBelt(-74, 34, -22, 34, 14, 2.7),
      // Far-West outer curtain wall pulled tight at x = -54 hugging West Pocket outposts
      ...teethBelt(-54, 31, -54, -35, 17, 2.8),
      // North-West outer cap
      ...teethBelt(-54, -37, -14, -37, 11, 2.6),

      // South-East outer funnel wall (seals from map edge all the way to x = +22!)
      ...teethBelt(22, 34, 74, 34, 14, 2.7),
      // Far-East outer curtain wall pulled tight at x = +54 hugging East Pocket outposts
      ...teethBelt(54, 31, 54, -35, 17, 2.8),
      // North-East outer cap
      ...teethBelt(14, -37, 54, -37, 11, 2.6),
    ],
    barriers: [
      // Pocket sandbag arcs & inner breach Czech hedgehogs
      ...sandbagArc(-40, 18, 8.2, -30, 120, 5),
      ...sandbagArc(-34, -22, 8.2, -45, 90, 5),
      ...sandbagArc(40, 18, 8.2, -120, 30, 5),
      ...sandbagArc(34, -22, 8.2, -90, 45, 5),
      // Outer Czech hedgehog rows backing the south-outer Dragon's Teeth walls
      ...barrierRow('hedgehog', -52, 38.5, -24, 38.5, 6),
      ...barrierRow('hedgehog', 24, 38.5, 52, 38.5, 6),
      // Extra hedgehogs sealing the inner corner gaps beside both Pantherturm gap-pluggers!
      { kind: 'hedgehog', x: -24, z: 27, rotY: 0.4 },
      { kind: 'hedgehog', x: 24, z: 27, rotY: -0.4 },
      // Light roadblocks flanking the central convoy cache
      ...barrierRow('hedgehog', -7.5, 12, -3.5, 12, 2),
      ...barrierRow('hedgehog', 3.5, 12, 7.5, 12, 2),
      ...barrierRow('timber', -6, -24, 6, -24, 3),
    ],
    // Median boulder cover along central kill-zone + dense highland outer boulder cliffs funneling inward
    tacticalRocks: [
      // Central corridor duck-and-cover boulders (player can use them to grab the supply cache!)
      { x: -9.5, z: 22, r: 2.3 },
      { x: 9.5, z: 16, r: 2.3 },
      { x: -9.5, z: -10, r: 2.4 },
      { x: 9.5, z: -16, r: 2.4 },
      // Dense outer highland boulder cliffs backing the West & East Dragon's Teeth walls
      { x: -64, z: 24, r: 3.4 },
      { x: -64, z: 10, r: 3.5 },
      { x: -64, z: -4, r: 3.4 },
      { x: -64, z: -22, r: 3.4 },
      { x: -46, z: 42, r: 2.9 },
      { x: -32, z: 42, r: 2.8 },
      { x: 64, z: 24, r: 3.4 },
      { x: 64, z: 10, r: 3.5 },
      { x: 64, z: -4, r: 3.4 },
      { x: 64, z: -22, r: 3.4 },
      { x: 46, z: 42, r: 2.9 },
      { x: 32, z: 42, r: 2.8 },
    ],
    prepositionedEnemies: [
      // Central Kill-Zone Convoy + Northern Stopper
      { type: 'opel_supply', x: 0, z: 7.5, yaw: 0.45, groupId: 's4_center', alertRadius: 24 },
      { type: 'pak40', x: 0, z: -34, yaw: 0, groupId: 's4_center', alertRadius: 34 },

      // WEST POCKET (Group A — mutually supporting 2-outpost garrison!)
      // Gap-plugging Pantherturm + MG 42 sealing the Dragon's Teeth <-> Outpost gap + over-teeth Nebelwerfer!
      { type: 'pantherturm', x: -29, z: 27, yaw: 0.35, groupId: 'pocket_west', alertRadius: 36 },
      { type: 'mg42_nest', x: -38, z: 29, yaw: 0.15, groupId: 'pocket_west', alertRadius: 30 },
      { type: 'nebelwerfer', x: -46.5, z: 25.5, yaw: 0.3, groupId: 'pocket_west', alertRadius: 46 },
      // Inner kill-zone crossfire bunkers & pocket armor patrol
      { type: 'pantherturm', x: -24, z: 6, yaw: 1.15, groupId: 'pocket_west', alertRadius: 34 },
      { type: 'flak88', x: -26, z: -12, yaw: 1.25, groupId: 'pocket_west', alertRadius: 36 },
      {
        type: 'tiger1_e',
        x: -36,
        z: 4,
        yaw: 0,
        groupId: 'pocket_west',
        alertRadius: 32,
        patrolRoute: [[-28, 17], [-46, 12], [-46, -26], [-24, -26]],
      },
      { type: 'ferdinand', x: -44, z: -26, yaw: 0.45, groupId: 'pocket_west', alertRadius: 34 },

      // EAST POCKET (Group B — mutually supporting 2-outpost garrison!)
      // Gap-plugging Pantherturm + MG 42 sealing the Dragon's Teeth <-> Outpost gap + over-teeth Nebelwerfer!
      { type: 'pantherturm', x: 29, z: 27, yaw: -0.35, groupId: 'pocket_east', alertRadius: 36 },
      { type: 'mg42_nest', x: 38, z: 29, yaw: -0.15, groupId: 'pocket_east', alertRadius: 30 },
      { type: 'nebelwerfer', x: 46.5, z: 25.5, yaw: -0.3, groupId: 'pocket_east', alertRadius: 46 },
      // Inner kill-zone crossfire bunkers & pocket armor patrol
      { type: 'pantherturm', x: 24, z: 6, yaw: -1.15, groupId: 'pocket_east', alertRadius: 34 },
      { type: 'flak88', x: 26, z: -12, yaw: -1.25, groupId: 'pocket_east', alertRadius: 36 },
      {
        type: 'e50',
        x: 36,
        z: 4,
        yaw: 0,
        groupId: 'pocket_east',
        alertRadius: 32,
        patrolRoute: [[28, 17], [46, 12], [46, -26], [24, -26]],
      },
      { type: 'hummel', x: 45, z: -26, yaw: -0.45, groupId: 'pocket_east', alertRadius: 42 },
    ],
    entryPoints: [
      { x: 0, z: -78, targetX: 0, targetZ: -50, yaw: 0 },
      { x: -28, z: -78, targetX: -32, targetZ: -44, yaw: 0 },
      { x: 28, z: -78, targetX: 32, targetZ: -44, yaw: 0 },
    ],
    boss: {
      type: 'boss_e100',
      name: 'Oberst Badger · E 100 (15cm KwK 44)',
      x: 0,
      z: -78,
      targetX: 0,
      targetZ: -48,
      hp: 1050,
      escorts: ['wirbelwind', 'e50', 'tiger1_e'],
      halfHpWave: ['wirbelwind', 'e50'],
    },
    playerStart: { x: 0, z: 62, yaw: Math.PI },
    reinforcementPool: ['wirbelwind', 'panther_g', 'tiger1_e', 'e50'],
  },

  // =========================================================================
  // STAGE 5 · KUMMERSDORF STAR FORT — "5-Bastion Pentagon + 600mm Karl-Gerät"
  //   5 pentagonal bastion outposts linked by double-belt concrete Dragon's
  //   Teeth curtain walls, with the stationary rotating 600mm Karl-Gerät
  //   firing from exact center (0, 0)! (176 × 176)
  // =========================================================================
  {
    id: 4,
    title: 'Stage 5 · Kummersdorf Star Fort',
    shortName: 'Kummersdorf Star Fort',
    mapHalfSize: 88,
    seed: 505,
    skyFog: 0x434d59,
    fogDensity: 0.0072,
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
    isStarFort: true,
    groundBase: '#5c6163',
    groundPatches: ['#4f5457', '#6c7173', '#495244', '#7a7870'],
    groundSpecks: ['#8c9194', '#3f4447', '#a69e8e'],
    trackColor: 0x2a2d2e,
    treeType: 'pine',
    foliageColors: [0x243e2d, 0x2d4a36, 0x1e3326],
    trunkColor: 0x4b3828,
    rockColor: 0x74797d,
    roadWidth: 4.1,
    roads: [
      // South approach straight toward the southern sally-port & central Karl-Gerät!
      [[0, 80], [0, 37], [0, 14]],
      // North citadel highway for P. 1000 "Ratte" finale!
      [[0, -14], [0, -46], [0, -88]],
      // Outer Pentagon Ring Road circling all 5 Star-Fort Bastions
      [
        [0, -60],
        [56, -18],
        [36, 49],
        [-36, 49],
        [-56, -18],
        [0, -60],
      ],
      // Border reinforcement roads
      [[-88, -14], [-56, -18]],
      [[88, -14], [56, -18]],
    ],
    outposts: STAR_FORT_VERTS.map((v) => ({
      x: v.x,
      z: v.z,
      groupId: v.groupId,
      groupLabel: v.name.toUpperCase(),
    })),
    staticPickups: [
      { type: 'repair', x: -10, z: 26 },
      { type: 'super_he', x: 10, z: 26 },
    ],
    dragonsTeethPoints: [
      ...STAR_FORT_CURTAINS.teeth,
      // Concrete Dragon's Teeth protecting BOTH sides of all 4 inner-ring PaK 40 AT guns!
      ...flankTeeth(-12.5, 12.5, -0.78),
      ...flankTeeth(12.5, 12.5, 0.78),
      ...flankTeeth(-12.5, -12.5, -2.36),
      ...flankTeeth(12.5, -12.5, 2.36),
    ],
    barriers: [
      ...STAR_FORT_CURTAINS.barriers,
      // Bastion outer sandbag defense arcs
      ...sandbagArc(0, -46, 8.6, -55, 55, 5),
      ...sandbagArc(44, -14, 8.4, 25, 145, 5),
      ...sandbagArc(27, 37, 8.4, -35, 85, 5),
      ...sandbagArc(-27, 37, 8.4, -85, 35, 5),
      ...sandbagArc(-44, -14, 8.4, -145, -25, 5),
      // Inner Karl-Gerät citadel sandbag breastworks & hedgehogs along North/South approaches
      ...sandbagArc(0, 0, 12.6, -18, 18, 3),
      ...sandbagArc(0, 0, 12.6, 162, 198, 3),
      { kind: 'hedgehog', x: -3.2, z: 16.5, rotY: 0 },
      { kind: 'hedgehog', x: 3.2, z: 16.5, rotY: 0 },
      { kind: 'hedgehog', x: -3.2, z: -16.5, rotY: 0 },
      { kind: 'hedgehog', x: 3.2, z: -16.5, rotY: 0 },
    ],
    // Courtyard tactical cover boulders (clear of the R ~ 22 inner tank patrol orbit!)
    tacticalRocks: [
      { x: -27, z: 24, r: 2.3 },
      { x: 27, z: 24, r: 2.3 },
      { x: -27, z: -24, r: 2.3 },
      { x: 27, z: -24, r: 2.3 },
      { x: -24, z: 60, r: 2.5 },
      { x: 24, z: 60, r: 2.5 },
    ],
    prepositionedEnemies: [
      // STAR FORT CENTERPIECE: Stationary rotating 600mm Karl-Gerät Siege Mortar at exact (0, 0)!
      {
        type: 'karl_gerat',
        x: 0,
        z: 0,
        yaw: 0,
        groupId: 'sf_center',
        alertRadius: 70,
        isStarFortCore: true,
        guaranteedPickup: true,
      },
      // FORTIFIED INNER KARL-GERÄT DEFENSE RING: 4× PaK 40 (flanked by Dragon's Teeth!) + 2× 360° 8.8cm FlaK 36 + 2 tank patrols!
      { type: 'pak40', x: -12.5, z: 12.5, yaw: -0.78, groupId: 'sf_inner', alertRadius: 34 },
      { type: 'pak40', x: 12.5, z: 12.5, yaw: 0.78, groupId: 'sf_inner', alertRadius: 34 },
      { type: 'pak40', x: -12.5, z: -12.5, yaw: -2.36, groupId: 'sf_inner', alertRadius: 34 },
      { type: 'pak40', x: 12.5, z: -12.5, yaw: 2.36, groupId: 'sf_inner', alertRadius: 34 },
      { type: 'flak88', x: -16.5, z: 0, yaw: -Math.PI / 2, groupId: 'sf_inner', alertRadius: 36 },
      { type: 'flak88', x: 16.5, z: 0, yaw: Math.PI / 2, groupId: 'sf_inner', alertRadius: 36 },
      {
        type: 'panther_g',
        x: -22,
        z: 18,
        yaw: 1.5,
        groupId: 'sf_inner',
        alertRadius: 32,
        patrolRoute: [[-22, 20], [22, 20], [22, -20], [-22, -20]],
      },
      {
        type: 'wirbelwind',
        x: 22,
        z: -18,
        yaw: -1.5,
        groupId: 'sf_inner',
        alertRadius: 32,
        patrolRoute: [[22, -20], [-22, -20], [-22, 20], [22, 20]],
      },

      // SW Bastion (-27, 37)
      { type: 'flak88', x: -17, z: 42, yaw: 0.2, groupId: 'sf_sw', alertRadius: 36 },
      { type: 'mg42_nest', x: -36, z: 41, yaw: -0.25, groupId: 'sf_sw', alertRadius: 28 },
      {
        type: 'wirbelwind',
        x: -26,
        z: 49,
        yaw: 1.4,
        groupId: 'sf_sw',
        alertRadius: 32,
        patrolRoute: [[-39, 49], [-13, 49], [-16, 26], [-38, 28]],
      },

      // SE Bastion (+27, 37)
      { type: 'hummel', x: 37, z: 42, yaw: -0.35, groupId: 'sf_se', alertRadius: 42 },
      { type: 'mg42_nest', x: 17, z: 42, yaw: -0.2, groupId: 'sf_se', alertRadius: 28 },
      { type: 'opel_supply', x: 38, z: 30, yaw: 0.8, groupId: 'sf_se', alertRadius: 25 },
      {
        type: 'e50',
        x: 26,
        z: 49,
        yaw: -1.4,
        groupId: 'sf_se',
        alertRadius: 32,
        patrolRoute: [[13, 49], [39, 49], [38, 28], [16, 26]],
      },

      // West Bastion (-44, -14)
      { type: 'flak88', x: -38, z: -4, yaw: 0.45, groupId: 'sf_west', alertRadius: 36 },
      { type: 'mg42_nest', x: -53, z: -16, yaw: -0.4, groupId: 'sf_west', alertRadius: 28 },
      {
        type: 'tiger1_e',
        x: -55,
        z: -6,
        yaw: 0,
        groupId: 'sf_west',
        alertRadius: 33,
        patrolRoute: [[-57, -4], [-55, -28], [-34, -24]],
      },

      // East Bastion (+44, -14)
      { type: 'pantherturm', x: 38, z: -4, yaw: -0.45, groupId: 'sf_east', alertRadius: 36 },
      { type: 'nebelwerfer', x: 53, z: -18, yaw: -0.5, groupId: 'sf_east', alertRadius: 44 },
      {
        type: 'e50',
        x: 55,
        z: -6,
        yaw: 0,
        groupId: 'sf_east',
        alertRadius: 33,
        patrolRoute: [[57, -4], [55, -28], [34, -24]],
      },

      // North Citadel (0, -46)
      { type: 'pantherturm', x: -10, z: -38, yaw: 0.25, groupId: 'sf_north', alertRadius: 36 },
      { type: 'jpe100', x: 10, z: -38, yaw: -0.2, groupId: 'sf_north', alertRadius: 38 },
      {
        type: 'e75',
        x: 0,
        z: -56,
        yaw: 1.5,
        groupId: 'sf_north',
        alertRadius: 35,
        patrolRoute: [[-22, -57], [22, -57], [18, -34], [-18, -34]],
      },
    ],
    entryPoints: [
      { x: 0, z: -88, targetX: 0, targetZ: -58, yaw: 0 },
      { x: -88, z: -14, targetX: -58, targetZ: -14, yaw: Math.PI / 2 },
      { x: 88, z: -14, targetX: 58, targetZ: -14, yaw: -Math.PI / 2 },
    ],
    boss: {
      type: 'boss_ratte',
      name: 'Feldmarschall Bear · Landkreuzer P. 1000 "Ratte"',
      x: 0,
      z: -88,
      targetX: 0,
      targetZ: -56,
      hp: 1650,
      escorts: ['wirbelwind', 'wirbelwind', 'e50', 'e75'],
      halfHpWave: ['wirbelwind', 'e50'],
    },
    playerStart: { x: 0, z: 72, yaw: Math.PI },
    reinforcementPool: ['wirbelwind', 'tiger1_e', 'e50', 'e75'],
  },
];
