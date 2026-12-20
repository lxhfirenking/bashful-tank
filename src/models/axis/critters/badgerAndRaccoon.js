import * as THREE from 'three';
import {
  getPlushMaterial,
  getCatchlightMaterial,
  createPlushNoseMesh,
  addSafetyEyes,
  createSculptedPlushEarMesh,
  addPlushNeckScarf,
} from './plushUtils.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// ============================================================================
// Module-level cached geometries & materials (reused across all tank instances)
// ============================================================================
let _badgerHeadGeo = null;
let _badgerEarGeo = null;
let _badgerEarMat = null;

let _raccoonHeadGeo = null;
let _raccoonEarGeo = null;
let _raccoonEarMat = null;

let _eyeRimGeo = null;
let _eyeRimMat = null;
let _tinyGlintGeo = null;

let _generalCapCache = null;
let _raccoonGoggleCache = null;

/**
 * Subtle light silver-cream lower-eyelid rim & secondary pinpoint catchlight
 * so glossy dark safety eyes gleam vividly inside dark facial fur markings.
 */
function addEyelidGleam(parent, { x, y, z, radius, rimColor = 0xdad6cc }) {
  if (!_eyeRimGeo) {
    _eyeRimGeo = new THREE.TorusGeometry(1, 0.165, 8, 16, Math.PI * 1.08);
  }
  if (!_eyeRimMat) {
    _eyeRimMat = getPlushMaterial(rimColor, { roughness: 0.9, bumpScale: 0.004 });
  }
  if (!_tinyGlintGeo) {
    _tinyGlintGeo = new THREE.SphereGeometry(1, 6, 6);
  }
  const glintMat = getCatchlightMaterial();

  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(_eyeRimGeo, _eyeRimMat);
    rim.scale.setScalar(radius * 1.04);
    rim.position.set(side * x, y - radius * 0.08, z + radius * 0.12);
    // Cradle the lower-outer arc of the safety eye
    rim.rotation.z = Math.PI + side * 0.18;
    rim.rotation.y = side * 0.34;
    parent.add(rim);

    const lowerGlint = new THREE.Mesh(_tinyGlintGeo, glintMat);
    lowerGlint.scale.setScalar(radius * 0.15);
    lowerGlint.position.set(
      side * (x - radius * 0.24),
      y - radius * 0.26,
      z + radius * 0.9
    );
    parent.add(lowerGlint);
  }
}

// ============================================================================
// 1. EUROPEAN PLUSH BADGER (handles 'badger' and 'general_badger')
// ============================================================================

function getBadgerHeadGeometry() {
  if (_badgerHeadGeo) return _badgerHeadGeo;

  const r0 = 0.35;
  const geo = new THREE.SphereGeometry(r0, 56, 42);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cCreamCrown = new THREE.Color(0xf4f1e8);
  const cCreamCheek = new THREE.Color(0xf2eee4);
  const cBackSilver = new THREE.Color(0x9a9ea3);
  const cBackDark = new THREE.Color(0x73777d);
  const cStripeBlack = new THREE.Color(0x1d1e22);
  const cMouth = new THREE.Color(0x3f2f28);
  const tmp = new THREE.Color();

  const snoutLen = 0.23;
  const snoutWidth = 0.58;
  const snoutHeight = 0.52;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / r0;
    const uy = pos.getY(i) / r0;
    const uz = pos.getZ(i) / r0;

    let x = ux * r0;
    let y = uy * r0;
    let z = uz * r0;

    // Softly elongated pear-shaped badger skull with plump lower cheeks
    const crownNarrow = Math.max(0, uy) * 0.16;
    const lowerPlump = Math.exp(-Math.pow((uy + 0.24) / 0.42, 2)) * 0.085;
    // Gentle plush brow ridge above the eyes
    const browRidge =
      Math.exp(-Math.pow((uy - 0.34) / 0.17, 2)) *
      Math.exp(-Math.pow(ux / 0.56, 2)) *
      Math.max(0, uz - 0.42) *
      0.036;

    x *= 0.9 - crownNarrow + lowerPlump;
    y *= 0.95;
    z = z * 1.02 + browRidge;

    // Smooth stubby tapered badger snout protruding along +Z
    if (uz > 0.06) {
      const dy = (uy + 0.16) / snoutHeight;
      const dx = ux / snoutWidth;
      const radial2 = dx * dx + dy * dy;
      const muzzleMask =
        Math.exp(-radial2 * 1.48) * Math.pow(Math.max(0, (uz - 0.06) / 0.94), 1.12);

      z += muzzleMask * snoutLen;
      x *= 1 - muzzleMask * 0.3;
      y -= muzzleMask * 0.028;
    }

    // Soft recessed plush eye dimples
    for (const side of [-1, 1]) {
      const ex = ux - side * 0.45;
      const ey = uy - 0.17;
      const ez = uz - 0.87;
      const ed2 = ex * ex + ey * ey + ez * ez;
      z -= Math.exp(-ed2 * 22) * 0.028;
    }

    // Subtle plush vertical philtrum softness under nose
    if (uz > 0.65 && uy < -0.18 && uy > -0.62) {
      z -= Math.exp(-Math.pow(ux / 0.1, 2)) * 0.011;
    }

    pos.setXYZ(i, x, y, z);

    // ---- Seamless organic European Badger vertex-color fur markings ----
    const ax = Math.abs(ux);

    // Warm cream cheeks & silvery-grey back-of-head/nape blending
    const chinBlend = smoothstep(0.06, -0.35, uy) * smoothstep(-0.22, 0.42, uz);
    const backBlend = smoothstep(0.14, -0.42, uz) * smoothstep(-0.5, 0.32, uy);
    const napeShade = Math.sin(ux * 17 + uy * 13) * 0.5 + 0.5;

    tmp.copy(cCreamCrown);
    tmp.lerp(cCreamCheek, chinBlend * 0.85);
    tmp.lerp(cBackSilver, backBlend * 0.82);
    tmp.lerp(cBackDark, backBlend * napeShade * 0.24);

    // Two bold charcoal-black badger mask stripes sweeping from crown/ears
    // past each eye down toward the snout sides, framing the white center blaze
    const stripeCenterX = 0.39 + Math.max(-0.24, uy) * 0.22 - Math.max(0, uz - 0.68) * 0.13;
    const stripeHalfW = 0.215 - Math.max(0, -uy - 0.04) * 0.16;
    const distFromStripe = Math.abs(ax - stripeCenterX);

    const radialStripe = 1 - smoothstep(stripeHalfW * 0.56, stripeHalfW * 1.14, distFromStripe);
    const lowerFade = smoothstep(-0.34, -0.11, uy);
    const backFade = smoothstep(-0.46, -0.06, uz);
    const topFade = 1 - smoothstep(0.68, 0.92, uy);
    // Keep the very tip of the center blaze clean white right above the nose
    const noseTipClear = 1 - smoothstep(0.91, 0.99, uz) * (1 - smoothstep(0.09, 0.25, ax));

    const stripeMask = radialStripe * lowerFade * backFade * topFade * noseTipClear;
    tmp.lerp(cStripeBlack, stripeMask);

    // Subtle stitched mouth curve tucked under the snout
    if (uz > 0.72 && ax < 0.22) {
      const smileY = -0.35 + Math.pow(ux * 1.45, 2) * 0.17;
      const distSmile = Math.abs(uy - smileY);
      if (distSmile < 0.022) {
        tmp.lerp(cMouth, (1 - distSmile / 0.022) * 0.58);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _badgerHeadGeo = geo;
  return _badgerHeadGeo;
}

function getBadgerEarAssets() {
  if (!_badgerEarGeo) {
    const sample = createSculptedPlushEarMesh({
      height: 0.21,
      width: 0.135,
      thickness: 0.058,
      outerHex: 0x1d1e22,
      innerHex: 0x5d5e62,
      taperPow: 0.38,
      tipTaper: 0.42,
      backCurve: 0.015,
      rimHighlightHex: 0xf4f1e8,
    });
    _badgerEarGeo = sample.geometry;
    _badgerEarMat = sample.material;
  }
  return { geo: _badgerEarGeo, mat: _badgerEarMat };
}

/**
 * Builds and caches geometries & materials for the sculpted WWII German General's
 * peaked officer cap (Schirmmütze) with saddle-top crown, crimson piping & band,
 * glossy black visor, golden braided chin-cord, and tiny oak-leaf wreath/cockade.
 */
function getGeneralCapCache() {
  if (_generalCapCache) return _generalCapCache;

  // 1. Sculpted saddle-top Feldgrau crown (LatheGeometry with forward peak lift)
  const crownProfile = [
    new THREE.Vector2(0.232, 0.0),
    new THREE.Vector2(0.242, 0.03),
    new THREE.Vector2(0.275, 0.085),
    new THREE.Vector2(0.324, 0.145),
    new THREE.Vector2(0.322, 0.168),
    new THREE.Vector2(0.278, 0.184),
    new THREE.Vector2(0.16, 0.192),
    new THREE.Vector2(0.0, 0.194),
  ];
  const crownGeo = new THREE.LatheGeometry(crownProfile, 32);
  const cPos = crownGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    let y = cPos.getY(i);
    const z = cPos.getZ(i);
    // Authentic Sattelform (saddle-top): tall proud front peak, gently dipped sides
    const heightWeight = smoothstep(0.04, 0.16, y);
    const frontLift = Math.max(0, z / 0.32) * 0.055;
    const sideDip = -Math.pow(Math.abs(x) / 0.32, 2) * 0.018;
    const backSlight = Math.max(0, -z / 0.32) * 0.014;
    y += heightWeight * (frontLift + sideDip + backSlight);
    cPos.setXYZ(i, x, y, z * 1.04);
  }
  crownGeo.computeVertexNormals();

  // 2. Crimson top-rim piping sculpted to hug the saddle-top crown flare
  const topPipingGeo = new THREE.TorusGeometry(0.324, 0.0085, 8, 36);
  topPipingGeo.rotateX(Math.PI / 2);
  const pPos = topPipingGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    let y = pPos.getY(i) + 0.156;
    const z = pPos.getZ(i);
    const frontLift = Math.max(0, z / 0.32) * 0.055;
    const sideDip = -Math.pow(Math.abs(x) / 0.32, 2) * 0.018;
    const backSlight = Math.max(0, -z / 0.32) * 0.014;
    y += frontLift + sideDip + backSlight;
    pPos.setXYZ(i, x, y, z * 1.04);
  }
  topPipingGeo.computeVertexNormals();

  // 3. Dark cap band & twin crimson band-piping rings
  const bandGeo = new THREE.CylinderGeometry(0.238, 0.242, 0.072, 28);
  const bandPipingTopGeo = new THREE.TorusGeometry(0.241, 0.0075, 8, 28);
  bandPipingTopGeo.rotateX(Math.PI / 2);
  const bandPipingBotGeo = new THREE.TorusGeometry(0.244, 0.0075, 8, 28);
  bandPipingBotGeo.rotateX(Math.PI / 2);

  // 4. Glossy curved black visor peak protruding forward over the brow
  const visorGeo = new THREE.CylinderGeometry(0.235, 0.255, 0.018, 24, 3, false, -Math.PI * 0.44, Math.PI * 0.88);
  const vPos = visorGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    let x = vPos.getX(i);
    let y = vPos.getY(i);
    let z = vPos.getZ(i);
    // Stretch forward into a graceful rounded peak and curve downward cleanly
    const forward = Math.max(0, z);
    z += forward * 0.62;
    x *= 1.02;
    y -= Math.pow(forward / 0.26, 1.55) * 0.075;
    vPos.setXYZ(i, x, y, z);
  }
  visorGeo.computeVertexNormals();

  // 5. Golden braided chin-cord sweeping across the front above the visor
  const cordCurvePts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const ang = -Math.PI * 0.46 + t * Math.PI * 0.92;
    const r = 0.254 + Math.cos(ang) * 0.012;
    const cx = Math.sin(ang) * r;
    const cz = Math.cos(ang) * r;
    const cy = -0.022 + Math.sin(t * Math.PI * 10) * 0.0025;
    cordCurvePts.push(new THREE.Vector3(cx, cy, cz));
  }
  const cordCurve = new THREE.CatmullRomCurve3(cordCurvePts);
  const chinCordGeo = new THREE.TubeGeometry(cordCurve, 28, 0.0115, 7, false);
  const cordButtonGeo = new THREE.SphereGeometry(0.016, 10, 8);

  // 6. Tiny gold oak-leaf wreath, crimson/silver cockade & stylized crest bar
  const wreathGeo = new THREE.TorusGeometry(0.032, 0.0085, 8, 16);
  const cockadeSilverGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14);
  cockadeSilverGeo.rotateX(Math.PI / 2);
  const cockadeRedGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.016, 12);
  cockadeRedGeo.rotateX(Math.PI / 2);
  const crestBarGeo = new THREE.BoxGeometry(0.115, 0.024, 0.014);
  const crestCenterGeo = new THREE.OctahedronGeometry(0.022, 0);

  // Materials
  const feldgrauMat = new THREE.MeshStandardMaterial({
    color: 0x3b443e,
    roughness: 0.78,
    metalness: 0.05,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x222926,
    roughness: 0.72,
    metalness: 0.06,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xc92a2a,
    roughness: 0.52,
    metalness: 0.08,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x101114,
    roughness: 0.14,
    metalness: 0.3,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8bc45,
    roughness: 0.28,
    metalness: 0.72,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe4e7eb,
    roughness: 0.32,
    metalness: 0.65,
  });

  _generalCapCache = {
    crownGeo,
    topPipingGeo,
    bandGeo,
    bandPipingTopGeo,
    bandPipingBotGeo,
    visorGeo,
    chinCordGeo,
    cordButtonGeo,
    wreathGeo,
    cockadeSilverGeo,
    cockadeRedGeo,
    crestBarGeo,
    crestCenterGeo,
    feldgrauMat,
    bandMat,
    crimsonMat,
    visorMat,
    goldMat,
    silverMat,
  };
  return _generalCapCache;
}

function createGeneralOfficerCap() {
  const c = getGeneralCapCache();
  const cap = new THREE.Group();

  const crown = new THREE.Mesh(c.crownGeo, c.feldgrauMat);
  crown.position.y = 0.032;
  crown.castShadow = true;
  crown.receiveShadow = true;
  cap.add(crown);

  const topPiping = new THREE.Mesh(c.topPipingGeo, c.crimsonMat);
  topPiping.position.y = 0.032;
  cap.add(topPiping);

  const band = new THREE.Mesh(c.bandGeo, c.bandMat);
  band.castShadow = true;
  cap.add(band);

  const pipingTop = new THREE.Mesh(c.bandPipingTopGeo, c.crimsonMat);
  pipingTop.position.y = 0.034;
  cap.add(pipingTop);

  const pipingBot = new THREE.Mesh(c.bandPipingBotGeo, c.crimsonMat);
  pipingBot.position.y = -0.034;
  cap.add(pipingBot);

  const visor = new THREE.Mesh(c.visorGeo, c.visorMat);
  visor.position.set(0, -0.032, 0.015);
  visor.castShadow = true;
  cap.add(visor);

  const chinCord = new THREE.Mesh(c.chinCordGeo, c.goldMat);
  cap.add(chinCord);

  for (const side of [-1, 1]) {
    const btn = new THREE.Mesh(c.cordButtonGeo, c.goldMat);
    btn.position.set(side * 0.244, -0.02, 0.025);
    cap.add(btn);
  }

  // Tiny gold oak-leaf wreath & crimson/silver cockade on front band
  const wreath = new THREE.Mesh(c.wreathGeo, c.goldMat);
  wreath.scale.set(1.22, 0.9, 0.85);
  wreath.position.set(0, 0.008, 0.248);
  cap.add(wreath);

  const cockadeOuter = new THREE.Mesh(c.cockadeSilverGeo, c.silverMat);
  cockadeOuter.position.set(0, 0.008, 0.247);
  cap.add(cockadeOuter);

  const cockadeCore = new THREE.Mesh(c.cockadeRedGeo, c.crimsonMat);
  cockadeCore.position.set(0, 0.008, 0.249);
  cap.add(cockadeCore);

  // Stylized gold officer crest above the wreath on the tall front peak
  const crestBar = new THREE.Mesh(c.crestBarGeo, c.goldMat);
  crestBar.position.set(0, 0.105, 0.278);
  crestBar.rotation.x = -0.22;
  cap.add(crestBar);

  const crestCenter = new THREE.Mesh(c.crestCenterGeo, c.goldMat);
  crestCenter.scale.set(1.1, 1.15, 0.55);
  crestCenter.position.set(0, 0.105, 0.284);
  cap.add(crestCenter);

  return cap;
}

/**
 * Builds a high-poly Jellycat-plush-style European Badger commander head.
 * Centered at (0, 0, 0), facing +Z. Pass `isGeneral = true` for the sculpted
 * WWII German General's peaked officer cap (Schirmmütze).
 */
export function buildBadgerHead(isGeneral = false) {
  const group = new THREE.Group();

  // High-poly sculpted badger skull with vertex-color markings
  const headMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.01,
    bumpScale: 0.008,
  });
  const headMesh = new THREE.Mesh(getBadgerHeadGeometry(), headMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  group.add(headMesh);

  // Sculpted matte-black plush nose capping the badger snout tip cleanly
  const nose = createPlushNoseMesh(0.068, 0x100f10);
  nose.position.set(0, -0.078, 0.562);
  group.add(nose);

  // Recessed glossy safety eyes nestled inside the dark badger stripes
  // + subtle light silver-cream lower-eyelid rim so they gleam vividly
  const eyeSpec = { x: 0.144, y: 0.062, z: 0.312, radius: 0.051, color: 0x09080a };
  addSafetyEyes(group, eyeSpec);
  addEyelidGleam(group, eyeSpec);

  // Pair of rounded plush badger ears (charcoal outer, crisp white top rim, warm-grey hollow)
  const { geo: earGeo, mat: earMat } = getBadgerEarAssets();
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, earMat);
    ear.position.set(side * 0.22, 0.195, -0.075);
    ear.rotation.z = -side * 0.52;
    ear.rotation.x = 0.08;
    ear.rotation.y = side * 0.18;
    ear.castShadow = true;
    ear.receiveShadow = true;
    group.add(ear);
  }

  // Cozy plush neck collar & badger shoulder tuft
  addPlushNeckScarf(group, {
    y: -0.26,
    radius: 0.225,
    tube: 0.065,
    colorHex: isGeneral ? 0x323b3b : 0x3b463d,
    shoulderHex: 0x8e9296,
  });

  // WWII German General's peaked officer cap (Schirmmütze) snugly between the ears
  if (isGeneral) {
    const cap = createGeneralOfficerCap();
    cap.position.set(0, 0.255, -0.015);
    cap.rotation.x = -0.06;
    group.add(cap);
  }

  return group;
}

// ============================================================================
// 2. BANDIT PLUSH RACCOON (handles 'raccoon')
// ============================================================================

function getRaccoonHeadGeometry() {
  if (_raccoonHeadGeo) return _raccoonHeadGeo;

  const r0 = 0.34;
  const geo = new THREE.SphereGeometry(r0, 56, 42);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGreyBase = new THREE.Color(0x7d8084);
  const cGreyDark = new THREE.Color(0x505358);
  const cGreyLight = new THREE.Color(0x9ea2a7);
  const cMaskBlack = new THREE.Color(0x1b1c20);
  const cCream = new THREE.Color(0xf4efe4);
  const cMouth = new THREE.Color(0x3a2c27);
  const tmp = new THREE.Color();

  const snoutLen = 0.195;
  const snoutWidth = 0.5;
  const snoutHeight = 0.46;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / r0;
    const uy = pos.getY(i) / r0;
    const uz = pos.getZ(i) / r0;

    let x = ux * r0;
    let y = uy * r0;
    let z = uz * r0;

    // Rounder fluffy raccoon cheeks with wide cute cheek tufts
    const crownNarrow = Math.max(0, uy) * 0.11;
    const cheekPlump =
      Math.exp(-Math.pow((uy + 0.18) / 0.34, 2)) *
      (0.165 + 0.055 * Math.exp(-Math.pow((uz - 0.15) / 0.55, 2)));
    const sideTuftFlare =
      smoothstep(0.62, 0.96, Math.abs(ux)) *
      Math.exp(-Math.pow((uy + 0.2) / 0.24, 2)) *
      0.045;

    x *= 0.94 - crownNarrow + cheekPlump + sideTuftFlare;
    y *= 0.93;
    z *= 0.96;

    // Gently tapered petite raccoon muzzle protruding along +Z
    if (uz > 0.1) {
      const dy = (uy + 0.19) / snoutHeight;
      const dx = ux / snoutWidth;
      const radial2 = dx * dx + dy * dy;
      const muzzleMask =
        Math.exp(-radial2 * 1.65) * Math.pow(Math.max(0, (uz - 0.1) / 0.9), 1.18);

      z += muzzleMask * snoutLen;
      x *= 1 - muzzleMask * 0.34;
      y -= muzzleMask * 0.022;
    }

    // Subtle forehead center crease
    if (uz > 0.35 && uy > 0.05 && uy < 0.72) {
      z -= Math.exp(-Math.pow(ux / 0.12, 2)) * Math.sin(((uy - 0.05) / 0.67) * Math.PI) * 0.011;
    }

    // Soft recessed plush eye dimples
    for (const side of [-1, 1]) {
      const ex = ux - side * 0.42;
      const ey = uy - 0.13;
      const ez = uz - 0.88;
      const ed2 = ex * ex + ey * ey + ez * ez;
      z -= Math.exp(-ed2 * 24) * 0.026;
    }

    // Subtle plush seam softness under petite nose
    if (uz > 0.68 && uy < -0.2 && uy > -0.6) {
      z -= Math.exp(-Math.pow(ux / 0.09, 2)) * 0.01;
    }

    pos.setXYZ(i, x, y, z);

    // ---- Seamless organic Bandit Raccoon vertex-color fur markings ----
    const ax = Math.abs(ux);

    // Warm salt-and-pepper silvery-grey crown & back with subtle darker crown shading
    const pepperWave = Math.sin(ux * 19 + uz * 15) * Math.cos(uy * 23 - ux * 11) * 0.5 + 0.5;
    const crownShade = smoothstep(0.18, 0.85, uy) * 0.45;
    const centerForeheadStripe =
      Math.exp(-Math.pow(ux / 0.2, 2)) * smoothstep(0.05, 0.52, uy) * smoothstep(0.15, 0.65, uz);

    tmp.copy(cGreyBase);
    tmp.lerp(cGreyLight, pepperWave * 0.26);
    tmp.lerp(cGreyDark, Math.min(1, crownShade + centerForeheadStripe * 0.52));

    // Parametric bandit eye mask band (broad over eyes, linked over nose bridge,
    // curving gently outward over the fluffy upper cheeks)
    const maskCenterY =
      0.11 -
      0.14 * Math.pow(Math.max(0, ax - 0.32), 1.4) -
      0.05 * Math.exp(-Math.pow(ax / 0.16, 2));
    const maskHalfH = 0.095 + 0.108 * Math.exp(-Math.pow((ax - 0.43) / 0.28, 2));

    // Crisp creamy-white fur rings:
    // (a) Lower cheeks & petite muzzle below the bandit mask
    const lowerBorderY = maskCenterY - maskHalfH + 0.02;
    const muzzleCream =
      smoothstep(lowerBorderY + 0.075, lowerBorderY - 0.055, uy) *
      smoothstep(-0.08, 0.36, uz);

    // (b) Upper mask creamy-white eyebrow crescents framing the bandit mask
    const browCenterY = maskCenterY + maskHalfH + 0.07;
    const dyBrow = Math.abs(uy - browCenterY) / 0.09;
    const browCream =
      (1 - smoothstep(0.5, 1.08, dyBrow)) *
      smoothstep(0.11, 0.24, ax) *
      (1 - smoothstep(0.66, 0.86, ax)) *
      smoothstep(0.32, 0.58, uz);

    tmp.lerp(cCream, Math.min(1, Math.max(muzzleCream * 0.96, browCream * 0.92)));

    // Iconic dark charcoal-black bandit eye mask wrapping across eyes & nose bridge
    const dyMask = Math.abs(uy - maskCenterY) / maskHalfH;
    const sideLimit = 1 - smoothstep(0.76, 0.94, ax);
    const frontLimit = smoothstep(0.18, 0.45, uz);
    const maskFactor = (1 - smoothstep(0.66, 1.08, dyMask)) * sideLimit * frontLimit;

    // Subtle dark bridge taper leading down toward the nose
    const bridgeTaper =
      Math.exp(-Math.pow(ax / 0.095, 2)) *
      smoothstep(-0.1, 0.04, uy) *
      (1 - smoothstep(0.16, 0.3, uy)) *
      smoothstep(0.76, 0.92, uz) *
      0.78;

    tmp.lerp(cMaskBlack, Math.min(1, Math.max(maskFactor, bridgeTaper)));

    // Cute stitched smile curve tucked under the petite raccoon muzzle
    if (uz > 0.72 && ax < 0.21) {
      const smileY = -0.36 + Math.pow(ux * 1.5, 2) * 0.18;
      const distSmile = Math.abs(uy - smileY);
      if (distSmile < 0.022) {
        tmp.lerp(cMouth, (1 - distSmile / 0.022) * 0.58);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  _raccoonHeadGeo = geo;
  return _raccoonHeadGeo;
}

function getRaccoonEarAssets() {
  if (!_raccoonEarGeo) {
    const sample = createSculptedPlushEarMesh({
      height: 0.24,
      width: 0.145,
      thickness: 0.06,
      outerHex: 0x6d7176,
      innerHex: 0xede6d8,
      taperPow: 0.56,
      tipTaper: 0.62,
      backCurve: 0.02,
      rimHighlightHex: 0xf4efe4,
    });
    _raccoonEarGeo = sample.geometry;
    _raccoonEarMat = sample.material;
  }
  return { geo: _raccoonEarGeo, mat: _raccoonEarMat };
}

/**
 * Slim pushed-up steel/brass tanker goggles perched above the raccoon's white
 * eyebrow rings (cached at module scope).
 */
function getRaccoonGoggleCache() {
  if (_raccoonGoggleCache) return _raccoonGoggleCache;

  const strapGeo = new THREE.TorusGeometry(0.28, 0.017, 10, 28);
  const frameGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.042, 18);
  const innerRimGeo = new THREE.TorusGeometry(0.062, 0.009, 8, 18);
  const lensGeo = new THREE.CircleGeometry(0.056, 16);
  const bridgeGeo = new THREE.BoxGeometry(0.055, 0.016, 0.016);

  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c20,
    roughness: 0.78,
    metalness: 0.08,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x5c636a,
    roughness: 0.36,
    metalness: 0.66,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc99c3e,
    roughness: 0.32,
    metalness: 0.68,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xc8a45c,
    roughness: 0.14,
    metalness: 0.25,
  });

  _raccoonGoggleCache = {
    strapGeo,
    frameGeo,
    innerRimGeo,
    lensGeo,
    bridgeGeo,
    strapMat,
    steelMat,
    brassMat,
    lensMat,
  };
  return _raccoonGoggleCache;
}

function addPushedUpTankerGoggles(parent) {
  const g = getRaccoonGoggleCache();
  const goggles = new THREE.Group();

  const strap = new THREE.Mesh(g.strapGeo, g.strapMat);
  strap.rotation.x = Math.PI / 2 - 0.48;
  strap.scale.set(0.97, 1.04, 1.0);
  strap.position.set(0, 0.165, -0.015);
  goggles.add(strap);

  const bridge = new THREE.Mesh(g.bridgeGeo, g.brassMat);
  bridge.position.set(0, 0.258, 0.205);
  goggles.add(bridge);

  for (const side of [-1, 1]) {
    const frame = new THREE.Mesh(g.frameGeo, g.steelMat);
    frame.rotation.x = Math.PI / 2 - 0.62;
    frame.rotation.z = side * -0.14;
    frame.position.set(side * 0.095, 0.256, 0.194);
    frame.castShadow = true;
    goggles.add(frame);

    const rim = new THREE.Mesh(g.innerRimGeo, g.brassMat);
    rim.rotation.x = -0.62;
    rim.rotation.y = side * 0.14;
    rim.position.set(side * 0.097, 0.268, 0.213);
    goggles.add(rim);

    const lens = new THREE.Mesh(g.lensGeo, g.lensMat);
    lens.rotation.x = -0.62;
    lens.rotation.y = side * 0.14;
    lens.position.set(side * 0.097, 0.268, 0.214);
    goggles.add(lens);
  }

  parent.add(goggles);
}

/**
 * Builds a high-poly Jellycat-plush-style Bandit Raccoon commander head.
 * Centered at (0, 0, 0), facing +Z.
 */
export function buildRaccoonHead() {
  const group = new THREE.Group();

  // High-poly sculpted raccoon skull with bandit mask & creamy-white fur rings
  const headMat = getPlushMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.01,
    bumpScale: 0.008,
  });
  const headMesh = new THREE.Mesh(getRaccoonHeadGeometry(), headMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  group.add(headMesh);

  // Sculpted button-triangle matte-black plush nose capping the petite snout cleanly
  const nose = createPlushNoseMesh(0.062, 0x0f0e10);
  nose.position.set(0, -0.078, 0.495);
  group.add(nose);

  // Glossy dark safety eyes gleaming inside the charcoal bandit mask
  const eyeSpec = { x: 0.142, y: 0.046, z: 0.296, radius: 0.049, color: 0x09080a };
  addSafetyEyes(group, eyeSpec);
  addEyelidGleam(group, eyeSpec);

  // Pair of sculpted upright-rounded plush raccoon ears with creamy-white rims
  const { geo: earGeo, mat: earMat } = getRaccoonEarAssets();
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, earMat);
    ear.position.set(side * 0.185, 0.215, -0.045);
    ear.rotation.z = -side * 0.28;
    ear.rotation.x = 0.06;
    ear.rotation.y = side * 0.14;
    ear.castShadow = true;
    ear.receiveShadow = true;
    group.add(ear);
  }

  // Slim pushed-up steel/brass tanker goggles high on the forehead
  addPushedUpTankerGoggles(group);

  // Cozy dark olive/bandit tanker scarf collar & grey shoulder tuft
  addPlushNeckScarf(group, {
    y: -0.255,
    radius: 0.22,
    tube: 0.064,
    colorHex: 0x3b4432,
    shoulderHex: 0x76797e,
  });

  return group;
}
