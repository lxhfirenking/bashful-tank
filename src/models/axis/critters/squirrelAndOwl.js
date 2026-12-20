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
let _squirrelCapAssets = null;

let _owlHeadGeo = null;
let _owlBeakGeo = null;
let _owlEarTuftGeo = null;
let _owlEyeGeos = null;
let _owlEyeMats = null;
let _owlM43Assets = null;
let _owlHeadsetAssets = null;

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
 * Evaluates a point on the outer wall of the Squirrel's Panzer M40 Schiffchen
 * garrison cap so the Goldgelb inverted-V soutache and cockade hug the front
 * nose contour flush with zero clipping or z-fighting.
 */
function evalSchiffchenOuterWall(theta, uWall, radialOffset = 0) {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const absSin = Math.abs(sinT);
  const prowPinch = 1 - 0.24 * Math.pow(absSin, 1.6);

  const rxBase = 0.074 * prowPinch;
  const rzBase = sinT >= 0 ? 0.160 : 0.146;

  const xMul = 1.0 - 0.30 * Math.pow(uWall, 1.1) + 0.038 * Math.sin(uWall * Math.PI);
  const zMul = 0.96 + 0.07 * Math.pow(uWall, 0.9);

  const yBase = -0.014 * sinT * sinT;
  const yRidge = 0.102 + 0.020 * sinT - 0.008 * (1 - sinT * sinT);

  const x = cosT * (rxBase * xMul + radialOffset);
  const z = sinT * (rzBase * zMul + radialOffset);
  const y = yBase + uWall * (yRidge - yBase);
  return new THREE.Vector3(x, y, z);
}

/**
 * Cached geometries & materials for the Woodland Squirrel Scout's WWII German
 * Panzer Recon M40 Feldmütze (Schiffchen) folded garrison cap.
 */
function getSquirrelSchiffchenAssets() {
  if (_squirrelCapAssets) return _squirrelCapAssets;

  // 1. Folded Panzer-black wool wedge body with sculpted longitudinal top valley crease
  const uSegs = 56;
  const vSegs = 28;
  const vertCount = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const cWool = new THREE.Color(0x24272c);
  const cCrease = new THREE.Color(0x131519);
  const cRidge = new THREE.Color(0x30343b);
  const tmp = new THREE.Color();

  let p = 0;
  let uPtr = 0;
  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const absSin = Math.abs(sinT);
    const prowPinch = 1 - 0.24 * Math.pow(absSin, 1.6);

    const rxBase = 0.074 * prowPinch;
    const rzBase = sinT >= 0 ? 0.160 : 0.146;
    const yBase = -0.014 * sinT * sinT;
    const yRidge = 0.102 + 0.020 * sinT - 0.008 * (1 - sinT * sinT);

    for (let j = 0; j <= vSegs; j++) {
      const s = j / vSegs;
      let xMul;
      let zMul;
      let y;
      let creaseShade = 0;
      let ridgeLift = 0;

      if (s <= 0.72) {
        const uWall = s / 0.72;
        xMul = 1.0 - 0.30 * Math.pow(uWall, 1.1) + 0.038 * Math.sin(uWall * Math.PI);
        zMul = 0.96 + 0.07 * Math.pow(uWall, 0.9);
        y = yBase + uWall * (yRidge - yBase);
        ridgeLift = smoothstep01((uWall - 0.75) / 0.25) * 0.55;
      } else if (s <= 0.84) {
        const uFold = (s - 0.72) / 0.12;
        xMul = 0.70 * (1 - 0.30 * uFold);
        zMul = 1.03 - 0.04 * uFold;
        y = yRidge + 0.006 * Math.sin(uFold * Math.PI) - 0.005 * uFold;
        ridgeLift = (1 - uFold) * 0.72;
        creaseShade = uFold * 0.30;
      } else {
        const uCrease = (s - 0.84) / 0.16;
        xMul = 0.49 * (1 - uCrease);
        zMul = 0.99 - 0.09 * uCrease;
        const valleyDepth = 0.029 * Math.pow(uCrease, 1.12) * (1 - 0.68 * Math.pow(absSin, 2.2));
        y = yRidge - 0.005 - valleyDepth;
        creaseShade = 0.30 + uCrease * 0.68;
      }

      positions[p] = cosT * rxBase * xMul;
      positions[p + 1] = y;
      positions[p + 2] = sinT * rzBase * zMul;

      uvs[uPtr] = u * 2.0;
      uvs[uPtr + 1] = s;

      tmp.copy(cWool);
      if (ridgeLift > 0) tmp.lerp(cRidge, ridgeLift * 0.52);
      if (creaseShade > 0) tmp.lerp(cCrease, creaseShade * 0.82);

      colors[p] = tmp.r;
      colors[p + 1] = tmp.g;
      colors[p + 2] = tmp.b;

      p += 3;
      uPtr += 2;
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

  const wedgeGeo = new THREE.BufferGeometry();
  wedgeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  wedgeGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  wedgeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  wedgeGeo.setIndex(indices);
  wedgeGeo.computeVertexNormals();

  // 2. Folded upturned side-curtain brim wrapping cleanly around the base with front scallop
  const buSegs = 56;
  const bvSegs = 14;
  const bVertCount = (buSegs + 1) * (bvSegs + 1);
  const bPos = new Float32Array(bVertCount * 3);
  const bUvs = new Float32Array(bVertCount * 2);
  const bCols = new Float32Array(bVertCount * 3);
  const bIdx = [];

  const cBrim = new THREE.Color(0x272a30);
  const cBrimShadow = new THREE.Color(0x16181c);

  p = 0;
  uPtr = 0;
  for (let i = 0; i <= buSegs; i++) {
    const u = i / buSegs;
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const absSin = Math.abs(sinT);
    const prowPinch = 1 - 0.24 * Math.pow(absSin, 1.6);

    const rxWall = 0.074 * prowPinch;
    const rzWall = sinT >= 0 ? 0.160 : 0.146;
    const yBase = -0.015 * sinT * sinT;

    // Classic M40 Schiffchen front scallop dip exposing the front soutache & cockade
    const frontScallop = smoothstep01((sinT - 0.28) / 0.72);
    const rearDip = smoothstep01((-sinT - 0.62) / 0.38) * 0.009;
    const curtainH = 0.056 - frontScallop * 0.036 - rearDip;

    for (let j = 0; j <= bvSegs; j++) {
      const v = j / bvSegs;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const hNorm = (sinP + 1) * 0.5;
      const wallTaper = 1.0 - 0.14 * hNorm;
      const cuffThick = 0.0075;
      const rOut = 0.0045 + cosP * cuffThick;

      const x = cosT * (rxWall * wallTaper + rOut);
      const z = sinT * (rzWall * (0.97 + 0.03 * hNorm) + rOut);
      const y = yBase + hNorm * curtainH;

      bPos[p] = x;
      bPos[p + 1] = y;
      bPos[p + 2] = z;

      bUvs[uPtr] = u * 2.0;
      bUvs[uPtr + 1] = v;

      const seamShade = Math.max(0, -cosP) * 0.55 + (1 - hNorm) * 0.35;
      tmp.copy(cBrim).lerp(cBrimShadow, Math.min(1, seamShade * 0.78));
      bCols[p] = tmp.r;
      bCols[p + 1] = tmp.g;
      bCols[p + 2] = tmp.b;

      p += 3;
      uPtr += 2;
    }
  }

  for (let i = 0; i < buSegs; i++) {
    for (let j = 0; j < bvSegs; j++) {
      const a = i * (bvSegs + 1) + j;
      const b = (i + 1) * (bvSegs + 1) + j;
      const c = i * (bvSegs + 1) + (j + 1);
      const d = (i + 1) * (bvSegs + 1) + (j + 1);
      bIdx.push(a, c, b, b, c, d);
    }
  }

  const brimGeo = new THREE.BufferGeometry();
  brimGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  brimGeo.setAttribute('uv', new THREE.BufferAttribute(bUvs, 2));
  brimGeo.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
  brimGeo.setIndex(bIdx);
  brimGeo.computeVertexNormals();

  // 3. Recon Gold-Yellow (Goldgelb) inverted-V soutache piping on the front nose
  const soutacheOffset = 0.0048;
  const soutacheLeftPts = [
    evalSchiffchenOuterWall(Math.PI * 0.5, 0.73, soutacheOffset),
    evalSchiffchenOuterWall(Math.PI * 0.5 + 0.22, 0.56, soutacheOffset),
    evalSchiffchenOuterWall(Math.PI * 0.5 + 0.44, 0.38, soutacheOffset),
    evalSchiffchenOuterWall(Math.PI * 0.5 + 0.64, 0.20, soutacheOffset),
  ];
  const soutacheRightPts = [
    evalSchiffchenOuterWall(Math.PI * 0.5, 0.73, soutacheOffset),
    evalSchiffchenOuterWall(Math.PI * 0.5 - 0.22, 0.56, soutacheOffset),
    evalSchiffchenOuterWall(Math.PI * 0.5 - 0.44, 0.38, soutacheOffset),
    evalSchiffchenOuterWall(Math.PI * 0.5 - 0.64, 0.20, soutacheOffset),
  ];
  const soutacheLeftGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(soutacheLeftPts),
    16,
    0.0046,
    8,
    false
  );
  const soutacheRightGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(soutacheRightPts),
    16,
    0.0046,
    8,
    false
  );
  const soutacheApexGeo = new THREE.SphereGeometry(0.0052, 10, 8);

  // 4. Tiny crisp silver-and-red national cockade button nestled inside the inverted-V
  const cockadeOuterGeo = new THREE.CylinderGeometry(0.0132, 0.0138, 0.0052, 18);
  cockadeOuterGeo.rotateX(Math.PI / 2);
  const cockadeMidGeo = new THREE.CylinderGeometry(0.0092, 0.0094, 0.0062, 16);
  cockadeMidGeo.rotateX(Math.PI / 2);
  const cockadeCoreGeo = new THREE.CylinderGeometry(0.0056, 0.0056, 0.0072, 14);
  cockadeCoreGeo.rotateX(Math.PI / 2);

  // 5. Subtle metallic winged-bar cap badge perched neatly above the inverted-V apex
  const badgeWingGeo = new THREE.BoxGeometry(0.032, 0.0065, 0.0042);
  const badgeShieldGeo = new THREE.OctahedronGeometry(0.0078, 0);

  const woolMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    bumpScale: 0.004,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8b931,
    roughness: 0.48,
    metalness: 0.14,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd6dbe2,
    roughness: 0.28,
    metalness: 0.72,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.62,
    metalness: 0.08,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xd62b24,
    roughness: 0.36,
    metalness: 0.10,
  });

  _squirrelCapAssets = {
    wedgeGeo,
    brimGeo,
    soutacheLeftGeo,
    soutacheRightGeo,
    soutacheApexGeo,
    soutacheApexPos: soutacheLeftPts[0],
    cockadePos: evalSchiffchenOuterWall(Math.PI * 0.5, 0.42, 0.0038),
    badgePos: evalSchiffchenOuterWall(Math.PI * 0.5, 0.86, 0.0042),
    cockadeOuterGeo,
    cockadeMidGeo,
    cockadeCoreGeo,
    badgeWingGeo,
    badgeShieldGeo,
    woolMat,
    goldMat,
    silverMat,
    darkMat,
    redMat,
  };
  return _squirrelCapAssets;
}

/**
 * Adds a jaunty WWII German Panzer Recon M40 Schiffchen garrison cap perched cleanly
 * between the Woodland Squirrel's tufted ears.
 */
function addSquirrelSchiffchen(parent) {
  const a = getSquirrelSchiffchenAssets();
  const capGroup = new THREE.Group();
  // Jaunty slight tilt & subtle right offset, seated cleanly between both tufted ears
  capGroup.position.set(0.010, 0.268, 0.032);
  capGroup.rotation.set(0.08, -0.03, -0.13);

  const wedge = new THREE.Mesh(a.wedgeGeo, a.woolMat);
  wedge.castShadow = true;
  wedge.receiveShadow = true;
  capGroup.add(wedge);

  const brim = new THREE.Mesh(a.brimGeo, a.woolMat);
  brim.castShadow = true;
  brim.receiveShadow = true;
  capGroup.add(brim);

  // Recon Gold-Yellow (Goldgelb) inverted-V soutache piping
  const soutacheL = new THREE.Mesh(a.soutacheLeftGeo, a.goldMat);
  const soutacheR = new THREE.Mesh(a.soutacheRightGeo, a.goldMat);
  const soutacheApex = new THREE.Mesh(a.soutacheApexGeo, a.goldMat);
  soutacheApex.position.copy(a.soutacheApexPos);
  capGroup.add(soutacheL, soutacheR, soutacheApex);

  // Crisp silver-and-red cockade nestled inside the inverted-V
  const cockadeGroup = new THREE.Group();
  cockadeGroup.position.copy(a.cockadePos);
  cockadeGroup.rotation.x = -0.08;
  cockadeGroup.add(
    new THREE.Mesh(a.cockadeOuterGeo, a.silverMat),
    new THREE.Mesh(a.cockadeMidGeo, a.darkMat),
    new THREE.Mesh(a.cockadeCoreGeo, a.redMat)
  );
  capGroup.add(cockadeGroup);

  // Subtle metallic cap badge perched above the soutache peak
  const badgeGroup = new THREE.Group();
  badgeGroup.position.copy(a.badgePos);
  badgeGroup.rotation.x = -0.08;
  const wing = new THREE.Mesh(a.badgeWingGeo, a.silverMat);
  const shield = new THREE.Mesh(a.badgeShieldGeo, a.silverMat);
  shield.scale.set(0.95, 1.15, 0.45);
  badgeGroup.add(wing, shield);
  capGroup.add(badgeGroup);

  parent.add(capGroup);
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

  // Authentic WWII German Panzer Recon M40 Schiffchen garrison cap perched jauntily between the ears
  addSquirrelSchiffchen(group);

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
 * Cached geometries & materials for the Artillery Spotter Owl's WWII German
 * Artillery M43 Einheitsfeldmütze peaked field cap in classic feldgrau wool
 * with Artillery Crimson (Hochrot) crown piping & twin pewter front buttons.
 */
function getOwlM43Assets() {
  if (_owlM43Assets) return _owlM43Assets;

  const rx = 0.160;
  const rz = 0.188;
  const crownHeightAt = (sinT) => 0.118 + 0.014 * sinT;
  const crownBaseAt = (sinT) => -0.008 * sinT * sinT;

  // 1. Softly tapered flat-topped feldgrau wool crown
  const uSegs = 56;
  const vSegs = 26;
  const vertCount = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const cFeldgrau = new THREE.Color(0x4d564a);
  const cTopLight = new THREE.Color(0x596356);
  const cSeamDark = new THREE.Color(0x3a4238);
  const tmp = new THREE.Color();

  let p = 0;
  let uPtr = 0;
  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const yBase = crownBaseAt(sinT);
    const hTot = crownHeightAt(sinT);

    for (let j = 0; j <= vSegs; j++) {
      const s = j / vSegs;
      let rMul;
      let hFrac;
      let topMix = 0;
      let baseDark = 0;

      if (s <= 0.70) {
        const uWall = s / 0.70;
        rMul = 1.0 - 0.085 * uWall + 0.014 * Math.sin(uWall * Math.PI);
        hFrac = uWall * 0.94;
        baseDark = (1 - uWall) * 0.55;
      } else if (s <= 0.82) {
        const a = ((s - 0.70) / 0.12) * (Math.PI * 0.5);
        rMul = 0.915 - 0.042 * (1 - Math.cos(a));
        hFrac = 0.94 + 0.055 * Math.sin(a);
        topMix = Math.sin(a) * 0.65;
      } else {
        const uDeck = (s - 0.82) / 0.18;
        rMul = 0.873 * (1 - uDeck);
        hFrac = 0.995 + 0.016 * (1 - uDeck * uDeck);
        topMix = 0.65 + (1 - uDeck) * 0.35;
      }

      positions[p] = cosT * rx * rMul;
      positions[p + 1] = yBase + hFrac * hTot;
      positions[p + 2] = sinT * rz * rMul;

      uvs[uPtr] = u * 2.0;
      uvs[uPtr + 1] = s;

      tmp.copy(cFeldgrau);
      if (topMix > 0) tmp.lerp(cTopLight, topMix * 0.55);
      if (baseDark > 0) tmp.lerp(cSeamDark, baseDark * 0.65);

      colors[p] = tmp.r;
      colors[p + 1] = tmp.g;
      colors[p + 2] = tmp.b;

      p += 3;
      uPtr += 2;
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

  const crownGeo = new THREE.BufferGeometry();
  crownGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  crownGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  crownGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  crownGeo.setIndex(indices);
  crownGeo.computeVertexNormals();

  // 2. Crisp Artillery Crimson (Hochrot) crown piping circling the flat-top rim
  const pipingPts = [];
  const pipeSegs = 48;
  for (let i = 0; i < pipeSegs; i++) {
    const theta = (i / pipeSegs) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const rPipe = 0.916;
    pipingPts.push(
      new THREE.Vector3(
        cosT * rx * rPipe,
        crownBaseAt(sinT) + 0.972 * crownHeightAt(sinT),
        sinT * rz * rPipe
      )
    );
  }
  const pipingGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pipingPts, true),
    56,
    0.0092,
    10,
    true
  );

  // 3. Wraparound fold-down side turn-up skirt meeting cleanly at the front closure
  const suSegs = 56;
  const svSegs = 14;
  const sVertCount = (suSegs + 1) * (svSegs + 1);
  const sPos = new Float32Array(sVertCount * 3);
  const sUvs = new Float32Array(sVertCount * 2);
  const sCols = new Float32Array(sVertCount * 3);
  const sIdx = [];

  const cSkirt = new THREE.Color(0x505a4d);
  const cSkirtFold = new THREE.Color(0x363d34);

  p = 0;
  uPtr = 0;
  for (let i = 0; i <= suSegs; i++) {
    const u = i / suSegs;
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const yBase = crownBaseAt(sinT) - 0.004;

    // Classic M43 turn-up profile: generous along sides/back, gently scalloped at front button flap
    const frontSlope = smoothstep01((sinT - 0.35) / 0.65);
    const frontNotch = Math.exp(-Math.pow(cosT / 0.24, 2)) * Math.max(0, sinT) * 0.008;
    const skirtH = 0.064 - frontSlope * 0.011 - frontNotch - Math.max(0, -sinT) * 0.005;

    for (let j = 0; j <= svSegs; j++) {
      const v = j / svSegs;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const hNorm = (sinP + 1) * 0.5;
      const wallTaper = 1.0 - 0.045 * hNorm;
      const rOut = 0.005 + cosP * 0.0075;

      sPos[p] = cosT * (rx * wallTaper + rOut);
      sPos[p + 1] = yBase + hNorm * skirtH;
      sPos[p + 2] = sinT * (rz * wallTaper + rOut);

      sUvs[uPtr] = u * 2.0;
      sUvs[uPtr + 1] = v;

      const shade = Math.max(0, -cosP) * 0.50 + (1 - hNorm) * 0.40;
      tmp.copy(cSkirt).lerp(cSkirtFold, Math.min(1, shade * 0.80));
      sCols[p] = tmp.r;
      sCols[p + 1] = tmp.g;
      sCols[p + 2] = tmp.b;

      p += 3;
      uPtr += 2;
    }
  }

  for (let i = 0; i < suSegs; i++) {
    for (let j = 0; j < svSegs; j++) {
      const a = i * (svSegs + 1) + j;
      const b = (i + 1) * (svSegs + 1) + j;
      const c = i * (svSegs + 1) + (j + 1);
      const d = (i + 1) * (svSegs + 1) + (j + 1);
      sIdx.push(a, c, b, b, c, d);
    }
  }

  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  skirtGeo.setAttribute('uv', new THREE.BufferAttribute(sUvs, 2));
  skirtGeo.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
  skirtGeo.setIndex(sIdx);
  skirtGeo.computeVertexNormals();

  // 4. Gently curved feldgrau cloth visor peak protruding cleanly above the owl's eyebrow arcs
  const vuSegs = 28;
  const vvSegs = 12;
  const vVertCount = (vuSegs + 1) * (vvSegs + 1);
  const vPos = new Float32Array(vVertCount * 3);
  const vUvs = new Float32Array(vVertCount * 2);
  const vCols = new Float32Array(vVertCount * 3);
  const vIdx = [];

  const cVisorTop = new THREE.Color(0x4d564a);
  const cVisorUnder = new THREE.Color(0x31382f);
  const maxArc = Math.PI * 0.36;

  p = 0;
  uPtr = 0;
  for (let i = 0; i <= vuSegs; i++) {
    const u = i / vuSegs;
    const alphaNorm = u * 2 - 1; // -1 .. +1
    const alpha = alphaNorm * maxArc;
    const sinA = Math.sin(alpha);
    const cosA = Math.cos(alpha);

    const rootX = sinA * (rx * 0.98);
    const rootZ = cosA * (rz * 0.96);
    const peakLen = 0.128 * Math.pow(Math.max(0.02, Math.cos(alphaNorm * Math.PI * 0.5)), 0.72);
    const lateralArch = -0.014 * alphaNorm * alphaNorm;

    for (let j = 0; j <= vvSegs; j++) {
      const v = j / vvSegs;
      const phi = v * Math.PI * 2; // 0 = inner root, pi = front tip; sin > 0 = top, sin < 0 = bottom
      const fwd = (1 - Math.cos(phi)) * 0.5; // 0 at root -> 1 at front edge -> 0 at root
      const thick = Math.sin(phi) * 0.0085 * (0.45 + 0.55 * (1 - fwd * 0.45));

      const x = rootX + sinA * peakLen * fwd * 0.88;
      const z = rootZ + cosA * peakLen * fwd;
      const pitchDrop = -0.020 * Math.pow(fwd, 1.15);
      const y = 0.005 + lateralArch + pitchDrop + thick;

      vPos[p] = x;
      vPos[p + 1] = y;
      vPos[p + 2] = z;

      vUvs[uPtr] = u;
      vUvs[uPtr + 1] = v;

      const underMix = smoothstep01((-Math.sin(phi) + 0.15) / 0.65);
      tmp.copy(cVisorTop).lerp(cVisorUnder, underMix * 0.88);
      vCols[p] = tmp.r;
      vCols[p + 1] = tmp.g;
      vCols[p + 2] = tmp.b;

      p += 3;
      uPtr += 2;
    }
  }

  for (let i = 0; i < vuSegs; i++) {
    for (let j = 0; j < vvSegs; j++) {
      const a = i * (vvSegs + 1) + j;
      const b = (i + 1) * (vvSegs + 1) + j;
      const c = i * (vvSegs + 1) + (j + 1);
      const d = (i + 1) * (vvSegs + 1) + (j + 1);
      vIdx.push(a, c, b, b, c, d);
    }
  }

  const visorGeo = new THREE.BufferGeometry();
  visorGeo.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
  visorGeo.setAttribute('uv', new THREE.BufferAttribute(vUvs, 2));
  visorGeo.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
  visorGeo.setIndex(vIdx);
  visorGeo.computeVertexNormals();

  // 5. Two tiny gleaming pewter front buttons + subtle front cloth insignia trapezoid
  const buttonGeo = new THREE.CylinderGeometry(0.0102, 0.0112, 0.0062, 16);
  buttonGeo.rotateX(Math.PI / 2);

  const patchGeo = new THREE.CylinderGeometry(0.014, 0.020, 0.0045, 4);
  patchGeo.rotateY(Math.PI / 4);
  patchGeo.rotateX(Math.PI / 2);

  const woolMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    bumpScale: 0.0045,
  });
  const pipingMat = getPlushMaterial(0xc9322b, {
    roughness: 0.64,
    metalness: 0.04,
    bumpScale: 0.0025,
  });
  const pewterMat = new THREE.MeshStandardMaterial({
    color: 0xc2c8d0,
    roughness: 0.28,
    metalness: 0.74,
  });
  const insigniaMat = new THREE.MeshStandardMaterial({
    color: 0x30362e,
    roughness: 0.78,
    metalness: 0.06,
  });

  _owlM43Assets = {
    crownGeo,
    pipingGeo,
    skirtGeo,
    visorGeo,
    buttonGeo,
    patchGeo,
    woolMat,
    pipingMat,
    pewterMat,
    insigniaMat,
  };
  return _owlM43Assets;
}

/**
 * Cached geometries & materials for the Owl's WWII Artillery Radio Operator Headset
 * (Kopfhörer): slim twin-rail spring-steel headband arching over the rear of the M43 cap,
 * compact circular Bakelite/rubber earcups, and a miniature coiled wire stub on the left cup.
 */
function getOwlHeadsetAssets() {
  if (_owlHeadsetAssets) return _owlHeadsetAssets;

  const makeBandCurve = (zCrownOffset) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.368, 0.102, -0.065),
      new THREE.Vector3(-0.356, 0.178, -0.080 + zCrownOffset * 0.45),
      new THREE.Vector3(-0.276, 0.274, -0.094 + zCrownOffset * 0.80),
      new THREE.Vector3(-0.156, 0.366, -0.096 + zCrownOffset),
      new THREE.Vector3(0.0, 0.392, -0.096 + zCrownOffset),
      new THREE.Vector3(0.156, 0.366, -0.096 + zCrownOffset),
      new THREE.Vector3(0.276, 0.274, -0.094 + zCrownOffset * 0.80),
      new THREE.Vector3(0.356, 0.178, -0.080 + zCrownOffset * 0.45),
      new THREE.Vector3(0.368, 0.102, -0.065),
    ]);

  const bandFrontGeo = new THREE.TubeGeometry(makeBandCurve(0.011), 40, 0.0052, 8, false);
  const bandRearGeo = new THREE.TubeGeometry(makeBandCurve(-0.011), 40, 0.0052, 8, false);
  const bandBridgeGeo = new THREE.BoxGeometry(0.036, 0.011, 0.032);

  // Compact circular Bakelite/rubber earcup pieces (axis aligned along X)
  const cushionGeo = new THREE.TorusGeometry(0.050, 0.0135, 12, 24);
  cushionGeo.rotateY(Math.PI / 2);

  const shellGeo = new THREE.CylinderGeometry(0.056, 0.058, 0.024, 24);
  shellGeo.rotateZ(Math.PI / 2);

  const domeGeo = new THREE.SphereGeometry(0.055, 22, 14);
  domeGeo.scale(0.34, 1.0, 1.0);

  const studGeo = new THREE.CylinderGeometry(0.012, 0.014, 0.009, 14);
  studGeo.rotateZ(Math.PI / 2);

  const yokeGeo = new THREE.CylinderGeometry(0.0085, 0.010, 0.036, 10);
  const grommetGeo = new THREE.CylinderGeometry(0.0075, 0.0058, 0.022, 10);

  // Miniature helical coiled wire stub trailing from the left (+X) earcup cleanly into the scarf
  const coilPts = [];
  const coilSteps = 64;
  const turns = 5.5;
  const coilStart = new THREE.Vector3(0.362, -0.014, -0.065);
  const coilEnd = new THREE.Vector3(0.244, -0.228, -0.034);
  for (let i = 0; i <= coilSteps; i++) {
    const t = i / coilSteps;
    const bx = coilStart.x + (coilEnd.x - coilStart.x) * Math.pow(t, 1.15);
    const by = coilStart.y + (coilEnd.y - coilStart.y) * t;
    const bz = coilStart.z + (coilEnd.z - coilStart.z) * t + Math.sin(t * Math.PI) * 0.016;
    const env = Math.sin(t * Math.PI);
    const coilR = 0.0105 * Math.pow(env, 0.45);
    const ang = t * Math.PI * 2 * turns;
    coilPts.push(new THREE.Vector3(bx + Math.cos(ang) * coilR, by, bz + Math.sin(ang) * coilR));
  }
  const coiledWireGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(coilPts),
    72,
    0.0038,
    7,
    false
  );

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2a2d33,
    roughness: 0.38,
    metalness: 0.68,
  });
  const bakeliteMat = new THREE.MeshStandardMaterial({
    color: 0x222428,
    roughness: 0.38,
    metalness: 0.16,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x181a1e,
    roughness: 0.86,
    metalness: 0.04,
  });
  const hardwareMat = new THREE.MeshStandardMaterial({
    color: 0x9097a0,
    roughness: 0.32,
    metalness: 0.72,
  });

  _owlHeadsetAssets = {
    bandFrontGeo,
    bandRearGeo,
    bandBridgeGeo,
    cushionGeo,
    shellGeo,
    domeGeo,
    studGeo,
    yokeGeo,
    grommetGeo,
    coiledWireGeo,
    steelMat,
    bakeliteMat,
    rubberMat,
    hardwareMat,
  };
  return _owlHeadsetAssets;
}

/**
 * Adds the WWII German Artillery M43 Einheitsfeldmütze peaked field cap + Kopfhörer
 * radio operator headset cleanly onto the Artillery Owl's crown between its ear tufts.
 */
function addOwlArtilleryHeadgear(parent) {
  // --- 1. Artillery M43 Field Cap ---
  const m = getOwlM43Assets();
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.252, 0.012);
  capGroup.rotation.set(0.03, 0, 0);

  const crown = new THREE.Mesh(m.crownGeo, m.woolMat);
  crown.castShadow = true;
  crown.receiveShadow = true;
  capGroup.add(crown);

  const piping = new THREE.Mesh(m.pipingGeo, m.pipingMat);
  piping.castShadow = true;
  capGroup.add(piping);

  const skirt = new THREE.Mesh(m.skirtGeo, m.woolMat);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  capGroup.add(skirt);

  const visor = new THREE.Mesh(m.visorGeo, m.woolMat);
  visor.castShadow = true;
  visor.receiveShadow = true;
  capGroup.add(visor);

  // Two gleaming pewter front buttons stacked vertically on the turn-up closure
  const btnTop = new THREE.Mesh(m.buttonGeo, m.pewterMat);
  btnTop.position.set(0, 0.039, 0.197);
  const btnBot = new THREE.Mesh(m.buttonGeo, m.pewterMat);
  btnBot.position.set(0, 0.016, 0.198);
  capGroup.add(btnTop, btnBot);

  // Subtle front M43 trapezoid cloth cap insignia above the buttons
  const patch = new THREE.Mesh(m.patchGeo, m.insigniaMat);
  patch.position.set(0, 0.086, 0.181);
  const patchDot = new THREE.Mesh(m.buttonGeo, m.pewterMat);
  patchDot.scale.set(0.62, 0.62, 0.72);
  patchDot.position.set(0, 0.086, 0.183);
  capGroup.add(patch, patchDot);

  parent.add(capGroup);

  // --- 2. Artillery Radio Operator Headset (Kopfhörer) ---
  const h = getOwlHeadsetAssets();
  const headsetGroup = new THREE.Group();

  const bandFront = new THREE.Mesh(h.bandFrontGeo, h.steelMat);
  bandFront.castShadow = true;
  const bandRear = new THREE.Mesh(h.bandRearGeo, h.steelMat);
  bandRear.castShadow = true;
  const bandBridge = new THREE.Mesh(h.bandBridgeGeo, h.bakeliteMat);
  bandBridge.position.set(0, 0.392, -0.096);
  headsetGroup.add(bandFront, bandRear, bandBridge);

  for (const side of [-1, 1]) {
    const cupGroup = new THREE.Group();
    // Snugly nestled beneath/behind the owl's feathered ear tufts
    cupGroup.position.set(side * 0.368, 0.048, -0.065);
    cupGroup.rotation.set(0, side * 0.18, side * 0.14);

    const cushion = new THREE.Mesh(h.cushionGeo, h.rubberMat);
    cushion.position.x = -side * 0.008;
    cupGroup.add(cushion);

    const shell = new THREE.Mesh(h.shellGeo, h.bakeliteMat);
    shell.position.x = side * 0.006;
    shell.castShadow = true;
    shell.receiveShadow = true;
    cupGroup.add(shell);

    const dome = new THREE.Mesh(h.domeGeo, h.bakeliteMat);
    dome.position.x = side * 0.016;
    dome.castShadow = true;
    cupGroup.add(dome);

    const stud = new THREE.Mesh(h.studGeo, h.hardwareMat);
    stud.position.x = side * 0.034;
    cupGroup.add(stud);

    const yoke = new THREE.Mesh(h.yokeGeo, h.steelMat);
    yoke.position.set(side * 0.008, 0.056, 0);
    cupGroup.add(yoke);

    // Strain-relief rubber boot on the bottom of the left (+X) earcup
    if (side === 1) {
      const grommet = new THREE.Mesh(h.grommetGeo, h.rubberMat);
      grommet.position.set(0.004, -0.058, 0);
      cupGroup.add(grommet);
    }

    headsetGroup.add(cupGroup);
  }

  // Tiny coiled radio cord stub dropping neatly from the left (+X) earcup into the scarf
  const coiledWire = new THREE.Mesh(h.coiledWireGeo, h.rubberMat);
  coiledWire.castShadow = true;
  headsetGroup.add(coiledWire);

  parent.add(headsetGroup);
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

  // Authentic WWII Artillery M43 Einheitsfeldmütze peaked field cap + Kopfhörer radio headset
  addOwlArtilleryHeadgear(group);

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
