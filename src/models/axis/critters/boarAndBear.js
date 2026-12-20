import * as THREE from 'three';
import {
  getPlushMaterial,
  createPlushNoseMesh,
  addSafetyEyes,
  createSculptedPlushEarMesh,
  addPlushNeckScarf,
} from './plushUtils.js';

// ============================================================================
// Module-level geometry, material & texture caches (reused across all units)
// ============================================================================
const _matCache = new Map();
let _boarHeadGeo = null;
let _boarSnoutDiscGeo = null;
let _boarNostrilGeo = null;
let _boarTuskLeftGeo = null;
let _boarTuskRightGeo = null;
let _boarBrowTuftGeo = null;
let _boarEarTemplate = null;

let _stahlhelmShellGeo = null;
let _stahlhelmRimGeo = null;
let _stahlhelmLugGeo = null;
let _stahlhelmLugPinGeo = null;
let _stahlhelmDecalGeo = null;
let _stahlhelmDecalTex = null;
let _stahlhelmStrapGeo = null;
let _stahlhelmBuckleGeo = null;
let _m43CapCache = null;

let _bearHeadGeo = null;
let _bearPhiltrumGeo = null;
let _bearSmileGeo = null;
let _bearEarTemplate = null;

let _marshalCapCache = null;
let _marshalCollarCache = null;

function getCachedStandardMat(key, params) {
  if (_matCache.has(key)) return _matCache.get(key);
  const mat = new THREE.MeshStandardMaterial(params);
  _matCache.set(key, mat);
  return mat;
}

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Builds a closed tapered curved tube along a CatmullRomCurve3 with outward CCW normals
 * and smooth base-to-tip vertex color blending (used for curved ivory boar tusks).
 */
function createTaperedCurveGeo(points, rStart, rEnd, baseHex, tipHex, tubularSegments = 22, radialSegments = 14) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const cBase = new THREE.Color(baseHex);
  const cTip = new THREE.Color(tipHex);
  const tmpColor = new THREE.Color();

  const positions = [];
  const colors = [];
  const indices = [];

  const ringStride = radialSegments + 1;
  const p = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = rEnd + (rStart - rEnd) * Math.pow(1 - t, 0.78);
    tmpColor.copy(cBase).lerp(cTip, smoothstep01(t));

    for (let j = 0; j <= radialSegments; j++) {
      const phi = (j / radialSegments) * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const vx = p.x + r * (cosP * N.x + sinP * B.x);
      const vy = p.y + r * (cosP * N.y + sinP * B.y);
      const vz = p.z + r * (cosP * N.z + sinP * B.z);
      positions.push(vx, vy, vz);
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, d, b, d, c, b);
    }
  }

  // Rounded plush ivory tip cap
  const tipPoint = curve.getPointAt(1);
  const tipTangent = frames.tangents[tubularSegments];
  const tipIdx = positions.length / 3;
  positions.push(
    tipPoint.x + tipTangent.x * rEnd * 0.9,
    tipPoint.y + tipTangent.y * rEnd * 0.9,
    tipPoint.z + tipTangent.z * rEnd * 0.9
  );
  colors.push(cTip.r, cTip.g, cTip.b);

  const lastRingStart = tubularSegments * ringStride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(lastRingStart + j, lastRingStart + j + 1, tipIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a closed curved cap visor peak from an analytic surface evaluator
 * `evalPoint(theta, u, out)` where `theta` in `[-maxTheta, maxTheta]` and `u` in `[0, 1]`.
 */
function createCurvedVisorGeo(evalPoint, { maxTheta = Math.PI * 0.44, thickness = 0.015, segU = 32, segV = 8 } = {}) {
  const positions = [];
  const indices = [];
  const stride = segU + 1;
  const pt = new THREE.Vector3();

  // Top surface vertices (0 .. topCount-1)
  for (let j = 0; j <= segV; j++) {
    const u = j / segV;
    for (let i = 0; i <= segU; i++) {
      const theta = -maxTheta + (i / segU) * (maxTheta * 2);
      evalPoint(theta, u, pt);
      positions.push(pt.x, pt.y, pt.z);
    }
  }

  // Bottom surface vertices (tapered slightly thinner toward the outer front rim)
  const botOffset = positions.length / 3;
  for (let j = 0; j <= segV; j++) {
    const u = j / segV;
    const thick = thickness * (1 - u * 0.28);
    for (let i = 0; i <= segU; i++) {
      const theta = -maxTheta + (i / segU) * (maxTheta * 2);
      evalPoint(theta, u, pt);
      positions.push(pt.x, pt.y - thick, pt.z);
    }
  }

  // Top (+Y) & bottom (-Y) faces
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, c, d, b);

      const ba = botOffset + a;
      const bb = botOffset + b;
      const bc = botOffset + c;
      const bd = botOffset + d;
      indices.push(ba, bb, bc, bc, bb, bd);
    }
  }

  // Front curved outer rim (+Z outward)
  const topRim = segV * stride;
  const botRim = botOffset + segV * stride;
  for (let i = 0; i < segU; i++) {
    indices.push(topRim + i, botRim + i, topRim + i + 1, botRim + i, botRim + i + 1, topRim + i + 1);
  }

  // Side caps at -maxTheta and +maxTheta
  for (let j = 0; j < segV; j++) {
    const tl0 = j * stride;
    const tl1 = (j + 1) * stride;
    const bl0 = botOffset + tl0;
    const bl1 = botOffset + tl1;
    indices.push(tl0, bl0, tl1, bl0, bl1, tl1);

    const tr0 = j * stride + segU;
    const tr1 = (j + 1) * stride + segU;
    const br0 = botOffset + tr0;
    const br1 = botOffset + tr1;
    indices.push(tr0, tr1, br0, br0, tr1, br1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 1. WILD WOODLAND PLUSH BOAR & BRIGADIER BOAR (Stahlhelm M42 / M43 Field Cap)
// ============================================================================

function getBoarHeadGeometry() {
  if (_boarHeadGeo) return _boarHeadGeo;

  const r0 = 0.37;
  const geo = new THREE.SphereGeometry(r0, 56, 42);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cWalnut = new THREE.Color(0x56392a);
  const cWalnutDeep = new THREE.Color(0x3a241a);
  const cOchre = new THREE.Color(0x826045);
  const cSnoutTan = new THREE.Color(0xb57a6b);
  const cEyeShade = new THREE.Color(0x281812);
  const cMouth = new THREE.Color(0x2d1a14);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / r0;
    const uy = pos.getY(i) / r0;
    const uz = pos.getZ(i) / r0;

    // Sturdy muscular-yet-cuddly Jellycat boar skull with plump shaggy cheek jowls
    const crownNarrow = Math.max(0, uy) * 0.08;
    const jowlFullness = Math.exp(-Math.pow((uy + 0.24) / 0.4, 2)) * 0.145;
    const cheekTuft =
      Math.exp(-Math.pow((Math.abs(ux) - 0.86) / 0.26, 2)) *
      Math.exp(-Math.pow((uy + 0.18) / 0.3, 2)) *
      0.032;

    let x = ux * r0 * (0.96 - crownNarrow + jowlFullness) + Math.sign(ux) * cheekTuft;
    let y = uy * r0 * 0.94;
    let z = uz * r0 * 0.96;

    // Fluffy shaggy woodland mane ridge along the top crown
    const maneMask =
      Math.exp(-Math.pow(ux / 0.24, 2)) *
      Math.max(0, (uy - 0.24) / 0.76) *
      Math.max(0, Math.min(1, (0.68 - uz) / 0.95));
    y += maneMask * 0.028;

    // Sturdy protruding boar snout tapering forward along +Z into the oval snout disc
    let muzzleMask = 0;
    if (uz > 0.05) {
      const dx = ux / 0.62;
      const dy = (uy + 0.14) / 0.5;
      const radial2 = dx * dx + dy * dy;
      muzzleMask = Math.exp(-radial2 * 1.25) * Math.pow(Math.max(0, (uz - 0.05) / 0.95), 1.05);

      z += muzzleMask * 0.112;
      x *= 1 - muzzleMask * 0.15;
      y -= muzzleMask * 0.015;

      // Gently flatten the very front tip of the snout so the oval snout disc caps it cleanly
      if (uz > 0.84 && radial2 < 0.78) {
        const flatMask = ((uz - 0.84) / 0.16) * (1 - radial2 / 0.78);
        z = THREE.MathUtils.lerp(z, 0.442, flatMask * 0.52);
      }
    }

    // Prominent slightly furrowed plush brow ridges above the eye sockets
    let browMaskTotal = 0;
    let eyeDimpleTotal = 0;
    for (const side of [-1, 1]) {
      const browCenterY = 0.26 + (Math.abs(ux) - 0.35) * 0.14;
      const browMask =
        Math.exp(-Math.pow((ux - side * 0.36) / 0.24, 2) - Math.pow((uy - browCenterY) / 0.14, 2)) *
        Math.max(0, (uz - 0.45) / 0.55);
      z += browMask * 0.036;
      y += browMask * 0.012;
      browMaskTotal = Math.max(browMaskTotal, browMask);

      // Recessed plush eye dimples tucked beneath the brow
      const ex = ux - side * 0.42;
      const ey = uy - 0.13;
      const ez = uz - 0.86;
      const ed2 = ex * ex + ey * ey + ez * ez;
      const dimple = Math.exp(-ed2 * 24);
      z -= dimple * 0.032;
      eyeDimpleTotal = Math.max(eyeDimpleTotal, dimple);
    }

    // Soft transverse nose bridge crease right above the boar snout
    let bridgeCrease = 0;
    if (uz > 0.68 && uy > -0.05 && uy < 0.16) {
      bridgeCrease =
        Math.exp(-Math.pow((uy - 0.045) / 0.048, 2)) *
        Math.exp(-Math.pow(ux / 0.34, 2)) *
        Math.max(0, (uz - 0.68) / 0.32);
      z -= bridgeCrease * 0.012;
    }

    pos.setXYZ(i, x, y, z);

    // Seamless organic Jellycat vertex-color fur blending
    tmp.copy(cWalnut);

    // Subtle deep walnut under-jaw & nape shading
    const lowerShadow = smoothstep01((-uy - 0.35) / 0.55);
    tmp.lerp(cWalnutDeep, lowerShadow * 0.48);

    // Sandy-ochre fluffy cheek-whisker tufts sweeping along lower cheeks
    const cheekWhiskerMask =
      smoothstep01((Math.abs(ux) - 0.42) / 0.35) *
      Math.exp(-Math.pow((uy + 0.2) / 0.34, 2)) *
      smoothstep01((uz + 0.3) / 0.75);
    tmp.lerp(cOchre, cheekWhiskerMask * 0.78);

    // Lighter sandy-ochre highlight on shaggy crown mane ridge & brow peak
    tmp.lerp(cOchre, Math.min(1, maneMask * 0.82 + browMaskTotal * 0.28));

    // Soft warm dusty-rose / tan snout tip gradient leading into the rosy snout disc
    const snoutColorMask =
      smoothstep01((uz - 0.58) / 0.32) *
      Math.exp(-Math.pow(ux / 0.56, 2) - Math.pow((uy + 0.14) / 0.44, 2));
    tmp.lerp(cSnoutTan, snoutColorMask * 0.9);

    // Subtle dark eye-socket & nose-bridge crease shading
    tmp.lerp(cEyeShade, Math.min(0.85, eyeDimpleTotal * 0.72 + bridgeCrease * 0.38));

    // Subtle plush mouth crease tucked beneath lower snout
    if (uz > 0.62 && Math.abs(ux) < 0.38) {
      const mouthY = -0.39 + Math.pow(ux * 1.1, 2) * 0.14;
      const distM = Math.abs(uy - mouthY);
      if (distM < 0.028) {
        tmp.lerp(cMouth, (1 - distM / 0.028) * 0.62);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _boarHeadGeo = geo;
  return geo;
}

function getBoarSnoutDiscGeometry() {
  if (_boarSnoutDiscGeo) return _boarSnoutDiscGeo;

  const geo = new THREE.SphereGeometry(1, 32, 22);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBase = new THREE.Color(0xc28172);
  const cPadHi = new THREE.Color(0xd29486);
  const cRim = new THREE.Color(0x9a5c50);
  const cNostrilShade = new THREE.Color(0x522a24);
  const tmp = new THREE.Color();

  const rx = 0.132;
  const ry = 0.096;
  const rz = 0.056;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    let x = ux * rx;
    // Gently wider upper-mid oval silhouette like a real plush boar snout disc
    x *= 1 + uy * 0.08;
    let y = uy * ry;
    let z = uz * rz;

    // Flatten front face into a plush oval pillow pad with soft rounded edge
    if (uz > 0.25) {
      const flat = (uz - 0.25) / 0.75;
      z -= flat * flat * rz * 0.34;
    }

    // Subtle central philtrum dimple on top & bottom rim of snout disc
    z -= Math.exp(-Math.pow(ux / 0.16, 2)) * Math.max(0, uz) * 0.005;

    // Two sculpted recessed nostril hollows on the front pad
    let nostrilMask = 0;
    if (uz > 0.2) {
      for (const side of [-1, 1]) {
        const nx = (ux - side * 0.4) / 0.22;
        const ny = (uy - 0.03) / 0.32;
        const m = Math.exp(-(nx * nx + ny * ny) * 1.6) * Math.max(0, (uz - 0.2) / 0.8);
        z -= m * 0.015;
        nostrilMask = Math.max(nostrilMask, m);
      }
    }

    pos.setXYZ(i, x, y, z);

    tmp.copy(cBase);
    const frontPad = smoothstep01((uz - 0.3) / 0.65);
    tmp.lerp(cPadHi, frontPad * 0.42);
    const rimShade = smoothstep01((0.35 - uz) / 0.65);
    tmp.lerp(cRim, rimShade * 0.55);
    tmp.lerp(cNostrilShade, nostrilMask * 0.78);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _boarSnoutDiscGeo = geo;
  return geo;
}

function getBoarNostrilGeometry() {
  if (_boarNostrilGeo) return _boarNostrilGeo;
  const geo = new THREE.SphereGeometry(1, 16, 12);
  geo.scale(0.023, 0.031, 0.012);
  geo.computeVertexNormals();
  _boarNostrilGeo = geo;
  return geo;
}

function getBoarTuskGeometries() {
  if (_boarTuskLeftGeo && _boarTuskRightGeo) {
    return { left: _boarTuskLeftGeo, right: _boarTuskRightGeo };
  }
  const makePoints = (side) => [
    new THREE.Vector3(side * 0.112, -0.125, 0.328),
    new THREE.Vector3(side * 0.175, -0.112, 0.382),
    new THREE.Vector3(side * 0.214, -0.032, 0.422),
    new THREE.Vector3(side * 0.204, 0.054, 0.412),
  ];
  _boarTuskLeftGeo = createTaperedCurveGeo(makePoints(-1), 0.034, 0.008, 0xe8d4ac, 0xfff7e2, 22, 14);
  _boarTuskRightGeo = createTaperedCurveGeo(makePoints(1), 0.034, 0.008, 0xe8d4ac, 0xfff7e2, 22, 14);
  return { left: _boarTuskLeftGeo, right: _boarTuskRightGeo };
}

function getBoarBrowTuftGeometry() {
  if (_boarBrowTuftGeo) return _boarBrowTuftGeo;
  const geo = new THREE.SphereGeometry(1, 16, 12);
  geo.scale(0.068, 0.026, 0.032);
  geo.computeVertexNormals();
  _boarBrowTuftGeo = geo;
  return geo;
}

function getBoarEarTemplate() {
  if (_boarEarTemplate) return _boarEarTemplate;
  _boarEarTemplate = createSculptedPlushEarMesh({
    height: 0.24,
    width: 0.135,
    thickness: 0.062,
    outerHex: 0x4d3224,
    innerHex: 0xc98b7c,
    taperPow: 0.7,
    tipTaper: 0.66,
    backCurve: -0.028, // Gentle cute forward floppy-upright boar ear tip
    rimHighlightHex: 0x7b5a41,
  });
  return _boarEarTemplate;
}

// ============================================================================
// WWII STAHLHELM M42 STEEL HELMET (for Brigadier Boar)
// ============================================================================

/**
 * Evaluates a point on the sculpted WWII Stahlhelm M42 dome + curved front visor +
 * signature deep flared ear & neck skirt for spherical angles (theta, phi).
 */
function evalStahlhelmM42Point(theta, phi, out) {
  const sinPhi = Math.sin(phi);
  const ux = sinPhi * Math.sin(theta);
  const uy = Math.cos(phi);
  const uz = sinPhi * Math.cos(theta);

  const maxPhi = Math.PI * 0.63;
  const v = Math.min(1, phi / maxPhi);

  // Authentic slightly oval WWII Stahlhelm dome planform
  const rx = 0.362;
  const ry = 0.315;
  const rz = 0.398;

  let x = ux * rx;
  let y = uy * ry;
  let z = uz * rz;

  // Stepped M42 lower visor peak & flared neck/ear skirt
  if (v > 0.54) {
    const skirtT = (v - 0.54) / 0.46;
    const smoothSkirt = smoothstep01(skirtT);

    // Front visor zone (+Z) vs side/rear neck-guard skirt
    const frontSmooth = smoothstep01((uz - 0.18) / 0.52);
    const backSideMask = 1 - frontSmooth;

    // Front visor curves higher above the eyes & flares forward into a crisp peak
    y += frontSmooth * smoothSkirt * 0.112;
    z += frontSmooth * smoothSkirt * 0.078;
    x *= 1 + frontSmooth * smoothSkirt * 0.045;

    // Classic coal-scuttle flared side & rear skirt dropping low over nape/temples
    y -= backSideMask * smoothSkirt * 0.036;
    const flare = backSideMask * Math.pow(skirtT, 1.32) * 0.178;
    x *= 1 + flare;
    z *= 1 + flare * (uz < 0 ? 1.18 : 0.68);

    // Subtle inward crease at the temple step for crisp Stahlhelm silhouette
    const crimp = Math.exp(-Math.pow((v - 0.59) / 0.065, 2)) * backSideMask * 0.02;
    x *= 1 - crimp;
    z *= 1 - crimp;
  }

  out.set(x, y, z);
  return out;
}

function getStahlhelmGeometries() {
  if (_stahlhelmShellGeo) {
    return {
      shell: _stahlhelmShellGeo,
      rim: _stahlhelmRimGeo,
      lug: _stahlhelmLugGeo,
      lugPin: _stahlhelmLugPinGeo,
      decal: _stahlhelmDecalGeo,
      strap: _stahlhelmStrapGeo,
      buckle: _stahlhelmBuckleGeo,
    };
  }

  const maxPhi = Math.PI * 0.63;
  const segU = 52;
  const segV = 28;
  const shellGeo = new THREE.SphereGeometry(1, segU, segV, 0, Math.PI * 2, 0, maxPhi);
  const pos = shellGeo.attributes.position;
  const tmp = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const phi = Math.acos(Math.max(-1, Math.min(1, py)));
    const theta = Math.atan2(px, pz);
    evalStahlhelmM42Point(theta, phi, tmp);
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  shellGeo.computeVertexNormals();
  _stahlhelmShellGeo = shellGeo;

  // Exact-fit metallic lower rim bead tracing the flared M42 bottom edge
  const rimPoints = [];
  const rimSteps = 56;
  for (let i = 0; i < rimSteps; i++) {
    const theta = (i / rimSteps) * Math.PI * 2;
    rimPoints.push(evalStahlhelmM42Point(theta, maxPhi, new THREE.Vector3()));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPoints, true);
  _stahlhelmRimGeo = new THREE.TubeGeometry(rimCurve, 64, 0.0095, 8, true);

  // Side ventilation lugs
  _stahlhelmLugGeo = new THREE.CylinderGeometry(0.017, 0.022, 0.018, 12);
  _stahlhelmLugGeo.rotateZ(Math.PI / 2);
  _stahlhelmLugPinGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.022, 8);
  _stahlhelmLugPinGeo.rotateZ(Math.PI / 2);

  // Tactical crest decal plane
  _stahlhelmDecalGeo = new THREE.PlaneGeometry(0.115, 0.135);

  // Dark leather chinstrap curving cleanly from helmet temples down under the boar's chin
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.355, -0.075, 0.02),
    new THREE.Vector3(-0.335, -0.225, 0.125),
    new THREE.Vector3(-0.215, -0.375, 0.21),
    new THREE.Vector3(0.0, -0.435, 0.235),
    new THREE.Vector3(0.215, -0.375, 0.21),
    new THREE.Vector3(0.335, -0.225, 0.125),
    new THREE.Vector3(0.355, -0.075, 0.02),
  ]);
  _stahlhelmStrapGeo = new THREE.TubeGeometry(strapCurve, 32, 0.014, 8, false);
  _stahlhelmBuckleGeo = new THREE.BoxGeometry(0.022, 0.036, 0.034);

  return {
    shell: _stahlhelmShellGeo,
    rim: _stahlhelmRimGeo,
    lug: _stahlhelmLugGeo,
    lugPin: _stahlhelmLugPinGeo,
    decal: _stahlhelmDecalGeo,
    strap: _stahlhelmStrapGeo,
    buckle: _stahlhelmBuckleGeo,
  };
}

function getStahlhelmDecalTexture() {
  if (_stahlhelmDecalTex) return _stahlhelmDecalTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Classic crisp painted tactical helmet shield crest (woodland brigadier insignia)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(22, 14);
  ctx.lineTo(106, 14);
  ctx.lineTo(106, 66);
  ctx.quadraticCurveTo(106, 102, 64, 118);
  ctx.quadraticCurveTo(22, 102, 22, 66);
  ctx.closePath();
  ctx.fillStyle = '#1c201e';
  ctx.fill();
  ctx.clip();

  // Diagonal tritone tactical heraldry bands (feldgrau charcoal, ivory-white & crimson)
  ctx.fillStyle = '#ece6d5';
  ctx.beginPath();
  ctx.moveTo(14, 48);
  ctx.lineTo(114, 24);
  ctx.lineTo(114, 52);
  ctx.lineTo(14, 76);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#a82824';
  ctx.beginPath();
  ctx.moveTo(14, 76);
  ctx.lineTo(114, 52);
  ctx.lineTo(114, 86);
  ctx.lineTo(14, 110);
  ctx.closePath();
  ctx.fill();

  // Crisp golden brigadier chevron / boar-tusk emblem at shield center
  ctx.strokeStyle = '#e8bd4c';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(42, 64);
  ctx.lineTo(64, 42);
  ctx.lineTo(86, 64);
  ctx.stroke();

  ctx.restore();

  // Crisp metallic silver-white shield border
  ctx.beginPath();
  ctx.moveTo(22, 14);
  ctx.lineTo(106, 14);
  ctx.lineTo(106, 66);
  ctx.quadraticCurveTo(106, 102, 64, 118);
  ctx.quadraticCurveTo(22, 102, 22, 66);
  ctx.closePath();
  ctx.strokeStyle = '#d6d2c4';
  ctx.lineWidth = 5;
  ctx.stroke();

  _stahlhelmDecalTex = new THREE.CanvasTexture(canvas);
  _stahlhelmDecalTex.colorSpace = THREE.SRGBColorSpace;
  return _stahlhelmDecalTex;
}

function buildStahlhelmM42() {
  const helmetGroup = new THREE.Group();
  const geos = getStahlhelmGeometries();

  const steelMat = getCachedStandardMat('stahlhelm_steel', {
    color: 0x3d443d,
    roughness: 0.62,
    metalness: 0.32,
    side: THREE.DoubleSide,
  });
  const rimMat = getCachedStandardMat('stahlhelm_rim', {
    color: 0x576057,
    roughness: 0.36,
    metalness: 0.62,
  });
  const lugMat = getCachedStandardMat('stahlhelm_lug', {
    color: 0x2b302b,
    roughness: 0.45,
    metalness: 0.56,
  });
  const pinMat = getCachedStandardMat('stahlhelm_pin', {
    color: 0x151816,
    roughness: 0.85,
    metalness: 0.2,
  });
  const leatherMat = getCachedStandardMat('stahlhelm_leather', {
    color: 0x2a1d16,
    roughness: 0.78,
    metalness: 0.06,
  });
  const buckleMat = getCachedStandardMat('stahlhelm_buckle', {
    color: 0xc9a042,
    roughness: 0.34,
    metalness: 0.68,
  });
  const decalMat = getCachedStandardMat('stahlhelm_decal', {
    map: getStahlhelmDecalTexture(),
    transparent: true,
    roughness: 0.48,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });

  // Main sculpted M42 steel dome + flared skirt
  const shell = new THREE.Mesh(geos.shell, steelMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  helmetGroup.add(shell);

  // Subtle brushed metallic rim along the flared edge
  const rim = new THREE.Mesh(geos.rim, rimMat);
  rim.castShadow = true;
  helmetGroup.add(rim);

  // Side ventilation lugs on both temples
  const lugPos = new THREE.Vector3();
  for (const side of [-1, 1]) {
    evalStahlhelmM42Point(side * Math.PI * 0.47, Math.PI * 0.43, lugPos);
    const lug = new THREE.Mesh(geos.lug, lugMat);
    lug.position.set(lugPos.x + side * 0.005, lugPos.y, lugPos.z);
    helmetGroup.add(lug);

    const pin = new THREE.Mesh(geos.lugPin, pinMat);
    pin.position.set(lugPos.x + side * 0.008, lugPos.y, lugPos.z);
    helmetGroup.add(pin);
  }

  // Tiny crisp painted tactical shield crest on the right flank of the helmet
  const decalPos = evalStahlhelmM42Point(Math.PI * 0.46, Math.PI * 0.54, new THREE.Vector3());
  const decal = new THREE.Mesh(geos.decal, decalMat);
  decal.position.set(decalPos.x + 0.012, decalPos.y + 0.006, decalPos.z + 0.008);
  decal.rotation.y = Math.PI * 0.48;
  decal.rotation.z = 0.12;
  helmetGroup.add(decal);

  // Dark leather chinstrap sweeping down the cheeks + brass side buckle
  const strap = new THREE.Mesh(geos.strap, leatherMat);
  strap.castShadow = true;
  helmetGroup.add(strap);

  const buckle = new THREE.Mesh(geos.buckle, buckleMat);
  buckle.position.set(-0.295, -0.29, 0.165);
  buckle.rotation.z = 0.55;
  buckle.rotation.y = -0.4;
  helmetGroup.add(buckle);

  return helmetGroup;
}

// ============================================================================
// WWII TRANSPORT/LOGISTICS M43 EINHEITSFELDMÜTZE + DRIVER GOGGLES (for Boar)
// ============================================================================

function evalM43VisorPoint(theta, u, out) {
  const proj = 0.138 * Math.pow(Math.max(0, Math.cos(theta * 1.12)), 0.78);
  const x = Math.sin(theta) * (0.214 + proj * u * 0.65);
  const z = Math.cos(theta) * (0.240 + proj * u * 1.05);
  const y = -0.016 - Math.pow(u, 1.38) * (0.024 + 0.034 * Math.max(0, Math.cos(theta)));
  out.set(x, y, z);
  return out;
}

function createM43EarFlapBandGeo() {
  const segU = 44;
  const segV = 6;
  const scaleX = 0.91;
  const scaleZ = 1.03;
  const rOuterBase = 0.245;
  const thickness = 0.009;
  const yBot = -0.024;

  const positions = [];
  const indices = [];
  const stride = segU + 1;

  // Authentic M43 fold-down ear-flap (Umschlag) contour: tall around sides/back,
  // dipping cleanly in a scalloped step toward the front buttoned overlap
  const getFlapTopY = (theta) => {
    const frontness = Math.cos(theta);
    const frontDip = smoothstep01((frontness - 0.28) / 0.52);
    const buttonPlacket = Math.exp(-Math.pow((1 - frontness) / 0.08, 2)) * 0.004;
    return 0.072 - frontDip * 0.018 + buttonPlacket;
  };

  const getFlapRadius = (theta, v, isInner) => {
    const frontness = Math.cos(theta);
    // Subtle raised placket overlap at the front center where the two flaps button together
    const frontOverlap = Math.exp(-Math.pow((1 - frontness) / 0.06, 2)) * 0.0045;
    const taper = 1 - v * 0.025;
    const r = (rOuterBase + frontOverlap) * taper;
    return isInner ? r - thickness : r;
  };

  // Outer wall
  const outerOffset = 0;
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    for (let i = 0; i <= segU; i++) {
      const theta = (i / segU) * Math.PI * 2;
      const r = getFlapRadius(theta, v, false);
      const y = THREE.MathUtils.lerp(yBot, getFlapTopY(theta), v);
      positions.push(Math.sin(theta) * r * scaleX, y, Math.cos(theta) * r * scaleZ);
    }
  }

  // Inner wall
  const innerOffset = positions.length / 3;
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    for (let i = 0; i <= segU; i++) {
      const theta = (i / segU) * Math.PI * 2;
      const r = getFlapRadius(theta, v, true);
      const y = THREE.MathUtils.lerp(yBot, getFlapTopY(theta), v);
      positions.push(Math.sin(theta) * r * scaleX, y, Math.cos(theta) * r * scaleZ);
    }
  }

  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = outerOffset + j * stride + i;
      const b = a + 1;
      const d = a + stride;
      const c = d + 1;
      indices.push(a, b, d, b, c, d);

      const ia = innerOffset + j * stride + i;
      const ib = ia + 1;
      const id = ia + stride;
      const ic = id + 1;
      indices.push(ia, id, ib, ib, id, ic);
    }
  }

  // Top & bottom edges
  const oTop = outerOffset + segV * stride;
  const iTop = innerOffset + segV * stride;
  for (let i = 0; i < segU; i++) {
    indices.push(oTop + i, oTop + i + 1, iTop + i, oTop + i + 1, iTop + i + 1, iTop + i);
    indices.push(outerOffset + i, innerOffset + i, outerOffset + i + 1, outerOffset + i + 1, innerOffset + i, innerOffset + i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getTransportM43CapCache() {
  if (_m43CapCache) return _m43CapCache;

  const scaleX = 0.91;
  const scaleZ = 1.03;

  // 1. Soft sculpted feldgrau-olive wool M43 field cap crown (oval, slightly taller in front)
  const bodyProfile = [
    new THREE.Vector2(0.236, -0.025),
    new THREE.Vector2(0.239, 0.032),
    new THREE.Vector2(0.231, 0.098),
    new THREE.Vector2(0.219, 0.132),
    new THREE.Vector2(0.184, 0.144),
    new THREE.Vector2(0.105, 0.150),
    new THREE.Vector2(0.0, 0.152),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyProfile, 38);
  const bPos = bodyGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i) * scaleX;
    let y = bPos.getY(i);
    const z = bPos.getZ(i) * scaleZ;
    const hW = smoothstep01((y + 0.01) / 0.13);
    // Authentic M43 gentle forward lift & soft wool crown fullness
    y += hW * (z * 0.088);
    bPos.setXYZ(i, x, y, z);
  }
  bodyGeo.computeVertexNormals();

  // 2. Cornflower-blue (Transport/Nachschub) crown piping seam tracing the upper oval rim
  const pipingGeo = new THREE.TorusGeometry(0.220, 0.0072, 10, 42);
  pipingGeo.rotateX(Math.PI / 2);
  const pPos = pipingGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i) * scaleX;
    let y = pPos.getY(i) + 0.132;
    const z = pPos.getZ(i) * scaleZ;
    y += z * 0.088;
    pPos.setXYZ(i, x, y, z);
  }
  pipingGeo.computeVertexNormals();

  // 3. Fold-down side ear-flaps (Umschlag) + two tiny front pewter buttons
  const flapGeo = createM43EarFlapBandGeo();
  const buttonGeo = new THREE.CylinderGeometry(0.0115, 0.012, 0.0075, 12);
  buttonGeo.rotateX(Math.PI / 2);

  // 4. Curved cloth front visor peak shading the boar's brow
  const visorGeo = createCurvedVisorGeo(evalM43VisorPoint, {
    maxTheta: Math.PI * 0.40,
    thickness: 0.013,
    segU: 28,
    segV: 7,
  });

  // 5. Slim dark-leather driver goggle strap hugging the M43 cap sides & back
  const strapPts = [];
  const strapSteps = 40;
  for (let i = 0; i < strapSteps; i++) {
    const theta = (i / strapSteps) * Math.PI * 2;
    const sx = Math.sin(theta) * 0.241 * scaleX;
    const sz = Math.cos(theta) * 0.241 * scaleZ;
    const sy = 0.084 + sz * 0.055;
    strapPts.push(new THREE.Vector3(sx, sy, sz));
  }
  const strapCurve = new THREE.CatmullRomCurve3(strapPts, true);
  const strapGeo = new THREE.TubeGeometry(strapCurve, 44, 0.011, 8, true);
  const strapClipGeo = new THREE.BoxGeometry(0.014, 0.026, 0.022);

  // 6. Twin round steel-framed dust goggles with warm dusty-amber lenses
  const goggleCushionGeo = new THREE.CylinderGeometry(0.049, 0.052, 0.016, 20);
  goggleCushionGeo.rotateX(Math.PI / 2);
  const goggleFrameGeo = new THREE.CylinderGeometry(0.045, 0.047, 0.026, 22);
  goggleFrameGeo.rotateX(Math.PI / 2);
  const goggleBezelGeo = new THREE.TorusGeometry(0.044, 0.0058, 8, 22);
  const goggleLensGeo = new THREE.SphereGeometry(0.041, 18, 12);
  goggleLensGeo.scale(1, 1, 0.26);
  const goggleBridgeGeo = new THREE.BoxGeometry(0.056, 0.015, 0.014);

  const woolMat = getCachedStandardMat('m43_feldgrau_wool', {
    color: 0x4b5346,
    roughness: 0.88,
    metalness: 0.03,
  });
  const flapMat = getCachedStandardMat('m43_feldgrau_flap', {
    color: 0x434b3f,
    roughness: 0.90,
    metalness: 0.02,
  });
  const visorMat = getCachedStandardMat('m43_feldgrau_visor', {
    color: 0x41493d,
    roughness: 0.90,
    metalness: 0.02,
  });
  const pipingMat = getCachedStandardMat('m43_nachschub_blue', {
    color: 0x4e86c8,
    roughness: 0.56,
    metalness: 0.06,
  });
  const pewterMat = getCachedStandardMat('m43_pewter_button', {
    color: 0x90979e,
    roughness: 0.40,
    metalness: 0.56,
  });
  const strapMat = getCachedStandardMat('driver_goggle_strap', {
    color: 0x2b1f17,
    roughness: 0.78,
    metalness: 0.06,
  });
  const cushionMat = getCachedStandardMat('driver_goggle_cushion', {
    color: 0x221d1a,
    roughness: 0.90,
    metalness: 0.04,
  });
  const steelMat = getCachedStandardMat('driver_goggle_steel', {
    color: 0x5d656d,
    roughness: 0.36,
    metalness: 0.66,
  });
  const bezelMat = getCachedStandardMat('driver_goggle_bezel', {
    color: 0x7a838c,
    roughness: 0.28,
    metalness: 0.72,
  });
  const lensMat = getCachedStandardMat('driver_goggle_lens', {
    color: 0xd4b472,
    emissive: 0x1a1206,
    roughness: 0.16,
    metalness: 0.22,
  });

  _m43CapCache = {
    bodyGeo,
    pipingGeo,
    flapGeo,
    buttonGeo,
    visorGeo,
    strapGeo,
    strapClipGeo,
    goggleCushionGeo,
    goggleFrameGeo,
    goggleBezelGeo,
    goggleLensGeo,
    goggleBridgeGeo,
    woolMat,
    flapMat,
    visorMat,
    pipingMat,
    pewterMat,
    strapMat,
    cushionMat,
    steelMat,
    bezelMat,
    lensMat,
  };
  return _m43CapCache;
}

function buildTransportM43Cap() {
  const c = getTransportM43CapCache();
  const capGroup = new THREE.Group();

  // Main feldgrau-olive wool M43 cap body
  const body = new THREE.Mesh(c.bodyGeo, c.woolMat);
  body.castShadow = true;
  body.receiveShadow = true;
  capGroup.add(body);

  // Cornflower-blue Transport (Nachschub) crown piping seam
  const piping = new THREE.Mesh(c.pipingGeo, c.pipingMat);
  capGroup.add(piping);

  // Fold-down side ear-flaps buttoned in front
  const flaps = new THREE.Mesh(c.flapGeo, c.flapMat);
  flaps.castShadow = true;
  flaps.receiveShadow = true;
  capGroup.add(flaps);

  // Two tiny stacked pewter front flap buttons
  for (const by of [0.008, 0.034]) {
    const btn = new THREE.Mesh(c.buttonGeo, c.pewterMat);
    btn.position.set(0, by, 0.259);
    capGroup.add(btn);
  }

  // Soft curved cloth front visor peak
  const visor = new THREE.Mesh(c.visorGeo, c.visorMat);
  visor.castShadow = true;
  visor.receiveShadow = true;
  capGroup.add(visor);

  // Slim dark-leather driver goggle strap + side steel adjuster clips
  const strap = new THREE.Mesh(c.strapGeo, c.strapMat);
  strap.castShadow = true;
  capGroup.add(strap);

  for (const side of [-1, 1]) {
    const clip = new THREE.Mesh(c.strapClipGeo, c.steelMat);
    clip.position.set(side * 0.221, 0.084, 0.015);
    clip.rotation.y = side * 0.08;
    capGroup.add(clip);
  }

  // Twin pushed-up round steel-framed truck-driver dust goggles on front of cap
  const bridge = new THREE.Mesh(c.goggleBridgeGeo, c.strapMat);
  bridge.position.set(0, 0.096, 0.246);
  bridge.rotation.x = -0.22;
  capGroup.add(bridge);

  for (const side of [-1, 1]) {
    const eyePod = new THREE.Group();
    eyePod.position.set(side * 0.074, 0.096, 0.236);
    eyePod.rotation.y = side * 0.26;
    eyePod.rotation.x = -0.22;
    capGroup.add(eyePod);

    const cushion = new THREE.Mesh(c.goggleCushionGeo, c.cushionMat);
    cushion.position.z = -0.008;
    eyePod.add(cushion);

    const frame = new THREE.Mesh(c.goggleFrameGeo, c.steelMat);
    frame.position.z = 0.005;
    frame.castShadow = true;
    eyePod.add(frame);

    const bezel = new THREE.Mesh(c.goggleBezelGeo, c.bezelMat);
    bezel.position.z = 0.018;
    eyePod.add(bezel);

    const lens = new THREE.Mesh(c.goggleLensGeo, c.lensMat);
    lens.position.z = 0.015;
    eyePod.add(lens);
  }

  return capGroup;
}

/**
 * High-poly Jellycat-plush-style Wild Woodland Boar head.
 * When `isBrigadier === true`, equips an authentic sculpted WWII Stahlhelm M42 steel helmet.
 * Otherwise equips a WWII Transport/Logistics M43 Einheitsfeldmütze with pushed-up driver goggles.
 */
export function buildBoarHead(isBrigadier = false) {
  const group = new THREE.Group();

  // 1. High-poly 56x42 sculpted plush boar head
  const headMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.93,
    bumpScale: 0.0085,
  });
  const head = new THREE.Mesh(getBoarHeadGeometry(), headMat);
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  // 2. Sculpted flattened oval plush boar snout disc + recessed nostrils (tilted slightly upward)
  const snoutGroup = new THREE.Group();
  snoutGroup.position.set(0, -0.062, 0.448);
  snoutGroup.rotation.x = -0.14;
  group.add(snoutGroup);

  const snoutMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.86,
    bumpScale: 0.006,
  });
  const snoutDisc = new THREE.Mesh(getBoarSnoutDiscGeometry(), snoutMat);
  snoutDisc.castShadow = true;
  snoutDisc.receiveShadow = true;
  snoutGroup.add(snoutDisc);

  const nostrilMat = getPlushMaterial(0x221311, {
    roughness: 0.68,
    metalness: 0.04,
    bumpScale: 0.003,
  });
  const nostrilGeo = getBoarNostrilGeometry();
  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(nostrilGeo, nostrilMat);
    nostril.position.set(side * 0.052, 0.004, 0.036);
    nostril.rotation.z = -side * 0.2;
    nostril.rotation.y = side * 0.14;
    snoutGroup.add(nostril);
  }

  // 3. Pair of curved ivory plush tusks sweeping upward & outward from lower snout
  const tusks = getBoarTuskGeometries();
  const tuskMat = getCachedStandardMat('boar_tusk_ivory', {
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.04,
  });
  const leftTusk = new THREE.Mesh(tusks.left, tuskMat);
  leftTusk.castShadow = true;
  group.add(leftTusk);

  const rightTusk = new THREE.Mesh(tusks.right, tuskMat);
  rightTusk.castShadow = true;
  group.add(rightTusk);

  // 4. Expressive glossy dark safety eyes tucked beneath furrowed plush brow tufts
  addSafetyEyes(group, {
    x: 0.154,
    y: 0.048,
    z: 0.312,
    radius: 0.045,
    color: 0x090808,
  });

  const browTuftGeo = getBoarBrowTuftGeometry();
  const browMat = getPlushMaterial(0x462d20, { roughness: 0.94, bumpScale: 0.008 });
  const furrowAngle = isBrigadier ? 0.34 : 0.2;
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(browTuftGeo, browMat);
    brow.position.set(side * 0.148, 0.105, 0.328);
    brow.rotation.z = side * furrowAngle;
    brow.rotation.y = side * 0.28;
    brow.rotation.x = 0.12;
    brow.castShadow = true;
    group.add(brow);
  }

  // 5. Sculpted floppy-upright plush boar ears (dark walnut outer, dusty-pink inner hollow)
  const earTemplate = getBoarEarTemplate();
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earTemplate.geometry, earTemplate.material);
    if (isBrigadier) {
      // Positioned cleanly flanking/beneath the Stahlhelm flared side skirt
      ear.position.set(side * 0.285, 0.115, -0.055);
      ear.rotation.z = -side * 0.86;
      ear.rotation.x = 0.12;
      ear.rotation.y = side * 0.18;
    } else {
      // Positioned cleanly framing the M43 transport field cap with zero clipping
      ear.position.set(side * 0.264, 0.192, -0.058);
      ear.rotation.z = -side * 0.66;
      ear.rotation.x = 0.14;
      ear.rotation.y = side * 0.2;
    }
    ear.castShadow = true;
    ear.receiveShadow = true;
    group.add(ear);
  }

  // 6. Cozy dark field-grey/brown plush tanker neck scarf
  addPlushNeckScarf(group, {
    y: -0.275,
    radius: 0.245,
    tube: 0.068,
    colorHex: isBrigadier ? 0x374038 : 0x433b33,
    shoulderHex: 0x4b3123,
  });

  // 7. Headgear: Brigadier Boar's WWII Stahlhelm M42, or regular Boar's Transport M43 cap + goggles
  if (isBrigadier) {
    const helmet = buildStahlhelmM42();
    helmet.position.set(0, 0.142, -0.025);
    helmet.rotation.x = -0.07;
    group.add(helmet);
  } else {
    const m43Cap = buildTransportM43Cap();
    m43Cap.position.set(0, 0.285, 0.025);
    m43Cap.rotation.x = -0.04;
    group.add(m43Cap);
  }

  return group;
}

// ============================================================================
// 2. FIELD MARSHAL POLAR / SNOW PLUSH BEAR (Generalfeldmarschall Schirmmütze)
// ============================================================================

/**
 * Evaluates the sculpted 64x48 Jellycat Bashful Snow Bear head position + muzzleMask
 * so both the head vertices and embroidered smile curves align with zero gap.
 */
function evalBearHeadPos(ux, uy, uz, out) {
  const r0 = 0.43;
  const crownNarrow = Math.max(0, uy) * 0.08;
  const lowerPlump = Math.exp(-Math.pow((uy + 0.24) / 0.44, 2)) * 0.11;

  let x = ux * r0 * (0.98 - crownNarrow + lowerPlump);
  let y = uy * r0 * 0.91;
  let z = uz * r0 * 0.95;

  // Softly sculpted short rounded bear muzzle protruding gently along +Z
  let muzzleMask = 0;
  if (uz > 0.1) {
    const dx = ux / 0.56;
    const dy = (uy + 0.17) / 0.46;
    const radial2 = dx * dx + dy * dy;
    muzzleMask = Math.exp(-radial2 * 1.42) * Math.pow(Math.max(0, (uz - 0.1) / 0.9), 1.08);
    z += muzzleMask * 0.165;
    x *= 1 - muzzleMask * 0.14;
    y -= muzzleMask * 0.016;
  }

  // Gentle recessed plush eye sockets
  let eyeDimple = 0;
  for (const side of [-1, 1]) {
    const ex = ux - side * 0.39;
    const ey = uy - 0.14;
    const ez = uz - 0.88;
    const ed2 = ex * ex + ey * ey + ez * ez;
    const d = Math.exp(-ed2 * 22);
    z -= d * 0.028;
    eyeDimple = Math.max(eyeDimple, d);
  }

  // Subtle plush philtrum crease under the bear nose
  if (uz > 0.68 && uy < -0.14 && uy > -0.52) {
    z -= Math.exp(-Math.pow(ux / 0.085, 2)) * 0.011;
  }

  // Soft adorable chin dimple tucked below the bear muzzle
  if (uz > 0.55 && uy < -0.38 && uy > -0.78) {
    const chinMask =
      Math.exp(-Math.pow(ux / 0.24, 2)) *
      Math.exp(-Math.pow((uy + 0.54) / 0.14, 2)) *
      Math.max(0, (uz - 0.55) / 0.45);
    z -= chinMask * 0.014;
  }

  out.set(x, y, z);
  return { muzzleMask, eyeDimple };
}

function getBearHeadGeometry() {
  if (_bearHeadGeo) return _bearHeadGeo;

  const r0 = 0.43;
  const geo = new THREE.SphereGeometry(r0, 64, 48);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cSnow = new THREE.Color(0xf2eee6);
  const cVanilla = new THREE.Color(0xfbf6ea);
  const cShadow = new THREE.Color(0xdad2c6);
  const cStitch = new THREE.Color(0x3a261c);
  const tmp = new THREE.Color();
  const pt = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / r0;
    const uy = pos.getY(i) / r0;
    const uz = pos.getZ(i) / r0;

    const { muzzleMask, eyeDimple } = evalBearHeadPos(ux, uy, uz, pt);
    pos.setXYZ(i, pt.x, pt.y, pt.z);

    // Lush creamy snow-white coat with subtly warmer vanilla-cream muzzle & cheek hollows
    tmp.copy(cSnow);
    const cheekWarmth =
      Math.exp(-Math.pow((Math.abs(ux) - 0.48) / 0.34, 2)) *
      Math.exp(-Math.pow((uy + 0.2) / 0.3, 2)) *
      smoothstep01((uz - 0.15) / 0.55);
    tmp.lerp(cVanilla, Math.min(1, muzzleMask * 0.92 + cheekWarmth * 0.45));

    // Faint champagne-grey shadow under jaw, brow & recessed eye dimples
    const jawShadow = smoothstep01((-uy - 0.42) / 0.48);
    const browShadow =
      Math.exp(-Math.pow((uy - 0.34) / 0.16, 2)) *
      Math.exp(-Math.pow(ux / 0.52, 2)) *
      smoothstep01((uz - 0.42) / 0.48);
    tmp.lerp(cShadow, Math.min(0.62, jawShadow * 0.48 + eyeDimple * 0.36 + browShadow * 0.22));

    // Cute stitched dark-brown bear vertical philtrum + gentle smile curve under nose
    if (uz > 0.72) {
      if (uy < -0.15 && uy > -0.37 && Math.abs(ux) < 0.032) {
        const philFade = 1 - Math.abs(ux) / 0.032;
        tmp.lerp(cStitch, philFade * 0.78);
      }
      if (Math.abs(ux) < 0.24) {
        const smileY = -0.35 + Math.pow(Math.abs(ux) / 0.22, 1.85) * 0.105;
        const distSmile = Math.abs(uy - smileY);
        const endFade = smoothstep01((0.24 - Math.abs(ux)) / 0.045);
        if (distSmile < 0.028) {
          tmp.lerp(cStitch, (1 - distSmile / 0.028) * 0.76 * endFade);
        }
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _bearHeadGeo = geo;
  return geo;
}

function getBearSmileGeometries() {
  if (_bearPhiltrumGeo && _bearSmileGeo) {
    return { philtrum: _bearPhiltrumGeo, smile: _bearSmileGeo };
  }

  const sampleMuzzleSurface = (ux, uy) => {
    const uz = Math.sqrt(Math.max(0.01, 1 - ux * ux - uy * uy));
    const p = new THREE.Vector3();
    evalBearHeadPos(ux, uy, uz, p);
    p.z += 0.0045;
    return p;
  };

  // Crisp stitched vertical philtrum thread below nose
  const philPoints = [];
  for (let i = 0; i <= 6; i++) {
    const uy = -0.16 - (i / 6) * 0.19;
    philPoints.push(sampleMuzzleSurface(0, uy));
  }
  _bearPhiltrumGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(philPoints), 10, 0.0068, 7, false);

  // Crisp stitched gentle bear smile curve
  const smilePoints = [];
  for (let i = -8; i <= 8; i++) {
    const ux = (i / 8) * 0.21;
    const uy = -0.35 + Math.pow(Math.abs(ux) / 0.21, 1.85) * 0.1;
    smilePoints.push(sampleMuzzleSurface(ux, uy));
  }
  _bearSmileGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePoints), 22, 0.0068, 7, false);

  return { philtrum: _bearPhiltrumGeo, smile: _bearSmileGeo };
}

function getBearEarTemplate() {
  if (_bearEarTemplate) return _bearEarTemplate;
  _bearEarTemplate = createSculptedPlushEarMesh({
    height: 0.215,
    width: 0.165,
    thickness: 0.072,
    outerHex: 0xf2eee6,
    innerHex: 0xf0d8ce,
    tipTaper: 0.25,
    taperPow: 0.45,
    backCurve: 0.014,
  });
  return _bearEarTemplate;
}

// ============================================================================
// WWII GENERALFELDMARSCHALL PEAKED CAP (SCHIRMMÜTZE) & UNIFORM COLLAR DETAILS
// ============================================================================

function evalMarshalVisorPoint(theta, u, out) {
  const proj = 0.175 * Math.pow(Math.max(0, Math.cos(theta * 1.06)), 0.78);
  const x = Math.sin(theta) * (0.236 + proj * u * 0.72);
  const z = Math.cos(theta) * (0.246 + proj * u * 1.16);
  const y = -0.036 - Math.pow(u, 1.48) * (0.038 + 0.046 * Math.max(0, Math.cos(theta)));
  out.set(x, y, z);
  return out;
}

function getMarshalCapCache() {
  if (_marshalCapCache) return _marshalCapCache;

  const zOval = 1.05;

  // 1. Sculpted high-poly saddle-top (Sattelform) flared cap crown
  const crownProfile = [
    new THREE.Vector2(0.232, 0.0),
    new THREE.Vector2(0.244, 0.028),
    new THREE.Vector2(0.285, 0.075),
    new THREE.Vector2(0.342, 0.135),
    new THREE.Vector2(0.346, 0.158),
    new THREE.Vector2(0.302, 0.178),
    new THREE.Vector2(0.18, 0.188),
    new THREE.Vector2(0.0, 0.192),
  ];
  const crownGeo = new THREE.LatheGeometry(crownProfile, 44);
  const cPos = crownGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    let y = cPos.getY(i);
    const z = cPos.getZ(i);
    const heightWeight = smoothstep01((y - 0.035) / 0.125);
    const frontLift = Math.max(0, z / 0.34) * 0.068;
    const sideDip = -Math.pow(Math.abs(x) / 0.34, 2) * 0.022;
    const backSlight = Math.max(0, -z / 0.34) * 0.016;
    y += heightWeight * (frontLift + sideDip + backSlight);
    cPos.setXYZ(i, x, y, z * zOval);
  }
  crownGeo.computeVertexNormals();

  // 2. Top crown-edge metallic gold piping sculpted to hug the saddle-top flare
  const topPipingGeo = new THREE.TorusGeometry(0.345, 0.0095, 10, 44);
  topPipingGeo.rotateX(Math.PI / 2);
  const pPos = topPipingGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    let y = pPos.getY(i) + 0.148;
    const z = pPos.getZ(i);
    const frontLift = Math.max(0, z / 0.34) * 0.068;
    const sideDip = -Math.pow(Math.abs(x) / 0.34, 2) * 0.022;
    const backSlight = Math.max(0, -z / 0.34) * 0.016;
    y += frontLift + sideDip + backSlight;
    pPos.setXYZ(i, x, y, z * zOval);
  }
  topPipingGeo.computeVertexNormals();

  // 3. Wide dark velvet cap band + upper & lower metallic gold piping rings
  const bandGeo = new THREE.CylinderGeometry(0.233, 0.239, 0.084, 36);
  bandGeo.scale(1, 1, zOval);

  const bandPipingTopGeo = new THREE.TorusGeometry(0.236, 0.0085, 10, 40);
  bandPipingTopGeo.rotateX(Math.PI / 2);
  bandPipingTopGeo.scale(1, 1, zOval);

  const bandPipingBotGeo = new THREE.TorusGeometry(0.241, 0.0085, 10, 40);
  bandPipingBotGeo.rotateX(Math.PI / 2);
  bandPipingBotGeo.scale(1, 1, zOval);

  // 4. Curved glossy black patent-leather visor peak + metallic gold embroidered edge & oak-leaf scallops
  const visorGeo = createCurvedVisorGeo(evalMarshalVisorPoint, {
    maxTheta: Math.PI * 0.44,
    thickness: 0.017,
    segU: 34,
    segV: 9,
  });

  const visorRimPts = [];
  const rimSteps = 34;
  for (let i = 0; i <= rimSteps; i++) {
    const theta = -Math.PI * 0.435 + (i / rimSteps) * (Math.PI * 0.87);
    const pt = evalMarshalVisorPoint(theta, 1.0, new THREE.Vector3());
    pt.y -= 0.003;
    visorRimPts.push(pt);
  }
  const visorRimGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(visorRimPts), 40, 0.0072, 8, false);

  // Sweeping left & right curved gold embroidery stems across the visor ("scrambled eggs")
  const makeVisorSprayStem = (side) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const theta = side * (0.055 + t * 0.32) * Math.PI;
      const u = 0.72 - Math.pow(t - 0.35, 2) * 0.16;
      const pt = evalMarshalVisorPoint(theta, u, new THREE.Vector3());
      pt.y += 0.0045;
      pts.push(pt);
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.0042, 6, false);
  };
  const visorSprayLeftGeo = makeVisorSprayStem(-1);
  const visorSprayRightGeo = makeVisorSprayStem(1);

  const oakLeafGeo = new THREE.SphereGeometry(1, 10, 8);
  oakLeafGeo.scale(0.0115, 0.0048, 0.023);

  // 5. Thick braided metallic gold chin-cord (intertwined twin helical strands + keeper slides + side buttons)
  const makeBraidedCordStrand = (phaseOffset) => {
    const pts = [];
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = -Math.PI * 0.47 + t * Math.PI * 0.94;
      const twist = t * Math.PI * 16 + phaseOffset;
      const rBase = 0.249 + Math.cos(ang) * 0.012;
      const rOut = rBase + Math.cos(twist) * 0.0045;
      const cx = Math.sin(ang) * rOut;
      const cz = Math.cos(ang) * rOut * zOval;
      const cy = -0.024 + Math.sin(twist) * 0.0045;
      pts.push(new THREE.Vector3(cx, cy, cz));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 52, 0.0078, 7, false);
  };
  const chinCordAGeo = makeBraidedCordStrand(0);
  const chinCordBGeo = makeBraidedCordStrand(Math.PI);
  const cordKeeperGeo = new THREE.TorusGeometry(0.0145, 0.0045, 7, 14);
  const cordButtonGeo = new THREE.SphereGeometry(0.0175, 12, 10);

  // 6. Centerpiece gold oak-leaf wreath + silver/crimson cockade on cap band
  const wreathGeo = new THREE.TorusGeometry(0.036, 0.0095, 9, 20);
  const wreathLeafGeo = new THREE.SphereGeometry(0.0095, 8, 6);
  wreathLeafGeo.scale(1.25, 0.65, 0.6);
  const cockadeSilverGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.013, 16);
  cockadeSilverGeo.rotateX(Math.PI / 2);
  const cockadeRedGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.017, 14);
  cockadeRedGeo.rotateX(Math.PI / 2);
  const cockadePinGeo = new THREE.SphereGeometry(0.005, 8, 6);

  // 7. Crossed Field Marshal gold baton emblem on upper crown front
  const batonShaftGeo = new THREE.CylinderGeometry(0.0072, 0.0072, 0.118, 10);
  const batonCapGeo = new THREE.SphereGeometry(0.0105, 10, 8);
  const emblemRosetteGeo = new THREE.OctahedronGeometry(0.024, 1);
  emblemRosetteGeo.scale(1.1, 1.1, 0.45);
  const emblemWingGeo = new THREE.BoxGeometry(0.128, 0.018, 0.011);

  // Materials
  const crownMat = getCachedStandardMat('marshal_cap_crown', {
    color: 0x222830,
    roughness: 0.82,
    metalness: 0.04,
  });
  const bandMat = getCachedStandardMat('marshal_cap_band', {
    color: 0x181b20,
    roughness: 0.90,
    metalness: 0.03,
  });
  const visorMat = getCachedStandardMat('marshal_cap_visor', {
    color: 0x111214,
    roughness: 0.15,
    metalness: 0.25,
  });
  const goldMat = getCachedStandardMat('marshal_gold', {
    color: 0xf0bd42,
    metalness: 0.72,
    roughness: 0.28,
  });
  const brightGoldMat = getCachedStandardMat('marshal_gold_bright', {
    color: 0xf8cf5c,
    metalness: 0.76,
    roughness: 0.22,
  });
  const silverMat = getCachedStandardMat('marshal_silver', {
    color: 0xe6eaf0,
    metalness: 0.70,
    roughness: 0.26,
  });
  const crimsonMat = getCachedStandardMat('marshal_crimson', {
    color: 0xc21e24,
    roughness: 0.42,
    metalness: 0.08,
  });

  _marshalCapCache = {
    crownGeo,
    topPipingGeo,
    bandGeo,
    bandPipingTopGeo,
    bandPipingBotGeo,
    visorGeo,
    visorRimGeo,
    visorSprayLeftGeo,
    visorSprayRightGeo,
    oakLeafGeo,
    chinCordAGeo,
    chinCordBGeo,
    cordKeeperGeo,
    cordButtonGeo,
    wreathGeo,
    wreathLeafGeo,
    cockadeSilverGeo,
    cockadeRedGeo,
    cockadePinGeo,
    batonShaftGeo,
    batonCapGeo,
    emblemRosetteGeo,
    emblemWingGeo,
    crownMat,
    bandMat,
    visorMat,
    goldMat,
    brightGoldMat,
    silverMat,
    crimsonMat,
  };
  return _marshalCapCache;
}

function buildMarshalOfficerCap() {
  const c = getMarshalCapCache();
  const cap = new THREE.Group();

  // 1. Dark Prussian charcoal-navy saddle-top flared crown + gold top edge piping
  const crown = new THREE.Mesh(c.crownGeo, c.crownMat);
  crown.position.y = 0.040;
  crown.castShadow = true;
  crown.receiveShadow = true;
  cap.add(crown);

  const topPiping = new THREE.Mesh(c.topPipingGeo, c.goldMat);
  topPiping.position.y = 0.040;
  cap.add(topPiping);

  // 2. Wide dark velvet cap band + upper & lower metallic gold piping rings
  const band = new THREE.Mesh(c.bandGeo, c.bandMat);
  band.castShadow = true;
  band.receiveShadow = true;
  cap.add(band);

  const pipingTop = new THREE.Mesh(c.bandPipingTopGeo, c.goldMat);
  pipingTop.position.y = 0.040;
  cap.add(pipingTop);

  const pipingBot = new THREE.Mesh(c.bandPipingBotGeo, c.goldMat);
  pipingBot.position.y = -0.039;
  cap.add(pipingBot);

  // 3. Curved glossy black patent-leather visor + metallic gold rim & oak-leaf "scrambled eggs"
  const visor = new THREE.Mesh(c.visorGeo, c.visorMat);
  visor.castShadow = true;
  visor.receiveShadow = true;
  cap.add(visor);

  const visorRim = new THREE.Mesh(c.visorRimGeo, c.goldMat);
  cap.add(visorRim);

  cap.add(new THREE.Mesh(c.visorSprayLeftGeo, c.brightGoldMat));
  cap.add(new THREE.Mesh(c.visorSprayRightGeo, c.brightGoldMat));

  // Sculpted 3D metallic gold oak-leaf scallops sweeping along both sides of the visor
  const leafPos = new THREE.Vector3();
  const leafNext = new THREE.Vector3();
  for (const side of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const t = k / 6;
      const theta = side * (0.065 + t * 0.30) * Math.PI;
      const uCenter = 0.72 - Math.pow(t - 0.35, 2) * 0.16;
      evalMarshalVisorPoint(theta, uCenter, leafPos);
      evalMarshalVisorPoint(theta, Math.min(1, uCenter + 0.08), leafNext);
      const slopePitch = Math.atan2(leafPos.y - leafNext.y, Math.hypot(leafNext.x - leafPos.x, leafNext.z - leafPos.z));

      for (const flank of [-1, 1]) {
        const uLeaf = uCenter + flank * 0.085;
        const thetaLeaf = theta + side * flank * 0.018;
        evalMarshalVisorPoint(thetaLeaf, uLeaf, leafPos);
        const leaf = new THREE.Mesh(c.oakLeafGeo, c.brightGoldMat);
        leaf.position.set(leafPos.x, leafPos.y + 0.005, leafPos.z);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = thetaLeaf + side * (0.55 + flank * 0.42);
        leaf.rotation.x = slopePitch;
        cap.add(leaf);
      }
    }
  }

  // Center front visor oak-leaf accent
  evalMarshalVisorPoint(0, 0.75, leafPos);
  const centerLeaf = new THREE.Mesh(c.oakLeafGeo, c.brightGoldMat);
  centerLeaf.position.set(0, leafPos.y + 0.0055, leafPos.z);
  centerLeaf.scale.set(1.2, 1.1, 1.15);
  centerLeaf.rotation.x = 0.36;
  cap.add(centerLeaf);

  // 4. Thick braided metallic gold chin-cord + twin keeper loops + twin side buttons
  cap.add(new THREE.Mesh(c.chinCordAGeo, c.goldMat));
  cap.add(new THREE.Mesh(c.chinCordBGeo, c.brightGoldMat));

  for (const side of [-1, 1]) {
    const keepAng = side * 0.16;
    const keepR = 0.258;
    const keeper = new THREE.Mesh(c.cordKeeperGeo, c.brightGoldMat);
    keeper.position.set(Math.sin(keepAng) * keepR, -0.024, Math.cos(keepAng) * keepR * 1.05);
    keeper.rotation.y = keepAng + Math.PI / 2;
    cap.add(keeper);

    const btn = new THREE.Mesh(c.cordButtonGeo, c.goldMat);
    btn.position.set(side * 0.244, -0.022, 0.026);
    cap.add(btn);
  }

  // 5. Centerpiece gold oak-leaf wreath with crimson-and-silver cockade on front cap band
  const wreathGroup = new THREE.Group();
  wreathGroup.position.set(0, 0.006, 0.252);
  cap.add(wreathGroup);

  const wreath = new THREE.Mesh(c.wreathGeo, c.goldMat);
  wreath.scale.set(1.26, 0.92, 0.85);
  wreathGroup.add(wreath);

  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const ang = -Math.PI * 0.38 + (k / 4) * Math.PI * 0.76;
      const nub = new THREE.Mesh(c.wreathLeafGeo, c.brightGoldMat);
      nub.position.set(side * Math.cos(ang) * 0.048, Math.sin(ang) * 0.035, 0.003);
      nub.rotation.z = side * (ang + 0.35);
      wreathGroup.add(nub);
    }
  }

  const cockadeSilver = new THREE.Mesh(c.cockadeSilverGeo, c.silverMat);
  cockadeSilver.position.z = 0.001;
  wreathGroup.add(cockadeSilver);

  const cockadeRed = new THREE.Mesh(c.cockadeRedGeo, c.crimsonMat);
  cockadeRed.position.z = 0.003;
  wreathGroup.add(cockadeRed);

  const cockadePin = new THREE.Mesh(c.cockadePinGeo, c.silverMat);
  cockadePin.position.z = 0.011;
  wreathGroup.add(cockadePin);

  // 6. Sculpted crossed Field Marshal gold emblem on the proud upper crown front
  const emblemGroup = new THREE.Group();
  emblemGroup.position.set(0, 0.128, 0.306);
  emblemGroup.rotation.x = -0.26;
  cap.add(emblemGroup);

  const wingBar = new THREE.Mesh(c.emblemWingGeo, c.goldMat);
  wingBar.position.y = 0.004;
  emblemGroup.add(wingBar);

  const rosette = new THREE.Mesh(c.emblemRosetteGeo, c.goldMat);
  rosette.position.z = 0.006;
  emblemGroup.add(rosette);

  // Crossed Generalfeldmarschall batons in bright metallic gold
  for (const side of [-1, 1]) {
    const baton = new THREE.Group();
    baton.rotation.z = side * 0.64;
    baton.position.z = 0.011;
    emblemGroup.add(baton);

    const shaft = new THREE.Mesh(c.batonShaftGeo, c.brightGoldMat);
    baton.add(shaft);

    for (const endY of [-0.06, 0.06]) {
      const endCap = new THREE.Mesh(c.batonCapGeo, c.goldMat);
      endCap.position.y = endY;
      baton.add(endCap);
    }
  }

  return cap;
}

function getMarshalCollarCache() {
  if (_marshalCollarCache) return _marshalCollarCache;

  const collarPipingGeo = new THREE.TorusGeometry(0.288, 0.011, 10, 40);
  collarPipingGeo.rotateX(Math.PI / 2);

  // Crimson Kragenpatten (Field Marshal collar tabs) + gold embroidery bars
  const patchGeo = new THREE.BoxGeometry(0.112, 0.056, 0.018);
  const patchTrimGeo = new THREE.BoxGeometry(0.120, 0.062, 0.012);
  const larischBarGeo = new THREE.BoxGeometry(0.088, 0.011, 0.009);

  // Shoulder board crimson underlay + rounded outer end
  const boardBaseGeo = new THREE.BoxGeometry(0.158, 0.022, 0.088);
  const boardTipGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.022, 14);
  const boardButtonGeo = new THREE.SphereGeometry(0.014, 10, 8);

  // Twisted gold-and-silver braided shoulder board cords (Schulterstücke)
  const makeShoulderBraid = (phaseOffset) => {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const bx = -0.072 + t * 0.152;
      const twist = t * Math.PI * 5 + phaseOffset;
      const bz = Math.sin(twist) * 0.022;
      const by = 0.018 + Math.cos(twist) * 0.004;
      pts.push(new THREE.Vector3(bx, by, bz));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 7, false);
  };
  const braidGoldGeo = makeShoulderBraid(0);
  const braidSilverGeo = makeShoulderBraid(Math.PI);

  // Miniature crossed Field Marshal batons on each shoulder board
  const miniBatonGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.068, 8);
  miniBatonGeo.rotateZ(Math.PI / 2);

  const goldMat = getCachedStandardMat('marshal_gold', {
    color: 0xf0bd42,
    metalness: 0.72,
    roughness: 0.28,
  });
  const silverMat = getCachedStandardMat('marshal_silver', {
    color: 0xe6eaf0,
    metalness: 0.70,
    roughness: 0.26,
  });
  const crimsonWoolMat = getPlushMaterial(0xa21c24, {
    roughness: 0.86,
    bumpScale: 0.004,
  });

  _marshalCollarCache = {
    collarPipingGeo,
    patchGeo,
    patchTrimGeo,
    larischBarGeo,
    boardBaseGeo,
    boardTipGeo,
    boardButtonGeo,
    braidGoldGeo,
    braidSilverGeo,
    miniBatonGeo,
    goldMat,
    silverMat,
    crimsonWoolMat,
  };
  return _marshalCollarCache;
}

function addMarshalUniformCollar(group) {
  // Crisp WWII dark Prussian feldgrau-navy Field Marshal uniform collar & shoulders
  addPlushNeckScarf(group, {
    y: -0.32,
    radius: 0.285,
    tube: 0.072,
    colorHex: 0x222930,
    shoulderHex: 0x2c343d,
  });

  const c = getMarshalCollarCache();

  // Metallic gold upper collar piping ring
  const collarPiping = new THREE.Mesh(c.collarPipingGeo, c.goldMat);
  collarPiping.position.set(0, -0.264, 0.01);
  group.add(collarPiping);

  // Pair of crimson Kragenpatten collar patches with gold Larisch embroidery bars
  for (const side of [-1, 1]) {
    const patchGroup = new THREE.Group();
    patchGroup.position.set(side * 0.132, -0.312, 0.314);
    patchGroup.rotation.y = side * 0.42;
    patchGroup.rotation.x = -0.14;
    patchGroup.rotation.z = side * 0.08;
    group.add(patchGroup);

    const trim = new THREE.Mesh(c.patchTrimGeo, c.goldMat);
    trim.position.z = -0.002;
    patchGroup.add(trim);

    const patch = new THREE.Mesh(c.patchGeo, c.crimsonWoolMat);
    patchGroup.add(patch);

    for (const barY of [-0.012, 0.012]) {
      const bar = new THREE.Mesh(c.larischBarGeo, c.goldMat);
      bar.position.set(0, barY, 0.010);
      patchGroup.add(bar);
    }
  }

  // Twisted gold-and-silver Generalfeldmarschall shoulder boards (Schulterstücke)
  for (const side of [-1, 1]) {
    const board = new THREE.Group();
    board.position.set(side * 0.318, -0.322, 0.015);
    board.rotation.z = -side * 0.28;
    group.add(board);

    const base = new THREE.Mesh(c.boardBaseGeo, c.crimsonWoolMat);
    base.castShadow = true;
    board.add(base);

    const tip = new THREE.Mesh(c.boardTipGeo, c.crimsonWoolMat);
    tip.position.x = -side * 0.079;
    board.add(tip);

    // Intertwined twisted metallic gold & silver shoulder cords
    const goldBraid = new THREE.Mesh(c.braidGoldGeo, c.goldMat);
    goldBraid.castShadow = true;
    board.add(goldBraid);

    const silverBraid = new THREE.Mesh(c.braidSilverGeo, c.silverMat);
    silverBraid.castShadow = true;
    board.add(silverBraid);

    // Inner collar-side gold anchor button
    const btn = new THREE.Mesh(c.boardButtonGeo, c.goldMat);
    btn.position.set(-side * 0.078, 0.024, 0);
    board.add(btn);

    // Miniature crossed gold Field Marshal batons atop each shoulder board
    for (const ang of [-0.55, 0.55]) {
      const miniBaton = new THREE.Mesh(c.miniBatonGeo, c.goldMat);
      miniBaton.position.set(side * 0.014, 0.032, 0);
      miniBaton.rotation.y = ang;
      board.add(miniBaton);
    }
  }
}

/**
 * High-poly Jellycat-plush-style Field Marshal Polar / Snow Bear head with
 * WWII Generalfeldmarschall uniform collar and sculpted peaked officer cap (Schirmmütze).
 */
export function buildMarshalBearHead() {
  const group = new THREE.Group();

  // 1. High-poly 64x48 sculpted Jellycat Bashful Snow Bear head
  const headMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.94,
    bumpScale: 0.008,
  });
  const head = new THREE.Mesh(getBearHeadGeometry(), headMat);
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  // 2. Sculpted plump rounded-triangle dark espresso/black plush bear nose capping the muzzle seamlessly
  const nose = createPlushNoseMesh(0.088, 0x161210);
  nose.position.set(0, -0.044, 0.556);
  group.add(nose);

  // Crisp stitched dark-brown bear smile & vertical philtrum thread
  const stitchGeos = getBearSmileGeometries();
  const stitchMat = getPlushMaterial(0x2e1e16, { roughness: 0.88, bumpScale: 0.003 });
  group.add(new THREE.Mesh(stitchGeos.philtrum, stitchMat));
  group.add(new THREE.Mesh(stitchGeos.smile, stitchMat));

  // 3. Warm glossy dark safety eyes with crisp white catchlights
  addSafetyEyes(group, {
    x: 0.168,
    y: 0.058,
    z: 0.368,
    radius: 0.052,
    color: 0x090808,
  });

  // 4. Pair of classic rounded half-disc Jellycat plush bear ears framing the Schirmmütze cleanly
  const earTemplate = getBearEarTemplate();
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earTemplate.geometry, earTemplate.material);
    ear.position.set(side * 0.308, 0.232, -0.058);
    ear.rotation.z = -side * 0.58;
    ear.rotation.x = 0.06;
    ear.rotation.y = side * 0.16;
    ear.castShadow = true;
    ear.receiveShadow = true;
    group.add(ear);
  }

  // 5. Crisp WWII Field Marshal uniform collar (Kragenpatten + twisted gold-and-silver shoulder boards)
  addMarshalUniformCollar(group);

  // 6. Sculpted WWII Generalfeldmarschall Peaked Cap (Schirmmütze) perched snugly between the ears
  const officerCap = buildMarshalOfficerCap();
  officerCap.position.set(0, 0.362, 0.015);
  officerCap.rotation.x = -0.04;
  group.add(officerCap);

  return group;
}
