import * as THREE from 'three';
import {
  getPlushMaterial,
  getGlossyEyeMaterial,
  getCatchlightMaterial,
  createPlushNoseMesh,
  addSafetyEyes,
  createSculptedPlushEarMesh,
  addPlushNeckScarf,
} from './plushUtils.js';

// ============================================================================
// Module-scope geometry & material caches (reused instantaneously across tanks)
// ============================================================================
let _squirrelHeadGeo = null;
let _squirrelEarCache = null;
let _squirrelTuftGeo = null;
let _squirrelTailGeo = null;

let _owlHeadGeo = null;
let _owlBeakGeo = null;
let _owlEarTuftGeo = null;
let _owlEyeGeos = null;
let _owlEyeMats = null;

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

// ============================================================================
// 1. Woodland Plush Squirrel
// ============================================================================

function getSquirrelHeadGeometry() {
  if (_squirrelHeadGeo) return _squirrelHeadGeo;

  const r0 = 0.31;
  const geo = new THREE.SphereGeometry(r0, 56, 42);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cCoat = new THREE.Color(0xa85224);
  const cCrown = new THREE.Color(0xb85e2c);
  const cDeep = new THREE.Color(0x8c3f18);
  const cCream = new THREE.Color(0xf7ebd6);
  const cMouth = new THREE.Color(0x4b2a1a);
  const cTooth = new THREE.Color(0xfffaf0);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / r0;
    const uy = pos.getY(i) / r0;
    const uz = pos.getZ(i) / r0;

    let x = ux * r0;
    let y = uy * r0;
    let z = uz * r0;

    // Soft rounded crown with plump nut-stuffed lower cheek fullness
    const crownNarrow = Math.max(0, uy) * 0.11;
    const cheekBand = Math.exp(-Math.pow((uy + 0.24) / 0.36, 2));
    const lowerPlump = cheekBand * (0.14 + 0.08 * Math.max(0, uz + 0.2));
    x *= 0.94 - crownNarrow + lowerPlump;
    y *= 0.96;
    z *= 0.97;

    // Prominent soft rounded nut-stuffed cheek puffs
    for (const side of [-1, 1]) {
      const cx = ux - side * 0.62;
      const cy = uy + 0.24;
      const cz = uz - 0.54;
      const cd2 = cx * cx + cy * cy + cz * cz;
      const puff = Math.exp(-cd2 * 5.8);
      x += side * puff * 0.046;
      z += puff * 0.036;
      y -= puff * 0.012;
    }

    // Cute short rounded squirrel muzzle protruding gently along +Z
    if (uz > 0.15) {
      const dy = (uy + 0.14) / 0.48;
      const dx = ux / 0.52;
      const radial2 = dx * dx + dy * dy;
      const muzzleMask =
        Math.exp(-radial2 * 1.65) * Math.pow(Math.max(0, (uz - 0.15) / 0.85), 1.15);

      z += muzzleMask * 0.125;
      x *= 1 - muzzleMask * 0.16;
      y -= muzzleMask * 0.016;
    }

    // Soft recessed plush eye dimples
    for (const side of [-1, 1]) {
      const ex = ux - side * 0.46;
      const ey = uy - 0.16;
      const ez = uz - 0.87;
      const ed2 = ex * ex + ey * ey + ez * ez;
      z -= Math.exp(-ed2 * 24) * 0.025;
    }

    // Subtle plush vertical seam tucked beneath the nose
    if (uz > 0.65 && uy < -0.18 && uy > -0.60) {
      z -= Math.exp(-Math.pow(ux / 0.09, 2)) * 0.011;
    }

    pos.setXYZ(i, x, y, z);

    // Seamless organic vertex-color fur markings
    const crownWarmth = Math.max(0, uy) * 0.65;
    const napeShade = Math.max(0, -uz) * 0.25;
    tmp.copy(cCoat).lerp(cCrown, crownWarmth).lerp(cDeep, napeShade);

    // Creamy-ivory cheek-underside and lower muzzle chin
    const cheekArc = -0.11 + 0.19 * Math.exp(-Math.pow((Math.abs(ux) - 0.62) / 0.42, 2));
    const bridgeDip = -0.15 * Math.exp(-Math.pow(ux / 0.32, 2)) * Math.max(0, uz);
    const furBorderY = cheekArc + bridgeDip;

    const forwardFactor = Math.max(0, Math.min(1, (uz + 0.25) / 0.65));
    const creamBlend = smoothstep01((furBorderY - uy) / 0.16) * forwardFactor;
    tmp.lerp(cCream, creamBlend * 0.96);

    // Subtle pale squirrel eye-ring highlights
    for (const side of [-1, 1]) {
      const ex = ux - side * 0.46;
      const ey = uy - 0.16;
      const ez = uz - 0.87;
      const dist = Math.sqrt(ex * ex + ey * ey + ez * ez);
      const ring = Math.exp(-Math.pow((dist - 0.17) / 0.075, 2)) * Math.max(0, uz);
      tmp.lerp(cCream, ring * 0.42);
    }

    // Tiny stitched squirrel smile & subtle buck-tooth hint under the muzzle
    if (uz > 0.72 && Math.abs(ux) < 0.22) {
      const smileY = -0.34 + Math.pow((Math.abs(ux) - 0.085) * 2.2, 2) * 0.12;
      const distSmile = Math.abs(uy - smileY);
      if (distSmile < 0.022) {
        tmp.lerp(cMouth, (1 - distSmile / 0.022) * 0.58);
      }

      if (Math.abs(ux) < 0.02 && uy < -0.22 && uy > -0.35) {
        tmp.lerp(cMouth, (1 - Math.abs(ux) / 0.02) * 0.42);
      }

      if (Math.abs(ux) < 0.068 && uy < -0.355 && uy > -0.435) {
        const toothEdge =
          Math.max(0, 1 - Math.pow(ux / 0.068, 4)) *
          Math.max(0, 1 - Math.pow((uy + 0.395) / 0.04, 4));
        const toothSplit = Math.exp(-Math.pow(ux / 0.012, 2));
        tmp.lerp(cTooth, toothEdge * 0.82);
        tmp.lerp(cMouth, toothEdge * toothSplit * 0.46);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _squirrelHeadGeo = geo;
  return geo;
}

function getSquirrelEarAsset() {
  if (_squirrelEarCache) return _squirrelEarCache;
  const sample = createSculptedPlushEarMesh({
    height: 0.24,
    width: 0.115,
    thickness: 0.056,
    outerHex: 0xa85224,
    innerHex: 0xf4d8bc,
    taperPow: 0.62,
    tipTaper: 0.66,
    backCurve: 0.022,
    rimHighlightHex: 0xc26a35,
  });
  _squirrelEarCache = { geo: sample.geometry, mat: sample.material };
  return _squirrelEarCache;
}

function getSquirrelEarTuftGeometry() {
  if (_squirrelTuftGeo) return _squirrelTuftGeo;

  const geo = new THREE.SphereGeometry(1, 14, 12);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBase = new THREE.Color(0xa85224);
  const cTip = new THREE.Color(0x7d3512);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const t = (uy + 1) * 0.5;
    const taper = Math.pow(Math.max(0.05, 1 - t * 0.84), 0.72);
    const fluff = 1 + 0.12 * Math.sin(t * Math.PI * 3);
    const x = ux * 0.038 * taper * fluff;
    const y = t * 0.088;
    const z = uz * 0.030 * taper - Math.pow(t, 1.8) * 0.015;

    pos.setXYZ(i, x, y, z);

    tmp.copy(cBase).lerp(cTip, smoothstep01((t - 0.35) / 0.65) * 0.78);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _squirrelTuftGeo = geo;
  return geo;
}

/**
 * High-poly closed plush S-curled squirrel tail sculpted along a smooth Catmull-Rom
 * spine behind the head (compact around z ~ -0.34 so it never clips turret hatches),
 * with vertex-colored chestnut-to-creamy-tip plush shading.
 */
function getSquirrelTailGeometry() {
  if (_squirrelTailGeo) return _squirrelTailGeo;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, -0.19),
    new THREE.Vector3(0, -0.14, -0.32),
    new THREE.Vector3(0, 0.06, -0.38),
    new THREE.Vector3(0, 0.27, -0.31),
    new THREE.Vector3(0, 0.41, -0.37),
    new THREE.Vector3(0, 0.39, -0.46),
  ]);

  const uSegs = 40;
  const vSegs = 24;
  const vertCount = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const cBase = new THREE.Color(0xa85224);
  const cUnder = new THREE.Color(0x883b17);
  const cWarm = new THREE.Color(0xc97336);
  const cCream = new THREE.Color(0xf6ead4);
  const tmp = new THREE.Color();

  const binormal = new THREE.Vector3(1, 0, 0);
  const normal = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();

  let ptr = 0;
  let uvPtr = 0;

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    curve.getPoint(u, pt);
    curve.getTangent(u, tangent).normalize();
    normal.crossVectors(tangent, binormal).normalize();

    // Smooth dome-rounded plush ends + full bushy mid-to-upper swell
    const capProfile = Math.pow(Math.sin(u * Math.PI), 0.42);
    const bushiness = 0.085 + 0.072 * Math.sin(Math.pow(u, 0.78) * Math.PI * 0.92);
    const baseRadius = bushiness * capProfile;

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Gentle plush fur-wave puffiness
      const fluff = 1 + 0.045 * Math.sin(u * Math.PI * 6) * Math.cos(theta * 3);
      const rx = baseRadius * 1.08 * fluff;
      const rn = baseRadius * 0.94 * fluff;

      const vx = pt.x + binormal.x * cosT * rx + normal.x * sinT * rn;
      const vy = pt.y + binormal.y * cosT * rx + normal.y * sinT * rn;
      const vz = pt.z + binormal.z * cosT * rx + normal.z * sinT * rn;

      positions[ptr] = vx;
      positions[ptr + 1] = vy;
      positions[ptr + 2] = vz;

      uvs[uvPtr] = u * 2.5;
      uvs[uvPtr + 1] = v;

      // Chestnut base -> warm honey mid-curl -> creamy frosted plush tip & outer ridge
      tmp.copy(cBase);
      const innerShadow = Math.max(0, -sinT) * (1 - u * 0.5) * 0.45;
      tmp.lerp(cUnder, innerShadow);

      const midWarmth = smoothstep01((u - 0.25) / 0.4) * (1 - smoothstep01((u - 0.72) / 0.22));
      tmp.lerp(cWarm, midWarmth * 0.48);

      const outerFrost = Math.max(0, sinT) * smoothstep01((u - 0.35) / 0.45) * 0.38;
      const tipCream = smoothstep01((u - 0.66) / 0.26);
      tmp.lerp(cCream, Math.min(1, tipCream * 0.94 + outerFrost));

      colors[ptr] = tmp.r;
      colors[ptr + 1] = tmp.g;
      colors[ptr + 2] = tmp.b;

      ptr += 3;
      uvPtr += 2;
    }
  }

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * (vSegs + 1) + j;
      const b = (i + 1) * (vSegs + 1) + j;
      const c = i * (vSegs + 1) + (j + 1);
      const d = (i + 1) * (vSegs + 1) + (j + 1);
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  _squirrelTailGeo = geo;
  return geo;
}

/**
 * Builds a high-poly Jellycat-plush Woodland Squirrel commander head centered at (0,0,0),
 * facing +Z.
 */
export function buildSquirrelHead() {
  const group = new THREE.Group();

  const plushVertexMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.01,
    bumpScale: 0.008,
  });

  // Sculpted plush head
  const head = new THREE.Mesh(getSquirrelHeadGeometry(), plushVertexMat);
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  // Tiny sculpted dark-brown/black plush nose capping the short muzzle
  const nose = createPlushNoseMesh(0.052, 0x1a110e);
  nose.position.set(0, -0.045, 0.415);
  group.add(nose);

  // Big bright glossy dark safety eyes with catchlights
  addSafetyEyes(group, {
    x: 0.138,
    y: 0.048,
    z: 0.258,
    radius: 0.048,
    color: 0x0b0807,
  });

  // Pair of sculpted plush squirrel ears + tiny fluffy russet ear-tip tufts
  const earAsset = getSquirrelEarAsset();
  const tuftGeo = getSquirrelEarTuftGeometry();
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.155, 0.20, -0.045);
    earPivot.rotation.set(-0.08, side * 0.22, -side * 0.22);

    const ear = new THREE.Mesh(earAsset.geo, earAsset.mat);
    ear.castShadow = true;
    ear.receiveShadow = true;
    earPivot.add(ear);

    const tuft = new THREE.Mesh(tuftGeo, plushVertexMat);
    tuft.position.set(0, 0.215, -0.02);
    tuft.rotation.set(-0.12, 0, -side * 0.1);
    tuft.castShadow = true;
    earPivot.add(tuft);

    group.add(earPivot);
  }

  // Signature curled plush squirrel tail rising gracefully behind the head
  const tail = new THREE.Mesh(getSquirrelTailGeometry(), plushVertexMat);
  tail.castShadow = true;
  tail.receiveShadow = true;
  group.add(tail);

  // Cozy scout-olive/tan plush neck scarf
  addPlushNeckScarf(group, {
    y: -0.27,
    radius: 0.21,
    tube: 0.062,
    colorHex: 0x6b6c4a,
    shoulderHex: 0xa85224,
  });

  return group;
}

// ============================================================================
// 2. Artillery Plush Owl
// ============================================================================

function getOwlHeadGeometry() {
  if (_owlHeadGeo) return _owlHeadGeo;

  const r0 = 0.36;
  const geo = new THREE.SphereGeometry(r0, 56, 42);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBase = new THREE.Color(0x7b5536);
  const cWarmCrown = new THREE.Color(0x8e6543);
  const cDapple = new THREE.Color(0x523620);
  const cDisc = new THREE.Color(0xf1e3c8);
  const cDiscShadow = new THREE.Color(0xe1cea9);
  const cBorder = new THREE.Color(0x4d331f);
  const cBrowIvory = new THREE.Color(0xfcf5e6);
  const tmp = new THREE.Color();
  const tmpDisc = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / r0;
    const uy = pos.getY(i) / r0;
    const uz = pos.getZ(i) / r0;

    let x = ux * r0;
    let y = uy * r0;
    let z = uz * r0;

    // Broad plush barn/horned-owl skull with plump feathered lower cheeks
    const crownSoft = Math.max(0, uy) * 0.05;
    const cheekPlump = Math.exp(-Math.pow((uy + 0.22) / 0.45, 2)) * 0.08;
    x *= 1.03 - crownSoft + cheekPlump;
    y *= 0.89;
    z *= 0.95;

    // Extra soft feathered lower-cheek fullness
    for (const side of [-1, 1]) {
      const cx = ux - side * 0.64;
      const cy = uy + 0.28;
      const cz = uz - 0.38;
      const cd2 = cx * cx + cy * cy + cz * cz;
      const cheekFluff = Math.exp(-cd2 * 5.2);
      x += side * cheekFluff * 0.032;
      y -= cheekFluff * 0.01;
      z += cheekFluff * 0.018;
    }

    // Analytic heart-shaped owl facial disc field
    const browDip = 0.22 * (1 - Math.exp(-Math.pow(ux / 0.26, 2)));
    const hx = ux / 0.68;
    const hy = (uy + 0.14 - browDip) / 0.36;
    const rHeart = Math.sqrt(hx * hx + hy * hy);
    const frontMask = smoothstep01((uz - 0.18) / 0.36);

    // Gently sculpted concave heart-shaped facial disc + raised plush border rim
    if (frontMask > 0.001) {
      const discConcave = Math.max(0, 1 - rHeart * rHeart);
      z -= discConcave * frontMask * 0.022;

      const rimRidge = Math.exp(-Math.pow((rHeart - 1.0) / 0.14, 2));
      z += rimRidge * frontMask * 0.016;
    }

    // Soft recessed orbital rings around the big owl eyes
    let minOrbitDist2 = 99;
    for (const side of [-1, 1]) {
      const ex = ux - side * 0.34;
      const ey = uy - 0.11;
      const ez = uz - 0.93;
      const ed2 = ex * ex + ey * ey + ez * ez;
      if (ed2 < minOrbitDist2) minOrbitDist2 = ed2;
      z -= Math.exp(-ed2 * 18) * 0.032;
    }

    pos.setXYZ(i, x, y, z);

    // Seamless organic vertex-color plumage markings
    const crownLift = Math.max(0, uy) * 0.45;
    tmp.copy(cBase).lerp(cWarmCrown, crownLift);

    // Subtle soft darker feather-dapple banding across crown, sides & back
    const discMask = (1 - smoothstep01((rHeart - 0.90) / 0.12)) * frontMask;
    const dappleWave =
      Math.sin(uy * 25 + Math.cos(ux * 13) * 1.35) * Math.cos(ux * 17 + uz * 9);
    const dappleMask = Math.max(0, dappleWave) * (1 - discMask) * 0.44;
    tmp.lerp(cDapple, dappleMask);

    // Creamy-bisque heart-shaped facial disc with subtle orbital depth shading
    if (discMask > 0.001) {
      const orbitShade = Math.exp(-minOrbitDist2 * 14) * 0.48;
      tmpDisc.copy(cDisc).lerp(cDiscShadow, orbitShade);
      tmp.lerp(tmpDisc, discMask);
    }

    // Warm umber border ring framing the heart-shaped facial disc
    const borderMask = Math.exp(-Math.pow((rHeart - 1.02) / 0.10, 2)) * frontMask;
    tmp.lerp(cBorder, borderMask * 0.88);

    // Soft ivory eyebrow arcs sweeping outward from brow V-cleft into the ear tufts
    const browYTarget = 0.21 + 0.17 * smoothstep01((Math.abs(ux) - 0.06) / 0.48);
    const browArc =
      Math.exp(-Math.pow((uy - browYTarget) / 0.068, 2)) *
      smoothstep01((Math.abs(ux) - 0.04) / 0.14) *
      (1 - smoothstep01((Math.abs(ux) - 0.62) / 0.18)) *
      smoothstep01((uz - 0.22) / 0.35);
    tmp.lerp(cBrowIvory, browArc * 0.86);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _owlHeadGeo = geo;
  return geo;
}

/**
 * Sculpted high-poly curved golden-amber hooked plush-cartoon owl beak.
 */
function getOwlBeakGeometry() {
  if (_owlBeakGeo) return _owlBeakGeo;

  const geo = new THREE.SphereGeometry(1, 24, 18);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGold = new THREE.Color(0xf0b22e);
  const cTip = new THREE.Color(0xc77a14);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const t = (uz + 1) * 0.5;
    const widthTaper = Math.pow(Math.max(0.06, 1 - t * 0.88), 0.74);
    const heightTaper = Math.pow(Math.max(0.06, 1 - t * 0.84), 0.78);

    // Gently pinched upper culmen ridge so it reads distinctly as an owl beak
    const ridgeNarrow = uy > 0 ? 1 - uy * 0.26 : 1;
    const x = ux * 0.054 * widthTaper * ridgeNarrow;
    const hookDrop = -Math.pow(t, 2.05) * 0.072;
    const y = uy * 0.058 * heightTaper + hookDrop;
    const z = (t - 0.25) * 0.145;

    pos.setXYZ(i, x, y, z);

    tmp.copy(cGold).lerp(cTip, smoothstep01((t - 0.45) / 0.55) * 0.75);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _owlBeakGeo = geo;
  return geo;
}

/**
 * Sculpted feathered plush owl ear tuft (warm brown with dark tips & cream front edges).
 */
function getOwlEarTuftGeometry() {
  if (_owlEarTuftGeo) return _owlEarTuftGeo;

  const geo = new THREE.SphereGeometry(1, 22, 18);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBrown = new THREE.Color(0x7b5536);
  const cDarkTip = new THREE.Color(0x322014);
  const cCreamEdge = new THREE.Color(0xf4e8d1);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const t = (uy + 1) * 0.5;
    const taper = Math.pow(Math.max(0.06, 1 - t * 0.88), 0.68);
    const featherWave = 1 + 0.065 * Math.sin(t * Math.PI * 3.5);

    const x = ux * 0.078 * taper * featherWave;
    const y = t * 0.23;
    const z = uz * 0.054 * taper - Math.pow(t, 1.8) * 0.044;

    pos.setXYZ(i, x, y, z);

    tmp.copy(cBrown);
    // Soft cream front edge flowing upward from the ivory eyebrows
    if (uz > 0.15) {
      const frontCream =
        smoothstep01((uz - 0.15) / 0.45) * (1 - smoothstep01((t - 0.58) / 0.25));
      tmp.lerp(cCreamEdge, frontCream * 0.85);
    }
    // Dark umber-espresso feathered tips
    const tipMask = smoothstep01((t - 0.52) / 0.42);
    tmp.lerp(cDarkTip, tipMask * 0.92);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _owlEarTuftGeo = geo;
  return geo;
}

function getOwlEyeAssets() {
  if (!_owlEyeGeos) {
    _owlEyeGeos = {
      rim: new THREE.SphereGeometry(0.094, 22, 16),
      iris: new THREE.SphereGeometry(0.088, 24, 18),
      pupil: new THREE.SphereGeometry(0.056, 20, 16),
      glintMain: new THREE.SphereGeometry(0.018, 10, 8),
      glintSub: new THREE.SphereGeometry(0.009, 8, 6),
    };
  }
  if (!_owlEyeMats) {
    _owlEyeMats = {
      rim: getPlushMaterial(0x362214, { roughness: 0.88, bumpScale: 0.004 }),
      iris: new THREE.MeshStandardMaterial({
        color: 0xf2b632,
        roughness: 0.18,
        metalness: 0.12,
      }),
    };
  }
  return { geos: _owlEyeGeos, mats: _owlEyeMats };
}

/**
 * Builds a high-poly Jellycat-plush Artillery Owl commander head centered at (0,0,0),
 * facing +Z.
 */
export function buildOwlHead() {
  const group = new THREE.Group();

  const plushVertexMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.01,
    bumpScale: 0.008,
  });

  // Sculpted plush owl head with concave heart-shaped facial disc
  const head = new THREE.Mesh(getOwlHeadGeometry(), plushVertexMat);
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  // Big expressive layered glossy owl eyes (~0.088 radius)
  const { geos: eyeGeos, mats: eyeMats } = getOwlEyeAssets();
  const pupilMat = getGlossyEyeMaterial(0x090808);
  const glintMat = getCatchlightMaterial();

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.132, 0.052, 0.280);
    eyeGroup.rotation.y = side * 0.14;

    // Soft dark umber plush eyelid rim framing the golden iris
    const rim = new THREE.Mesh(eyeGeos.rim, eyeMats.rim);
    rim.scale.set(1, 1, 0.50);
    rim.position.z = -0.008;
    eyeGroup.add(rim);

    // Glossy golden-amber iris
    const iris = new THREE.Mesh(eyeGeos.iris, eyeMats.iris);
    iris.scale.set(1, 1, 0.56);
    eyeGroup.add(iris);

    // Deep jet-black glossy pupil
    const pupil = new THREE.Mesh(eyeGeos.pupil, pupilMat);
    pupil.scale.set(1, 1, 0.52);
    pupil.position.z = 0.027;
    eyeGroup.add(pupil);

    // Crisp primary + secondary catchlight dots
    const glintMain = new THREE.Mesh(eyeGeos.glintMain, glintMat);
    glintMain.position.set(side * 0.020, 0.024, 0.052);
    eyeGroup.add(glintMain);

    const glintSub = new THREE.Mesh(eyeGeos.glintSub, glintMat);
    glintSub.position.set(-side * 0.018, -0.020, 0.053);
    eyeGroup.add(glintSub);

    group.add(eyeGroup);
  }

  // Sculpted curved golden-amber hooked plush-cartoon owl beak
  const beakMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.08,
    bumpScale: 0.003,
  });
  const beak = new THREE.Mesh(getOwlBeakGeometry(), beakMat);
  beak.position.set(0, -0.02, 0.34);
  beak.castShadow = true;
  group.add(beak);

  // Pair of sculpted plush feathered owl ear tufts swept up & outward from brow corners
  const tuftGeo = getOwlEarTuftGeometry();
  for (const side of [-1, 1]) {
    const tuft = new THREE.Mesh(tuftGeo, plushVertexMat);
    tuft.position.set(side * 0.21, 0.21, 0.09);
    tuft.rotation.set(-0.10, side * 0.20, -side * 0.52);
    tuft.castShadow = true;
    tuft.receiveShadow = true;
    group.add(tuft);
  }

  // Cozy plush artillery scarf collar (muted feldgrau-brown + soft cinnamon neck feathers)
  addPlushNeckScarf(group, {
    y: -0.28,
    radius: 0.25,
    tube: 0.072,
    colorHex: 0x525447,
    shoulderHex: 0x875e3c,
  });

  return group;
}
