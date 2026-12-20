import * as THREE from 'three';

/**
 * Generates a 4-band toon gradient texture for stylized cartoon-realism shading.
 */
export function createToonGradient() {
  const data = new Uint8Array([
    85, 85, 85, 255,
    145, 145, 145, 255,
    210, 210, 210, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared painted-metal / cartoon-realism material factory.
 */
export function makeStyledMaterial(color, { roughness = 0.72, metalness = 0.14, flatShading = false, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading,
    emissive,
    emissiveIntensity,
  });
}

/**
 * Generates a rich painted forest ground canvas texture per biome.
 */
export function createGroundTexture(biome) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base fill
  ctx.fillStyle = biome.groundBase;
  ctx.fillRect(0, 0, size, size);

  // Soft painterly patches
  let seed = biome.seed || 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 36;
    ctx.fillStyle = biome.groundPatches[Math.floor(rand() * biome.groundPatches.length)];
    ctx.globalAlpha = 0.16 + rand() * 0.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blades, needles, leaves, or snow sparkles
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = biome.groundSpecks[Math.floor(rand() * biome.groundSpecks.length)];
    ctx.globalAlpha = 0.35 + rand() * 0.45;
    const w = 2 + rand() * 4;
    const h = 2 + rand() * 5;
    ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class GameScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6e9c63);
    this.scene.fog = new THREE.FogExp2(0x6e9c63, 0.0085);

    // 2.5D angled top-down camera (tight FOV for crisp diorama feel)
    this.camera = new THREE.PerspectiveCamera(
      36,
      window.innerWidth / window.innerHeight,
      1,
      260
    );

    // Camera offset vector: high above and slightly south for classic 2.5D top-down
    this.camOffset = new THREE.Vector3(0, 34, 24);
    this.camLookPos = new THREE.Vector3(0, 0, 0);
    this.shakeTime = 0;
    this.shakeIntensity = 0;

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xdff5ff, 0x3b4d2b, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.85);
    this.sunLight.position.set(28, 46, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    const d = 44;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool rim/fill light from opposite side for readable silhouettes
    this.fillLight = new THREE.DirectionalLight(0x9bc4e8, 0.45);
    this.fillLight.position.set(-24, 20, -24);
    this.scene.add(this.fillLight);

    // Grounded 3D aiming reticle (visible in mouse/independent aim or forward guide)
    this.reticleGroup = this._createReticle();
    this.scene.add(this.reticleGroup);

    // Diegetic reload arc ring beneath player tank
    this.reloadRing = this._createReloadRing();
    this.scene.add(this.reloadRing.group);

    // Raycaster for mouse-to-ground aiming
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    window.addEventListener('resize', () => this.onResize());
  }

  _createReticle() {
    const group = new THREE.Group();
    const outerGeo = new THREE.RingGeometry(1.15, 1.38, 32);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(outerGeo, outerMat);
    outer.rotation.x = -Math.PI / 2;
    group.add(outer);

    const innerGeo = new THREE.RingGeometry(0.15, 0.3, 16);
    const inner = new THREE.Mesh(innerGeo, outerMat);
    inner.rotation.x = -Math.PI / 2;
    group.add(inner);

    // 4 tick marks
    const tickGeo = new THREE.PlaneGeometry(0.18, 0.55);
    for (let i = 0; i < 4; i++) {
      const tick = new THREE.Mesh(tickGeo, outerMat);
      tick.rotation.x = -Math.PI / 2;
      const a = (i * Math.PI) / 2;
      tick.position.set(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55);
      tick.rotation.z = -a;
      group.add(tick);
    }

    group.position.y = 0.08;
    return group;
  }

  _createReloadRing() {
    const group = new THREE.Group();
    const bgGeo = new THREE.RingGeometry(2.65, 2.9, 40);
    const bgMat = new THREE.MeshBasicMaterial({
      color: 0x1a1e16,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bg = new THREE.Mesh(bgGeo, bgMat);
    bg.rotation.x = -Math.PI / 2;
    group.add(bg);

    const fgMat = new THREE.MeshBasicMaterial({
      color: 0xf7c948,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fg = new THREE.Mesh(new THREE.RingGeometry(2.68, 2.88, 40, 1, 0, Math.PI * 2), fgMat);
    fg.rotation.x = -Math.PI / 2;
    fg.position.y = 0.01;
    group.add(fg);

    group.position.y = 0.06;
    return { group, fg, fgMat, lastRatio: 1 };
  }

  updateReloadRing(x, z, ratio, isSuperHE) {
    this.reloadRing.group.position.set(x, 0.07, z);
    const clamped = Math.max(0.01, Math.min(1, ratio));
    if (Math.abs(clamped - this.reloadRing.lastRatio) > 0.012) {
      this.reloadRing.fg.geometry.dispose();
      this.reloadRing.fg.geometry = new THREE.RingGeometry(
        2.68,
        2.9,
        36,
        1,
        Math.PI / 2,
        clamped * Math.PI * 2
      );
      this.reloadRing.lastRatio = clamped;
    }
    if (clamped >= 0.995) {
      this.reloadRing.fgMat.color.setHex(isSuperHE ? 0xff7b29 : 0xa9ec68);
      this.reloadRing.fgMat.opacity = 0.72;
    } else {
      this.reloadRing.fgMat.color.setHex(0xf5c249);
      this.reloadRing.fgMat.opacity = 0.85;
    }
  }

  applyBiomeLighting(biome) {
    this.scene.background = new THREE.Color(biome.skyFog);
    this.scene.fog = new THREE.FogExp2(biome.skyFog, biome.fogDensity);
    this.hemiLight.color.setHex(biome.hemiSky);
    this.hemiLight.groundColor.setHex(biome.hemiGround);
    this.hemiLight.intensity = biome.hemiIntensity;
    this.sunLight.color.setHex(biome.sunColor);
    this.sunLight.intensity = biome.sunIntensity;
    this.fillLight.color.setHex(biome.fillColor);
  }

  addShake(intensity, duration = 0.25) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  screenToGround(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const out = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, out)) {
      return out;
    }
    return null;
  }

  updateCamera(targetPos, aimDirX, aimDirZ, dt) {
    const desiredLookX = targetPos.x + aimDirX * 3.2;
    const desiredLookZ = targetPos.z + aimDirZ * 3.2;
    const smooth = 1 - Math.exp(-5.8 * dt);
    this.camLookPos.x += (desiredLookX - this.camLookPos.x) * smooth;
    this.camLookPos.z += (desiredLookZ - this.camLookPos.z) * smooth;

    let sx = 0;
    let sy = 0;
    let sz = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amp = this.shakeIntensity * (this.shakeTime / 0.28);
      sx = (Math.random() - 0.5) * 2 * amp;
      sy = (Math.random() - 0.5) * amp;
      sz = (Math.random() - 0.5) * 2 * amp;
      if (this.shakeTime <= 0) this.shakeIntensity = 0;
    }

    // Pull camera cleanly back ONLY on narrow portrait screens (aspect < 1.0) so mobile
    // players can see approaching flanks; desktop PC (aspect >= 1.0) stays 100% identical!
    const portraitZoom =
      this.camera.aspect < 1.0
        ? Math.min(1.52, 1.04 / Math.max(0.58, this.camera.aspect))
        : 1.0;

    this.camera.position.set(
      this.camLookPos.x + this.camOffset.x * portraitZoom + sx,
      this.camOffset.y * portraitZoom + sy,
      this.camLookPos.z + this.camOffset.z * portraitZoom + sz
    );
    this.camera.lookAt(this.camLookPos.x, 0.8, this.camLookPos.z);

    // Keep shadow frustum centered around the KV-2
    this.sunLight.position.set(
      this.camLookPos.x + 28,
      46,
      this.camLookPos.z + 22
    );
    this.sunLight.target.position.set(this.camLookPos.x, 0, this.camLookPos.z);
    this.sunLight.target.updateMatrixWorld();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}
