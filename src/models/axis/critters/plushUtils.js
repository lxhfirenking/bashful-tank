import * as THREE from 'three';

let _plushBumpTex = null;

/**
 * Shared cached fuzzy plush fur bump texture matching the KV-2 Bashful Fox style.
 */
export function getPlushBumpTexture() {
  if (_plushBumpTex) return _plushBumpTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(95 + rand() * 70);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1.5, 4 + rand() * 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  _plushBumpTex = tex;
  return tex;
}

const _matCache = new Map();

export function getPlushMaterial(colorHex, overrides = {}) {
  const key = `${colorHex}|${overrides.roughness ?? 0.93}|${overrides.metalness ?? 0.01}|${overrides.bumpScale ?? 0.008}|${!!overrides.vertexColors}`;
  if (_matCache.has(key)) return _matCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color: overrides.vertexColors ? 0xffffff : colorHex,
    vertexColors: !!overrides.vertexColors,
    roughness: overrides.roughness ?? 0.93,
    metalness: overrides.metalness ?? 0.01,
    bumpMap: getPlushBumpTexture(),
    bumpScale: overrides.bumpScale ?? 0.008,
  });
  _matCache.set(key, mat);
  return mat;
}

export function getGlossyEyeMaterial(colorHex = 0x090808) {
  const key = `eye|${colorHex}`;
  if (_matCache.has(key)) return _matCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.08,
    metalness: 0.25,
  });
  _matCache.set(key, mat);
  return mat;
}

export function getCatchlightMaterial() {
  if (_matCache.has('glint')) return _matCache.get('glint');
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  _matCache.set('glint', mat);
  return mat;
}

const _noseGeoCache = new Map();

/**
 * Sculpted rounded-triangle matte plush nose (same Jellycat style as Bashful Fox).
 */
export function createPlushNoseMesh(size = 0.068, colorHex = 0x100f10) {
  const key = `${size.toFixed(4)}`;
  let geo = _noseGeoCache.get(key);
  if (!geo) {
    geo = new THREE.SphereGeometry(size, 28, 20);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const ny = y / size;
      const topWidth = 1.18 + ny * 0.24;
      x *= Math.max(0.55, topWidth);
      y *= 0.84;
      z *= 0.72;
      if (ny > 0.35) y -= (ny - 0.35) * size * 0.18;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    _noseGeoCache.set(key, geo);
  }
  const mat = getPlushMaterial(colorHex, { roughness: 0.56, metalness: 0.06, bumpScale: 0.004 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Recessed glossy plush safety eyes with crisp dual catchlights.
 */
export function addSafetyEyes(parent, { x = 0.145, y = 0.055, z = 0.3, radius = 0.046, color = 0x090808 } = {}) {
  const eyeMat = getGlossyEyeMaterial(color);
  const glintMat = getCatchlightMaterial();
  const eyeGeo = new THREE.SphereGeometry(radius, 18, 14);
  const glintGeo = new THREE.SphereGeometry(radius * 0.3, 8, 8);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * x, y, z);
    parent.add(eye);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(side * (x + radius * 0.22), y + radius * 0.32, z + radius * 0.84);
    parent.add(glint);
  }
}

/**
 * Sculpted high-poly plush ear with velvety inner hollow (supports both rounded bear/badger
 * ears and pointed squirrel/raccoon ears via `taperPow`).
 */
export function createSculptedPlushEarMesh({
  height = 0.28,
  width = 0.16,
  thickness = 0.068,
  outerHex = 0x444444,
  innerHex = 0xf5ebd8,
  taperPow = 0.65,
  tipTaper = 0.72,
  backCurve = 0.025,
  rimHighlightHex = null,
} = {}) {
  const geo = new THREE.SphereGeometry(1, 28, 20);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cOuter = new THREE.Color(outerHex);
  const cInner = new THREE.Color(innerHex);
  const cRim = rimHighlightHex !== null ? new THREE.Color(rimHighlightHex) : null;
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const t = (uy + 1) * 0.5;
    const taper = Math.pow(Math.max(0.05, 1 - t * tipTaper), taperPow);
    const x = ux * width * taper;
    const y = t * height;
    let z = uz * thickness * (1 - t * 0.42);

    if (uz > 0) {
      z -= Math.exp(-Math.pow(ux / 0.56, 2)) * Math.sin(t * Math.PI) * (thickness * 0.44);
    }
    z -= Math.pow(t, 2) * backCurve;

    pos.setXYZ(i, x, y, z);

    tmp.copy(cOuter);
    if (cRim && t > 0.45 && Math.abs(ux) > 0.55) {
      const rimFactor = Math.min(1, ((Math.abs(ux) - 0.55) / 0.35) * ((t - 0.45) / 0.45));
      tmp.lerp(cRim, rimFactor * 0.85);
    }
    if (uz > 0.15 && t > 0.12 && t < 0.86) {
      const innerMask =
        Math.exp(-Math.pow(ux / 0.52, 2)) *
        Math.sin(((t - 0.12) / 0.74) * Math.PI) *
        Math.min(1, (uz - 0.15) / 0.35);
      tmp.lerp(cInner, innerMask * 0.92);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = getPlushMaterial(0xffffff, { vertexColors: true, roughness: 0.94, bumpScale: 0.007 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Cozy plush torso-neck collar/scarf tucked directly beneath the critter's chin so
 * commanders look plush & anchored in the hatch instead of like floating heads.
 */
export function addPlushNeckScarf(parent, { y = -0.26, radius = 0.23, tube = 0.068, colorHex = 0x3b443b, shoulderHex = null } = {}) {
  if (shoulderHex !== null) {
    const chest = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.12, 20, 14),
      getPlushMaterial(shoulderHex, { roughness: 0.94 })
    );
    chest.scale.set(1.0, 0.72, 0.92);
    chest.position.set(0, y - 0.08, -0.02);
    chest.castShadow = true;
    parent.add(chest);
  }
  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 12, 24),
    getPlushMaterial(colorHex, { roughness: 0.88, bumpScale: 0.005 })
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, y, 0.01);
  scarf.castShadow = true;
  parent.add(scarf);
}
