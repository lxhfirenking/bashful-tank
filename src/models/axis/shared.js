import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';

const CAMO_TEX_CACHE = new Map();

/**
 * Generates a subtle cartoon-realistic WWII German painted camo CanvasTexture
 * (e.g. Dunkelgelb base with soft olive-green & red-brown patches) or weathered steel.
 */
export function createAxisPaintMaterial(
  baseHex,
  { camo = 'none', roughness = 0.7, metalness = 0.22 } = {}
) {
  if (camo === 'none') {
    return makeStyledMaterial(baseHex, { roughness, metalness });
  }

  const key = `${baseHex}_${camo}`;
  let tex = CAMO_TEX_CACHE.get(key);
  if (!tex) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const baseCol = new THREE.Color(baseHex);
    ctx.fillStyle = `#${baseCol.getHexString()}`;
    ctx.fillRect(0, 0, size, size);

    // Deterministic seeded PRNG for consistent camo patches
    let seed = (baseHex ^ (camo.length * 7919)) >>> 0;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const palettes = {
      late_tri: ['#586b41', '#7d4b31'], // Classic late-war Olivgrün + Rotbraun over Dunkelgelb
      autumn_ambush: ['#5d6a3c', '#7a4429', '#a69467'],
      winter_wash: ['#cfdbe3', '#b6c6d1'],
      grey_weathered: ['#454c54', '#636c75'],
    };
    const patches = palettes[camo] || palettes.late_tri;

    // Soft organic WWII spray-painted camo bands
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = patches[i % patches.length];
      ctx.globalAlpha = camo === 'winter_wash' ? 0.34 : 0.42;
      ctx.beginPath();
      const cx = rand() * size;
      const cy = rand() * size;
      const rx = 26 + rand() * 52;
      const ry = 18 + rand() * 34;
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle painted steel panel grain
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#ffffff' : '#000000';
      ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 6, 2);
    }
    ctx.globalAlpha = 1;

    tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.2, 1.2);
    tex.colorSpace = THREE.SRGBColorSpace;
    CAMO_TEX_CACHE.set(key, tex);
  }

  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness,
    metalness,
  });
}

let BALKENKREUZ_TEX = null;
function getBalkenkreuzTexture() {
  if (BALKENKREUZ_TEX) return BALKENKREUZ_TEX;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Classic crisp stylized WWII Balkenkreuz (white L-brackets framing dark cross core)
  ctx.fillStyle = '#f2ede0';
  ctx.fillRect(36, 12, 56, 104);
  ctx.fillRect(12, 36, 104, 56);

  ctx.fillStyle = '#181818';
  ctx.fillRect(46, 12, 36, 104);
  ctx.fillRect(12, 46, 104, 36);

  // Subtle dark center cut-out outline feel
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 12, 56, 104);
  ctx.strokeRect(12, 36, 104, 56);

  BALKENKREUZ_TEX = new THREE.CanvasTexture(canvas);
  BALKENKREUZ_TEX.colorSpace = THREE.SRGBColorSpace;
  return BALKENKREUZ_TEX;
}

/**
 * Places a crisp stylized Balkenkreuz emblem flat on a tank hull or turret side.
 * `facing`: 'left' (-X), 'right' (+X), 'front' (+Z), 'rear' (-Z)
 */
export function addBalkenkreuz(parent, x, y, z, size = 0.42, facing = 'right') {
  const mat = new THREE.MeshBasicMaterial({
    map: getBalkenkreuzTexture(),
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.position.set(x, y, z);
  if (facing === 'right') mesh.rotation.y = Math.PI / 2;
  else if (facing === 'left') mesh.rotation.y = -Math.PI / 2;
  else if (facing === 'rear') mesh.rotation.y = Math.PI;
  parent.add(mesh);
  return mesh;
}

/**
 * Extrudes a 2D side silhouette (points as [z, y]) across width X centered at 0.
 */
export function createSideExtrudeGeo(pointsZY, width) {
  const shape = new THREE.Shape();
  shape.moveTo(pointsZY[0][0], pointsZY[0][1]);
  for (let i = 1; i < pointsZY.length; i++) {
    shape.lineTo(pointsZY[i][0], pointsZY[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an outward-lit sloped/tapered armored turret or casemate prism
 * by lofting a bottom polygon [x, z] (ordered back-left -> back-right -> front-right -> front-left)
 * up to a top polygon [x, z].
 */
export function createLoftedArmorGeo(bottomXZ, topXZ, height) {
  const n = bottomXZ.length;
  const positions = [];
  const indices = [];

  for (let i = 0; i < n; i++) positions.push(bottomXZ[i][0], 0, bottomXZ[i][1]);
  for (let i = 0; i < n; i++) positions.push(topXZ[i][0], height, topXZ[i][1]);

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const b0 = i;
    const b1 = next;
    const t0 = n + i;
    const t1 = n + next;
    indices.push(b0, t1, b1, b0, t0, t1);
  }

  for (let i = 1; i < n - 1; i++) {
    indices.push(n, n + i + 1, n + i);
    indices.push(0, i, i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/**
 * KV-2-grade detailed German track run:
 * - Trapezoidal track belts + ribbed top tread cleats
 * - Raised wheel rims + hub bars (spinning!)
 * - Optional return rollers or interleaved Schachtellaufwerk wheels
 * - Fender support struts + angled front/rear mudguards
 * - Optional bracketed segmented Schürzen skirts with Balkenkreuz option
 */
export function addDetailedTrackRun(
  entity,
  {
    trackX,
    trackW,
    length,
    trackTopY,
    wheelCount,
    wheelR,
    returnRollers = 0,
    interleaved = false,
    schurzen = false,
    skirtMat = null,
    skirtColor = 0x5c5339,
    fenderColor = 0x4b4a3f,
    wheelColor = 0x4b4f52,
    rearDrive = false,
    skirtBalkenkreuz = false,
  }
) {
  const trackMat = makeStyledMaterial(0x212224, { roughness: 0.92, metalness: 0.28 });
  const cleatMat = makeStyledMaterial(0x343536, { roughness: 0.88, metalness: 0.36 });
  const steelMat = makeStyledMaterial(0x383c3e, { roughness: 0.56, metalness: 0.48 });
  const rimMat = makeStyledMaterial(wheelColor, { roughness: 0.64, metalness: 0.34 });
  const fenderMat = entity._track(makeStyledMaterial(fenderColor, { roughness: 0.72, metalness: 0.2 }));
  const finalSkirtMat =
    skirtMat || entity._track(makeStyledMaterial(skirtColor, { roughness: 0.72, metalness: 0.2 }));

  const halfL = length * 0.5;
  const trackProfile = [
    [-halfL * 0.88, 0.04],
    [halfL * 0.88, 0.04],
    [halfL, trackTopY * 0.62],
    [halfL * 0.92, trackTopY],
    [-halfL * 0.92, trackTopY],
    [-halfL, trackTopY * 0.62],
  ];
  const trackGeo = createSideExtrudeGeo(trackProfile, trackW);

  for (const side of [-1, 1]) {
    const sx = side * trackX;
    const belt = new THREE.Mesh(trackGeo, trackMat);
    belt.position.x = sx;
    belt.castShadow = true;
    belt.receiveShadow = true;
    entity.root.add(belt);

    // Ribbed top tread cleats (gives realistic segmented track texture like KV-2!)
    const cleatStep = 0.38;
    for (let cz = -halfL * 0.84; cz <= halfL * 0.84; cz += cleatStep) {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(trackW + 0.03, 0.045, 0.12), cleatMat);
      cleat.position.set(sx, trackTopY + 0.02, cz);
      entity.root.add(cleat);
    }

    // Trackguard fender + sloped front & rear mudflaps + support struts
    const fender = new THREE.Mesh(new THREE.BoxGeometry(trackW * 1.14, 0.08, length * 1.03), fenderMat);
    fender.position.set(sx, trackTopY + 0.08, 0);
    fender.castShadow = true;
    entity.root.add(fender);

    const mudF = new THREE.Mesh(new THREE.BoxGeometry(trackW * 1.14, 0.07, 0.36), fenderMat);
    mudF.position.set(sx, trackTopY - 0.01, halfL * 1.04);
    mudF.rotation.x = 0.52;
    entity.root.add(mudF);

    const mudR = new THREE.Mesh(new THREE.BoxGeometry(trackW * 1.14, 0.07, 0.32), fenderMat);
    mudR.position.set(sx, trackTopY, -halfL * 1.03);
    mudR.rotation.x = -0.46;
    entity.root.add(mudR);

    for (let s = -1; s <= 1; s++) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(trackW * 0.9, 0.09, 0.08), steelMat);
      strut.position.set(sx - side * 0.08, trackTopY, s * halfL * 0.6);
      entity.root.add(strut);
    }

    // Front drive sprocket & rear idler with raised hub cap
    const frontR = wheelR * (rearDrive ? 0.92 : 1.04);
    const rearR = wheelR * (rearDrive ? 1.04 : 0.9);
    for (const [ez, r] of [[halfL * 0.88, frontR], [-halfL * 0.88, rearR]]) {
      const spGroup = new THREE.Group();
      spGroup.position.set(sx, trackTopY * 0.62, ez);
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(r, r, trackW + 0.06, 12), steelMat);
      sp.rotation.z = Math.PI / 2;
      spGroup.add(sp);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, trackW + 0.1, 10), rimMat);
      hub.rotation.z = Math.PI / 2;
      spGroup.add(hub);
      entity.root.add(spGroup);
      entity.wheels.push(spGroup);
    }

    // Detailed road wheels with rubber tire, painted inner rim & spinning hub bar!
    for (let w = 0; w < wheelCount; w++) {
      const t = wheelCount > 1 ? w / (wheelCount - 1) - 0.5 : 0;
      const wz = t * (length * 0.72);
      const offsetOut = interleaved ? (w % 2 === 0 ? 0.07 : -0.02) : 0.02;

      const wGroup = new THREE.Group();
      wGroup.position.set(sx + side * offsetOut, wheelR + 0.05, wz);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, trackW + 0.02, 14), trackMat);
      tire.rotation.z = Math.PI / 2;
      wGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.72, wheelR * 0.72, trackW + 0.07, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      wGroup.add(rim);

      const hubBar = new THREE.Mesh(new THREE.BoxGeometry(trackW + 0.1, wheelR * 0.28, wheelR * 0.92), steelMat);
      wGroup.add(hubBar);

      entity.root.add(wGroup);
      entity.wheels.push(wGroup);
    }

    // Optional upper return rollers (Pz III, Pz IV, StuG)
    for (let r = 0; r < returnRollers; r++) {
      const t = returnRollers > 1 ? r / (returnRollers - 1) - 0.5 : 0;
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, trackW + 0.04, 10), steelMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(sx, trackTopY - 0.14, t * (length * 0.62));
      entity.root.add(roller);
    }

    // Bracketed segmented Schürzen spaced side skirts
    if (schurzen) {
      const panels = 4;
      const pLen = (length * 0.92) / panels;
      const skirtX = sx + side * (trackW * 0.64);
      for (let p = 0; p < panels; p++) {
        const pz = -length * 0.46 + (p + 0.5) * pLen;
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.065, trackTopY * 0.74, pLen - 0.05), finalSkirtMat);
        plate.position.set(skirtX, trackTopY * 0.8, pz);
        plate.castShadow = true;
        entity.root.add(plate);

        // Top mounting hanger bracket
        const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.1), steelMat);
        hanger.position.set(skirtX - side * 0.08, trackTopY * 1.12, pz);
        entity.root.add(hanger);
      }

      if (skirtBalkenkreuz) {
        addBalkenkreuz(
          entity.root,
          skirtX + side * 0.04,
          trackTopY * 0.82,
          0.1,
          Math.min(0.46, trackTopY * 0.52),
          side > 0 ? 'right' : 'left'
        );
      }
    }
  }
}

export function addDoubleBaffleMuzzleBrake(parent, x, y, z, scale = 1, mat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.12 * scale, 0.36 * scale, 12), mat);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const baffle = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.19 * scale, 0.28 * scale), mat);
  g.add(baffle);
  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(0.08 * scale, 10),
    makeStyledMaterial(0x111111, { roughness: 0.95 })
  );
  bore.position.z = 0.185 * scale;
  g.add(bore);
  parent.add(g);
  return g;
}

export function addTowHooks(parent, halfSpanX, y, z, mat) {
  for (const s of [-1, 1]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.03, 6, 12), mat);
    hook.position.set(s * halfSpanX, y, z);
    parent.add(hook);
  }
}

export function addNotekHeadlamp(parent, x, y, z, bodyMat) {
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 10), bodyMat);
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(x, y, z);
  parent.add(lamp);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    bodyMat
  );
  hood.position.set(x, y + 0.02, z + 0.04);
  parent.add(hood);

  const slit = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xfff3b8 })
  );
  slit.position.set(x, y - 0.01, z + 0.12);
  parent.add(slit);
}

export function addSpareTrackRow(parent, x, y, z, count, rotX = 0, rotY = 0, scale = 1) {
  const mat = makeStyledMaterial(0x31302d, { roughness: 0.88, metalness: 0.38 });
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rotX, rotY, 0);
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 0.29 * scale;
    const link = new THREE.Mesh(new THREE.BoxGeometry(0.25 * scale, 0.065 * scale, 0.24 * scale), mat);
    link.position.x = off;
    g.add(link);
  }
  parent.add(g);
  return g;
}

export function addSmokeDischargers(parent, sideX, y, z, mat) {
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 8), mat);
      pod.rotation.x = 0.62;
      pod.rotation.z = -side * (0.15 + k * 0.12);
      pod.position.set(side * sideX, y + k * 0.04, z - k * 0.08);
      parent.add(pod);
    }
  }
}

export function addFenderTools(parent, x, y, z, boxMat) {
  const wood = makeStyledMaterial(0x7c5432, { roughness: 0.9 });
  const steel = makeStyledMaterial(0x3a3e3c, { roughness: 0.56, metalness: 0.45 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.78), boxMat);
  box.position.set(x, y, z);
  box.castShadow = true;
  parent.add(box);

  // Shovel / crowbar mounted neatly beside stowage box
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.85, 6), wood);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(x, y + 0.14, z);
  parent.add(handle);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.2), steel);
  blade.position.set(x, y + 0.14, z + 0.46);
  parent.add(blade);
}

export function addEngineDeckGrilles(parent, y, z, spanX, width, depth, mat) {
  const dark = makeStyledMaterial(0x212420, { roughness: 0.92 });
  for (const s of [-1, 1]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), mat);
    frame.position.set(s * spanX, y, z);
    parent.add(frame);
    for (let k = -2; k <= 2; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.04, 0.055), dark);
      slat.position.set(s * spanX, y + 0.03, z + k * (depth * 0.18));
      parent.add(slat);
    }
  }
}

export function addWhipAntenna(parent, x, y, z, height = 1.55) {
  const steel = makeStyledMaterial(0x2e3130, { roughness: 0.55, metalness: 0.45 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.15, 8), steel);
  base.position.set(x, y, z);
  parent.add(base);
  const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.022, height, 6), steel);
  whip.position.set(x, y + height * 0.52, z);
  parent.add(whip);
}

/**
 * Shared rival woodland critter commander models (kept charming & clean as requested!).
 */
export function addCritterCommander(parent, kind, scale, y, z, x = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  parent.add(g);

  const black = makeStyledMaterial(0x161414, { roughness: 0.25 });

  if (kind === 'squirrel') {
    const fur = makeStyledMaterial(0xb05a28, { roughness: 0.92 });
    const belly = makeStyledMaterial(0xf3dfc2, { roughness: 0.92 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), fur));
    const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), belly);
    cheeks.position.set(0, -0.05, 0.16);
    g.add(cheeks);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), black);
    nose.position.set(0, -0.02, 0.32);
    g.add(nose);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), fur);
      ear.position.set(s * 0.16, 0.24, -0.04);
      g.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.52, 6, 8), fur);
    tail.position.set(0, 0.12, -0.44);
    tail.rotation.x = -0.55;
    g.add(tail);
  } else if (kind === 'badger' || kind === 'general_badger') {
    const white = makeStyledMaterial(0xf3f2ed, { roughness: 0.92 });
    const dark = makeStyledMaterial(0x1f1f22, { roughness: 0.92 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), white);
    head.castShadow = true;
    g.add(head);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), white);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 0.28);
    g.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), dark);
    nose.position.set(0, -0.05, 0.42);
    g.add(nose);
    for (const s of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.42), dark);
      stripe.position.set(s * 0.13, 0.02, 0.06);
      g.add(stripe);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), dark);
      ear.position.set(s * 0.24, 0.24, -0.12);
      g.add(ear);
    }
    if (kind === 'general_badger') {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.28, 0.22, 12),
        makeStyledMaterial(0x2d3238, { roughness: 0.65 })
      );
      cap.position.set(0, 0.34, -0.05);
      g.add(cap);
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.07, 12),
        makeStyledMaterial(0xc8372d, { roughness: 0.6 })
      );
      band.position.set(0, 0.25, -0.05);
      g.add(band);
    }
  } else if (kind === 'raccoon') {
    const grey = makeStyledMaterial(0x888b8d, { roughness: 0.92 });
    const mask = makeStyledMaterial(0x212124, { roughness: 0.9 });
    const cream = makeStyledMaterial(0xebe6db, { roughness: 0.92 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), grey));
    const maskBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.28), mask);
    maskBar.position.set(0, 0.04, 0.18);
    g.add(maskBar);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), cream);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 0.28);
    g.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), black);
    nose.position.set(0, -0.05, 0.42);
    g.add(nose);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), grey);
      ear.position.set(s * 0.2, 0.28, -0.06);
      g.add(ear);
    }
  } else if (kind === 'owl') {
    const brown = makeStyledMaterial(0x7c5a3b, { roughness: 0.92 });
    const cream = makeStyledMaterial(0xeadcc2, { roughness: 0.92 });
    const gold = makeStyledMaterial(0xffc93c, { roughness: 0.2 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), brown));
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), cream);
    face.scale.set(1.15, 0.9, 0.65);
    face.position.set(0, 0.05, 0.22);
    g.add(face);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 6), gold);
    beak.rotation.x = Math.PI / 2 + 0.3;
    beak.position.set(0, 0.01, 0.38);
    g.add(beak);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), gold);
      eye.position.set(s * 0.12, 0.09, 0.34);
      g.add(eye);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), brown);
      tuft.position.set(s * 0.22, 0.34, 0);
      tuft.rotation.z = -s * 0.35;
      g.add(tuft);
    }
  } else if (kind === 'boar' || kind === 'brigadier_boar') {
    const boarFur = makeStyledMaterial(0x523629, { roughness: 0.92 });
    const snoutPink = makeStyledMaterial(0xb07264, { roughness: 0.85 });
    const ivory = makeStyledMaterial(0xfff4d6, { roughness: 0.45 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), boarFur));
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.26, 10), snoutPink);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 0.34);
    g.add(snout);
    for (const s of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), ivory);
      tusk.rotation.x = 0.55;
      tusk.position.set(s * 0.17, -0.08, 0.36);
      g.add(tusk);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), boarFur);
      ear.position.set(s * 0.24, 0.3, -0.08);
      g.add(ear);
    }
    if (kind === 'brigadier_boar') {
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.39, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        makeStyledMaterial(0x3a403a, { roughness: 0.65 })
      );
      helmet.position.y = 0.05;
      g.add(helmet);
    }
  } else if (kind === 'marshal_bear') {
    const bearFur = makeStyledMaterial(0xedeae4, { roughness: 0.92 });
    const gold = makeStyledMaterial(0xf5c249, { roughness: 0.35, metalness: 0.6 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), bearFur));
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), bearFur);
    snout.position.set(0, -0.08, 0.32);
    g.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), black);
    nose.position.set(0, -0.05, 0.5);
    g.add(nose);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bearFur);
      ear.position.set(s * 0.34, 0.34, -0.1);
      g.add(ear);
    }
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.24, 8), gold);
    crown.position.set(0, 0.48, -0.06);
    g.add(crown);
  }
}
