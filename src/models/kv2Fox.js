import * as THREE from 'three';
import { makeStyledMaterial } from '../engine/scene.js';

/**
 * Generates a soft fuzzy plush fur bump texture so the Bashful Fox looks touchably soft.
 */
function createPlushBumpTexture() {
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
  return tex;
}

/**
 * Single continuous 64x48 high-poly sculpted Jellycat Bashful Fox head mesh
 * with organic vertex colors (russet-orange coat blending smoothly into the
 * curved creamy-white fox cheek & lower-muzzle mask) and recessed eye dimples.
 */
function createSculptedBashfulHeadMesh(plushBump) {
  const geo = new THREE.SphereGeometry(0.36, 64, 48);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const orangeHex = 0xda6c2c;
  const creamHex = 0xfaf0dc;
  const cOrange = new THREE.Color(orangeHex);
  const cOrangeSoft = new THREE.Color(orangeHex).offsetHSL(0.01, -0.04, 0.04);
  const cCream = new THREE.Color(creamHex);
  const cMouth = new THREE.Color(0x523426);
  const tmp = new THREE.Color();

  const r0 = 0.36;
  const snoutLen = 0.22;
  const snoutWidth = 0.66;
  const snoutHeight = 0.56;
  const cheekFullness = 0.07;
  const foreheadTaper = 0.14;
  const cheekSweep = 0.17;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / r0;
    const uy = pos.getY(i) / r0;
    const uz = pos.getZ(i) / r0;

    let x = ux * r0;
    let y = uy * r0;
    let z = uz * r0;

    // Classic pear-shaped Bashful plush skull
    const crownNarrow = Math.max(0, uy) * foreheadTaper;
    const lowerPlump = Math.exp(-Math.pow((uy + 0.25) / 0.42, 2)) * cheekFullness;
    x *= 0.9 - crownNarrow + lowerPlump;
    y *= 0.96;
    z *= 0.98;

    // Smoothly extruded stubby tapered fox snout
    if (uz > 0.08) {
      const dy = (uy + 0.17) / snoutHeight;
      const dx = ux / snoutWidth;
      const radial2 = dx * dx + dy * dy;
      const muzzleMask =
        Math.exp(-radial2 * 1.45) * Math.pow(Math.max(0, (uz - 0.08) / 0.92), 1.15);

      z += muzzleMask * snoutLen;
      x *= 1 - muzzleMask * 0.28;
      y -= muzzleMask * 0.025;
    }

    // Soft recessed plush eye dimples
    for (const side of [-1, 1]) {
      const ex = ux - side * 0.42;
      const ey = uy - 0.16;
      const ez = uz - 0.86;
      const ed2 = ex * ex + ey * ey + ez * ez;
      z -= Math.exp(-ed2 * 22) * 0.028;
    }

    // Subtle plush seam softness under nose
    if (uz > 0.65 && uy < -0.18 && uy > -0.62) {
      z -= Math.exp(-Math.pow(ux / 0.1, 2)) * 0.012;
    }

    pos.setXYZ(i, x, y, z);

    // Organic curved creamy-white Jellycat fox cheek & lower-muzzle fur mask
    const cheekArc = -0.07 + cheekSweep * Math.exp(-Math.pow((Math.abs(ux) - 0.56) / 0.42, 2));
    const bridgeDip = -0.16 * Math.exp(-Math.pow(ux / 0.34, 2)) * Math.max(0, uz);
    const furBorderY = cheekArc + bridgeDip;

    const forwardFactor = Math.max(0, Math.min(1, (uz + 0.32) / 0.72));
    const rawT = (furBorderY - uy) / 0.15;
    const creamBlend = Math.max(0, Math.min(1, rawT)) * forwardFactor;
    const smoothCream = creamBlend * creamBlend * (3 - 2 * creamBlend);

    const crownWarmth = Math.max(0, uy) * 0.5;
    tmp.copy(cOrange).lerp(cOrangeSoft, crownWarmth);
    tmp.lerp(cCream, smoothCream);

    // Sweet subtle stitched smile curve tucked under the snout
    if (uz > 0.72 && Math.abs(ux) < 0.24) {
      const smileY = -0.35 + Math.pow(ux * 1.4, 2) * 0.18;
      const distSmile = Math.abs(uy - smileY);
      if (distSmile < 0.022) {
        tmp.lerp(cMouth, (1 - distSmile / 0.022) * 0.55);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.01,
    bumpMap: plushBump,
    bumpScale: 0.008,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Sculpted rounded-triangle matte-black plush nose capping the fox snout cleanly.
 */
function createPlushBlackNose(plushBump, size = 0.068) {
  const geo = new THREE.SphereGeometry(size, 32, 24);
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

  const mat = new THREE.MeshStandardMaterial({
    color: 0x100f10,
    roughness: 0.58,
    metalness: 0.05,
    bumpMap: plushBump,
    bumpScale: 0.004,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * High-poly sculpted plush rounded-triangle Jellycat Fox ear with velvety cream inner hollow.
 */
function createPlushFoxEar(plushBump, height = 0.44, width = 0.19) {
  const geo = new THREE.SphereGeometry(1, 32, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cOrange = new THREE.Color(0xda6c2c);
  const cCream = new THREE.Color(0xfaf0dc);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const t = (uy + 1) * 0.5;
    const taper = Math.pow(1 - t * 0.82, 0.78);
    const x = ux * width * taper;
    const y = t * height;
    let z = uz * 0.075 * (1 - t * 0.45);

    if (uz > 0) {
      z -= Math.exp(-Math.pow(ux / 0.55, 2)) * Math.sin(t * Math.PI) * 0.032;
    }
    z -= Math.pow(t, 2) * 0.035;

    pos.setXYZ(i, x, y, z);

    tmp.copy(cOrange);
    if (uz > 0.15 && t > 0.1 && t < 0.82) {
      const innerMask = Math.max(0, 1 - Math.pow(ux / 0.68, 2)) * Math.min(1, (uz - 0.15) * 3.0);
      const vMask = Math.sin(((t - 0.1) / 0.72) * Math.PI);
      tmp.lerp(cCream, Math.max(0, Math.min(1, innerMask * vMask * 1.45)));
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.01,
    bumpMap: plushBump,
    bumpScale: 0.008,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Detailed WWII Soviet KV-2 heavy tank commanded by an expressive
 * Jellycat Bashful Fox peeking out of the open cupola hatch.
 *
 * Coordinate convention: Forward is +Z (local), turret rotates around Y.
 */
export class KV2FoxTank {
  constructor() {
    this.root = new THREE.Group();
    this.hullTilt = new THREE.Group(); // Rocks on acceleration, braking & 152mm blasts
    this.root.add(this.hullTilt);

    this.turretYaw = 0; // Local yaw relative to hull
    this.barrelRecoil = 0;
    this.pitchVel = 0;
    this.pitchAngle = 0;
    this.rollVel = 0;
    this.rollAngle = 0;
    this.wheelSpin = 0;

    // Fox animation state
    this.foxMood = 'idle'; // 'idle' | 'fire' | 'happy' | 'duck'
    this.foxMoodTimer = 0;
    this.animClock = 0;
    this.damageFlash = 0;
    this.ricochetFlash = 0;

    this.wheels = [];
    this.flashMaterials = [];

    this._buildHull();
    this._buildTurret();
    this._buildBashfulFox();
    this._buildShieldBubble();
  }

  _trackFlash(mat) {
    this.flashMaterials.push({ mat, origEmissive: mat.emissive.clone() });
    return mat;
  }

  _buildHull() {
    const oliveDark = this._trackFlash(makeStyledMaterial(0x414f32, { roughness: 0.78, metalness: 0.18 }));
    const oliveMain = this._trackFlash(makeStyledMaterial(0x54663f, { roughness: 0.72, metalness: 0.16 }));
    const oliveTrim = this._trackFlash(makeStyledMaterial(0x667b4d, { roughness: 0.68, metalness: 0.15 }));
    const trackMat = makeStyledMaterial(0x252422, { roughness: 0.92, metalness: 0.28 });
    const trackPadMat = makeStyledMaterial(0x363430, { roughness: 0.88, metalness: 0.35 });
    const steelMat = makeStyledMaterial(0x3a3f38, { roughness: 0.58, metalness: 0.48 });
    const rustMat = makeStyledMaterial(0x7c4b2b, { roughness: 0.82, metalness: 0.28 });
    const tarpMat = makeStyledMaterial(0x7d7052, { roughness: 0.92, metalness: 0.02 });
    const grilleDark = makeStyledMaterial(0x232820, { roughness: 0.9, metalness: 0.25 });

    // Lower armored KV hull tub (vertical sides, flat bottom)
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.72, 4.32), oliveDark);
    lowerHull.position.set(0, 0.68, -0.02);
    lowerHull.castShadow = true;
    lowerHull.receiveShadow = true;
    this.hullTilt.add(lowerHull);

    // =========================================================================
    // 1. AUTHENTIC KV "STEP" FRONTAL ARMOR (NO continuous T-34/IS slope!)
    //    Lower nose -> gently sloped upper front shelf -> sharp vertical driver plate
    // =========================================================================
    // Lower front glacis plate (slopes downward-inward under the nose)
    const lowerNose = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.46, 0.58), oliveDark);
    lowerNose.position.set(0, 0.58, 2.24);
    lowerNose.rotation.x = -0.48;
    lowerNose.castShadow = true;
    this.hullTilt.add(lowerNose);

    // Front horizontal-ish "step" glacis shelf (gently angled ~14 deg forward of driver wall)
    const frontStepShelf = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.24, 1.06), oliveTrim);
    frontStepShelf.position.set(0, 0.96, 1.88);
    frontStepShelf.rotation.x = 0.22;
    frontStepShelf.castShadow = true;
    frontStepShelf.receiveShadow = true;
    this.hullTilt.add(frontStepShelf);

    // Sharp vertical (near-90°) driver's armor wall stepping UP from the shelf!
    const driverStepWall = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.54, 0.22), oliveMain);
    driverStepWall.position.set(0, 1.24, 1.38);
    driverStepWall.rotation.x = 0.08; // Nearly vertical classic KV step!
    driverStepWall.castShadow = true;
    driverStepWall.receiveShadow = true;
    this.hullTilt.add(driverStepWall);

    // Main flat horizontal upper fighting-compartment hull deck behind the vertical step
    const upperHullDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 2.55), oliveMain);
    upperHullDeck.position.set(0, 1.24, 0.14);
    upperHullDeck.castShadow = true;
    upperHullDeck.receiveShadow = true;
    this.hullTilt.add(upperHullDeck);

    // Circular driver's roof hatch on the upper-left deck just behind the step
    const driverHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.08, 14), oliveDark);
    driverHatch.position.set(-0.62, 1.5, 1.08);
    this.hullTilt.add(driverHatch);

    // Driver armored visor slit & bow DT machine gun ball mount RIGHT ON the vertical step plate
    const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.18), oliveDark);
    visorFrame.position.set(-0.18, 1.28, 1.48);
    this.hullTilt.add(visorFrame);

    const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.22), steelMat);
    visorSlit.position.set(-0.18, 1.28, 1.5);
    this.hullTilt.add(visorSlit);

    const mgBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), steelMat);
    mgBall.position.set(0.68, 1.24, 1.5);
    this.hullTilt.add(mgBall);

    const bowMg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.46, 8), steelMat);
    bowMg.rotation.x = Math.PI / 2;
    bowMg.position.set(0.68, 1.24, 1.72);
    this.hullTilt.add(bowMg);

    // Bolted spare track links lying flat across the front step shelf
    for (let i = -2; i <= 2; i++) {
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.28), trackPadMat);
      link.position.set(i * 0.36, 1.07, 2.02);
      link.rotation.x = 0.22;
      this.hullTilt.add(link);
    }

    // Heavy front cast tow hooks & clevises on the nose step edge
    for (const side of [-0.95, 0.95]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), steelMat);
      hook.position.set(side, 0.86, 2.46);
      this.hullTilt.add(hook);

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.24), oliveDark);
      bracket.position.set(side, 0.88, 2.34);
      this.hullTilt.add(bracket);
    }

    // Front headlamp mounted on the left front shelf (authentic KV position)
    const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.26, 12), oliveDark);
    lampBody.rotation.x = Math.PI / 2;
    lampBody.position.set(-0.88, 1.24, 1.66);
    this.hullTilt.add(lampBody);

    const lampHood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.15, 12, 1, true, -Math.PI * 0.5, Math.PI),
      oliveDark
    );
    lampHood.rotation.x = Math.PI / 2;
    lampHood.position.set(-0.88, 1.25, 1.78);
    this.hullTilt.add(lampHood);

    const lampLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff5c0 })
    );
    lampLens.position.set(-0.88, 1.24, 1.8);
    this.hullTilt.add(lampLens);

    this.headlight = new THREE.SpotLight(0xfff0b8, 0, 28, Math.PI / 4.2, 0.65, 1.2);
    this.headlight.position.set(-0.88, 1.28, 1.85);
    this.headlight.target.position.set(-0.88, 0, 14);
    this.hullTilt.add(this.headlight);
    this.hullTilt.add(this.headlight.target);

    // =========================================================================
    // 3. AUTHENTIC KV-2 REAR ENGINE DECK (Two rounded housings + curved rear tail,
    //    NOT an IS-2 giant rectangular grate!)
    // =========================================================================
    // Rear engine bay lower deck base
    const rearEngineBase = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.42, 1.22), oliveDark);
    rearEngineBase.position.set(0, 1.18, -1.62);
    rearEngineBase.castShadow = true;
    rearEngineBase.receiveShadow = true;
    this.hullTilt.add(rearEngineBase);

    // Iconic curved/rounded KV upper rear transom plate wrapping smoothly down the tail
    const roundedTail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 2.54, 18),
      oliveMain
    );
    roundedTail.rotation.z = Math.PI / 2;
    roundedTail.position.set(0, 1.0, -2.12);
    roundedTail.castShadow = true;
    roundedTail.receiveShadow = true;
    this.hullTilt.add(roundedTail);

    // TWO DISTINCT ROUNDED ENGINE DECK HOUSINGS (twin rounded radiator/transmission domes)
    for (const side of [-0.64, 0.64]) {
      // Rounded oval/pill armored cover
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.16, 18), oliveMain);
      pod.scale.set(1.0, 1.0, 1.24);
      pod.position.set(side, 1.44, -1.66);
      pod.castShadow = true;
      pod.receiveShadow = true;
      this.hullTilt.add(pod);

      // Gentle rounded top dome cap
      const domeCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
        oliveTrim
      );
      domeCap.scale.set(1.0, 0.18, 1.22);
      domeCap.position.set(side, 1.5, -1.66);
      this.hullTilt.add(domeCap);

      // Dark circular ventilation ring sitting cleanly on top of each rounded housing
      const ventRing = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 18), grilleDark);
      ventRing.rotation.x = -Math.PI / 2;
      ventRing.scale.set(1.0, 1.2, 1.0);
      ventRing.position.set(side, 1.585, -1.66);
      this.hullTilt.add(ventRing);

      // Rear armored fish-tail exhaust pipe tucked beside each rounded deck cover
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.52, 10), rustMat);
      exhaust.rotation.x = Math.PI / 2 + 0.18;
      exhaust.position.set(side * 1.42, 1.42, -1.86);
      this.hullTilt.add(exhaust);

      // Rear tow clevis eyes
      const rearHook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.032, 6, 12), steelMat);
      rearHook.position.set(side * 1.38, 0.84, -2.42);
      this.hullTilt.add(rearHook);
    }

    // Center spine rib between the two rounded engine deck covers
    const centerSpine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.96), oliveDark);
    centerSpine.position.set(0, 1.43, -1.66);
    this.hullTilt.add(centerSpine);

    // Heavy armored fenders, toolboxes, KV suspension, 6 road wheels, 3 return rollers & tracks
    for (const side of [-1, 1]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 4.78), oliveTrim);
      fender.position.set(side * 1.49, 1.18, 0);
      fender.castShadow = true;
      fender.receiveShadow = true;
      this.hullTilt.add(fender);

      // Fender support brackets
      for (const bz of [-1.8, -0.6, 0.6, 1.8]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.1), oliveDark);
        strut.position.set(side * 1.46, 1.08, bz);
        this.hullTilt.add(strut);
      }

      // Sloped front & rear mudguards
      const frontMud = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.52), oliveDark);
      frontMud.position.set(side * 1.49, 1.05, 2.48);
      frontMud.rotation.x = 0.55;
      this.hullTilt.add(frontMud);

      const rearMud = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.45), oliveDark);
      rearMud.position.set(side * 1.49, 1.06, -2.44);
      rearMud.rotation.x = -0.45;
      this.hullTilt.add(rearMud);

      // Track belt & ribbed tread cleats
      const trackBelt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 4.62), trackMat);
      trackBelt.position.set(side * 1.47, 0.54, 0);
      trackBelt.castShadow = true;
      trackBelt.receiveShadow = true;
      this.hullTilt.add(trackBelt);

      for (let g = -2.1; g <= 2.1; g += 0.42) {
        const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.14), trackPadMat);
        cleat.position.set(side * 1.47, 1.01, g);
        this.hullTilt.add(cleat);
      }

      // 6 detailed KV cast road wheels with raised outer rim & hub bar
      for (let w = 0; w < 6; w++) {
        const wheelGroup = new THREE.Group();
        const wz = -1.65 + w * 0.66;
        wheelGroup.position.set(side * 1.47, 0.36, wz);

        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.62, 14), steelMat);
        tire.rotation.z = Math.PI / 2;
        wheelGroup.add(tire);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.66, 12), oliveDark);
        rim.rotation.z = Math.PI / 2;
        wheelGroup.add(rim);

        const hubBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.38), steelMat);
        wheelGroup.add(hubBar);

        this.hullTilt.add(wheelGroup);
        this.wheels.push(wheelGroup);
      }

      // 3 KV upper return rollers
      for (const rz of [-1.2, 0, 1.2]) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.64, 10), steelMat);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(side * 1.47, 0.88, rz);
        this.hullTilt.add(roller);
      }

      // Front idler & rear toothed drive sprocket
      for (const [ez, r] of [[2.15, 0.34], [-2.15, 0.36]]) {
        const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.64, 10), steelMat);
        sprocket.rotation.z = Math.PI / 2;
        sprocket.position.set(side * 1.47, 0.56, ez);
        this.hullTilt.add(sprocket);
        this.wheels.push(sprocket);
      }
    }

    // Authentic KV fender stowage boxes (right & rear-left fenders) + rolled canvas tarp
    const toolboxFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 1.05), oliveDark);
    toolboxFront.position.set(1.48, 1.4, 0.55);
    toolboxFront.castShadow = true;
    this.hullTilt.add(toolboxFront);

    const toolboxRear = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.92), oliveDark);
    toolboxRear.position.set(1.48, 1.39, -0.82);
    toolboxRear.castShadow = true;
    this.hullTilt.add(toolboxRear);

    const tarp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.05, 10), tarpMat);
    tarp.rotation.x = Math.PI / 2;
    tarp.position.set(-1.48, 1.38, 0.35);
    tarp.castShadow = true;
    this.hullTilt.add(tarp);
  }

  _buildTurret() {
    this.turretGroup = new THREE.Group();
    this.turretGroup.position.set(0, 1.44, 0.12);
    this.hullTilt.add(this.turretGroup);

    const turretMain = this._trackFlash(makeStyledMaterial(0x5b6e44, { roughness: 0.7, metalness: 0.17 }));
    const turretDark = this._trackFlash(makeStyledMaterial(0x455433, { roughness: 0.76, metalness: 0.2 }));
    const gunSteel = this._trackFlash(makeStyledMaterial(0x3e4639, { roughness: 0.56, metalness: 0.38 }));
    const boreMat = makeStyledMaterial(0x141414, { roughness: 0.95 });
    const starMat = makeStyledMaterial(0xc83e2b, { roughness: 0.55 });
    const rivetMat = makeStyledMaterial(0x37422a, { roughness: 0.65, metalness: 0.3 });

    // Armored turret ring collar
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.16, 0.24, 20), turretDark);
    ring.position.y = 0.1;
    this.turretGroup.add(ring);

    // ICONIC KV-2 TALL BOXY TURRET
    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.5, 2.58), turretMain);
    boxBody.position.set(0, 0.94, -0.14);
    boxBody.castShadow = true;
    boxBody.receiveShadow = true;
    this.turretGroup.add(boxBody);

    // Beveled roof plate + rain guard strips
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.13, 2.44), turretDark);
    roofPlate.position.set(0, 1.72, -0.14);
    roofPlate.castShadow = true;
    this.turretGroup.add(roofPlate);

    // Vertical armor plate rivets & side vision ports + lifting hooks
    for (const side of [-1, 1]) {
      const sidePlate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.85), turretDark);
      sidePlate.position.set(side * 1.04, 0.92, -0.45);
      this.turretGroup.add(sidePlate);

      // Pistol/vision port boss
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 10), gunSteel);
      port.rotation.z = Math.PI / 2;
      port.position.set(side * 1.06, 1.0, -0.45);
      this.turretGroup.add(port);

      // Corner rivets along turret sides
      for (const rz of [-1.25, -0.65, 0.05, 0.65, 1.0]) {
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), rivetMat);
        rivet.position.set(side * 1.04, 1.54, rz);
        this.turretGroup.add(rivet);
      }

      // Turret lifting hook + red Soviet star emblem
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 6, 10), gunSteel);
      hook.rotation.y = Math.PI / 2;
      hook.position.set(side * 1.04, 1.48, 0.38);
      this.turretGroup.add(hook);

      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 5), starMat);
      badge.rotation.z = Math.PI / 2;
      badge.position.set(side * 1.045, 1.0, 0.45);
      this.turretGroup.add(badge);
    }

    // Authentic KV-2 rear turret hatch & rear ball-mounted machine gun!
    const rearHatch = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.96, 0.09), turretDark);
    rearHatch.position.set(0.32, 0.92, -1.44);
    this.turretGroup.add(rearHatch);

    const rearMgBall = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), gunSteel);
    rearMgBall.position.set(-0.48, 0.98, -1.44);
    this.turretGroup.add(rearMgBall);

    const rearMg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 8), gunSteel);
    rearMg.rotation.x = Math.PI / 2;
    rearMg.position.set(-0.48, 0.98, -1.68);
    this.turretGroup.add(rearMg);

    // Gunner periscope hood & flexible radio whip antenna on turret roof
    const periscope = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.28), turretDark);
    periscope.position.set(-0.62, 1.88, 0.56);
    this.turretGroup.add(periscope);

    this.antennaPivot = new THREE.Group();
    this.antennaPivot.position.set(0.76, 1.78, -1.12);
    this.turretGroup.add(this.antennaPivot);

    const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 8), gunSteel);
    this.antennaPivot.add(antBase);

    const antWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 1.85, 6), gunSteel);
    antWhip.position.y = 0.98;
    this.antennaPivot.add(antWhip);

    // =========================================================================
    // 2. AUTHENTIC KV-2 152mm M-10T HOWITZER & BLOCKY ARMORED MANTLET
    //    Single thick uniform-diameter monoblock barrel (NO two-section Tiger step!)
    // =========================================================================
    // Massive boxy KV-2 Model 1940 armored gun mantlet / recoil housing
    const mantletBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.96, 0.52), turretDark);
    mantletBase.position.set(0, 0.96, 1.28);
    mantletBase.castShadow = true;
    this.turretGroup.add(mantletBase);

    // Protruding heavy armored recuperator shield box (iconic KV-2 nose block)
    const mantletBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.76, 0.72), turretMain);
    mantletBox.position.set(0, 0.94, 1.54);
    mantletBox.castShadow = true;
    this.turretGroup.add(mantletBox);

    // Corner bolt studs on the blocky KV-2 mantlet front face
    for (const bx of [-0.32, 0.32]) {
      for (const by of [0.64, 1.24]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 6), rivetMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 1.91);
        this.turretGroup.add(bolt);
      }
    }

    // Flush coaxial DT MG port on the right front turret cheek
    const coaxMg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.36, 8), gunSteel);
    coaxMg.rotation.x = Math.PI / 2;
    coaxMg.position.set(0.76, 0.98, 1.32);
    this.turretGroup.add(coaxMg);

    // Recoiling 152mm M-10T monoblock howitzer tube (single clean uniform diameter!)
    this.barrelGroup = new THREE.Group();
    this.barrelGroup.position.set(0, 0.98, 1.88);
    this.turretGroup.add(this.barrelGroup);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 1.62, 18), gunSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.78;
    barrel.castShadow = true;
    this.barrelGroup.add(barrel);

    // Dark recessed 152mm muzzle bore right at the flat monoblock tip
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.165, 16), boreMat);
    bore.position.z = 1.595;
    this.barrelGroup.add(bore);

    this.muzzleAnchor = new THREE.Object3D();
    this.muzzleAnchor.position.set(0, 0, 1.72);
    this.barrelGroup.add(this.muzzleAnchor);

    // Open commander's cupola hatch ring & flipped-back lid
    const cupolaRim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.22, 18), turretDark);
    cupolaRim.position.set(0, 1.82, -0.22);
    cupolaRim.castShadow = true;
    this.turretGroup.add(cupolaRim);

    const cupolaHole = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.24, 18), boreMat);
    cupolaHole.position.set(0, 1.82, -0.22);
    this.turretGroup.add(cupolaHole);

    const hatchLid = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.08, 18), turretMain);
    hatchLid.position.set(0, 2.22, -0.84);
    hatchLid.rotation.x = -1.25;
    hatchLid.castShadow = true;
    this.turretGroup.add(hatchLid);
  }

  /**
   * High-Poly Sculpted Jellycat Bashful Fox Tank Commander (Variant 2):
   * single continuous 64x48 plush head mesh with seamless russet-to-cream cheek
   * fur markings, soft stubby tapered snout, matte-black rounded-triangle plush
   * nose, recessed glossy safety eyes, slim brass WWII tanker goggles, plush
   * rounded-triangle cream-lined ears, and a wagging white-tipped fox tail.
   */
  _buildBashfulFox() {
    this.foxGroup = new THREE.Group();
    this.foxGroup.position.set(0, 1.88, -0.2);
    this.turretGroup.add(this.foxGroup);

    const plushBump = createPlushBumpTexture();
    const orangePlush = new THREE.MeshStandardMaterial({
      color: 0xda6c2c,
      roughness: 0.94,
      metalness: 0.01,
      bumpMap: plushBump,
      bumpScale: 0.008,
    });
    const creamPlush = new THREE.MeshStandardMaterial({
      color: 0xfaf0dc,
      roughness: 0.95,
      metalness: 0.01,
      bumpMap: plushBump,
      bumpScale: 0.008,
    });
    const eyeBlack = new THREE.MeshStandardMaterial({ color: 0x090808, roughness: 0.08, metalness: 0.25 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const leatherMat = makeStyledMaterial(0x5c341b, { roughness: 0.72, metalness: 0.1 });
    const brassMat = makeStyledMaterial(0xd4a442, { roughness: 0.32, metalness: 0.62 });
    const goggleGlass = makeStyledMaterial(0x9ee2f5, { roughness: 0.12, metalness: 0.2 });

    // Soft sitting Bashful plush torso
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), orangePlush);
    torso.scale.set(0.92, 0.96, 0.92);
    torso.position.set(0, 0.14, 0);
    torso.castShadow = true;
    this.foxGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), creamPlush);
    belly.scale.set(0.88, 0.92, 0.62);
    belly.position.set(0, 0.12, 0.2);
    this.foxGroup.add(belly);

    // Cozy crimson scarf + fluttering tail
    const scarfMat = makeStyledMaterial(0xc84332, { roughness: 0.88 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.064, 12, 24), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.42, 0.02);
    this.foxGroup.add(scarf);

    this.scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.4), scarfMat);
    this.scarfTail.position.set(0.2, 0.42, -0.25);
    this.scarfTail.rotation.y = 0.28;
    this.foxGroup.add(this.scarfTail);

    // Signature bushy white-tipped Bashful Fox tail curving behind cupola
    this.foxTailPivot = new THREE.Group();
    this.foxTailPivot.position.set(0, 0.12, -0.34);
    this.foxGroup.add(this.foxTailPivot);

    const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.36, 10, 16), orangePlush);
    tailBase.rotation.x = -0.88;
    tailBase.rotation.z = 0.28;
    tailBase.position.set(-0.08, 0.14, -0.24);
    tailBase.castShadow = true;
    this.foxTailPivot.add(tailBase);

    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 16), creamPlush);
    tailTip.rotation.x = -0.88;
    tailTip.rotation.z = 0.28;
    tailTip.position.set(-0.18, 0.36, -0.49);
    tailTip.castShadow = true;
    this.foxTailPivot.add(tailTip);

    // Floppy Bashful paws with creamy-white tips resting on the hatch rim
    this.leftPaw = new THREE.Group();
    this.rightPaw = new THREE.Group();
    for (const [side, pawGroup] of [[-1, this.leftPaw], [1, this.rightPaw]]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.21, 8, 14), orangePlush);
      arm.rotation.x = Math.PI / 2.55;
      arm.rotation.z = side * 0.25;
      arm.castShadow = true;
      pawGroup.add(arm);

      const pawTip = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), creamPlush);
      pawTip.position.set(0, -0.04, 0.14);
      pawGroup.add(pawTip);

      pawGroup.position.set(side * 0.29, 0.12, 0.34);
      this.foxGroup.add(pawGroup);
    }

    // High-Poly Sculpted Bashful Fox Head (Variant 2!)
    this.foxHead = new THREE.Group();
    this.foxHead.position.set(0, 0.72, 0.04);
    this.foxHead.rotation.x = 0.06;
    this.foxGroup.add(this.foxHead);

    this.foxHead.add(createSculptedBashfulHeadMesh(plushBump));

    // Properly proportioned sculpted matte-black plush nose capping the snout cleanly
    const nose = createPlushBlackNose(plushBump, 0.068);
    nose.position.set(0, -0.065, 0.545);
    this.foxHead.add(nose);

    // Recessed glossy dark safety eyes with crisp catchlights
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 14), eyeBlack);
      eye.position.set(side * 0.142, 0.055, 0.305);
      this.foxHead.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), glintMat);
      glint.position.set(side * 0.152, 0.07, 0.344);
      this.foxHead.add(glint);
    }

    // Slim pushed-up brass WWII tanker goggles on forehead
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.02, 10, 28), leatherMat);
    strap.rotation.x = Math.PI / 2 - 0.4;
    strap.scale.set(0.95, 1.04, 1.0);
    strap.position.set(0, 0.16, 0.0);
    this.foxHead.add(strap);

    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.048, 18), brassMat);
      frame.rotation.x = Math.PI / 2 - 0.54;
      frame.rotation.z = side * -0.15;
      frame.position.set(side * 0.1, 0.245, 0.22);
      this.foxHead.add(frame);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.062, 16), goggleGlass);
      lens.rotation.x = -0.54;
      lens.position.set(side * 0.1, 0.256, 0.244);
      this.foxHead.add(lens);
    }

    // High-poly plush rounded-triangle Jellycat Fox ears with velvety cream inner hollow
    this.leftEarPivot = new THREE.Group();
    this.rightEarPivot = new THREE.Group();
    for (const [side, pivot] of [[-1, this.leftEarPivot], [1, this.rightEarPivot]]) {
      pivot.position.set(side * 0.175, 0.24, -0.04);
      pivot.rotation.z = -side * 0.26;
      pivot.rotation.x = 0.08;
      pivot.rotation.y = side * 0.12;
      pivot.add(createPlushFoxEar(plushBump, 0.44, 0.19));
      this.foxHead.add(pivot);
    }
  }

  _buildShieldBubble() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(3.05, 24, 16), mat);
    this.shieldMesh.position.set(0, 1.7, 0);
    this.shieldMesh.visible = false;
    this.root.add(this.shieldMesh);
  }

  setNightMode(isTwilight) {
    this.headlight.intensity = isTwilight ? 6.5 : 0;
  }

  setShieldVisible(visible) {
    this.shieldMesh.visible = visible;
  }

  triggerFireRecoil() {
    this.barrelRecoil = 0.65;
    const recoilPitch = -0.18 * Math.cos(this.turretYaw);
    const recoilRoll = 0.15 * Math.sin(this.turretYaw);
    this.pitchVel += recoilPitch * 9.5;
    this.rollVel += recoilRoll * 9.5;
    this.setFoxMood('fire', 0.65);
  }

  triggerDamageReaction() {
    this.damageFlash = 0.28;
    this.pitchVel += (Math.random() - 0.5) * 1.5;
    this.rollVel += (Math.random() - 0.5) * 1.9;
    this.setFoxMood('duck', 0.8);
  }

  triggerRicochetReaction() {
    this.ricochetFlash = 0.2;
    this.pitchVel += (Math.random() - 0.5) * 0.4;
  }

  triggerHappyReaction() {
    if (this.foxMood !== 'duck') {
      this.setFoxMood('happy', 0.9);
    }
  }

  setFoxMood(mood, duration) {
    this.foxMood = mood;
    this.foxMoodTimer = duration;
  }

  getMuzzleWorldPosition(out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    return this.muzzleAnchor.getWorldPosition(out);
  }

  getTurretWorldDirection(out = new THREE.Vector3()) {
    const worldYaw = this.root.rotation.y + this.turretYaw;
    return out.set(Math.sin(worldYaw), 0, Math.cos(worldYaw)).normalize();
  }

  update(dt, speed, throttleInput, steerInput) {
    this.animClock += dt;

    // Spin road wheels & drive sprockets
    this.wheelSpin += speed * dt * 1.65;
    for (const w of this.wheels) {
      w.rotation.x = this.wheelSpin;
    }

    // Weighty 52-ton KV-2 suspension spring-damper
    const targetPitch = -throttleInput * 0.055;
    const targetRoll = steerInput * 0.035 * Math.min(1, Math.abs(speed) / 5 + 0.25);
    const k = 32;
    const damping = 6.2;

    this.pitchVel += ((targetPitch - this.pitchAngle) * k - this.pitchVel * damping) * dt;
    this.pitchAngle += this.pitchVel * dt;
    this.rollVel += ((targetRoll - this.rollAngle) * k - this.rollVel * damping) * dt;
    this.rollAngle += this.rollVel * dt;

    const idleVib = Math.sin(this.animClock * 24) * 0.0055;
    this.hullTilt.rotation.x = this.pitchAngle + idleVib;
    this.hullTilt.rotation.z = this.rollAngle;

    // Turret yaw, barrel recoil & swaying radio whip antenna
    this.turretGroup.rotation.y = this.turretYaw;
    this.barrelRecoil = Math.max(0, this.barrelRecoil - dt * 1.4);
    this.barrelGroup.position.z = 1.88 - this.barrelRecoil;

    if (this.antennaPivot) {
      this.antennaPivot.rotation.x = -speed * 0.04 + Math.sin(this.animClock * 5.2) * 0.06 - this.barrelRecoil * 0.5;
      this.antennaPivot.rotation.z = steerInput * 0.14 + Math.cos(this.animClock * 4.3) * 0.04;
    }

    if (this.scarfTail) {
      this.scarfTail.rotation.y = 0.28 + Math.sin(this.animClock * (5 + Math.abs(speed))) * 0.22;
    }

    // Damage / Ricochet metallic glint flash
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt);
      const intensity = this.damageFlash / 0.28;
      for (const entry of this.flashMaterials) {
        entry.mat.emissive.setRGB(0.85 * intensity, 0.2 * intensity, 0.1 * intensity);
      }
    } else if (this.ricochetFlash > 0) {
      this.ricochetFlash = Math.max(0, this.ricochetFlash - dt);
      const intensity = this.ricochetFlash / 0.2;
      for (const entry of this.flashMaterials) {
        entry.mat.emissive.setRGB(0.35 * intensity, 0.55 * intensity, 0.65 * intensity);
      }
    } else if (this.flashMaterials[0].mat.emissive.r > 0.001 || this.flashMaterials[0].mat.emissive.b > 0.001) {
      for (const entry of this.flashMaterials) {
        entry.mat.emissive.copy(entry.origEmissive);
      }
    }

    if (this.shieldMesh.visible) {
      this.shieldMesh.rotation.y += dt * 0.9;
      this.shieldMesh.material.opacity = 0.16 + Math.sin(this.animClock * 5) * 0.06;
    }

    // Expressive Bashful Fox animations
    if (this.foxMoodTimer > 0) {
      this.foxMoodTimer -= dt;
      if (this.foxMoodTimer <= 0) {
        this.foxMood = 'idle';
      }
    }

    const driveBounce = Math.abs(speed) * 0.013 * Math.sin(this.animClock * 12);
    let targetFoxY = 1.88 + driveBounce;
    let earFlopX = 0.06 - Math.min(0.28, Math.abs(speed) * 0.022);
    let earOutZ = 0.24 + Math.sin(this.animClock * 3.4) * 0.04;
    let headPitch = 0.05; // Gentle bashful forward head tilt
    let headYaw = Math.sin(this.animClock * 1.6) * 0.14;

    if (this.foxMood === 'fire') {
      // Pointed ears flatten back on 152mm cannon blast!
      earFlopX = -0.82;
      earOutZ = 0.58;
      headPitch = -0.18;
      targetFoxY = 1.82;
    } else if (this.foxMood === 'happy') {
      const hop = Math.abs(Math.sin(this.animClock * 14)) * 0.24;
      targetFoxY = 1.9 + hop;
      earFlopX = 0.18;
      earOutZ = 0.16;
      headYaw = Math.sin(this.animClock * 14) * 0.24;
    } else if (this.foxMood === 'duck') {
      targetFoxY = 1.26;
      earFlopX = -0.68;
      earOutZ = 0.72;
      headPitch = 0.28;
    }

    const fLerp = 1 - Math.exp(-14 * dt);
    this.foxGroup.position.y += (targetFoxY - this.foxGroup.position.y) * fLerp;
    this.foxHead.rotation.x += (headPitch - this.foxHead.rotation.x) * fLerp;
    this.foxHead.rotation.y += (headYaw - this.foxHead.rotation.y) * fLerp;

    this.leftEarPivot.rotation.x += (earFlopX - this.leftEarPivot.rotation.x) * fLerp;
    this.rightEarPivot.rotation.x += (earFlopX - this.rightEarPivot.rotation.x) * fLerp;
    this.leftEarPivot.rotation.z += (earOutZ - this.leftEarPivot.rotation.z) * fLerp;
    this.rightEarPivot.rotation.z += (-earOutZ - this.rightEarPivot.rotation.z) * fLerp;

    // Fluffy fox tail gently wags (faster when happy!)
    if (this.foxTailPivot) {
      const wagSpd = this.foxMood === 'happy' ? 14 : 3.2;
      const wagAmp = this.foxMood === 'happy' ? 0.35 : 0.12;
      this.foxTailPivot.rotation.y = Math.sin(this.animClock * wagSpd) * wagAmp;
    }
  }
}
