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

let _bearHeadGeo = null;
let _bearPhiltrumGeo = null;
let _bearSmileGeo = null;
let _bearEarTemplate = null;

let _crownBandGeo = null;
let _crownLowerRimGeo = null;
let _crownUpperRimGeo = null;
let _crownPearlGeo = null;
let _crownVelvetGeo = null;
let _crownFinialGeo = null;
let _crownGemGeo = null;
let _crownBezelGeo = null;
let _collarTrimGeo = null;
let _collarClaspGeo = null;
let _epauletPadGeo = null;
let _epauletBorderGeo = null;
let _epauletPipGeo = null;
let _epauletFringeGeo = null;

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

// ============================================================================
// 1. WILD WOODLAND PLUSH BOAR & BRIGADIER BOAR (Stahlhelm M42)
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

/**
 * High-poly Jellycat-plush-style Wild Woodland Boar head.
 * When `isBrigadier === true`, equips an authentic sculpted WWII Stahlhelm M42 steel helmet.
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
      ear.position.set(side * 0.228, 0.225, -0.05);
      ear.rotation.z = -side * 0.44;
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

  // 7. Brigadier Boar's sculpted WWII Stahlhelm M42 steel helmet
  if (isBrigadier) {
    const helmet = buildStahlhelmM42();
    helmet.position.set(0, 0.142, -0.025);
    helmet.rotation.x = -0.07;
    group.add(helmet);
  }

  return group;
}

// ============================================================================
// 2. FIELD MARSHAL POLAR / SNOW PLUSH BEAR (Golden Crown & Royal Mantle)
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
// ROYAL FIELD MARSHAL GOLDEN CROWN & CRIMSON/GOLD MANTLE DETAILS
// ============================================================================

/**
 * High-poly solid-walled golden circlet with 8 regal scalloped crown points.
 */
function createScallopedCrownBandGeo() {
  const segU = 64;
  const segV = 8;
  const rBaseOuter = 0.186;
  const rTopOuter = 0.232;
  const thickness = 0.022;
  const hMin = 0.095;
  const hMax = 0.188;

  const positions = [];
  const indices = [];

  const getTopH = (theta) => {
    const wave = Math.pow(0.5 + 0.5 * Math.cos(theta * 8), 1.65);
    return hMin + (hMax - hMin) * wave;
  };

  const stride = segU + 1;
  const outerOffset = 0;

  // Outer wall vertices
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    const r = THREE.MathUtils.lerp(rBaseOuter, rTopOuter, Math.pow(v, 1.15));
    for (let i = 0; i <= segU; i++) {
      const theta = (i / segU) * Math.PI * 2;
      const y = v * getTopH(theta);
      positions.push(r * Math.sin(theta), y, r * Math.cos(theta));
    }
  }

  // Inner wall vertices
  const innerOffset = positions.length / 3;
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    const r = THREE.MathUtils.lerp(rBaseOuter, rTopOuter, Math.pow(v, 1.15)) - thickness;
    for (let i = 0; i <= segU; i++) {
      const theta = (i / segU) * Math.PI * 2;
      const y = v * getTopH(theta);
      positions.push(r * Math.sin(theta), y, r * Math.cos(theta));
    }
  }

  // Outer wall faces (CCW outward: dTheta x +Y = outward)
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = outerOffset + j * stride + i;
      const b = a + 1;
      const d = a + stride;
      const c = d + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  // Inner wall faces (CCW inward)
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = innerOffset + j * stride + i;
      const b = a + 1;
      const d = a + stride;
      const c = d + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  // Top scalloped rim cap (+Y normal)
  const oTop = outerOffset + segV * stride;
  const iTop = innerOffset + segV * stride;
  for (let i = 0; i < segU; i++) {
    indices.push(oTop + i, oTop + i + 1, iTop + i, oTop + i + 1, iTop + i + 1, iTop + i);
  }

  // Bottom rim cap (-Y normal)
  for (let i = 0; i < segU; i++) {
    indices.push(outerOffset + i, innerOffset + i, outerOffset + i + 1, outerOffset + i + 1, innerOffset + i, innerOffset + i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getCrownGeometries() {
  if (_crownBandGeo) {
    return {
      band: _crownBandGeo,
      lowerRim: _crownLowerRimGeo,
      upperRim: _crownUpperRimGeo,
      pearl: _crownPearlGeo,
      velvet: _crownVelvetGeo,
      finial: _crownFinialGeo,
      gem: _crownGemGeo,
      bezel: _crownBezelGeo,
    };
  }

  _crownBandGeo = createScallopedCrownBandGeo();

  _crownLowerRimGeo = new THREE.TorusGeometry(0.186, 0.015, 10, 44);
  _crownLowerRimGeo.rotateX(Math.PI / 2);

  _crownUpperRimGeo = new THREE.TorusGeometry(0.197, 0.009, 10, 44);
  _crownUpperRimGeo.rotateX(Math.PI / 2);

  _crownPearlGeo = new THREE.SphereGeometry(0.021, 14, 10);

  // Plump tufted crimson velvet inner dome cushion
  const velvet = new THREE.SphereGeometry(0.188, 32, 20);
  const vPos = velvet.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    let x = vPos.getX(i);
    let y = vPos.getY(i);
    let z = vPos.getZ(i);
    const theta = Math.atan2(x, z);
    const rXZ = Math.hypot(x, z);
    const tuft = 1 + Math.cos(theta * 8) * 0.032 * (rXZ / 0.188);
    x *= tuft;
    z *= tuft;
    y *= y > 0 ? 0.72 : 0.42;
    vPos.setXYZ(i, x, y, z);
  }
  velvet.computeVertexNormals();
  _crownVelvetGeo = velvet;

  _crownFinialGeo = new THREE.SphereGeometry(0.028, 14, 12);

  // Jewel studs + gold bezel settings
  _crownGemGeo = new THREE.OctahedronGeometry(0.018, 1);
  _crownGemGeo.scale(1.0, 1.15, 0.62);
  _crownBezelGeo = new THREE.TorusGeometry(0.02, 0.0055, 8, 16);

  return {
    band: _crownBandGeo,
    lowerRim: _crownLowerRimGeo,
    upperRim: _crownUpperRimGeo,
    pearl: _crownPearlGeo,
    velvet: _crownVelvetGeo,
    finial: _crownFinialGeo,
    gem: _crownGemGeo,
    bezel: _crownBezelGeo,
  };
}

function getMantleGeometries() {
  if (_collarTrimGeo) {
    return {
      collarTrim: _collarTrimGeo,
      collarClasp: _collarClaspGeo,
      epauletPad: _epauletPadGeo,
      epauletBorder: _epauletBorderGeo,
      epauletPip: _epauletPipGeo,
      epauletFringe: _epauletFringeGeo,
    };
  }
  _collarTrimGeo = new THREE.TorusGeometry(0.295, 0.015, 10, 36);
  _collarTrimGeo.rotateX(Math.PI / 2);

  _collarClaspGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.024, 16);
  _collarClaspGeo.rotateX(Math.PI / 2);

  _epauletPadGeo = new THREE.BoxGeometry(0.155, 0.032, 0.095);
  _epauletBorderGeo = new THREE.BoxGeometry(0.168, 0.022, 0.108);
  _epauletPipGeo = new THREE.SphereGeometry(0.013, 10, 8);
  _epauletFringeGeo = new THREE.CylinderGeometry(0.011, 0.009, 0.072, 8);

  return {
    collarTrim: _collarTrimGeo,
    collarClasp: _collarClaspGeo,
    epauletPad: _epauletPadGeo,
    epauletBorder: _epauletBorderGeo,
    epauletPip: _epauletPipGeo,
    epauletFringe: _epauletFringeGeo,
  };
}

function buildMarshalCrown() {
  const crownGroup = new THREE.Group();
  const geos = getCrownGeometries();

  const goldMat = getCachedStandardMat('marshal_gold', {
    color: 0xf0bd42,
    metalness: 0.68,
    roughness: 0.28,
  });
  const pearlGoldMat = getCachedStandardMat('marshal_gold_pearl', {
    color: 0xffdf78,
    metalness: 0.74,
    roughness: 0.18,
  });
  const velvetMat = getPlushMaterial(0x8e1c20, {
    roughness: 0.9,
    metalness: 0.02,
    bumpScale: 0.006,
  });
  const rubyMat = getCachedStandardMat('marshal_ruby', {
    color: 0xd61a2c,
    emissive: 0x2a0408,
    roughness: 0.14,
    metalness: 0.22,
  });
  const emeraldMat = getCachedStandardMat('marshal_emerald', {
    color: 0x169c52,
    emissive: 0x042412,
    roughness: 0.14,
    metalness: 0.22,
  });

  // Scalloped 8-point brushed metallic gold circlet
  const band = new THREE.Mesh(geos.band, goldMat);
  band.castShadow = true;
  band.receiveShadow = true;
  crownGroup.add(band);

  // Rolled lower & mid gold moldings
  const lowerRim = new THREE.Mesh(geos.lowerRim, goldMat);
  lowerRim.position.y = 0.008;
  crownGroup.add(lowerRim);

  const upperRim = new THREE.Mesh(geos.upperRim, goldMat);
  upperRim.position.y = 0.078;
  crownGroup.add(upperRim);

  // Plush deep-crimson velvet inner dome cushion + golden apex orb
  const velvet = new THREE.Mesh(geos.velvet, velvetMat);
  velvet.position.y = 0.088;
  velvet.castShadow = true;
  crownGroup.add(velvet);

  const finial = new THREE.Mesh(geos.finial, pearlGoldMat);
  finial.position.y = 0.232;
  finial.castShadow = true;
  crownGroup.add(finial);

  // 8 golden pearls tipping each crown point + alternating ruby & emerald gem studs around band
  const rTop = 0.222;
  const rBand = 0.197;
  for (let k = 0; k < 8; k++) {
    const theta = (k / 8) * Math.PI * 2;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const pearl = new THREE.Mesh(geos.pearl, pearlGoldMat);
    pearl.position.set(rTop * sinT, 0.198, rTop * cosT);
    pearl.castShadow = true;
    crownGroup.add(pearl);

    const bezel = new THREE.Mesh(geos.bezel, goldMat);
    bezel.position.set(rBand * sinT, 0.044, rBand * cosT);
    bezel.rotation.y = theta;
    crownGroup.add(bezel);

    const gem = new THREE.Mesh(geos.gem, k % 2 === 0 ? rubyMat : emeraldMat);
    gem.position.set((rBand + 0.006) * sinT, 0.044, (rBand + 0.006) * cosT);
    gem.rotation.y = theta;
    crownGroup.add(gem);
  }

  return crownGroup;
}

/**
 * High-poly Jellycat-plush-style Field Marshal Polar / Snow Bear head with
 * royal crimson & gold mantle collar and sculpted 8-point Golden Crown.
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

  // 4. Pair of classic rounded half-disc Jellycat plush bear ears
  const earTemplate = getBearEarTemplate();
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earTemplate.geometry, earTemplate.material);
    ear.position.set(side * 0.295, 0.235, -0.05);
    ear.rotation.z = -side * 0.52;
    ear.rotation.x = 0.06;
    ear.rotation.y = side * 0.16;
    ear.castShadow = true;
    ear.receiveShadow = true;
    group.add(ear);
  }

  // 5. Royal Field Marshal crimson & gold plush collar/mantle + golden shoulder epaulets
  addPlushNeckScarf(group, {
    y: -0.32,
    radius: 0.285,
    tube: 0.074,
    colorHex: 0x9c2224,
    shoulderHex: 0xede8df,
  });

  const mantleGeos = getMantleGeometries();
  const goldMat = getCachedStandardMat('marshal_gold', {
    color: 0xf0bd42,
    metalness: 0.68,
    roughness: 0.28,
  });
  const crimsonMat = getPlushMaterial(0x8e1c20, { roughness: 0.88, bumpScale: 0.005 });

  // Golden collar trim ring & front royal clasp medallion
  const collarTrim = new THREE.Mesh(mantleGeos.collarTrim, goldMat);
  collarTrim.position.set(0, -0.268, 0.01);
  group.add(collarTrim);

  const clasp = new THREE.Mesh(mantleGeos.collarClasp, goldMat);
  clasp.position.set(0, -0.315, 0.352);
  group.add(clasp);

  // Miniature golden Field Marshal shoulder epaulets
  for (const side of [-1, 1]) {
    const epGroup = new THREE.Group();
    epGroup.position.set(side * 0.325, -0.335, 0.015);
    epGroup.rotation.z = -side * 0.28;
    group.add(epGroup);

    const border = new THREE.Mesh(mantleGeos.epauletBorder, goldMat);
    border.castShadow = true;
    epGroup.add(border);

    const pad = new THREE.Mesh(mantleGeos.epauletPad, crimsonMat);
    pad.position.y = 0.008;
    epGroup.add(pad);

    for (const px of [-0.032, 0.032]) {
      const pip = new THREE.Mesh(mantleGeos.epauletPip, goldMat);
      pip.position.set(px, 0.025, 0);
      epGroup.add(pip);
    }

    for (const fz of [-0.032, 0, 0.032]) {
      const fringe = new THREE.Mesh(mantleGeos.epauletFringe, goldMat);
      fringe.position.set(side * 0.088, -0.028, fz);
      fringe.rotation.z = side * 0.22;
      epGroup.add(fringe);
    }
  }

  // 6. Sculpted Field Marshal Golden Crown perched regally between the bear's rounded ears
  const crown = buildMarshalCrown();
  crown.position.set(0, 0.345, -0.035);
  crown.rotation.x = 0.05;
  group.add(crown);

  return group;
}
