import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';
import {
  getPlushMaterial,
  createPlushNoseMesh,
  addSafetyEyes,
  addPlushNeckScarf,
} from '../axis/critters/plushUtils.js';

// SHARED SOVIET RED STAR DECAL & AUTHENTIC VVS SOVIET CAMO TEXTURES
// ============================================================================

let _redStarTex = null;

/**
 * Crisp WWII Soviet 5-pointed Red Star with white outline (used on BT-7 turret & Il-2 wings/tail).
 */
export function getSovietRedStarTexture() {
  if (_redStarTex) return _redStarTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const drawStar = (cx, cy, outerR, innerR) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  drawStar(64, 66, 56, 22.5);
  ctx.fillStyle = '#a81c19';
  ctx.fill();

  drawStar(64, 66, 52, 20.5);
  ctx.fillStyle = '#f5f1e4';
  ctx.fill();

  drawStar(64, 66, 44, 17.5);
  ctx.fillStyle = '#d12622';
  ctx.fill();

  _redStarTex = new THREE.CanvasTexture(canvas);
  _redStarTex.colorSpace = THREE.SRGBColorSpace;
  return _redStarTex;
}

/**
 * Builds a crisp solid 3D layered Soviet Red Star (white outer star + crimson inner star)
 * lying flat in the XZ plane facing +Y â€” 100% immune to alpha-sorting or plane-culling quirks!
 */
function create3DSovietStarMesh(outerR = 0.52, depth = 0.022) {
  const g = new THREE.Group();
  const makeStarShape = (rOut, rIn) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? rOut : rIn;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  };

  const whiteGeo = new THREE.ExtrudeGeometry(makeStarShape(outerR, outerR * 0.4), {
    depth,
    bevelEnabled: false,
  });
  whiteGeo.rotateX(-Math.PI / 2);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf5f1e4 });
  const whiteStar = new THREE.Mesh(whiteGeo, whiteMat);
  g.add(whiteStar);

  const redGeo = new THREE.ExtrudeGeometry(makeStarShape(outerR * 0.84, outerR * 0.34), {
    depth: depth * 1.35,
    bevelEnabled: false,
  });
  redGeo.rotateX(-Math.PI / 2);
  const redMat = new THREE.MeshBasicMaterial({ color: 0xd42520 });
  const redStar = new THREE.Mesh(redGeo, redMat);
  redStar.position.y = 0.002;
  g.add(redStar);

  return g;
}

export function addSovietRedStar(parent, x, y, z, size = 0.34, facing = 'right') {
  const mat = new THREE.MeshBasicMaterial({
    map: getSovietRedStarTexture(),
    transparent: true,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.position.set(x, y, z);
  if (facing === 'right') mesh.rotation.y = Math.PI / 2;
  else if (facing === 'left') mesh.rotation.y = -Math.PI / 2;
  else if (facing === 'top') mesh.rotation.x = -Math.PI / 2;
  else if (facing === 'bottom') mesh.rotation.x = Math.PI / 2;
  else if (facing === 'rear') mesh.rotation.y = Math.PI;
  parent.add(mesh);
  return mesh;
}



// ============================================================================
// 1. HIGH-POLY CAVALRY RABBIT TROOPER (OPTION B: UPRIGHT EARS + TILTED PILOTKA)
// ============================================================================

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Crisp 3D Soviet enamel 5-pointed Red Star pin (gold rim + crimson enamel face) for the Pilotka.
 */
function createPilotkaRedStar(outerR = 0.044) {
  const g = new THREE.Group();
  const makeStar = (rOut, rIn) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? rOut : rIn;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  };
  const goldMat = makeStyledMaterial(0xe3bd52, { roughness: 0.28, metalness: 0.72 });
  const redMat = makeStyledMaterial(0xd4221d, { roughness: 0.34, metalness: 0.22 });

  const goldMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeStar(outerR, outerR * 0.42), { depth: 0.008, bevelEnabled: false }),
    goldMat
  );
  g.add(goldMesh);

  const redMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeStar(outerR * 0.82, outerR * 0.35), { depth: 0.011, bevelEnabled: false }),
    redMat
  );
  redMesh.position.z = 0.002;
  g.add(redMesh);
  return g;
}

/**
 * Sculpted WWII Red Army Pilotka (folded garrison "boat hat") with longitudinal top valley crease,
 * upturned scalloped side-curtain flaps, crimson tank-corps piping, and 3D Red Star badge.
 */
function buildSovietPilotka({
  woolHex = 0x58613d,
  creaseHex = 0x353c23,
  ridgeHex = 0x6f794d,
  pipingHex = 0xa62a26,
  widthScale = 1.02,
  lenScale = 1.08,
  heightScale = 1.08,
} = {}) {
  const cap = new THREE.Group();

  const uSegs = 56;
  const vSegs = 26;
  const positions = new Float32Array((uSegs + 1) * (vSegs + 1) * 3);
  const colors = new Float32Array((uSegs + 1) * (vSegs + 1) * 3);
  const indices = [];

  const cWool = new THREE.Color(woolHex);
  const cCrease = new THREE.Color(creaseHex);
  const cRidge = new THREE.Color(ridgeHex);
  const tmp = new THREE.Color();

  let p = 0;
  for (let i = 0; i <= uSegs; i++) {
    const theta = (i / uSegs) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const absSin = Math.abs(sinT);
    const prowPinch = 1 - 0.3 * Math.pow(absSin, 1.5);

    const rxBase = 0.115 * widthScale * prowPinch;
    const rzBase = (sinT >= 0 ? 0.215 : 0.2) * lenScale;
    const yBase = -0.016 * sinT * sinT;
    const yRidge = (0.128 + 0.022 * sinT - 0.01 * (1 - sinT * sinT)) * heightScale;

    for (let j = 0; j <= vSegs; j++) {
      const s = j / vSegs;
      let xMul;
      let zMul;
      let y;
      let creaseShade = 0;
      let ridgeLift = 0;

      if (s <= 0.7) {
        const uWall = s / 0.7;
        xMul = 1.0 - 0.26 * Math.pow(uWall, 1.1) + 0.04 * Math.sin(uWall * Math.PI);
        zMul = 0.95 + 0.09 * Math.pow(uWall, 0.9);
        y = yBase + uWall * (yRidge - yBase);
        ridgeLift = smoothstep01((uWall - 0.72) / 0.28) * 0.55;
      } else if (s <= 0.83) {
        const uFold = (s - 0.7) / 0.13;
        xMul = 0.74 * (1 - 0.32 * uFold);
        zMul = 1.04 - 0.05 * uFold;
        y = yRidge + 0.008 * Math.sin(uFold * Math.PI) - 0.006 * uFold;
        ridgeLift = (1 - uFold) * 0.7;
        creaseShade = uFold * 0.32;
      } else {
        const uCrease = (s - 0.83) / 0.17;
        xMul = 0.5 * (1 - uCrease);
        zMul = 0.99 - 0.1 * uCrease;
        const valleyDepth = 0.042 * heightScale * Math.pow(uCrease, 1.1) * (1 - 0.65 * Math.pow(absSin, 2.0));
        y = yRidge - 0.006 - valleyDepth;
        creaseShade = 0.32 + uCrease * 0.68;
      }

      positions[p] = cosT * rxBase * xMul;
      positions[p + 1] = y;
      positions[p + 2] = sinT * rzBase * zMul;

      tmp.copy(cWool);
      if (ridgeLift > 0) tmp.lerp(cRidge, ridgeLift * 0.52);
      if (creaseShade > 0) tmp.lerp(cCrease, creaseShade * 0.85);
      colors[p] = tmp.r;
      colors[p + 1] = tmp.g;
      colors[p + 2] = tmp.b;
      p += 3;
    }
  }

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * (vSegs + 1) + j;
      const b = (i + 1) * (vSegs + 1) + j;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const crownGeo = new THREE.BufferGeometry();
  crownGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  crownGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  crownGeo.setIndex(indices);
  crownGeo.computeVertexNormals();

  const woolMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const crown = new THREE.Mesh(crownGeo, woolMat);
  crown.castShadow = true;
  crown.receiveShadow = true;
  cap.add(crown);

  // Folded upturned scalloped side-curtain flaps with crimson piping along the top rim
  const bUSegs = 56;
  const bVSegs = 12;
  const bPos = new Float32Array((bUSegs + 1) * (bVSegs + 1) * 3);
  const bCol = new Float32Array((bUSegs + 1) * (bVSegs + 1) * 3);
  const bIdx = [];
  const cCurtain = new THREE.Color(woolHex).multiplyScalar(0.92);
  const cPipe = pipingHex ? new THREE.Color(pipingHex) : new THREE.Color(ridgeHex);

  let bp = 0;
  for (let i = 0; i <= bUSegs; i++) {
    const theta = (i / bUSegs) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const absSin = Math.abs(sinT);
    const prowPinch = 1 - 0.3 * Math.pow(absSin, 1.5);
    const rx = 0.123 * widthScale * prowPinch;
    const rz = (sinT >= 0 ? 0.223 : 0.208) * lenScale;
    const yBot = -0.018 * sinT * sinT - 0.004;
    const sideLift = (0.044 + 0.046 * (1 - Math.pow(absSin, 1.35))) * heightScale;

    for (let j = 0; j <= bVSegs; j++) {
      const t = j / bVSegs;
      const outBulge = 1 + 0.05 * Math.sin(t * Math.PI) - 0.08 * t;
      bPos[bp] = cosT * rx * outBulge;
      bPos[bp + 1] = yBot + t * sideLift;
      bPos[bp + 2] = sinT * rz * outBulge;

      tmp.copy(cCurtain);
      if (t > 0.84) {
        tmp.lerp(cPipe, pipingHex ? 0.92 : 0.45);
      } else if (t < 0.2) {
        tmp.lerp(cCrease, 0.35);
      }
      bCol[bp] = tmp.r;
      bCol[bp + 1] = tmp.g;
      bCol[bp + 2] = tmp.b;
      bp += 3;
    }
  }
  for (let i = 0; i < bUSegs; i++) {
    for (let j = 0; j < bVSegs; j++) {
      const a = i * (bVSegs + 1) + j;
      const b = (i + 1) * (bVSegs + 1) + j;
      bIdx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const curtainGeo = new THREE.BufferGeometry();
  curtainGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  curtainGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  curtainGeo.setIndex(bIdx);
  curtainGeo.computeVertexNormals();
  const curtain = new THREE.Mesh(curtainGeo, woolMat);
  curtain.castShadow = true;
  cap.add(curtain);

  // 3D Soviet enamel Red Star badge on front peak of Pilotka
  const star = createPilotkaRedStar(0.043 * Math.min(widthScale, heightScale));
  star.position.set(0, 0.072 * heightScale, 0.212 * lenScale);
  star.rotation.x = -0.14;
  cap.add(star);

  return cap;
}

/**
 * Builds a high-poly upright plush rabbit ear with smooth rigid-frame tip bend
 * (guarantees 100% outward vertex normals & zero dark fold shading at the tip!).
 */
function createUprightRabbitEar({
  outerHex = 0xd5b892,
  innerHex = 0xf6c9c0,
  length = 0.47,
  width = 0.092,
  thickness = 0.048,
  tipBendRad = 0,
  tipRollRad = 0,
} = {}) {
  const geo = new THREE.SphereGeometry(1, 30, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cOuter = new THREE.Color(outerHex);
  const cInner = new THREE.Color(innerHex);
  const tmp = new THREE.Color();

  // Pre-integrate smooth bend centerline along t in [0, 1] so cross-sections rotate rigidly with zero pinch!
  const bendStart = 0.56;
  const sampleCenter = (t) => {
    const steps = 16;
    const dt = t / steps;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let pitch = 0;
    let roll = 0;
    for (let s = 0; s < steps; s++) {
      const tm = (s + 0.5) * dt;
      const u = tm > bendStart ? (tm - bendStart) / (1 - bendStart) : 0;
      const bendFrac = u * u;
      pitch = tipBendRad * bendFrac;
      roll = tipRollRad * bendFrac;
      const ds = dt * length;
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const cr = Math.cos(roll);
      const sr = Math.sin(roll);
      cx += ds * sr * cp;
      cy += ds * cr * cp;
      cz += ds * sp;
    }
    const uEnd = t > bendStart ? (t - bendStart) / (1 - bendStart) : 0;
    const bendEnd = uEnd * uEnd;
    return { cx, cy, cz, pitch: tipBendRad * bendEnd, roll: tipRollRad * bendEnd };
  };

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const t = (uy + 1) * 0.5;
    const widthProfile = width * (0.58 + 0.58 * Math.sin(Math.pow(t, 0.85) * Math.PI));
    const thickProfile = thickness * (1.0 - 0.34 * t);

    const lx = ux * widthProfile;
    let lz = uz * thickProfile;
    if (uz > 0) {
      lz -= Math.exp(-Math.pow(ux / 0.52, 2)) * Math.sin(t * Math.PI) * 0.018;
    }

    const st = sampleCenter(t);
    const cp = Math.cos(st.pitch);
    const sp = Math.sin(st.pitch);
    const cr = Math.cos(st.roll);
    const sr = Math.sin(st.roll);

    // Rigid orthonormal frame around centerline (lx along rotated right, lz along rotated forward)
    const x = st.cx + lx * cr;
    const y = st.cy - lx * sr - lz * sp;
    const z = st.cz + lz * cp - Math.sin(t * Math.PI * 0.65) * 0.02;

    pos.setXYZ(i, x, y, z);

    tmp.copy(cOuter);
    if (uz > 0.12 && t > 0.12 && t < 0.88) {
      const innerMask =
        Math.exp(-Math.pow(ux / 0.56, 2)) *
        Math.sin(((t - 0.12) / 0.76) * Math.PI) *
        Math.min(1, (uz - 0.12) * 2.4);
      tmp.lerp(cInner, innerMask * 0.78);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = getPlushMaterial(0xffffff, { vertexColors: true, roughness: 0.94, bumpScale: 0.008 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildPlushSovietRabbit() {
  const head = new THREE.Group();

  // Option B: Warm sandy-fawn Jellycat cottontail with plump cream cheeks & cute stitched "w" smile
  const geo = new THREE.SphereGeometry(0.32, 56, 42);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cCoat = new THREE.Color(0xd9be9a);
  const cCream = new THREE.Color(0xfaf2e4);
  const cShadow = new THREE.Color(0xb99a74);
  const cSmile = new THREE.Color(0x523429);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.32;
    const ny = y / 0.32;
    const nz = z / 0.32;

    const cheekSwell = Math.exp(-Math.pow((ny + 0.17) / 0.4, 2)) * 0.15;
    const crownTaper = ny > 0.15 ? 1 - (ny - 0.15) * 0.15 : 1;
    x *= (1.03 + cheekSwell) * crownTaper;
    y *= 0.96;

    if (nz > 0.22) {
      const muzzleMask =
        Math.exp(-Math.pow(nx / 0.56, 2)) *
        Math.exp(-Math.pow((ny + 0.18) / 0.42, 2)) *
        Math.pow((nz - 0.22) / 0.78, 0.8);
      z += muzzleMask * 0.11;
      const padMask =
        Math.exp(-Math.pow((Math.abs(nx) - 0.24) / 0.22, 2)) *
        Math.exp(-Math.pow((ny + 0.24) / 0.24, 2)) *
        Math.max(0, nz - 0.35);
      z += padMask * 0.036;
      const eyeSocket =
        Math.exp(-Math.pow((Math.abs(nx) - 0.44) / 0.2, 2)) *
        Math.exp(-Math.pow((ny - 0.12) / 0.2, 2)) *
        Math.max(0, nz - 0.3);
      z -= eyeSocket * 0.028;
    }

    pos.setXYZ(i, x, y, z);

    tmp.copy(cCoat);
    const creamMask =
      Math.exp(-Math.pow(nx / 0.76, 2)) *
      Math.exp(-Math.pow((ny + 0.2) / 0.48, 2)) *
      Math.max(0, Math.min(1, (nz - 0.14) * 1.65));
    tmp.lerp(cCream, Math.min(1, creamMask * 0.94));
    if (ny < -0.45) {
      tmp.lerp(cShadow, Math.min(0.42, (-ny - 0.45) * 0.65));
    }

    // Cute stitched "w" bunny smile tucked below the plush pink nose
    if (nz > 0.76 && Math.abs(nx) < 0.24 && ny < -0.22 && ny > -0.46) {
      const stem = Math.abs(nx) < 0.022 && ny > -0.35 ? 1 - Math.abs(nx) / 0.022 : 0;
      const wY = -0.37 + Math.pow((Math.abs(nx) - 0.095) * 2.4, 2) * 0.13;
      const wCurve = Math.abs(ny - wY) < 0.02 ? 1 - Math.abs(ny - wY) / 0.02 : 0;
      tmp.lerp(cSmile, Math.max(stem * 0.48, wCurve * 0.56));
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const furMat = getPlushMaterial(0xffffff, { vertexColors: true, roughness: 0.94, bumpScale: 0.0085 });
  const skull = new THREE.Mesh(geo, furMat);
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  const nose = createPlushNoseMesh(0.056, 0xd98480);
  nose.position.set(0, -0.048, 0.395);
  head.add(nose);

  addSafetyEyes(head, { x: 0.146, y: 0.046, z: 0.285, radius: 0.046, color: 0x0b0909 });

  // Option B Upright Plush Ears: left ear tall & perky, right ear with a smooth plush forward-outward tip bend!
  const earL = createUprightRabbitEar({
    outerHex: 0xd5b892,
    innerHex: 0xf6c9c0,
    length: 0.47,
    width: 0.092,
    thickness: 0.048,
  });
  earL.position.set(-0.145, 0.22, -0.02);
  earL.rotation.z = 0.14;
  earL.rotation.y = -0.15;
  earL.rotation.x = -0.04;
  head.add(earL);

  const earR = createUprightRabbitEar({
    outerHex: 0xd5b892,
    innerHex: 0xf6c9c0,
    length: 0.47,
    width: 0.092,
    thickness: 0.048,
    tipBendRad: 0.72, // Smooth ~41° forward-outward plush tip bend with zero inverted normals!
    tipRollRad: 0.26,
  });
  earR.position.set(0.18, 0.2, -0.01);
  earR.rotation.z = -0.26;
  earR.rotation.y = 0.22;
  head.add(earR);

  // Jauntily angled WWII Red Army Pilotka (boat hat) with crimson piping & 3D Red Star badge!
  const pilotka = buildSovietPilotka({
    woolHex: 0x58613d,
    creaseHex: 0x353c23,
    ridgeHex: 0x6f794d,
    pipingHex: 0xa62a26,
    widthScale: 1.02,
    lenScale: 1.08,
    heightScale: 1.08,
  });
  pilotka.position.set(0.03, 0.255, 0.048);
  pilotka.rotation.set(0.14, 0.22, -0.18);
  head.add(pilotka);

  addPlushNeckScarf(head, { y: -0.25, radius: 0.22, tube: 0.065, colorHex: 0x5c4734, shoulderHex: 0xd9be9a });

  return head;
}

// ============================================================================
// 4. AUTHENTIC SOVIET BM-13 M-13 132mm KATYUSHA ROCKET (SLENDER 11:1 PROFILE)
// ============================================================================

/**
 * Builds an authentic slender WWII Soviet M-13 132mm Katyusha rocket oriented along +Z:
 * - Long sleek 11:1 cylindrical rocket motor tube + slightly wider HE warhead collar
 * - Sharp ogive ballistic nose cone + brass percussion fuze tip
 * - 4 long, thin swept sheet-metal cruciform stabilizer tail fins
 * - Long roaring orange-white motor flame & smoke plume!
 */
export function createKatyushaRocketMesh() {
  const g = new THREE.Group();
  const motorMat = makeStyledMaterial(0x4a5738, { roughness: 0.56, metalness: 0.36 });
  const warheadMat = makeStyledMaterial(0x3a4332, { roughness: 0.48, metalness: 0.44 });
  const steelMat = makeStyledMaterial(0x2b3033, { roughness: 0.44, metalness: 0.62 });
  const brassMat = makeStyledMaterial(0xe3b84b, { roughness: 0.3, metalness: 0.7 });
  const redBandMat = makeStyledMaterial(0xc93028, { roughness: 0.5 });
  const plumeMat = new THREE.MeshBasicMaterial({ color: 0xff8c24, transparent: true, opacity: 0.94 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffce4 });
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xe6e4da, transparent: true, opacity: 0.48 });

  // Long slender M-13 cylindrical rocket motor tube (len = 1.55, r = 0.064)
  const motorTube = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.062, 1.55, 12), motorMat);
  motorTube.rotation.x = Math.PI / 2;
  motorTube.position.z = -0.14;
  g.add(motorTube);

  // Subtle stepped HE warhead casing near front + Soviet red HE stencil ring
  const warheadBody = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.07, 0.42, 12), warheadMat);
  warheadBody.rotation.x = Math.PI / 2;
  warheadBody.position.z = 0.72;
  g.add(warheadBody);

  const heBand = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 12), redBandMat);
  heBand.rotation.x = Math.PI / 2;
  heBand.position.z = 0.82;
  g.add(heBand);

  // Sharp elongated ballistic ogive nose cone + brass percussion nose fuze
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.36, 12), warheadMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 1.11;
  g.add(nose);

  const fuze = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.11, 8), brassMat);
  fuze.rotation.x = Math.PI / 2;
  fuze.position.z = 1.34;
  g.add(fuze);

  // Rear venturi nozzle throat ring
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.052, 0.14, 12), steelMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -0.96;
  g.add(nozzle);

  // 4 authentic long thin swept sheet-metal cruciform tail stabilizer fins!
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0.058);
  finShape.lineTo(0.42, 0.058);
  finShape.lineTo(0.14, 0.2);
  finShape.lineTo(0, 0.2);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.014, bevelEnabled: false });
  finGeo.translate(0, 0, -0.007);
  finGeo.rotateY(-Math.PI / 2); // Align along +Z (0..0.42 forward from tail!)

  for (let f = 0; f < 4; f++) {
    const fin = new THREE.Mesh(finGeo, steelMat);
    fin.position.z = -0.94;
    fin.rotation.z = (f * Math.PI) / 2;
    g.add(fin);
  }

  // Roaring M-13 exhaust flame + white-hot inner core + trailing smoke streak cone!
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.95, 10), plumeMat);
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -1.96;
  g.add(plume);

  const core = new THREE.Mesh(new THREE.ConeGeometry(0.065, 1.05, 8), coreMat);
  core.rotation.x = -Math.PI / 2;
  core.position.z = -1.52;
  g.add(core);

  const smokeCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.8, 10), smokeMat);
  smokeCone.rotation.x = -Math.PI / 2;
  smokeCone.position.z = -3.45;
  g.add(smokeCone);

  return g;
}
