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
// 2. 8.8 CM FLAK 36 ANTI-TANK EMPLACEMENT (`flak88`, full-scale cruciform span 4.50)
//    100% pure unshielded 8.8 cm FlaK 36 on full-scale cruciform Kreuzlafette
//    cross-base (4.50 span) with 4 riveted I-beam outriggers, leveling jacks &
//    spades, tall open-frame pedestal & trunnion cheeks, leaning equilibrators,
//    twin gunner stations with brass Kommandogerät dials & handwheels, twin
//    above-barrel recuperators, slender 4.25-unit L/56 barrel & Badger gunner!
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
  const brightSteelMat = makeStyledMaterial(0x6b7278, { roughness: 0.36, metalness: 0.72 });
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
  const dialFaceMat = makeStyledMaterial(0xf0e4c2, { roughness: 0.55, metalness: 0.12 });

  // --- Static e.root base: circular packed-earth revetment + low outer sandbag ring ---
  const outerPad = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.88, 0.10, 32), earthMat);
  outerPad.position.y = 0.05;
  outerPad.receiveShadow = true;
  e.root.add(outerPad);

  const innerPad = new THREE.Mesh(new THREE.CylinderGeometry(2.40, 2.46, 0.04, 28), earthInnerMat);
  innerPad.position.y = 0.095;
  innerPad.receiveShadow = true;
  e.root.add(innerPad);

  // Low outer ring of sculpted sandbags (r = 2.62, single low course so cruciform base is 100% visible!)
  const bagCount = 16;
  for (let i = 0; i < bagCount; i++) {
    const t = i / (bagCount - 1) - 0.5;
    const theta = t * 4.55; // Open rear entry gap around -Z
    const r = 2.62 + (i % 2 === 0 ? 0.02 : -0.015);
    addSculptedSandbag(
      e.root,
      Math.sin(theta) * r,
      0.19,
      Math.cos(theta) * r,
      theta,
      0.42,
      0.145,
      i % 2 === 0 ? bagMat : bagAltMat,
      0.03,
      ((i % 3) - 1) * 0.03
    );
  }
  // A few low second-course flank bags only on far left/right sides
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const theta = side * (1.36 + k * 0.42);
      addSculptedSandbag(
        e.root,
        Math.sin(theta) * 2.60,
        0.40,
        Math.cos(theta) * 2.60,
        theta,
        0.38,
        0.135,
        k % 2 === 0 ? bagAltMat : bagMat,
        -0.04,
        0
      );
    }
  }

  // --- Full-Scale Cruciform Kreuzlafette Cross-Base (4.50 units tip-to-tip, r = 2.25!) ---
  // Heavy octagonal central azimuth hub (flat faces aligned directly with the 45° X-arms)
  const baseHub = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.36, 8), darkGunMat);
  baseHub.position.y = 0.26;
  baseHub.rotation.y = Math.PI / 8;
  baseHub.castShadow = true;
  baseHub.receiveShadow = true;
  e.root.add(baseHub);

  // Bolted steel azimuth bearing ring at y = 0.48
  const azimuthRing = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.60, 0.08, 20), steelMat);
  azimuthRing.position.y = 0.48;
  azimuthRing.receiveShadow = true;
  e.root.add(azimuthRing);

  for (let b = 0; b < 16; b++) {
    const ba = (b / 16) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 6), brightSteelMat);
    bolt.position.set(Math.sin(ba) * 0.54, 0.525, Math.cos(ba) * 0.54);
    e.root.add(bolt);
  }

  // 4 massive riveted I-beam outrigger arms at 45° X-angles extending out to r = 2.25 (4.50 span!)
  for (let armIdx = 0; armIdx < 4; armIdx++) {
    const angle = armIdx * (Math.PI / 2) + Math.PI / 4;
    const arm = new THREE.Group();
    arm.rotation.y = angle;
    e.root.add(arm);

    // Heavy folding hinge knuckle at hub (r = 0.72) with horizontal steel pivot pin
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.26), darkGunMat);
    knuckle.position.set(0, 0.25, 0.72);
    knuckle.castShadow = true;
    knuckle.receiveShadow = true;
    arm.add(knuckle);

    const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.46, 10), brightSteelMat);
    hingePin.rotation.z = Math.PI / 2;
    hingePin.position.set(0, 0.27, 0.72);
    arm.add(hingePin);

    // Deep riveted steel I-beam web + upper & lower wide flanges (length = 1.48, z = 0.74..2.22)
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.20, 1.48), darkGunMat);
    web.position.set(0, 0.25, 1.48);
    web.castShadow = true;
    web.receiveShadow = true;
    arm.add(web);

    const topFlange = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.048, 1.50), gunMat);
    topFlange.position.set(0, 0.36, 1.48);
    topFlange.castShadow = true;
    topFlange.receiveShadow = true;
    arm.add(topFlange);

    const botFlange = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.048, 1.50), darkGunMat);
    botFlange.position.set(0, 0.145, 1.48);
    botFlange.receiveShadow = true;
    arm.add(botFlange);

    // Vertical web stiffener ribs & upper flange rivet rows
    for (const sz of [0.96, 1.28, 1.60, 1.92]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.18, 0.036), steelMat);
      rib.position.set(0, 0.25, sz);
      arm.add(rib);

      for (const rx of [-0.115, 0.115]) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6), steelMat);
        rivet.position.set(rx, 0.39, sz);
        arm.add(rivet);
      }
    }

    // End foot box housing capping the I-beam tip around the leveling jack (z = 2.22)
    const endCollar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.28), gunMat);
    endCollar.position.set(0, 0.25, 2.20);
    endCollar.castShadow = true;
    arm.add(endCollar);

    // Big circular ground leveling spade plate at r = 2.22
    const spade = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.065, 14), darkGunMat);
    spade.position.set(0, 0.125, 2.22);
    spade.castShadow = true;
    spade.receiveShadow = true;
    arm.add(spade);

    // Heavy vertical threaded leveling jack housing (height = 0.72), screw shaft & T-bar crank handle
    const jackHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.34, 12), gunMat);
    jackHousing.position.set(0, 0.32, 2.22);
    jackHousing.castShadow = true;
    arm.add(jackHousing);

    const jackScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.72, 10), brightSteelMat);
    jackScrew.position.set(0, 0.48, 2.22);
    jackScrew.castShadow = true;
    arm.add(jackScrew);

    const jackCap = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.055, 8), steelMat);
    jackCap.position.set(0, 0.83, 2.22);
    arm.add(jackCap);

    const tBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8), steelMat);
    tBar.rotation.z = Math.PI / 2;
    tBar.position.set(0, 0.83, 2.22);
    tBar.castShadow = true;
    arm.add(tBar);

    // Twin driven steel ground anchor stakes flanking the spade plate (kept cleanly inside sandbag ring)
    for (const sx of [-1, 1]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.38, 6), steelMat);
      stake.position.set(sx * 0.22, 0.25, 2.12);
      stake.rotation.z = -sx * 0.16;
      stake.castShadow = true;
      arm.add(stake);
    }
  }

  // --- Authentic Ground Props on e.root (rear quadrant, cleanly clear of the 45° cross arms) ---
  const addWickerBasket = (parent, x, y, z, rotY) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.96), wickerMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Dark woven hoop rib bands around the wicker Patronenkorb transport basket
    for (const bz of [-0.38, -0.13, 0.13, 0.38]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.645, 0.275, 0.048), wickerRimMat);
      band.position.z = bz;
      g.add(band);
    }

    // 3 protruding brass 88mm cartridge bases visible in BOTH open ends of the basket
    for (const ez of [-0.485, 0.485]) {
      for (const sx of [-0.18, 0, 0.18]) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 10), brassMat);
        base.rotation.x = Math.PI / 2;
        base.position.set(sx, 0, ez);
        g.add(base);
      }
    }

    // Side carrying handles
    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.013, 5, 10, Math.PI), wickerRimMat);
      handle.rotation.z = side * (Math.PI / 2);
      handle.position.set(side * 0.32, 0.02, 0);
      g.add(handle);
    }
    parent.add(g);
  };

  addWickerBasket(e.root, 0.68, 0.24, -1.68, 0.28);
  addWickerBasket(e.root, 0.70, 0.50, -1.66, 0.16);

  // 5 tall gleaming standing brass-cased 88mm PzGr. 39 rounds (~0.85 units tall!)
  const shellPositions = [
    [-0.20, -1.74],
    [-0.04, -1.84],
    [0.12, -1.72],
    [-0.12, -1.56],
    [0.06, -1.54],
  ];
  for (const [sx, sz] of shellPositions) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 0.032, 10), brassMat);
    rim.position.set(sx, 0.131, sz);
    e.root.add(rim);

    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.56, 10), brassMat);
    casing.position.set(sx, 0.427, sz);
    casing.castShadow = true;
    e.root.add(casing);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.036, 10), shellBandMat);
    band.position.set(sx, 0.715, sz);
    e.root.add(band);

    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.047, 0.26, 10), warheadMat);
    warhead.position.set(sx, 0.837, sz);
    warhead.castShadow = true;
    e.root.add(warhead);
  }

  // Rear-left dark steel accessory / fuze-setter crate
  const accGroup = new THREE.Group();
  accGroup.position.set(-0.78, 0.28, -1.68);
  accGroup.rotation.y = -0.28;
  e.root.add(accGroup);

  const accBox = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.32, 0.40), darkGunMat);
  accBox.castShadow = true;
  accBox.receiveShadow = true;
  accGroup.add(accBox);

  const accLid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.42), steelMat);
  accLid.position.y = 0.155;
  accGroup.add(accLid);

  for (const lx of [-0.18, 0.18]) {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.035), brightSteelMat);
    clasp.position.set(lx, 0.11, 0.21);
    accGroup.add(clasp);
  }

  // --- Rotating 360° Upper Gun Mount (`e.turret`) — 100% UNSHIELDED 8.8 cm FlaK 36! ---
  e.turret.position.set(0, 0, 0);
  e.root.add(e.turret);

  // Turntable bearing ring & azimuth degree dial band (y = 0.50..0.58)
  const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.54, 0.10, 20), darkGunMat);
  turntable.position.y = 0.54;
  turntable.castShadow = true;
  e.turret.add(turntable);

  const degBand = new THREE.Mesh(new THREE.CylinderGeometry(0.546, 0.546, 0.032, 24), brassMat);
  degBand.position.y = 0.525;
  e.turret.add(degBand);

  // Tall iconic tapered conical/cylindrical pedestal column (r = 0.34..0.48, y = 0.50..1.42)
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 0.90, 18), gunMat);
  pedestal.position.y = 0.97;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  e.turret.add(pedestal);

  const pedestalCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.37, 0.08, 18), darkGunMat);
  pedestalCollar.position.y = 1.42;
  pedestalCollar.castShadow = true;
  e.turret.add(pedestalCollar);

  // Riveted inspection access hatches around pedestal column
  for (let h = 0; h < 3; h++) {
    const ha = h * ((Math.PI * 2) / 3) + Math.PI; // Rear & front-flanks
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.04), darkGunMat);
    hatch.position.set(Math.sin(ha) * 0.41, 0.94, Math.cos(ha) * 0.41);
    hatch.rotation.y = ha;
    e.turret.add(hatch);
  }

  // Front armored pedestal data plate + crisp small front Balkenkreuz
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.30, 0.045), darkGunMat);
  frontPlate.position.set(0, 1.00, 0.415);
  frontPlate.rotation.x = -0.15;
  e.turret.add(frontPlate);
  addBalkenkreuz(frontPlate, 0, 0, 0.026, 0.24, 'front');

  // Heavy saddle base bridging top of pedestal to the twin tall trunnion cheeks
  const forkBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.56), darkGunMat);
  forkBase.position.set(0, 1.48, 0.04);
  forkBase.castShadow = true;
  e.turret.add(forkBase);

  // Twin tall cast-steel trunnion cheeks / fork arms rising cleanly to 88mm trunnion axis at y = 1.88
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.52, 0.52), gunMat);
    cheek.position.set(side * 0.285, 1.68, 0.04);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    e.turret.add(cheek);

    // Cast-steel weight-saving side pocket on each trunnion cheek
    const cheekPocket = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.30, 0.28), darkGunMat);
    cheekPocket.position.set(side * 0.338, 1.66, 0.04);
    e.turret.add(cheekPocket);

    // Circular bolted trunnion bearing cap at y = 1.88
    const trunnionCap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 14), steelMat);
    trunnionCap.rotation.z = Math.PI / 2;
    trunnionCap.position.set(side * 0.295, 1.88, 0.06);
    trunnionCap.castShadow = true;
    e.turret.add(trunnionCap);

    const trunnionPin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.19, 10), brightSteelMat);
    trunnionPin.rotation.z = Math.PI / 2;
    trunnionPin.position.set(side * 0.295, 1.88, 0.06);
    e.turret.add(trunnionPin);

    // Twin iconic leaning tubular spring equilibrators bracing front of pedestal/cheeks up to cradle!
    const eqPivot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.14), steelMat);
    eqPivot.position.set(side * 0.27, 1.16, 0.28);
    e.turret.add(eqPivot);

    const eqOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.50, 12), darkGunMat);
    eqOuter.position.set(side * 0.26, 1.42, 0.38);
    eqOuter.rotation.x = 0.38;
    eqOuter.castShadow = true;
    e.turret.add(eqOuter);

    const eqRod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.32, 10), brightSteelMat);
    eqRod.position.set(side * 0.25, 1.66, 0.48);
    eqRod.rotation.x = 0.38;
    e.turret.add(eqRod);

    const eqUpperLug = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.12), steelMat);
    eqUpperLug.position.set(side * 0.23, 1.79, 0.54);
    e.turret.add(eqUpperLug);
  }

  // Elevation toothed gear sector arc hanging cleanly under cradle between trunnion cheeks
  const elevSector = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.034, 6, 14, Math.PI * 0.55),
    steelMat
  );
  elevSector.rotation.y = Math.PI / 2;
  elevSector.rotation.z = Math.PI * 0.72;
  elevSector.position.set(0, 1.76, 0.06);
  e.turret.add(elevSector);

  // --- Open-Frame Twin Gunner Stations ---
  // 1) LEFT Elevation / Sight Operator Seat (Badger gunner station!)
  const leftSeatArm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.78, 8), darkGunMat);
  leftSeatArm.rotation.order = 'YXZ';
  leftSeatArm.rotation.y = 0.42;
  leftSeatArm.rotation.x = Math.PI / 2 - 0.12;
  leftSeatArm.position.set(-0.42, 1.12, -0.36);
  leftSeatArm.castShadow = true;
  e.turret.add(leftSeatArm);

  const leftSeatBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.54, 8), steelMat);
  leftSeatBrace.rotation.order = 'YXZ';
  leftSeatBrace.rotation.y = 0.42;
  leftSeatBrace.rotation.x = 0.92;
  leftSeatBrace.position.set(-0.44, 0.94, -0.44);
  e.turret.add(leftSeatBrace);

  const leftSeatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.24, 8), steelMat);
  leftSeatPost.position.set(-0.56, 1.12, -0.68);
  e.turret.add(leftSeatPost);

  const leftSeatPan = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.38), darkGunMat);
  leftSeatPan.position.set(-0.56, 1.22, -0.68);
  leftSeatPan.castShadow = true;
  e.turret.add(leftSeatPan);

  const leftSeatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.042, 0.34), leatherMat);
  leftSeatCushion.position.set(-0.56, 1.26, -0.68);
  e.turret.add(leftSeatCushion);

  const leftSeatBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.05), darkGunMat);
  leftSeatBack.position.set(-0.56, 1.44, -0.87);
  leftSeatBack.rotation.x = -0.14;
  leftSeatBack.castShadow = true;
  e.turret.add(leftSeatBack);

  const leftFootHanger = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 6), steelMat);
  leftFootHanger.position.set(-0.56, 1.00, -0.34);
  e.turret.add(leftFootHanger);

  const leftFootRest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.042, 0.16), steelMat);
  leftFootRest.position.set(-0.56, 0.82, -0.32);
  e.turret.add(leftFootRest);

  // Large spoked elevation & traverse handwheels right in front of the Badger gunner
  addSpokedHandwheel(e.turret, -0.38, 1.54, -0.20, 0.16, steelMat, 'x');
  addSpokedHandwheel(e.turret, -0.60, 1.44, -0.30, 0.145, steelMat, 'z');

  // Tall brass Flakzielfernrohr / Kommandogerät clock-face dial sights + binocular optic (left flank)
  const sightBracket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.09), darkGunMat);
  sightBracket.position.set(-0.41, 1.56, 0.04);
  e.turret.add(sightBracket);

  const sightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.56, 10), steelMat);
  sightPillar.position.set(-0.52, 1.66, 0.04);
  sightPillar.castShadow = true;
  e.turret.add(sightPillar);

  // Twin large gleaming brass clock-face range/azimuth indicator dials
  for (const [dx, dy, dz, dr] of [
    [-0.56, 1.78, -0.02, 0.098],
    [-0.42, 1.67, -0.04, 0.084],
  ]) {
    const dialCase = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, 0.048, 14), darkGunMat);
    dialCase.rotation.x = Math.PI / 2;
    dialCase.position.set(dx, dy, dz);
    dialCase.castShadow = true;
    e.turret.add(dialCase);

    const brassRim = new THREE.Mesh(new THREE.TorusGeometry(dr * 0.9, 0.014, 6, 14), brassMat);
    brassRim.position.set(dx, dy, dz - 0.024);
    e.turret.add(brassRim);

    const dialFace = new THREE.Mesh(new THREE.CylinderGeometry(dr * 0.8, dr * 0.8, 0.052, 14), dialFaceMat);
    dialFace.rotation.x = Math.PI / 2;
    dialFace.position.set(dx, dy, dz);
    e.turret.add(dialFace);

    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, dr * 1.15, 0.014), darkRecessMat);
    needle.position.set(dx, dy + dr * 0.14, dz - 0.03);
    needle.rotation.z = 0.52;
    e.turret.add(needle);
  }

  // Binocular optical sight tubes atop the sight column
  const opticBridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.14), steelMat);
  opticBridge.position.set(-0.52, 1.94, 0.06);
  e.turret.add(opticBridge);

  for (const ox of [-0.57, -0.47]) {
    const opticTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 10), barrelMat);
    opticTube.rotation.x = Math.PI / 2;
    opticTube.position.set(ox, 1.94, 0.12);
    opticTube.castShadow = true;
    e.turret.add(opticTube);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 10), darkRecessMat);
    lens.position.set(ox, 1.94, 0.332);
    e.turret.add(lens);
  }

  // 2) RIGHT Steel Azimuth Gearbox, Crisp Balkenkreuz & Right Traverse / Fuze Seat
  const rightGearBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.46), darkGunMat);
  rightGearBox.position.set(0.41, 1.46, 0.04);
  rightGearBox.castShadow = true;
  e.turret.add(rightGearBox);

  // Crisp small Balkenkreuz stenciled cleanly forward on the armored right gearbox side plate
  addBalkenkreuz(e.turret, 0.538, 1.46, 0.11, 0.24, 'right');

  // Right follow-the-pointer brass azimuth dial & spoked traverse crank wheel (clear of Balkenkreuz)
  const rightDialRim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.045, 12), brassMat);
  rightDialRim.rotation.z = Math.PI / 2;
  rightDialRim.position.set(0.55, 1.66, 0.10);
  e.turret.add(rightDialRim);

  const rightWheelShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 8), steelMat);
  rightWheelShaft.rotation.z = Math.PI / 2;
  rightWheelShaft.position.set(0.52, 1.42, -0.20);
  e.turret.add(rightWheelShaft);

  addSpokedHandwheel(e.turret, 0.59, 1.42, -0.20, 0.15, steelMat, 'x');

  // Right loader / traverse seat bracket, post, cushioned seat & anchored footrest
  const rightSeatArm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.68, 8), darkGunMat);
  rightSeatArm.rotation.order = 'YXZ';
  rightSeatArm.rotation.y = -0.38;
  rightSeatArm.rotation.x = Math.PI / 2 - 0.1;
  rightSeatArm.position.set(0.42, 1.08, -0.26);
  e.turret.add(rightSeatArm);

  const rightSeatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.22, 8), steelMat);
  rightSeatPost.position.set(0.54, 1.08, -0.54);
  e.turret.add(rightSeatPost);

  const rightSeatPan = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.36), darkGunMat);
  rightSeatPan.position.set(0.54, 1.18, -0.54);
  rightSeatPan.castShadow = true;
  e.turret.add(rightSeatPan);

  const rightSeatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.32), leatherMat);
  rightSeatCushion.position.set(0.54, 1.22, -0.54);
  e.turret.add(rightSeatCushion);

  const rightSeatBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.045), darkGunMat);
  rightSeatBack.position.set(0.54, 1.37, -0.72);
  rightSeatBack.rotation.x = -0.14;
  e.turret.add(rightSeatBack);

  const rightFootHanger = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6), steelMat);
  rightFootHanger.position.set(0.54, 0.96, -0.24);
  e.turret.add(rightFootHanger);

  const rightFootRest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.14), steelMat);
  rightFootRest.position.set(0.54, 0.80, -0.24);
  e.turret.add(rightFootRest);

  // --- Heavy Rectangular Horizontal Sliding-Wedge Breech Block & Semi-Auto Loading Trough (y = 1.88) ---
  const breechBlock = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.40, 0.72), steelMat);
  breechBlock.position.set(0, 1.88, -0.45);
  breechBlock.castShadow = true;
  breechBlock.receiveShadow = true;
  e.turret.add(breechBlock);

  // Dark recessed rear breech opening & sliding-wedge vertical slot
  const breechRecess = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.04), darkRecessMat);
  breechRecess.position.set(0, 1.88, -0.805);
  e.turret.add(breechRecess);

  const breechLever = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.32, 8), brightSteelMat);
  breechLever.rotation.z = Math.PI / 2;
  breechLever.position.set(0.28, 1.94, -0.58);
  e.turret.add(breechLever);

  const breechKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), darkGunMat);
  breechKnob.position.set(0.44, 1.94, -0.58);
  e.turret.add(breechKnob);

  // Authentic long rear semi-automatic loading trough & brass-case ejector rails extending to z = -1.25
  const loadTray = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.50), darkGunMat);
  loadTray.position.set(0, 1.72, -1.00);
  loadTray.castShadow = true;
  e.turret.add(loadTray);

  for (const side of [-1, 1]) {
    const trayRail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.13, 0.50), steelMat);
    trayRail.position.set(side * 0.13, 1.79, -1.00);
    e.turret.add(trayRail);
  }

  const ejectorBox = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.34), darkGunMat);
  ejectorBox.position.set(0, 1.65, -0.64);
  e.turret.add(ejectorBox);

  // --- Heavy Armored Recoil Cradle (y = 1.82, z = -0.15..+1.55) ---
  const recoilCradle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 1.70), gunMat);
  recoilCradle.position.set(0, 1.82, 0.70);
  recoilCradle.castShadow = true;
  recoilCradle.receiveShadow = true;
  e.turret.add(recoilCradle);

  // Side cradle slide rails reinforcing the recoil trough
  for (const side of [-1, 1]) {
    const slideRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 1.66), darkGunMat);
    slideRail.position.set(side * 0.19, 1.88, 0.70);
    e.turret.add(slideRail);
  }

  // --- UNMISTAKABLE TWIN PARALLEL ABOVE-BARREL RECUPERATOR / RECOIL CYLINDERS ---
  // (y = 2.18, x = ±0.125, r = 0.088, length = 1.78, z = -0.18..+1.60)
  for (const side of [-1, 1]) {
    const recup = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 1.78, 16), darkGunMat);
    recup.rotation.x = Math.PI / 2;
    recup.position.set(side * 0.125, 2.18, 0.71);
    recup.castShadow = true;
    recup.receiveShadow = true;
    e.turret.add(recup);

    // Domed steel front pneumatic pressure cap + front fill valve nut
    const frontCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), steelMat);
    frontCap.position.set(side * 0.125, 2.18, 1.60);
    e.turret.add(frontCap);

    const valveNut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), brightSteelMat);
    valveNut.rotation.x = Math.PI / 2;
    valveNut.position.set(side * 0.125, 2.18, 1.69);
    e.turret.add(valveNut);

    // Rear brass pressure gauge & check plug
    const rearGauge = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.042, 12), brassMat);
    rearGauge.rotation.x = Math.PI / 2;
    rearGauge.position.set(side * 0.125, 2.18, -0.19);
    e.turret.add(rearGauge);
  }

  // Heavy triple clamping yokes binding both recuperator cylinders cleanly onto the cradle
  for (const cz of [0.02, 0.72, 1.42]) {
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.11), steelMat);
    yoke.position.set(0, 2.09, cz);
    yoke.castShadow = true;
    e.turret.add(yoke);

    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.12), darkGunMat);
    topStrap.position.set(0, 2.27, cz);
    e.turret.add(topStrap);
  }

  // Top indirect-fire / AA auxiliary sight bracket atop the recuperator yokes
  const topSightRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.56), steelMat);
  topSightRail.position.set(0, 2.31, 0.36);
  e.turret.add(topSightRail);

  const topSightRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 6, 12), steelMat);
  topSightRing.position.set(0, 2.38, 0.60);
  e.turret.add(topSightRing);

  // --- Recoiling e.barrelGroup (local (0,0,0) on e.turret): Full-Scale 4.94 m Multi-Section 8.8 cm L/56 Barrel ---
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  // Section 1: Thick rear barrel jacket sleeve (z = 0.05..1.45, r = 0.145 -> 0.130)
  const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.130, 0.145, 1.40, 18), barrelMat);
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.set(0, 1.88, 0.75);
  barrelRear.castShadow = true;
  barrelGroup.add(barrelRear);

  // Quick-change locking collar 1 (z = 1.48)
  const collar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.136, 0.09, 16), steelMat);
  collar1.rotation.x = Math.PI / 2;
  collar1.position.set(0, 1.88, 1.48);
  barrelGroup.add(collar1);

  // Section 2: Tapered mid section (z = 1.50..2.85, r = 0.118 -> 0.102)
  const barrelMid = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.118, 1.35, 18), barrelMat);
  barrelMid.rotation.x = Math.PI / 2;
  barrelMid.position.set(0, 1.88, 2.175);
  barrelMid.castShadow = true;
  barrelGroup.add(barrelMid);

  // Quick-change locking collar 2 (z = 2.88)
  const collar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.100, 0.110, 0.085, 16), steelMat);
  collar2.rotation.x = Math.PI / 2;
  collar2.position.set(0, 1.88, 2.88);
  barrelGroup.add(collar2);

  // Section 3: Slim tapered front tube (z = 2.90..4.28, r = 0.082 -> 0.098)
  const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.098, 1.38, 18), barrelMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0, 1.88, 3.59);
  barrelFront.castShadow = true;
  barrelGroup.add(barrelFront);

  // Crisp cylindrical muzzle lip + dark recessed open bore at z = 4.30 (NO muzzle brake!)
  addMuzzleLipAndBore(barrelGroup, 0, 1.88, 4.30, 0.082, barrelMat);

  // e.muzzle attached directly to e.turret (OUTSIDE e.barrelGroup) right at (0, 1.88, 4.34)
  e.muzzle.position.set(0, 1.88, 4.34);
  e.turret.add(e.muzzle);

  // --- Grounded Feldgrau Gunner Torso + Arms Gripping Handwheels + Plush European Badger ---
  const badgerTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 6, 10), tunicMat);
  badgerTorso.position.set(-0.56, 1.48, -0.68);
  badgerTorso.castShadow = true;
  e.turret.add(badgerTorso);

  // Seated legs extending cleanly from the seat pan down toward the footrest
  for (const lx of [-0.63, -0.49]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 5, 8), tunicMat);
    leg.position.set(lx, 1.12, -0.48);
    leg.rotation.x = 0.72;
    e.turret.add(leg);
  }

  // Right arm reaching forward to grip the elevation handwheel (-0.38, 1.54, -0.20)
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.28, 5, 8), tunicMat);
  rightArm.position.set(-0.46, 1.52, -0.42);
  rightArm.rotation.x = 1.36;
  rightArm.rotation.z = -0.28;
  rightArm.castShadow = true;
  e.turret.add(rightArm);

  // Left arm reaching forward to grip the traverse handwheel (-0.60, 1.44, -0.30)
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.24, 5, 8), tunicMat);
  leftArm.position.set(-0.62, 1.47, -0.46);
  leftArm.rotation.x = 1.40;
  leftArm.rotation.z = 0.14;
  leftArm.castShadow = true;
  e.turret.add(leftArm);

  // Plush European Badger (scale = 0.86) cleanly seated at the open-frame sights (-0.56, 1.84, -0.68)
  addCritterCommander(e.turret, 'badger', 0.86, 1.84, -0.68, -0.56);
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
