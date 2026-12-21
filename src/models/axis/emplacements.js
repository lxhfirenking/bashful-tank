import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';
import {
  createAxisPaintMaterial,
  addBalkenkreuz,
  createLoftedArmorGeo,
  addDoubleBaffleMuzzleBrake,
  addCritterCommander,
} from './shared.js';

// ============================================================================
// Shared procedural texture & geometry helpers for WWII Axis emplacements
// ============================================================================

let CONCRETE_TEX = null;
let ZIMMERIT_BUMP_TEX = null;

/**
 * Procedural weathered Ostwall / Regelbau poured reinforced-concrete texture
 * with horizontal timber formwork lines, subtle aggregate speckles & rainwater streaks.
 */
function createWeatheredConcreteMaterial(baseHex = 0x87867e, { roughness = 0.92, metalness = 0.04 } = {}) {
  if (!CONCRETE_TEX) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#929188';
    ctx.fillRect(0, 0, size, size);

    let seed = 48271;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Horizontal timber shuttering / formwork pour seams
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = 'rgba(42, 40, 36, 0.22)';
      ctx.fillRect(0, y, size, 2);
      ctx.fillStyle = 'rgba(210, 208, 198, 0.10)';
      ctx.fillRect(0, y + 2, size, 2);
    }

    // Subtle weathered concrete mottling & damp patches
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = rand() > 0.45 ? 'rgba(58, 56, 50, 0.14)' : 'rgba(182, 180, 170, 0.13)';
      ctx.beginPath();
      ctx.ellipse(
        rand() * size,
        rand() * size,
        14 + rand() * 34,
        10 + rand() * 24,
        rand() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Fine sand/gravel aggregate grain
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(30, 30, 28, 0.18)' : 'rgba(225, 222, 212, 0.14)';
      ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 3, 2);
    }

    // Subtle vertical rainwater & moss streaks
    for (let i = 0; i < 16; i++) {
      const sx = rand() * size;
      const sh = 30 + rand() * 90;
      ctx.fillStyle = rand() > 0.35 ? 'rgba(48, 52, 42, 0.14)' : 'rgba(65, 62, 52, 0.16)';
      ctx.fillRect(sx, rand() * size * 0.4, 3 + rand() * 5, sh);
    }

    CONCRETE_TEX = new THREE.CanvasTexture(canvas);
    CONCRETE_TEX.wrapS = THREE.RepeatWrapping;
    CONCRETE_TEX.wrapT = THREE.RepeatWrapping;
    CONCRETE_TEX.repeat.set(1.4, 1.4);
    CONCRETE_TEX.colorSpace = THREE.SRGBColorSpace;
  }

  return new THREE.MeshStandardMaterial({
    color: baseHex,
    map: CONCRETE_TEX,
    roughness,
    metalness,
  });
}

/**
 * Procedural fine-ridged Zimmerit anti-magnetic paste bump map for late-war Panther turrets.
 */
function getZimmeritBumpTexture() {
  if (ZIMMERIT_BUMP_TEX) return ZIMMERIT_BUMP_TEX;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Classic horizontal waffle/comb ridges broken into vertical stucco bands
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, y, size, 2);
    ctx.fillStyle = '#424242';
    ctx.fillRect(0, y + 2, size, 2);
  }
  for (let x = 0; x < size; x += 24) {
    ctx.fillStyle = 'rgba(30, 30, 30, 0.55)';
    ctx.fillRect(x, 0, 2, size);
  }

  ZIMMERIT_BUMP_TEX = new THREE.CanvasTexture(canvas);
  ZIMMERIT_BUMP_TEX.wrapS = THREE.RepeatWrapping;
  ZIMMERIT_BUMP_TEX.wrapT = THREE.RepeatWrapping;
  ZIMMERIT_BUMP_TEX.repeat.set(2.4, 2.4);
  return ZIMMERIT_BUMP_TEX;
}

/**
 * Generates clean triplanar/box-projected UVs for non-indexed lofted armor geometry
 * so procedural WWII camo and concrete textures wrap seamlessly across sloped faces.
 */
function withPlanarUVs(geo, scale = 0.42) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));
    if (ay >= ax && ay >= az) {
      uvs[i * 2] = x * scale + 0.5;
      uvs[i * 2 + 1] = z * scale + 0.5;
    } else if (ax >= az) {
      uvs[i * 2] = z * scale + 0.5;
      uvs[i * 2 + 1] = y * scale + 0.5;
    } else {
      uvs[i * 2] = x * scale + 0.5;
      uvs[i * 2 + 1] = y * scale + 0.5;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Computes local-space center and orthonormal frame (u, v, n) for a sloped quad face
 * defined by bottom vertices [a, b] at y=0 and top vertices [c, d] at y=height.
 */
function computeFaceFrame(botA, botB, topA, topB, height, outwardSignX = 1) {
  const cx = (botA[0] + botB[0] + topA[0] + topB[0]) * 0.25;
  const cy = height * 0.5;
  const cz = (botA[1] + botB[1] + topA[1] + topB[1]) * 0.25;
  const center = new THREE.Vector3(cx, cy, cz);

  const uRaw = new THREE.Vector3(botB[0] - botA[0], 0, botB[1] - botA[1]).normalize();
  const vRaw = new THREE.Vector3(
    (topA[0] + topB[0] - botA[0] - botB[0]) * 0.5,
    height,
    (topA[1] + topB[1] - botA[1] - botB[1]) * 0.5
  ).normalize();

  const normal = new THREE.Vector3().crossVectors(vRaw, uRaw).normalize();
  if (outwardSignX !== 0 && Math.sign(normal.x) !== Math.sign(outwardSignX)) {
    normal.negate();
  }
  const uVec = new THREE.Vector3().crossVectors(vRaw, normal).normalize();
  const vVec = new THREE.Vector3().crossVectors(normal, uVec).normalize();

  const quat = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(uVec, vVec, normal)
  );
  return { center, uVec, vVec, normal, quat };
}

/**
 * Places a crisp Balkenkreuz flush on a sloped turret side face.
 */
function addSlopedFaceBalkenkreuz(parent, botA, botB, topA, topB, height, sideSign, size = 0.36, forwardBias = 0) {
  const { center, uVec, normal, quat } = computeFaceFrame(botA, botB, topA, topB, height, sideSign);
  const mesh = addBalkenkreuz(parent, 0, 0, 0, size, 'front');
  mesh.position
    .copy(center)
    .addScaledVector(normal, 0.016)
    .addScaledVector(uVec, -sideSign * forwardBias);
  mesh.quaternion.copy(quat);
  return mesh;
}

/**
 * Adds a ring of armored cupola periscope blocks + top beveled hatch rim around a German commander cupola.
 */
function addCupolaDetails(parent, x, y, z, radius, height, bodyMat, slitMat, count = 7) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.032, 6, 16), bodyMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height * 0.5;
  g.add(rim);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.25;
    const bx = Math.sin(a) * (radius * 0.94);
    const bz = Math.cos(a) * (radius * 0.94);

    const block = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.07), bodyMat);
    block.position.set(bx, 0.015, bz);
    block.rotation.y = a;
    g.add(block);

    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.082), slitMat);
    slit.position.set(bx, 0.015, bz);
    slit.rotation.y = a;
    g.add(slit);
  }

  parent.add(g);
  return g;
}

/**
 * Adds a dark recessed muzzle bore + chamfered cylindrical muzzle lip for guns without a muzzle brake.
 */
function addMuzzleLipAndBore(parent, x, y, z, radius, steelMat) {
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.05, 0.085, 14), steelMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.set(x, y, z - 0.03);
  parent.add(lip);

  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.78, 12),
    makeStyledMaterial(0x111111, { roughness: 0.95 })
  );
  bore.position.set(x, y, z + 0.015);
  parent.add(bore);
}

/**
 * Adds a sculpted plump pillow-shaped burlap sandbag with flattened belly & pinched tied end-ears.
 */
function addSculptedSandbag(parent, x, y, z, rotY, len, radius, mat, tiltX = 0, tiltZ = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(tiltX, rotY, tiltZ);

  // Plump slightly-flattened pillow core oriented along local X
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(radius, len, 6, 10), mat);
  body.rotation.z = Math.PI / 2;
  body.scale.set(0.72, 1.0, 1.12);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Pinched folded burlap corner ears at both ends of the sandbag
  const endOff = len * 0.5 + radius * 0.72;
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.52, 7, 6), mat);
    ear.scale.set(0.55, 0.42, 1.08);
    ear.position.set(s * endOff, -radius * 0.06, 0);
    g.add(ear);
  }

  parent.add(g);
  return g;
}

/**
 * Adds a spoked steel artillery elevation/traverse handwheel with rim, cross spokes & crank handle.
 */
function addSpokedHandwheel(parent, x, y, z, radius, mat, axis = 'x') {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.14, 6, 14), mat);
  if (axis === 'x') rim.rotation.y = Math.PI / 2;
  g.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, radius * 0.34, 8), mat);
  if (axis === 'x') hub.rotation.z = Math.PI / 2;
  else hub.rotation.x = Math.PI / 2;
  g.add(hub);

  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(
      axis === 'x'
        ? new THREE.BoxGeometry(radius * 0.14, radius * 1.92, radius * 0.14)
        : new THREE.BoxGeometry(radius * 1.92, radius * 0.14, radius * 0.14),
      mat
    );
    if (axis === 'x') spoke.rotation.x = (s * Math.PI) / 3;
    else spoke.rotation.z = (s * Math.PI) / 3;
    g.add(spoke);
  }

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.13, radius * 0.13, radius * 0.52, 6), mat);
  if (axis === 'x') {
    grip.rotation.z = Math.PI / 2;
    grip.position.set(-radius * 0.3, radius * 0.85, 0);
  } else {
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0, radius * 0.85, -radius * 0.3);
  }
  g.add(grip);

  parent.add(g);
  return g;
}

/**
 * Builds an outward-lit regular/irregular octagon polygon [x, z] in back-left -> back-right ->
 * front-right -> front-left winding matching createLoftedArmorGeo.
 */
function makeOctagonXZ(rx, rz, chamfer = 0.62) {
  return [
    [-rx * chamfer, -rz],
    [rx * chamfer, -rz],
    [rx, -rz * chamfer],
    [rx, rz * chamfer],
    [rx * chamfer, rz],
    [-rx * chamfer, rz],
    [-rx, rz * chamfer],
    [-rx, -rz * chamfer],
  ];
}

// ============================================================================
// 1. MG 42 HEAVY MACHINE GUN SANDBAG BUNKER (`mg42_nest`, radius ~1.45)
//    Lafette 42 tripod, iconic rectangular perforated barrel jacket,
//    50-round Gurttrommel drum + brass belt, horseshoe sandbags & Squirrel gunner!
// ============================================================================
export function buildMg42Nest(e) {
  const bagWarmMat = e._track(makeStyledMaterial(0xa7946d, { roughness: 0.93 }));
  const bagDarkMat = e._track(makeStyledMaterial(0x8e7c58, { roughness: 0.95 }));
  const bagLightMat = e._track(makeStyledMaterial(0xb7a57f, { roughness: 0.91 }));
  const bagPalette = [bagWarmMat, bagDarkMat, bagLightMat];

  const tripodMat = e._track(
    createAxisPaintMaterial(0x7c7456, { camo: 'late_tri', roughness: 0.68, metalness: 0.28 })
  );
  const ammoOliveMat = e._track(
    createAxisPaintMaterial(0x556045, { camo: 'grey_weathered', roughness: 0.76, metalness: 0.2 })
  );
  const ammoGelbMat = e._track(makeStyledMaterial(0x9a8c60, { roughness: 0.76, metalness: 0.18 }));

  const earthMat = makeStyledMaterial(0x524532, { roughness: 0.96 });
  const gravelMat = makeStyledMaterial(0x665843, { roughness: 0.95 });
  const woodMat = makeStyledMaterial(0x7e5835, { roughness: 0.89 });
  const woodDarkMat = makeStyledMaterial(0x593c21, { roughness: 0.92 });
  const gunSteelMat = makeStyledMaterial(0x282b2e, { roughness: 0.44, metalness: 0.62 });
  const steelMat = makeStyledMaterial(0x3c4145, { roughness: 0.52, metalness: 0.52 });
  const darkRecessMat = makeStyledMaterial(0x111214, { roughness: 0.96 });
  const bakeliteMat = makeStyledMaterial(0x5d2e1a, { roughness: 0.56, metalness: 0.08 });
  const leatherMat = makeStyledMaterial(0x4b2e19, { roughness: 0.84 });
  const brassMat = makeStyledMaterial(0xdcb449, { roughness: 0.32, metalness: 0.68 });
  const tunicMat = makeStyledMaterial(0x5a6354, { roughness: 0.88 });

  // --- Static e.root base: earth/gravel fighting pit floor & duckboards ---
  const outerPit = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.54, 0.11, 24), earthMat);
  outerPit.position.y = 0.055;
  outerPit.receiveShadow = true;
  e.root.add(outerPit);

  const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.16, 0.05, 20), gravelMat);
  innerFloor.position.y = 0.085;
  innerFloor.receiveShadow = true;
  e.root.add(innerFloor);

  // Scattered gravel stones around fighting pit rim
  for (let p = 0; p < 10; p++) {
    const a = p * 0.63 + 0.2;
    const pr = 1.24 + (p % 3) * 0.08;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055 + (p % 2) * 0.02, 0), gravelMat);
    stone.scale.set(1.2, 0.55, 1.0);
    stone.position.set(Math.sin(a) * pr, 0.11, Math.cos(a) * pr);
    e.root.add(stone);
  }

  // Timber duckboard floor planks over twin longitudinal sleeper joists
  for (const jx of [-0.46, 0.46]) {
    const joist = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 1.48), woodDarkMat);
    joist.position.set(jx, 0.115, -0.06);
    e.root.add(joist);
  }
  for (let d = 0; d < 8; d++) {
    const pz = -0.74 + d * 0.195;
    const plankW = Math.abs(pz) > 0.55 ? 1.18 : 1.42;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(plankW, 0.032, 0.145),
      d % 2 === 0 ? woodMat : woodDarkMat
    );
    plank.position.set(0, 0.145, pz);
    plank.receiveShadow = true;
    e.root.add(plank);
  }

  // Semicircular double-stacked horseshoe sandbag parapet (19 individual sculpted pillow bags!)
  // Wraps front (+Z) & both flanks (-X, +X), opening cleanly at the rear (-Z) for crew access.
  const bottomCount = 10;
  for (let i = 0; i < bottomCount; i++) {
    const t = i / (bottomCount - 1) - 0.5;
    const theta = t * 4.25; // ~-122° to +122° centered on +Z
    const r = 1.22 + (i % 2 === 0 ? 0.02 : -0.015);
    const jitterY = ((i * 7) % 3 - 1) * 0.012;
    addSculptedSandbag(
      e.root,
      Math.sin(theta) * r,
      0.22 + jitterY,
      Math.cos(theta) * r,
      theta,
      0.34,
      0.165,
      bagPalette[i % bagPalette.length],
      0.04,
      ((i % 3) - 1) * 0.04
    );
  }

  // Second staggered upper course (9 bags, slightly lower notch dead-center front for firing aperture!)
  const topCount = 9;
  for (let i = 0; i < topCount; i++) {
    const t = i / (topCount - 1) - 0.5;
    const theta = t * 3.85;
    const isCenterNotch = Math.abs(theta) < 0.25;
    const r = 1.19 + (i % 2 === 0 ? -0.02 : 0.018);
    const bagY = isCenterNotch ? 0.43 : 0.48 + (i % 2) * 0.018;
    const bagR = isCenterNotch ? 0.135 : 0.155;
    addSculptedSandbag(
      e.root,
      Math.sin(theta) * r,
      bagY,
      Math.cos(theta) * r,
      theta + ((i % 2) - 0.5) * 0.06,
      0.32,
      bagR,
      bagPalette[(i + 1) % bagPalette.length],
      -0.05,
      ((i % 3) - 1) * 0.05
    );
  }

  // Wooden revetment corner stakes bracing the inner sandbag horseshoe
  const stakeAngles = [-2.08, -1.42, -0.74, 0.74, 1.42, 2.08];
  for (const sa of stakeAngles) {
    const sr = 1.03;
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.68, 7), woodDarkMat);
    stake.position.set(Math.sin(sa) * sr, 0.36, Math.cos(sa) * sr);
    stake.rotation.z = -Math.sin(sa) * 0.08;
    stake.rotation.x = Math.cos(sa) * 0.08;
    stake.castShadow = true;
    e.root.add(stake);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.07, 7), woodMat);
    tip.position.set(Math.sin(sa) * sr, 0.73, Math.cos(sa) * sr);
    e.root.add(tip);
  }

  // Stacked Patronenkasten 41 MG ammunition boxes (rear-left inside pit)
  const addMgAmmoBox = (parent, x, y, z, rotY, mat) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.42), mat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.04, 0.435), mat);
    lid.position.y = 0.115;
    g.add(lid);

    // Stamped steel latches & top carry handle
    for (const lz of [-0.14, 0.14]) {
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.055, 0.035), steelMat);
      clasp.position.set(0, 0.08, lz);
      g.add(clasp);
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 5, 10, Math.PI), steelMat);
    handle.rotation.y = Math.PI / 2;
    handle.position.set(0, 0.135, 0);
    g.add(handle);

    parent.add(g);
  };

  addMgAmmoBox(e.root, -0.78, 0.27, -0.68, 0.32, ammoOliveMat);
  addMgAmmoBox(e.root, -0.64, 0.27, -0.82, -0.18, ammoGelbMat);
  addMgAmmoBox(e.root, -0.72, 0.51, -0.74, 0.08, ammoOliveMat);

  // Wooden MG supply crate + coiled spare 7.92mm brass ammunition belt (rear-right)
  const crateGroup = new THREE.Group();
  crateGroup.position.set(0.76, 0.16, -0.72);
  crateGroup.rotation.y = -0.38;
  e.root.add(crateGroup);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.34), woodMat);
  crate.position.y = 0.12;
  crate.castShadow = true;
  crateGroup.add(crate);

  for (const sx of [-0.21, 0.21]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.255, 0.355), steelMat);
    strap.position.set(sx, 0.12, 0);
    crateGroup.add(strap);
  }
  const crateLatch = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.03), steelMat);
  crateLatch.position.set(0, 0.19, 0.175);
  crateGroup.add(crateLatch);

  // Coiled spare 7.92mm brass ammo belt resting atop the crate
  for (let b = 0; b < 14; b++) {
    const a = (b / 13) * Math.PI * 1.45 - 0.6;
    const br = 0.115;
    const bx = Math.cos(a) * br;
    const bz = Math.sin(a) * br * 0.72;
    const round = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.075, 6), brassMat);
    round.rotation.z = Math.PI / 2;
    round.rotation.y = -a;
    round.position.set(bx, 0.255, bz);
    crateGroup.add(round);

    const link = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.014, 0.022), gunSteelMat);
    link.rotation.y = -a;
    link.position.set(bx, 0.255, bz);
    crateGroup.add(link);
  }

  // --- Rotating e.turret: Lafette 42 Tripod + MG 42 + Woodland Squirrel Gunner ---
  e.turret.position.set(0, 0, 0);
  e.root.add(e.turret);

  // Lafette 42 central elevation head & cradle hub (y = 0.62)
  const tripodHub = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.34), tripodMat);
  tripodHub.position.set(0, 0.62, 0.02);
  tripodHub.castShadow = true;
  e.turret.add(tripodHub);

  // Front telescoping Lafette 42 tripod leg extending forward to (0, 0.16, 0.54)
  const frontLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.74, 8), tripodMat);
  frontLeg.position.set(0, 0.39, 0.28);
  frontLeg.rotation.x = -0.84;
  frontLeg.castShadow = true;
  e.turret.add(frontLeg);

  const frontClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.09, 8), steelMat);
  frontClamp.position.set(0, 0.36, 0.31);
  frontClamp.rotation.x = -0.84;
  e.turret.add(frontClamp);

  const frontSpade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.14), steelMat);
  frontSpade.position.set(0, 0.17, 0.56);
  e.turret.add(frontSpade);

  // Twin rear Lafette 42 splayed legs with iconic brown leather carrying pads & clawed feet
  for (const side of [-1, 1]) {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.24, 0.39, -0.26);
    legGroup.rotation.order = 'YXZ';
    legGroup.rotation.y = -side * 0.62;
    legGroup.rotation.x = 0.88;
    e.turret.add(legGroup);

    const legTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.82, 8), tripodMat);
    legTube.castShadow = true;
    legGroup.add(legTube);

    // Padded leather shoulder-carry cushion strapped along each rear tripod leg
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.28, 0.055), leatherMat);
    pad.position.set(0, 0.08, 0.036);
    pad.castShadow = true;
    legGroup.add(pad);

    for (const sy of [-0.07, 0.22]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.024, 0.068), steelMat);
      strap.position.set(0, sy, 0.028);
      legGroup.add(strap);
    }

    const rearSpade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.14), steelMat);
    rearSpade.position.set(side * 0.44, 0.17, -0.54);
    e.turret.add(rearSpade);
  }

  // Curved steel traversing guideway arc (Richtkreis) spanning the two rear legs
  const traverseArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.39, 0.022, 6, 16, Math.PI * 0.65),
    steelMat
  );
  traverseArc.rotation.x = -Math.PI / 2;
  traverseArc.rotation.z = Math.PI * 0.175;
  traverseArc.position.set(0, 0.33, -0.02);
  e.turret.add(traverseArc);

  // Elevation screw column, cradle recoil slide & right-side elevation handwheel
  const elevColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.22, 10), steelMat);
  elevColumn.position.set(0, 0.72, -0.02);
  e.turret.add(elevColumn);

  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.66), tripodMat);
  cradle.position.set(0, 0.80, 0.08);
  cradle.castShadow = true;
  e.turret.add(cradle);

  // Searching-fire unit (Tiefenfeueraufsatz) box & brass dial at rear of cradle
  const searchBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), steelMat);
  searchBox.position.set(0, 0.74, -0.22);
  e.turret.add(searchBox);

  addSpokedHandwheel(e.turret, 0.13, 0.73, -0.08, 0.085, steelMat, 'x');

  // --- MG 42 Receiver, Buttstock, Grip, 50-Round Gurttrommel Drum & Feeding Belt (y = 0.90) ---
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.125, 0.54), gunSteelMat);
  receiver.position.set(0, 0.90, 0.04);
  receiver.castShadow = true;
  e.turret.add(receiver);

  // Hinged top feed tray cover with stamped ribs
  const topCover = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.036, 0.34), gunSteelMat);
  topCover.position.set(0, 0.975, 0.07);
  e.turret.add(topCover);

  // Right-side cocking handle & spent-case ejection port
  const cockingHandle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.024, 0.045), steelMat);
  cockingHandle.position.set(0.085, 0.89, 0.0);
  e.turret.add(cockingHandle);

  const ejectPort = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.048, 0.12), darkRecessMat);
  ejectPort.position.set(0.052, 0.89, 0.14);
  e.turret.add(ejectPort);

  // Iconic reddish-brown bakelite buttstock & pistol grip
  const stockNeck = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.088, 0.16), bakeliteMat);
  stockNeck.position.set(0, 0.885, -0.28);
  e.turret.add(stockNeck);

  const stockButt = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.145, 0.20), bakeliteMat);
  stockButt.position.set(0, 0.855, -0.40);
  stockButt.rotation.x = 0.12;
  stockButt.castShadow = true;
  e.turret.add(stockButt);

  const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.15, 0.025), gunSteelMat);
  buttPlate.position.set(0, 0.85, -0.50);
  e.turret.add(buttPlate);

  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.135, 0.068), bakeliteMat);
  pistolGrip.position.set(0, 0.785, -0.14);
  pistolGrip.rotation.x = 0.28;
  e.turret.add(pistolGrip);

  // Rear tangent iron sight & left-side Lafette optical sight (MGZ 40)
  const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.075, 0.022), steelMat);
  rearSight.position.set(0, 1.02, -0.06);
  e.turret.add(rearSight);

  const opticMount = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.05), steelMat);
  opticMount.position.set(-0.085, 0.96, -0.04);
  e.turret.add(opticMount);

  const mgzScope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.22, 8), gunSteelMat);
  mgzScope.rotation.x = Math.PI / 2;
  mgzScope.position.set(-0.125, 1.0, 0.02);
  e.turret.add(mgzScope);

  // 50-Round Gurttrommel 34 Drum mounted cleanly on left feed bracket + feeding brass belt
  const drumGroup = new THREE.Group();
  drumGroup.position.set(-0.155, 0.885, 0.14);
  e.turret.add(drumGroup);

  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.092, 16), ammoOliveMat);
  drumBody.rotation.z = Math.PI / 2;
  drumBody.castShadow = true;
  drumGroup.add(drumBody);

  const drumRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 16), steelMat);
  drumRim.rotation.y = Math.PI / 2;
  drumRim.position.x = -0.046;
  drumGroup.add(drumRim);

  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.014, 0.21), steelMat);
    rib.rotation.x = (r * Math.PI) / 3;
    drumGroup.add(rib);
  }

  // Visible brass 7.92mm ammunition belt feeding horizontally from drum into left side of feed tray
  for (let c = 0; c < 6; c++) {
    const cx = -0.125 + c * 0.016;
    const cy = 0.92 + Math.sin((c / 5) * Math.PI) * 0.028;
    const cartridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.01, 0.082, 6), brassMat);
    cartridge.rotation.x = Math.PI / 2;
    cartridge.position.set(cx, cy, 0.14);
    e.turret.add(cartridge);

    const beltLink = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.024), gunSteelMat);
    beltLink.position.set(cx, cy, 0.14);
    e.turret.add(beltLink);
  }

  // --- Recoiling e.barrelGroup (local (0,0,0) on e.turret; recoils straight along local -Z) ---
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  // Iconic MG 42 stamped rectangular ventilated/perforated barrel jacket (z = 0.30..1.18)
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.096, 0.88), gunSteelMat);
  shroud.position.set(0, 0.90, 0.74);
  shroud.castShadow = true;
  barrelGroup.add(shroud);

  // Chamfered upper/lower stamped ridge ribs along the rectangular jacket
  const shroudTopRib = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.018, 0.86), steelMat);
  shroudTopRib.position.set(0, 0.952, 0.74);
  barrelGroup.add(shroudTopRib);

  // Dark recessed elongated rectangular cooling slots along BOTH sides & top of the jacket
  for (let s = 0; s < 6; s++) {
    const sz = 0.40 + s * 0.132;
    for (const side of [-1, 1]) {
      const sideSlot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.088), darkRecessMat);
      sideSlot.position.set(side * 0.042, 0.905, sz);
      barrelGroup.add(sideSlot);
    }
    const topSlot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.08), darkRecessMat);
    topSlot.position.set(0, 0.958, sz);
    barrelGroup.add(topSlot);
  }

  // Signature right-side lengthwise quick-barrel-change slot recess
  const changeSlot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.02, 0.76), darkRecessMat);
  changeSlot.position.set(0.043, 0.87, 0.74);
  barrelGroup.add(changeSlot);

  // Folding front blade sight post at front of shroud
  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.068, 0.02), steelMat);
  frontSight.position.set(0, 0.975, 1.13);
  barrelGroup.add(frontSight);

  // Inner barrel protruding cleanly into the iconic conical MG 42 muzzle booster / flash suppressor
  const muzzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.09, 10), steelMat);
  muzzleCollar.rotation.x = Math.PI / 2;
  muzzleCollar.position.set(0, 0.90, 1.22);
  barrelGroup.add(muzzleCollar);

  const flashCone = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.026, 0.16, 12), gunSteelMat);
  flashCone.rotation.x = Math.PI / 2;
  flashCone.position.set(0, 0.90, 1.33);
  flashCone.castShadow = true;
  barrelGroup.add(flashCone);

  const mgBore = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10), darkRecessMat);
  mgBore.position.set(0, 0.90, 1.415);
  barrelGroup.add(mgBore);

  // e.muzzle outside e.barrelGroup, precisely at the flash suppressor tip!
  e.muzzle.position.set(0, 0.90, 1.44);
  e.turret.add(e.muzzle);

  // Grounded Feldgrau gunner torso & paws gripping the MG 42 behind the sandbags
  const gunnerTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.24, 6, 10), tunicMat);
  gunnerTorso.position.set(0, 0.58, -0.56);
  gunnerTorso.rotation.x = 0.22;
  gunnerTorso.castShadow = true;
  e.turret.add(gunnerTorso);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 5, 8), tunicMat);
    arm.position.set(side * 0.15, 0.72, -0.34);
    arm.rotation.x = 1.15;
    arm.rotation.z = -side * 0.34;
    e.turret.add(arm);
  }

  // Plush Woodland Squirrel manning the MG 42 grips behind the sandbags
  addCritterCommander(e.turret, 'squirrel', 0.72, 1.05, -0.52, 0);
}

// ============================================================================
// 2. 8.8 CM FLAK 36 ANTI-TANK EMPLACEMENT (`flak88`, radius ~2.25)
//    Cruciform Sonderanhänger 202 cross-base with 4 leveling jacks & spades,
//    multi-angled gun shield with upper-left optical visor, twin above-barrel
//    recuperators, multi-section 8.8cm L/56 barrel & European Badger gunner!
// ============================================================================
export function buildFlak88Nest(e) {
  const gunMat = e._track(
    createAxisPaintMaterial(0x8e835c, { camo: 'late_tri', roughness: 0.66, metalness: 0.26 })
  );
  const darkGunMat = e._track(
    createAxisPaintMaterial(0x5b553f, { camo: 'grey_weathered', roughness: 0.74, metalness: 0.32 })
  );
  const bagMat = e._track(makeStyledMaterial(0xa2906a, { roughness: 0.93 }));
  const bagAltMat = e._track(makeStyledMaterial(0x8c7b57, { roughness: 0.95 }));

  const steelMat = makeStyledMaterial(0x383d40, { roughness: 0.5, metalness: 0.56 });
  const barrelMat = makeStyledMaterial(0x2e3337, { roughness: 0.44, metalness: 0.62 });
  const darkRecessMat = makeStyledMaterial(0x111214, { roughness: 0.96 });
  const earthMat = makeStyledMaterial(0x554835, { roughness: 0.96 });
  const earthInnerMat = makeStyledMaterial(0x63553e, { roughness: 0.95 });
  const wickerMat = makeStyledMaterial(0x9b7a46, { roughness: 0.9, metalness: 0.04 });
  const wickerRimMat = makeStyledMaterial(0x6b4f28, { roughness: 0.92 });
  const brassMat = makeStyledMaterial(0xdeb64b, { roughness: 0.3, metalness: 0.72 });
  const warheadMat = makeStyledMaterial(0x282c2f, { roughness: 0.45, metalness: 0.54 });
  const shellBandMat = makeStyledMaterial(0xede4c4, { roughness: 0.6 });
  const leatherMat = makeStyledMaterial(0x4b301c, { roughness: 0.84 });
  const tunicMat = makeStyledMaterial(0x586054, { roughness: 0.88 });

  // --- Static e.root base: circular packed-earth revetment + low horseshoe sandbags ---
  const outerPad = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.34, 0.1, 28), earthMat);
  outerPad.position.y = 0.05;
  outerPad.receiveShadow = true;
  e.root.add(outerPad);

  const innerPad = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.94, 0.04, 24), earthInnerMat);
  innerPad.position.y = 0.095;
  innerPad.receiveShadow = true;
  e.root.add(innerPad);

  // Low outer horseshoe ring of sandbags (deliberately low to showcase the iconic cross-base!)
  const bagCount = 14;
  for (let i = 0; i < bagCount; i++) {
    const t = i / (bagCount - 1) - 0.5;
    const theta = t * 4.3;
    const r = 2.06 + (i % 2 === 0 ? 0.02 : -0.02);
    addSculptedSandbag(
      e.root,
      Math.sin(theta) * r,
      0.20,
      Math.cos(theta) * r,
      theta,
      0.38,
      0.16,
      i % 2 === 0 ? bagMat : bagAltMat,
      0.03,
      ((i % 3) - 1) * 0.03
    );
  }
  // Low flank-cheek second-course bags only on far left/right flanks
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const theta = side * (1.28 + k * 0.44);
      addSculptedSandbag(
        e.root,
        Math.sin(theta) * 2.04,
        0.43,
        Math.cos(theta) * 2.04,
        theta,
        0.34,
        0.145,
        k % 2 === 0 ? bagAltMat : bagMat,
        -0.04,
        0
      );
    }
  }

  // --- Iconic Cruciform Sonderanhänger 202 Cross-Shaped Steel Outrigger Base ---
  const baseHub = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.30, 12), darkGunMat);
  baseHub.position.y = 0.24;
  baseHub.castShadow = true;
  baseHub.receiveShadow = true;
  e.root.add(baseHub);

  const azimuthRing = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.52, 0.08, 16), steelMat);
  azimuthRing.position.y = 0.41;
  e.root.add(azimuthRing);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6), steelMat);
    bolt.position.set(Math.sin(ba) * 0.46, 0.455, Math.cos(ba) * 0.46);
    e.root.add(bolt);
  }

  // 4 heavy I-beam outrigger arms at 90° (45° X-layout for dramatic 3/4 readability!)
  for (let armIdx = 0; armIdx < 4; armIdx++) {
    const angle = armIdx * (Math.PI / 2) + Math.PI / 4;
    const arm = new THREE.Group();
    arm.rotation.y = angle;
    e.root.add(arm);

    // Folding hinge knuckle where outrigger meets central cruciform hub
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.24), darkGunMat);
    knuckle.position.set(0, 0.24, 0.62);
    knuckle.castShadow = true;
    arm.add(knuckle);

    // Heavy riveted I-beam web + upper & lower wide steel flanges
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 1.12), darkGunMat);
    web.position.set(0, 0.23, 1.18);
    web.castShadow = true;
    arm.add(web);

    const topFlange = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.042, 1.16), gunMat);
    topFlange.position.set(0, 0.32, 1.18);
    topFlange.castShadow = true;
    arm.add(topFlange);

    const botFlange = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.042, 1.16), darkGunMat);
    botFlange.position.set(0, 0.145, 1.18);
    arm.add(botFlange);

    // Ribbed I-beam stiffeners along both sides of web
    for (const sz of [0.86, 1.16, 1.46]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.032), steelMat);
      rib.position.set(0, 0.23, sz);
      arm.add(rib);
    }

    // Circular ground leveling spade plate at tip
    const spade = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.06, 12), darkGunMat);
    spade.position.set(0, 0.12, 1.72);
    spade.castShadow = true;
    spade.receiveShadow = true;
    arm.add(spade);

    // Ground anchor stake driven beside spade plate
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.32, 6), steelMat);
    stake.position.set(0.14, 0.22, 1.84);
    stake.rotation.x = 0.25;
    arm.add(stake);

    // Vertical threaded leveling jack housing, screw shaft & T-bar crank handle
    const jackHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.10, 0.26, 10), gunMat);
    jackHousing.position.set(0, 0.27, 1.72);
    jackHousing.castShadow = true;
    arm.add(jackHousing);

    const jackScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.56, 10), steelMat);
    jackScrew.position.set(0, 0.42, 1.72);
    jackScrew.castShadow = true;
    arm.add(jackScrew);

    const tBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), steelMat);
    tBar.rotation.z = Math.PI / 2;
    tBar.position.set(0, 0.69, 1.72);
    arm.add(tBar);
  }

  // --- Stacked Wicker 88mm Shell Transport Baskets & Standing Brass 88mm Rounds ---
  const addWickerBasket = (parent, x, y, z, rotY) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.88), wickerMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Dark woven hoop rib bands around the wicker transport case
    for (const bz of [-0.34, -0.11, 0.11, 0.34]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.585, 0.255, 0.045), wickerRimMat);
      band.position.z = bz;
      g.add(band);
    }

    // 3 protruding brass 88mm cartridge bases visible in the open front end of the basket
    for (const sx of [-0.16, 0, 0.16]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 10), brassMat);
      base.rotation.x = Math.PI / 2;
      base.position.set(sx, 0, 0.445);
      g.add(base);
    }

    // Side carrying handles
    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 5, 10, Math.PI), wickerRimMat);
      handle.rotation.z = side * (Math.PI / 2);
      handle.position.set(side * 0.29, 0.02, 0);
      g.add(handle);
    }
    parent.add(g);
  };

  addWickerBasket(e.root, 0.56, 0.22, -1.36, 0.26);
  addWickerBasket(e.root, 0.58, 0.46, -1.34, 0.14);

  // 4 gleaming standing brass-cased 88mm PzGr. 39 rounds beside the wicker baskets
  const shellPositions = [
    [-0.14, -1.46],
    [0.02, -1.52],
    [-0.06, -1.34],
    [0.14, -1.38],
  ];
  for (const [sx, sz] of shellPositions) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.03, 10), brassMat);
    rim.position.set(sx, 0.125, sz);
    e.root.add(rim);

    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.054, 0.52, 10), brassMat);
    casing.position.set(sx, 0.39, sz);
    casing.castShadow = true;
    e.root.add(casing);

    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 10), warheadMat);
    warhead.position.set(sx, 0.77, sz);
    warhead.castShadow = true;
    e.root.add(warhead);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.035, 10), shellBandMat);
    band.position.set(sx, 0.67, sz);
    e.root.add(band);
  }

  // Rear-left steel accessory crate
  const accBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.36), darkGunMat);
  accBox.position.set(-0.62, 0.24, -1.44);
  accBox.rotation.y = -0.3;
  accBox.castShadow = true;
  e.root.add(accBox);

  // --- Rotating e.turret (mounted on central cylindrical pedestal pivot) ---
  e.turret.position.set(0, 0, 0);
  e.root.add(e.turret);

  // Turntable bearing ring & heavy tapered pedestal column
  const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.1, 16), darkGunMat);
  turntable.position.y = 0.49;
  e.turret.add(turntable);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.40, 0.72, 14), gunMat);
  pedestal.position.y = 0.88;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  e.turret.add(pedestal);

  // Twin vertical cast trunnion side cheeks rising cleanly to the 88mm gun trunnion axis (y = 1.52)
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.48), gunMat);
    cheek.position.set(side * 0.25, 1.32, 0.04);
    cheek.castShadow = true;
    e.turret.add(cheek);

    const trunnionCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 12), steelMat);
    trunnionCap.rotation.z = Math.PI / 2;
    trunnionCap.position.set(side * 0.26, 1.52, 0.08);
    e.turret.add(trunnionCap);

    // Pneumatic equilibrator cylinder leaning forward beside each trunnion cheek
    const eqCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.58, 10), darkGunMat);
    eqCyl.position.set(side * 0.28, 1.06, 0.24);
    eqCyl.rotation.x = 0.34;
    e.turret.add(eqCyl);
  }

  // --- Armored Operator Seat, Twin Handwheels & Brass-Dial Gunner Sights (Left Flank) ---
  const seatBracket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.72), darkGunMat);
  seatBracket.position.set(-0.34, 0.88, -0.30);
  seatBracket.rotation.y = 0.36;
  e.turret.add(seatBracket);

  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.26, 8), steelMat);
  seatPost.position.set(-0.46, 0.88, -0.58);
  e.turret.add(seatPost);

  const seatPan = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.36), darkGunMat);
  seatPan.position.set(-0.46, 0.98, -0.58);
  seatPan.castShadow = true;
  e.turret.add(seatPan);

  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.32), leatherMat);
  seatCushion.position.set(-0.46, 1.02, -0.58);
  e.turret.add(seatCushion);

  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.30, 0.05), darkGunMat);
  seatBack.position.set(-0.46, 1.15, -0.76);
  seatBack.rotation.x = -0.14;
  seatBack.castShadow = true;
  e.turret.add(seatBack);

  const footRest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.14), steelMat);
  footRest.position.set(-0.46, 0.66, -0.22);
  e.turret.add(footRest);

  // Twin elevation & traverse spoked handwheels right in front of the Badger gunner
  addSpokedHandwheel(e.turret, -0.34, 1.28, -0.14, 0.135, steelMat, 'x');
  addSpokedHandwheel(e.turret, -0.52, 1.18, -0.22, 0.115, steelMat, 'z');

  // Brass-dial gunner sight assembly (Flakzielfernrohr) on left flank
  const sightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.42, 8), steelMat);
  sightPillar.position.set(-0.46, 1.32, 0.04);
  e.turret.add(sightPillar);

  for (const [dx, dy, dz] of [[-0.46, 1.48, 0.04], [-0.34, 1.40, 0.02]]) {
    const dialCase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.038, 12), darkGunMat);
    dialCase.rotation.x = Math.PI / 2;
    dialCase.position.set(dx, dy, dz);
    e.turret.add(dialCase);

    const brassDial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.042, 12), brassMat);
    brassDial.rotation.x = Math.PI / 2;
    brassDial.position.set(dx, dy, dz);
    e.turret.add(brassDial);
  }

  const opticTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.36, 10), barrelMat);
  opticTube.rotation.x = Math.PI / 2;
  opticTube.position.set(-0.46, 1.56, 0.14);
  e.turret.add(opticTube);

  // Right-side elevation gear housing & secondary loader brass dial
  const gearBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.24), darkGunMat);
  gearBox.position.set(0.36, 1.24, 0.02);
  e.turret.add(gearBox);

  const rightDial = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 12), brassMat);
  rightDial.rotation.z = Math.PI / 2;
  rightDial.position.set(0.45, 1.28, 0.04);
  e.turret.add(rightDial);

  // --- Iconic 8.8 cm FlaK 36 Multi-Angled Armored Gun Shield ---
  // Sloped backward at ~24° with upper-left optical cutout, folding visor, side wing flanges, rivets & Balkenkreuz!
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 1.38, 0.44);
  shieldGroup.rotation.x = -0.34;
  e.turret.add(shieldGroup);

  // Right main shield wing (solid sloped armor plate)
  const rightMain = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.16, 0.055), gunMat);
  rightMain.position.set(0.55, 0.04, 0);
  rightMain.castShadow = true;
  rightMain.receiveShadow = true;
  shieldGroup.add(rightMain);

  // Right lower hinged skirt apron
  const rightApron = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.05), darkGunMat);
  rightApron.position.set(0.55, -0.68, -0.05);
  rightApron.rotation.x = 0.28;
  rightApron.castShadow = true;
  shieldGroup.add(rightApron);

  // Left main shield wing built around the characteristic UPPER-LEFT OPTICAL CUTOUT!
  // Lower left main plate (below optical cutout)
  const leftLower = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.055), gunMat);
  leftLower.position.set(-0.55, -0.18, 0);
  leftLower.castShadow = true;
  leftLower.receiveShadow = true;
  shieldGroup.add(leftLower);

  // Left lower hinged skirt apron
  const leftApron = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.05), darkGunMat);
  leftApron.position.set(-0.55, -0.68, -0.05);
  leftApron.rotation.x = 0.28;
  leftApron.castShadow = true;
  shieldGroup.add(leftApron);

  // Left outer cheek beside optical cutout + inner bridge strip + upper brow above cutout
  const leftOuterCheek = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.055), gunMat);
  leftOuterCheek.position.set(-0.76, 0.40, 0);
  leftOuterCheek.castShadow = true;
  shieldGroup.add(leftOuterCheek);

  const leftInnerCheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.055), gunMat);
  leftInnerCheek.position.set(-0.29, 0.40, 0);
  shieldGroup.add(leftInnerCheek);

  const leftTopBrow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.055), gunMat);
  leftTopBrow.position.set(-0.50, 0.565, 0);
  shieldGroup.add(leftTopBrow);

  // Steel optical cutout surround frame + hinged folding armored visor tilted open above cutout!
  const cutoutFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.075), steelMat);
  cutoutFrame.position.set(-0.50, 0.19, 0);
  shieldGroup.add(cutoutFrame);

  const foldingVisor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.042), darkGunMat);
  foldingVisor.position.set(-0.50, 0.55, 0.12);
  foldingVisor.rotation.x = -1.12;
  foldingVisor.castShadow = true;
  shieldGroup.add(foldingVisor);

  // Center-lower shield bridge beneath the 88mm gun cradle slot
  const centerLower = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.055), darkGunMat);
  centerLower.position.set(0, -0.32, 0);
  centerLower.castShadow = true;
  shieldGroup.add(centerLower);

  // Swept-back angled armored side wing flanges on both outer edges of the shield
  for (const side of [-1, 1]) {
    const flange = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.08, 0.05), darkGunMat);
    flange.position.set(side * 0.99, 0.02, -0.11);
    flange.rotation.y = side * 0.72;
    flange.castShadow = true;
    shieldGroup.add(flange);

    // Rivet rows running cleanly down front face of main shield plates
    for (let ry = -0.44; ry <= 0.48; ry += 0.23) {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 6), steelMat);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(side * 0.82, ry, 0.035);
      shieldGroup.add(rivet);
    }

    // Rear diagonal tubular steel braces tying the shield back to the pedestal cheeks
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 6), steelMat);
    brace.position.set(side * 0.56, 1.04, 0.24);
    brace.rotation.x = 0.78;
    brace.rotation.z = side * 0.34;
    e.turret.add(brace);
  }

  // Crisp Balkenkreuz stencil flush on the sloped right-front shield face
  addBalkenkreuz(shieldGroup, 0.56, 0.08, 0.038, 0.42, 'front');

  // --- Breech Block, Recoil Cradle & Twin Iconic Above-Barrel Recuperators (y = 1.52) ---
  const breechBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.62), steelMat);
  breechBlock.position.set(0, 1.52, -0.34);
  breechBlock.castShadow = true;
  e.turret.add(breechBlock);

  const breechLever = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 6), steelMat);
  breechLever.rotation.z = Math.PI / 2;
  breechLever.position.set(0.24, 1.58, -0.48);
  e.turret.add(breechLever);

  // Rear loading trough & semi-automatic brass-case ejector rails
  const loadTray = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.46), darkGunMat);
  loadTray.position.set(0, 1.38, -0.82);
  e.turret.add(loadTray);

  for (const side of [-1, 1]) {
    const trayRail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.46), steelMat);
    trayRail.position.set(side * 0.11, 1.44, -0.82);
    e.turret.add(trayRail);
  }

  // Armored recoil cradle housing carrying the barrel through the shield opening
  const recoilCradle = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 1.42), gunMat);
  recoilCradle.position.set(0, 1.47, 0.62);
  recoilCradle.castShadow = true;
  e.turret.add(recoilCradle);

  // TWIN ICONIC CYLINDRICAL RECUPERATOR / RECOIL TUBES MOUNTED ABOVE THE 88MM BARREL!
  for (const side of [-1, 1]) {
    const recup = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 1.44, 14), darkGunMat);
    recup.rotation.x = Math.PI / 2;
    recup.position.set(side * 0.102, 1.75, 0.64);
    recup.castShadow = true;
    e.turret.add(recup);

    // Front domed pneumatic pressure cap & rear brass pressure gauge
    const frontCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), steelMat);
    frontCap.position.set(side * 0.102, 1.75, 1.36);
    e.turret.add(frontCap);

    const rearGauge = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 10), brassMat);
    rearGauge.rotation.x = Math.PI / 2;
    rearGauge.position.set(side * 0.102, 1.75, -0.09);
    e.turret.add(rearGauge);
  }

  // Heavy twin-tube clamping yokes binding the recuperators cleanly onto the cradle
  for (const cz of [0.06, 0.68, 1.24]) {
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.09), steelMat);
    yoke.position.set(0, 1.70, cz);
    e.turret.add(yoke);
  }

  // --- Recoiling e.barrelGroup: Authentic Multi-Section Slender 8.8 cm L/56 Barrel (NO Muzzle Brake!) ---
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  // Section 1: Thick rear barrel jacket sleeve
  const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.132, 1.24, 16), barrelMat);
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.set(0, 1.52, 0.72);
  barrelRear.castShadow = true;
  barrelGroup.add(barrelRear);

  // Step collar 1
  const collar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.122, 0.10, 14), steelMat);
  collar1.rotation.x = Math.PI / 2;
  collar1.position.set(0, 1.52, 1.36);
  barrelGroup.add(collar1);

  // Section 2: Mid barrel section
  const barrelMid = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.104, 1.18, 16), barrelMat);
  barrelMid.rotation.x = Math.PI / 2;
  barrelMid.position.set(0, 1.52, 1.98);
  barrelMid.castShadow = true;
  barrelGroup.add(barrelMid);

  // Step collar 2 (authentic FlaK 36 quick-change liner locking ring!)
  const collar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.09, 14), steelMat);
  collar2.rotation.x = Math.PI / 2;
  collar2.position.set(0, 1.52, 2.58);
  barrelGroup.add(collar2);

  // Section 3: Long slim tapered front section
  const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.086, 1.24, 16), barrelMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0, 1.52, 3.22);
  barrelFront.castShadow = true;
  barrelGroup.add(barrelFront);

  // Clean cylindrical muzzle lip & dark recessed open bore (NO muzzle brake on FlaK 36!)
  addMuzzleLipAndBore(barrelGroup, 0, 1.52, 3.85, 0.072, barrelMat);

  // e.muzzle outside e.barrelGroup, right at the 88mm barrel mouth!
  e.muzzle.position.set(0, 1.52, 3.89);
  e.turret.add(e.muzzle);

  // Grounded Feldgrau gunner torso seated cleanly on the left armored operator seat
  const badgerTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.18, 6, 10), tunicMat);
  badgerTorso.position.set(-0.46, 1.22, -0.58);
  badgerTorso.castShadow = true;
  e.turret.add(badgerTorso);

  const badgerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.24, 5, 8), tunicMat);
  badgerArm.position.set(-0.36, 1.24, -0.34);
  badgerArm.rotation.x = 1.28;
  badgerArm.rotation.z = -0.18;
  e.turret.add(badgerArm);

  // Plush European Badger seated on the left gunner seat behind the armored shield
  addCritterCommander(e.turret, 'badger', 0.84, 1.56, -0.58, -0.46);
}

// ============================================================================
// 3. DUG-IN PANTHERTURM CONCRETE BUNKER (`pantherturm`, radius ~2.35)
//    Buried Regelbau / Ostwall reinforced concrete foundation + earth berm,
//    armored rear access hatch & vent pipe, full KV-2/Panther-grade Ausf. G
//    turret with chin mantlet, 7.5cm KwK 42 L/70 & Bandit Raccoon commander!
// ============================================================================
export function buildPantherturmBunker(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x8e835f, {
      camo: 'late_tri',
      roughness: 0.68,
      metalness: 0.22,
    })
  );
  // Subtle late-war Zimmerit anti-magnetic paste ridge relief on the Panther turret armor
  mainMat.bumpMap = getZimmeritBumpTexture();
  mainMat.bumpScale = 0.018;

  const darkMat = e._track(makeStyledMaterial(0x5b553d, { roughness: 0.74, metalness: 0.26 }));
  const concreteMat = e._track(createWeatheredConcreteMaterial(0x919087, { roughness: 0.92 }));
  const concreteDarkMat = e._track(createWeatheredConcreteMaterial(0x6e6d66, { roughness: 0.95 }));
  const bagMat = e._track(makeStyledMaterial(0x9e8c67, { roughness: 0.93 }));
  const bagAltMat = e._track(makeStyledMaterial(0x877653, { roughness: 0.95 }));

  const steelMat = makeStyledMaterial(0x3a3f42, { roughness: 0.54, metalness: 0.48 });
  const trackLinkMat = makeStyledMaterial(0x31302d, { roughness: 0.88, metalness: 0.38 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });
  const earthMat = makeStyledMaterial(0x4a3f2f, { roughness: 0.96 });
  const grassMat = makeStyledMaterial(0x4b5c37, { roughness: 0.92, flatShading: true });
  const camoNetMat = makeStyledMaterial(0x55623d, { roughness: 0.94, flatShading: true });
  const woodMat = makeStyledMaterial(0x6d4c2d, { roughness: 0.9 });

  // --- Static e.root base: Buried Regelbau / Ostwall Concrete Bunker + Sloped Earth Berm ---
  // Sloped dark-earth & grass berm emerging from ground level (y = 0..0.52)
  const bermBot = makeOctagonXZ(2.38, 2.38, 0.66);
  const bermTop = makeOctagonXZ(1.78, 1.78, 0.64);
  const bermMesh = new THREE.Mesh(
    withPlanarUVs(createLoftedArmorGeo(bermBot, bermTop, 0.52), 0.32),
    earthMat
  );
  bermMesh.castShadow = true;
  bermMesh.receiveShadow = true;
  e.root.add(bermMesh);

  // Heavy weathered octagonal/beveled reinforced-concrete bunker collar (y = 0.08..0.68)
  const bunkBot = makeOctagonXZ(1.86, 1.88, 0.62);
  const bunkTop = makeOctagonXZ(1.58, 1.60, 0.62);
  const bunkerBody = new THREE.Mesh(
    withPlanarUVs(createLoftedArmorGeo(bunkBot, bunkTop, 0.60), 0.36),
    concreteMat
  );
  bunkerBody.position.y = 0.08;
  bunkerBody.castShadow = true;
  bunkerBody.receiveShadow = true;
  e.root.add(bunkerBody);

  // Upper beveled concrete roof apron slab directly under the Panther turret ring
  const apronBot = makeOctagonXZ(1.48, 1.50, 0.64);
  const apronTop = makeOctagonXZ(1.36, 1.38, 0.64);
  const roofApron = new THREE.Mesh(
    withPlanarUVs(createLoftedArmorGeo(apronBot, apronTop, 0.08), 0.4),
    concreteDarkMat
  );
  roofApron.position.y = 0.62;
  roofApron.receiveShadow = true;
  e.root.add(roofApron);

  // Heavy bolted circular steel Pantherturm turret adapter ring (Betonsockel flange)
  const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.12, 0.085, 24), steelMat);
  turretRing.position.set(0, 0.70, 0.04);
  turretRing.receiveShadow = true;
  e.root.add(turretRing);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 6), darkMat);
    bolt.position.set(Math.sin(a) * 1.07, 0.72, 0.04 + Math.cos(a) * 1.07);
    e.root.add(bolt);
  }

  // Recessed reinforced-concrete armored rear access hatch & entrance alcove (-Z rear face)
  const alcoveGroup = new THREE.Group();
  alcoveGroup.position.set(0, 0, -1.72);
  e.root.add(alcoveGroup);

  for (const side of [-1, 1]) {
    const cheekWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 0.62), concreteDarkMat);
    cheekWall.position.set(side * 0.44, 0.30, -0.14);
    cheekWall.castShadow = true;
    cheekWall.receiveShadow = true;
    alcoveGroup.add(cheekWall);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.56), concreteMat);
  lintel.position.set(0, 0.59, -0.06);
  lintel.castShadow = true;
  alcoveGroup.add(lintel);

  // Recessed armored steel blast door with heavy hinges & locking dog handles
  const blastDoor = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.48, 0.07), steelMat);
  blastDoor.position.set(0, 0.28, -0.02);
  alcoveGroup.add(blastDoor);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.52, 0.04), darkMat);
  doorFrame.position.set(0, 0.28, 0.01);
  alcoveGroup.add(doorFrame);

  for (const hy of [0.18, 0.38]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.05), darkMat);
    hinge.position.set(-0.27, hy, -0.05);
    alcoveGroup.add(hinge);
  }
  const lockLever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.045), darkMat);
  lockLever.position.set(0.20, 0.28, -0.065);
  alcoveGroup.add(lockLever);

  // Armored steel ventilation pipe with mushroom rain cowl on rear-right concrete corner
  const ventBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.09, 12), concreteDarkMat);
  ventBase.position.set(1.12, 0.70, -0.96);
  e.root.add(ventBase);

  const ventPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.46, 12), steelMat);
  ventPipe.position.set(1.12, 0.94, -0.96);
  ventPipe.castShadow = true;
  e.root.add(ventPipe);

  const ventCap = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.10, 12), darkMat);
  ventCap.position.set(1.12, 1.20, -0.96);
  ventCap.castShadow = true;
  e.root.add(ventCap);

  // Beveled concrete retaining blocks & timber revetment beams along the sloped earth berm
  for (const side of [-1, 1]) {
    const retBlock = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.42), concreteDarkMat);
    retBlock.position.set(side * 1.62, 0.24, 1.02);
    retBlock.rotation.y = side * 0.56;
    retBlock.castShadow = true;
    retBlock.receiveShadow = true;
    e.root.add(retBlock);

    // Braced timber revetment logs anchoring the side earth berm
    for (let logIdx = 0; logIdx < 2; logIdx++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.092, 1.28, 8), woodMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(side * (1.88 + logIdx * 0.12), 0.22 - logIdx * 0.08, -0.08);
      log.castShadow = true;
      e.root.add(log);
    }
    for (const pz of [-0.52, 0.36]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.52, 7), woodMat);
      stake.position.set(side * 2.04, 0.24, pz);
      stake.rotation.z = side * 0.14;
      e.root.add(stake);
    }
  }

  // Low perimeter sandbag collar hugging the front/flank concrete shoulder (strictly below y = 0.72!)
  const collarBags = 9;
  for (let i = 0; i < collarBags; i++) {
    const t = i / (collarBags - 1) - 0.5;
    const theta = t * 3.1; // Front + front-flanks arc
    const r = 1.62 + (i % 2 === 0 ? 0.03 : -0.02);
    addSculptedSandbag(
      e.root,
      Math.sin(theta) * r,
      0.55,
      Math.cos(theta) * r,
      theta,
      0.38,
      0.145,
      i % 2 === 0 ? bagMat : bagAltMat,
      0.16,
      0
    );
  }

  // Subtle draped camo-netting patches & low grass tufts on outer earth berm shoulders
  const foliageSpots = [
    [-1.78, 0.36, 1.22, 0.42],
    [1.82, 0.34, 1.18, 0.38],
    [-1.96, 0.30, -0.88, 0.44],
    [1.88, 0.32, -1.04, 0.40],
    [0.0, 0.32, 2.04, 0.36],
  ];
  for (let f = 0; f < foliageSpots.length; f++) {
    const [fx, fy, fz, fr] = foliageSpots[f];
    const tuft = new THREE.Mesh(
      new THREE.DodecahedronGeometry(fr, 0),
      f % 2 === 0 ? grassMat : camoNetMat
    );
    tuft.scale.set(1.25, 0.52, 1.1);
    tuft.position.set(fx, fy, fz);
    tuft.rotation.y = f * 1.1;
    tuft.castShadow = true;
    e.root.add(tuft);
  }

  // --- Rotating e.turret: Full KV-2/Panther-grade Panther Ausf. G Turret (flush at y = 0.72) ---
  e.turret.position.set(0, 0.72, 0.04);
  e.root.add(e.turret);

  const tBot = [
    [-0.64, -1.16],
    [0.64, -1.16],
    [0.92, 0.16],
    [0.68, 1.04],
    [-0.68, 1.04],
    [-0.92, 0.16],
  ];
  const tTop = [
    [-0.48, -1.04],
    [0.48, -1.04],
    [0.68, 0.14],
    [0.54, 0.92],
    [-0.54, 0.92],
    [-0.68, 0.14],
  ];
  const tHeight = 0.82;
  const tMesh = new THREE.Mesh(withPlanarUVs(createLoftedArmorGeo(tBot, tTop, tHeight)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Crisp Balkenkreuz emblems flush on the forward portion of both sloped Panther turret cheeks
  addSlopedFaceBalkenkreuz(e.turret, tBot[1], tBot[2], tTop[1], tTop[2], tHeight, 1, 0.38, 0.28);
  addSlopedFaceBalkenkreuz(e.turret, tBot[5], tBot[0], tTop[5], tTop[0], tHeight, -1, 0.38, 0.28);

  // Spare Panther track links hung flush on steel racks aft of the Balkenkreuz on both sloped cheeks
  const cheekSpecs = [
    { botA: tBot[1], botB: tBot[2], topA: tTop[1], topB: tTop[2], sign: 1 },
    { botA: tBot[5], botB: tBot[0], topA: tTop[5], topB: tTop[0], sign: -1 },
  ];
  for (const cs of cheekSpecs) {
    const { center, uVec, normal, quat } = computeFaceFrame(
      cs.botA,
      cs.botB,
      cs.topA,
      cs.topB,
      tHeight,
      cs.sign
    );
    const rackGroup = new THREE.Group();
    rackGroup.position
      .copy(center)
      .addScaledVector(normal, 0.036)
      .addScaledVector(uVec, cs.sign * 0.26);
    rackGroup.quaternion.copy(quat);
    e.turret.add(rackGroup);

    const hangerBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.045), steelMat);
    hangerBar.position.set(0, 0.19, 0);
    rackGroup.add(hangerBar);

    for (let k = -1; k <= 1; k++) {
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.055), trackLinkMat);
      link.position.set(k * 0.19, 0.0, 0);
      link.castShadow = true;
      rackGroup.add(link);

      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.072), steelMat);
      cleat.position.set(k * 0.19, 0.04, 0.008);
      rackGroup.add(cleat);
    }
  }

  // Authentic Panther Ausf. G rounded cast cylindrical gun mantlet WITH anti-shot-trap flat chin!
  const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.28, 16), darkMat);
  mantlet.rotation.z = Math.PI / 2;
  mantlet.position.set(0, 0.42, 1.08);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const chin = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 0.32), darkMat);
  chin.position.set(0, 0.18, 1.12);
  chin.castShadow = true;
  e.turret.add(chin);

  // Coaxial MG 34 barrel port & binocular gunner sight apertures on the mantlet
  const coaxPort = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.16, 8), steelMat);
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(0.32, 0.44, 1.44);
  e.turret.add(coaxPort);

  for (const ox of [-0.36, -0.24]) {
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 8), slitMat);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(ox, 0.48, 1.44);
    e.turret.add(optic);
  }

  // Turret corner lifting lugs + roof ventilator dome + Nahverteidigungswaffe close-defense port
  for (const [lx, lz] of [[-0.44, -0.96], [0.44, -0.96], [-0.48, 0.8], [0.48, 0.8]]) {
    const lug = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 10), steelMat);
    lug.position.set(lx, 0.85, lz);
    e.turret.add(lug);
  }

  const ventFan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.07, 12), darkMat);
  ventFan.position.set(0.18, 0.85, 0.28);
  e.turret.add(ventFan);

  const closeDef = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 10), steelMat);
  closeDef.position.set(0.30, 0.85, -0.24);
  e.turret.add(closeDef);

  // Rear circular turret escape hatch + pistol port plug on sloped rear turret wall
  const rearHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.06, 14), darkMat);
  rearHatch.rotation.x = Math.PI / 2 + 0.15;
  rearHatch.position.set(0, 0.42, -1.11);
  e.turret.add(rearHatch);

  const hatchHinge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.06), steelMat);
  hatchHinge.position.set(0.22, 0.42, -1.12);
  e.turret.add(hatchHinge);

  // Commander cupola with 7 armored periscope blocks & open hinged hatch lid
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.22, 14), darkMat);
  cupola.position.set(-0.28, 0.90, -0.32);
  cupola.castShadow = true;
  e.turret.add(cupola);
  addCupolaDetails(e.turret, -0.28, 0.90, -0.32, 0.35, 0.22, darkMat, slitMat, 7);

  const cupolaLid = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.045, 14), darkMat);
  cupolaLid.position.set(-0.28, 1.06, -0.68);
  cupolaLid.rotation.x = -1.22;
  e.turret.add(cupolaLid);

  // Armored barrel collar
  const gunCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.44, 14), darkMat);
  gunCollar.rotation.x = Math.PI / 2;
  gunCollar.position.set(0, 0.44, 1.38);
  e.turret.add(gunCollar);

  // --- Recoiling e.barrelGroup: Long Slender 7.5 cm KwK 42 L/70 + Double-Baffle Muzzle Brake ---
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.132, 3.35, 14), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.44, 2.75);
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0.44, 4.46, 1.0, steelMat);

  // e.muzzle outside e.barrelGroup, precisely at the muzzle brake tip!
  e.muzzle.position.set(0, 0.44, 4.68);
  e.turret.add(e.muzzle);

  // Plush Bandit Raccoon peeking cleanly from the Pantherturm cupola
  addCritterCommander(e.turret, 'raccoon', 0.9, 1.15, -0.32, -0.28);
}
