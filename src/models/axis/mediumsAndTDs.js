import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';
import {
  createAxisPaintMaterial,
  addBalkenkreuz,
  createSideExtrudeGeo,
  createLoftedArmorGeo,
  addDetailedTrackRun,
  addDoubleBaffleMuzzleBrake,
  addTowHooks,
  addNotekHeadlamp,
  addSpareTrackRow,
  addSmokeDischargers,
  addFenderTools,
  addEngineDeckGrilles,
  addWhipAntenna,
  addCritterCommander,
} from './shared.js';

/**
 * Generates clean triplanar/box-projected UVs for non-indexed lofted armor geometry
 * so procedural WWII camo textures wrap seamlessly across sloped turrets & casemates.
 */
function withPlanarUVs(geo, scale = 0.42) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));
    if (ay >= ax && ay >= az) {
      uvs[i * 2] = x * scale + 0.5;
      uvs[i * 2 + 1] = z * scale + 0.5;
    } else if (ax >= az) {
      uvs[i * 2] = z * scale + 0.5;
      uvs[i * 2 + 1] = y * scale + 0.5;
    } else {
      uvs[i * 2] = x * scale + 0.5;
      uvs[i * 2 + 1] = y * scale + 0.5;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Computes local-space center and orthonormal frame (u, v, n) for a sloped quad face
 * defined by bottom vertices [a, b] at y=0 and top vertices [c, d] at y=height.
 */
function computeFaceFrame(botA, botB, topA, topB, height, outwardSignX = 1) {
  const cx = (botA[0] + botB[0] + topA[0] + topB[0]) * 0.25;
  const cy = height * 0.5;
  const cz = (botA[1] + botB[1] + topA[1] + topB[1]) * 0.25;
  const center = new THREE.Vector3(cx, cy, cz);

  const uRaw = new THREE.Vector3(botB[0] - botA[0], 0, botB[1] - botA[1]).normalize();
  const vRaw = new THREE.Vector3(
    (topA[0] + topB[0] - botA[0] - botB[0]) * 0.5,
    height,
    (topA[1] + topB[1] - botA[1] - botB[1]) * 0.5
  ).normalize();

  const normal = new THREE.Vector3().crossVectors(vRaw, uRaw).normalize();
  if (outwardSignX !== 0 && Math.sign(normal.x) !== Math.sign(outwardSignX)) {
    normal.negate();
  }
  const uVec = new THREE.Vector3().crossVectors(vRaw, normal).normalize();
  const vVec = new THREE.Vector3().crossVectors(normal, uVec).normalize();

  const quat = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(uVec, vVec, normal)
  );
  return { center, uVec, vVec, normal, quat };
}

/**
 * Places a crisp Balkenkreuz flush on a sloped turret/casemate side face.
 * `forwardBias` slides the decal cleanly along the face plane (+ toward front +Z, - toward rear -Z).
 */
function addSlopedFaceBalkenkreuz(parent, botA, botB, topA, topB, height, sideSign, size = 0.36, forwardBias = 0) {
  const { center, uVec, normal, quat } = computeFaceFrame(botA, botB, topA, topB, height, sideSign);
  const mesh = addBalkenkreuz(parent, 0, 0, 0, size, 'front');
  mesh.position
    .copy(center)
    .addScaledVector(normal, 0.016)
    .addScaledVector(uVec, -sideSign * forwardBias);
  mesh.quaternion.copy(quat);
  return mesh;
}

/**
 * Adds a ring of armored cupola periscope blocks + top hatch rim around a German commander cupola.
 */
function addCupolaDetails(parent, x, y, z, radius, height, bodyMat, slitMat, count = 6) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Top beveled rim ring
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.88, 0.032, 6, 16),
    bodyMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height * 0.5;
  g.add(rim);

  // Armored vision slit hoods around perimeter
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.25;
    const bx = Math.sin(a) * (radius * 0.94);
    const bz = Math.cos(a) * (radius * 0.94);

    const block = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.07), bodyMat);
    block.position.set(bx, 0.015, bz);
    block.rotation.y = a;
    g.add(block);

    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.082), slitMat);
    slit.position.set(bx, 0.015, bz);
    slit.rotation.y = a;
    g.add(slit);
  }

  parent.add(g);
  return g;
}

/**
 * Adds a spare German road wheel lying flat on a fender or rack with rubber tire, painted rim & hub.
 */
function addSpareRoadWheel(parent, x, y, z, radius, wheelMat, steelMat) {
  const tireMat = makeStyledMaterial(0x212224, { roughness: 0.92, metalness: 0.28 });
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.11, 14), tireMat);
  tire.castShadow = true;
  g.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 0.125, 12), wheelMat);
  g.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.15, 10), steelMat);
  g.add(hub);

  const clamp = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.4, 0.035, 0.055), steelMat);
  clamp.position.y = 0.075;
  g.add(clamp);

  parent.add(g);
  return g;
}

/**
 * Adds a spherical German Kugelblende bow MG ball mount + MG34 barrel.
 */
function addBowMgBallMount(parent, x, y, z, steelMat, collarMat, tiltX = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 12), collarMat);
  collar.rotation.x = Math.PI / 2 + tiltX;
  g.add(collar);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), steelMat);
  ball.position.z = 0.03;
  g.add(ball);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.36, 8), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.2;
  g.add(barrel);

  parent.add(g);
  return g;
}

/**
 * Adds a horizontal WWII German rear cylindrical exhaust muffler with mounting straps & curved inlet pipes.
 */
function addHorizontalRearMuffler(parent, y, z, length, radius, rustMat, steelMat) {
  const g = new THREE.Group();
  g.position.set(0, y, z);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 14), rustMat);
  drum.rotation.z = Math.PI / 2;
  drum.castShadow = true;
  g.add(drum);

  for (const s of [-1, 1]) {
    // Mounting strap ring
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.1, radius * 1.1, 0.06, 12),
      steelMat
    );
    strap.rotation.z = Math.PI / 2;
    strap.position.x = s * (length * 0.34);
    g.add(strap);

    // Exhaust inlet elbow from hull into muffler
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.24, 8), rustMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s * (length * 0.24), 0.02, 0.12);
    g.add(pipe);
  }

  // Left-side tailpipe spout
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.22, 8), rustMat);
  spout.rotation.z = 0.55;
  spout.position.set(-length * 0.46, -radius * 0.72, -0.02);
  g.add(spout);

  parent.add(g);
  return g;
}

/**
 * Adds a dark recessed muzzle bore + chamfered muzzle lip for guns without a muzzle brake.
 */
function addMuzzleLipAndBore(parent, x, y, z, radius, steelMat) {
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.14, radius * 1.06, 0.08, 12), steelMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.set(x, y, z - 0.03);
  parent.add(lip);

  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.78, 10),
    makeStyledMaterial(0x111111, { roughness: 0.95 })
  );
  bore.position.set(x, y, z + 0.015);
  parent.add(bore);
}

/**
 * Adds armored Rommelkiste turret stowage bin with beveled lid, hinge ribs & metallic latches.
 */
function addRommelkiste(parent, y, z, w, h, d, bodyMat, steelMat) {
  const g = new THREE.Group();
  g.position.set(0, y, z);

  const bin = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  bin.castShadow = true;
  g.add(bin);

  // Overhanging top rain lid
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.055, d + 0.04), bodyMat);
  lid.position.y = h * 0.5 + 0.01;
  g.add(lid);

  // Vertical reinforcing straps & clasp latches on rear face
  for (const sx of [-w * 0.34, 0, w * 0.34]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.46, 0.04), steelMat);
    latch.position.set(sx, 0.04, -d * 0.5 - 0.015);
    g.add(latch);
  }

  parent.add(g);
  return g;
}

/**
 * Adds flush-mounted side escape hatch + vision port visor on a sloped German turret cheek.
 */
function addTurretSideHatchAndPort(parent, botA, botB, topA, topB, height, sideSign, accentMat, steelMat, slitMat, isDoubleLeaf = false) {
  const { center, normal, quat } = computeFaceFrame(botA, botB, topA, topB, height, sideSign);
  const g = new THREE.Group();
  g.position.copy(center).addScaledVector(normal, 0.018);
  g.quaternion.copy(quat);

  // Escape hatch plate (positioned slightly forward along face plane; local -sideSign*X points +Z)
  const hatchW = isDoubleLeaf ? 0.36 : 0.28;
  const hatchH = height * 0.62;
  const hatchX = -sideSign * 0.16;
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(hatchW, hatchH, 0.032), accentMat);
  hatch.position.set(hatchX, -0.02, 0);
  g.add(hatch);

  if (isDoubleLeaf) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, hatchH * 0.96, 0.042), slitMat);
    seam.position.set(hatchX, -0.02, 0.004);
    g.add(seam);
  }

  // Hinges / handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, 0.048), steelMat);
  handle.position.set(hatchX, 0.02, 0.014);
  g.add(handle);

  // Vision port visor block forward of the hatch
  const portX = -sideSign * 0.4;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.05), accentMat);
  visor.position.set(portX, 0.05, 0.01);
  g.add(visor);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.06), slitMat);
  slit.position.set(portX, 0.05, 0.014);
  g.add(slit);

  parent.add(g);
  return g;
}

// ============================================================================
// 1. PANZER III AUSF. J (5cm L/60, Panzergrau) & AUSF. N (7.5cm L/24 + Schürzen)
// ============================================================================
export function buildPz3(e, isAusfN) {
  const baseHex = isAusfN ? 0x94855f : 0x525a62;
  const darkHex = isAusfN ? 0x64593e : 0x363c42;
  const mainMat = e._track(
    createAxisPaintMaterial(baseHex, {
      camo: isAusfN ? 'late_tri' : 'grey_weathered',
      roughness: 0.7,
      metalness: 0.22,
    })
  );
  const darkMat = e._track(makeStyledMaterial(darkHex, { roughness: 0.76, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x3b4045, { roughness: 0.56, metalness: 0.46 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });

  // Classic stepped Panzer III hull profile (Length ~3.35, Width ~2.18)
  const hullProfile = [
    [-1.58, 0.38],
    [1.46, 0.38],
    [1.68, 0.68],
    [1.58, 0.88],
    [1.12, 0.94], // Front glacis shelf
    [1.06, 1.24], // Vertical driver plate
    [-0.65, 1.24],
    [-0.85, 1.12], // Slightly lower engine deck
    [-1.52, 1.12],
    [-1.66, 0.72],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.64), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Detailed Panzer III track run (6 road wheels + 3 return rollers + optional Ausf. N Schürzen)
  addDetailedTrackRun(e, {
    trackX: 1.0,
    trackW: 0.38,
    length: 3.3,
    trackTopY: 0.98,
    wheelCount: 6,
    wheelR: 0.25,
    returnRollers: 3,
    schurzen: isAusfN,
    skirtMat: mainMat,
    skirtColor: baseHex,
    fenderColor: darkHex,
    wheelColor: darkHex,
    skirtBalkenkreuz: isAusfN,
  });

  // Spare track links strapped across lower front glacis shelf + retaining bar
  addSpareTrackRow(e.root, 0, 0.96, 1.38, 4, 0.13, 0, 0.86);
  const trackBar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.035, 0.04), steelMat);
  trackBar.position.set(0, 0.99, 1.38);
  e.root.add(trackBar);

  // Front & rear tow hooks with cast mounting brackets
  addTowHooks(e.root, 0.64, 0.72, 1.72, steelMat);
  addTowHooks(e.root, 0.62, 0.72, -1.7, steelMat);
  for (const s of [-0.64, 0.64]) {
    const lugF = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.14), darkMat);
    lugF.position.set(s, 0.73, 1.64);
    e.root.add(lugF);
  }

  // Protruding Panzer III driver's visor box on left vertical front plate + bow MG ball mount
  const visorBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.2), darkMat);
  visorBox.position.set(-0.34, 1.11, 1.14);
  visorBox.castShadow = true;
  e.root.add(visorBox);

  const visorBrow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.24), darkMat);
  visorBrow.position.set(-0.34, 1.2, 1.16);
  e.root.add(visorBrow);

  const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.04), slitMat);
  visorSlit.position.set(-0.34, 1.11, 1.23);
  e.root.add(visorSlit);

  addBowMgBallMount(e.root, 0.42, 1.1, 1.12, steelMat, darkMat);

  // Front crew roof hatches just behind the vertical driver plate
  for (const sx of [-0.38, 0.38]) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.3), darkMat);
    hatch.position.set(sx, 1.26, 0.86);
    e.root.add(hatch);
  }

  // Twin Notek headlamps on front fenders
  for (const sx of [-0.96, 0.96]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), steelMat);
    ped.position.set(sx, 1.13, 1.44);
    e.root.add(ped);
    addNotekHeadlamp(e.root, sx, 1.2, 1.44, darkMat);
  }

  // Fender tools on right fender + jack/toolbox on left + spare road wheel on rear-left fender
  addFenderTools(e.root, 1.0, 1.21, 0.18, darkMat);
  const leftBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.64), darkMat);
  leftBox.position.set(-1.0, 1.19, 0.26);
  leftBox.castShadow = true;
  e.root.add(leftBox);
  addSpareRoadWheel(e.root, -1.0, 1.16, -1.06, 0.22, darkMat, steelMat);

  // Rear slatted engine deck grilles + twin intake hatches + horizontal rear muffler
  for (const sx of [-0.46, 0.46]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.28), darkMat);
    intake.position.set(sx, 1.15, -0.96);
    e.root.add(intake);
    const intakeSlot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.08), slitMat);
    intakeSlot.position.set(sx, 1.18, -0.96);
    e.root.add(intakeSlot);
  }
  addEngineDeckGrilles(e.root, 1.13, -1.32, 0.44, 0.56, 0.34, darkMat);
  addHorizontalRearMuffler(e.root, 0.88, -1.72, 1.28, 0.12, rustMat, steelMat);

  // Fold-down antenna trough & whip antenna on rear-right hull side
  const antTrough = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.9), steelMat);
  antTrough.position.set(0.84, 1.2, -0.35);
  e.root.add(antTrough);
  addWhipAntenna(e.root, 0.74, 1.16, -0.82, 1.5);

  // Hull-side Balkenkreuz on Ausf. J (Ausf. N places them on the hull Schürzen)
  if (!isAusfN) {
    for (const side of [-1, 1]) {
      addBalkenkreuz(e.root, side * 0.835, 1.1, 0.18, 0.28, side > 0 ? 'right' : 'left');
    }
  }

  // Narrower tapered Panzer III turret + external mantlet + Rommelkiste bin
  e.turret.position.set(0, 1.24, 0.06);
  e.root.add(e.turret);

  const tBot = [
    [-0.58, -0.84],
    [0.58, -0.84],
    [0.7, 0.18],
    [0.52, 0.76],
    [-0.52, 0.76],
    [-0.7, 0.18],
  ];
  const tTop = [
    [-0.46, -0.74],
    [0.46, -0.74],
    [0.56, 0.16],
    [0.42, 0.66],
    [-0.42, 0.66],
    [-0.56, 0.16],
  ];
  const tHeight = 0.68;
  const tMesh = new THREE.Mesh(withPlanarUVs(createLoftedArmorGeo(tBot, tTop, tHeight)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Turret side hatches & vision ports (left and right cheeks)
  addTurretSideHatchAndPort(e.turret, tBot[1], tBot[2], tTop[1], tTop[2], tHeight, 1, darkMat, steelMat, slitMat, false);
  addTurretSideHatchAndPort(e.turret, tBot[5], tBot[0], tTop[5], tTop[0], tHeight, -1, darkMat, steelMat, slitMat, false);

  // Rear Rommelkiste stowage box with latches
  addRommelkiste(e.turret, 0.36, -0.96, 0.88, 0.44, 0.38, darkMat, steelMat);

  // External spaced box mantlet + coaxial MG + gunner sight aperture + mantlet bolts
  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 0.24), darkMat);
  mantlet.position.set(0, 0.34, 0.78);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.26, 6), steelMat);
  coax.rotation.x = Math.PI / 2;
  coax.position.set(0.24, 0.36, 0.98);
  e.turret.add(coax);

  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.05), slitMat);
  sight.position.set(-0.24, 0.36, 0.9);
  e.turret.add(sight);

  // Cylindrical Panzer III commander cupola with periscope ring
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.22, 14), darkMat);
  cupola.position.set(-0.08, 0.76, -0.26);
  cupola.castShadow = true;
  e.turret.add(cupola);
  addCupolaDetails(e.turret, -0.08, 0.76, -0.26, 0.33, 0.22, darkMat, slitMat, 5);

  // Smoke discharger pods on front turret cheeks
  addSmokeDischargers(e.turret, 0.64, 0.52, 0.48, steelMat);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  if (isAusfN) {
    // Wrap-around bracketed turret Schürzen + short stubby 7.5cm KwK 37 L/24
    for (const side of [-1, 1]) {
      const tSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.65), mainMat);
      tSkirt.position.set(side * 0.84, 0.36, -0.1);
      tSkirt.castShadow = true;
      e.turret.add(tSkirt);

      // Stand-off mounting struts connecting turret to Schürzen
      for (const sz of [-0.62, 0.08, 0.56]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.06), steelMat);
        strut.position.set(side * 0.72, 0.48, sz);
        e.turret.add(strut);
      }

      addBalkenkreuz(e.turret, side * 0.88, 0.37, -0.12, 0.34, side > 0 ? 'right' : 'left');
    }
    const rearSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.54, 0.06), mainMat);
    rearSkirt.position.set(0, 0.36, -1.16);
    rearSkirt.castShadow = true;
    e.turret.add(rearSkirt);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.34, 12), darkMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0.34, 0.96);
    e.turret.add(sleeve);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 1.24, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.34, 1.38);
    barrel.castShadow = true;
    barrelGroup.add(barrel);
    addMuzzleLipAndBore(barrelGroup, 0, 0.34, 2.0, 0.115, steelMat);
    e.muzzle.position.set(0, 0.34, 2.04);
  } else {
    // Crisp Balkenkreuz flush on turret cheeks behind the side hatch (Ausf. J)
    addSlopedFaceBalkenkreuz(e.turret, tBot[1], tBot[2], tTop[1], tTop[2], tHeight, 1, 0.3, -0.22);
    addSlopedFaceBalkenkreuz(e.turret, tBot[5], tBot[0], tTop[5], tTop[0], tHeight, -1, 0.3, -0.22);

    // Long sleek 5cm KwK 39 L/60 extending clearly past front hull
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.135, 0.42, 12), darkMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0.34, 0.98);
    e.turret.add(sleeve);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 2.38, 12), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.34, 1.94);
    barrel.castShadow = true;
    barrelGroup.add(barrel);
    addMuzzleLipAndBore(barrelGroup, 0, 0.34, 3.13, 0.068, steelMat);
    e.muzzle.position.set(0, 0.34, 3.16);
  }
  e.turret.add(e.muzzle);

  addCritterCommander(e.turret, 'badger', 0.88, 1.0, -0.26, -0.08);
}

// ============================================================================
// 2. PANZER IV AUSF. F1 (7.5cm L/24, Panzergrau) & AUSF. H (7.5cm L/48 + Schürzen)
// ============================================================================
export function buildPz4(e, isAusfH) {
  const baseHex = isAusfH ? 0x9b8c62 : 0x5c646c;
  const darkHex = isAusfH ? 0x6b5f42 : 0x3b4147;
  const mainMat = e._track(
    createAxisPaintMaterial(baseHex, {
      camo: isAusfH ? 'late_tri' : 'grey_weathered',
      roughness: 0.68,
      metalness: 0.22,
    })
  );
  const darkMat = e._track(makeStyledMaterial(darkHex, { roughness: 0.74, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x3a3f44, { roughness: 0.56, metalness: 0.46 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });

  // Classic Panzer IV boxy stepped hull (Length ~3.62, slightly wider & taller than Pz III)
  const hullProfile = [
    [-1.72, 0.36],
    [1.56, 0.36],
    [1.8, 0.68],
    [1.72, 0.9],
    [1.22, 0.98],
    [1.16, 1.32], // Sharp vertical Panzer IV front superstructure plate
    [-1.66, 1.32], // Flat squared-off Panzer IV rear engine deck
    [-1.8, 0.78],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.84), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // 8 iconic small Panzer IV road wheels + 4 return rollers + Ausf. H hull Schürzen
  addDetailedTrackRun(e, {
    trackX: 1.12,
    trackW: 0.4,
    length: 3.56,
    trackTopY: 1.02,
    wheelCount: 8,
    wheelR: 0.21,
    returnRollers: 4,
    schurzen: isAusfH,
    skirtMat: mainMat,
    skirtColor: baseHex,
    fenderColor: darkHex,
    wheelColor: darkHex,
    skirtBalkenkreuz: isAusfH,
  });

  // Spare tracks bolted across front glacis shelf + retaining bar
  addSpareTrackRow(e.root, 0, 0.99, 1.48, 5, 0.16, 0, 0.9);
  const trackBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.035, 0.04), steelMat);
  trackBar.position.set(0, 1.02, 1.48);
  e.root.add(trackBar);

  // Front & rear tow shackles
  addTowHooks(e.root, 0.74, 0.73, 1.84, steelMat);
  addTowHooks(e.root, 0.72, 0.75, -1.84, steelMat);
  for (const s of [-0.74, 0.74]) {
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.16), darkMat);
    clevis.position.set(s, 0.74, 1.76);
    e.root.add(clevis);
  }

  // Driver visor slit & bow MG ball mount on vertical superstructure plate
  const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.16), darkMat);
  visorFrame.position.set(-0.44, 1.18, 1.22);
  e.root.add(visorFrame);

  const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.18), slitMat);
  visorSlit.position.set(-0.44, 1.18, 1.23);
  e.root.add(visorSlit);

  addBowMgBallMount(e.root, 0.48, 1.16, 1.2, steelMat, darkMat);

  // Driver & radio operator roof hatches behind front plate
  for (const sx of [-0.44, 0.44]) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.34), darkMat);
    hatch.position.set(sx, 1.34, 0.92);
    e.root.add(hatch);
  }

  // Classic single Notek blackout headlamp on left front fender
  const lampPed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), steelMat);
  lampPed.position.set(-1.08, 1.17, 1.56);
  e.root.add(lampPed);
  addNotekHeadlamp(e.root, -1.08, 1.24, 1.56, darkMat);

  // Fender toolboxes & pair of spare Panzer IV road wheels on rear-left fender
  addFenderTools(e.root, 1.12, 1.25, 0.22, darkMat);
  const leftToolBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.72), darkMat);
  leftToolBox.position.set(-1.12, 1.24, -0.15);
  leftToolBox.castShadow = true;
  e.root.add(leftToolBox);

  addSpareRoadWheel(e.root, -1.12, 1.2, -1.05, 0.2, darkMat, steelMat);
  addSpareRoadWheel(e.root, -1.12, 1.2, -1.48, 0.2, darkMat, steelMat);

  // Classic horizontal Panzer IV rear muffler + auxiliary generator exhaust + slatted engine deck grilles
  addHorizontalRearMuffler(e.root, 0.84, -1.88, 1.48, 0.16, rustMat, steelMat);
  const auxMuffler = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 10), rustMat);
  auxMuffler.rotation.z = Math.PI / 2;
  auxMuffler.position.set(-0.56, 0.62, -1.84);
  e.root.add(auxMuffler);

  addEngineDeckGrilles(e.root, 1.34, -1.24, 0.48, 0.66, 0.64, darkMat);
  const deckHatch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.66), darkMat);
  deckHatch.position.set(0, 1.34, -1.24);
  e.root.add(deckHatch);

  // Whip antenna on rear-right hull deck
  addWhipAntenna(e.root, 0.86, 1.32, -0.92, 1.58);

  // Hull-side Balkenkreuz when no hull Schürzen (Ausf. F1)
  if (!isAusfH) {
    for (const side of [-1, 1]) {
      addBalkenkreuz(e.root, side * 0.935, 1.16, 0.14, 0.32, side > 0 ? 'right' : 'left');
    }
  }

  // Spacious hexagonal Panzer IV turret with wide rear Rommelkiste stowage bin
  e.turret.position.set(0, 1.32, 0.08);
  e.root.add(e.turret);

  const tBot = [
    [-0.68, -0.94],
    [0.68, -0.94],
    [0.84, 0.2],
    [0.66, 0.88],
    [-0.66, 0.88],
    [-0.84, 0.2],
  ];
  const tTop = [
    [-0.56, -0.84],
    [0.56, -0.84],
    [0.7, 0.18],
    [0.56, 0.78],
    [-0.56, 0.78],
    [-0.7, 0.18],
  ];
  const tHeight = 0.74;
  const tMesh = new THREE.Mesh(withPlanarUVs(createLoftedArmorGeo(tBot, tTop, tHeight)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Turret side double-leaf escape hatch doors & vision ports
  addTurretSideHatchAndPort(e.turret, tBot[1], tBot[2], tTop[1], tTop[2], tHeight, 1, darkMat, steelMat, slitMat, true);
  addTurretSideHatchAndPort(e.turret, tBot[5], tBot[0], tTop[5], tTop[0], tHeight, -1, darkMat, steelMat, slitMat, true);

  // Rear Rommelkiste stowage box with latches
  addRommelkiste(e.turret, 0.4, -1.14, 1.16, 0.52, 0.46, darkMat, steelMat);

  // Mantlet + coaxial MG + twin gunner sight apertures
  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.26), darkMat);
  mantlet.position.set(0, 0.38, 0.92);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.28, 6), steelMat);
  coax.rotation.x = Math.PI / 2;
  coax.position.set(0.28, 0.4, 1.14);
  e.turret.add(coax);

  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.05), slitMat);
  sight.position.set(-0.26, 0.4, 1.05);
  e.turret.add(sight);

  // Commander cupola with vision slits
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.24, 14), darkMat);
  cupola.position.set(-0.08, 0.82, -0.28);
  cupola.castShadow = true;
  e.turret.add(cupola);
  addCupolaDetails(e.turret, -0.08, 0.82, -0.28, 0.37, 0.24, darkMat, slitMat, 5);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  if (isAusfH) {
    // Wrap-around Ausf. H turret Schürzen with mounting struts & rear door cutout!
    for (const side of [-1, 1]) {
      const sPlate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.64, 1.88), mainMat);
      sPlate.position.set(side * 1.02, 0.4, -0.14);
      sPlate.castShadow = true;
      e.turret.add(sPlate);

      // Angled front cheek Schürzen wing
      const frontWing = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.62, 0.44), mainMat);
      frontWing.position.set(side * 0.92, 0.4, 0.94);
      frontWing.rotation.y = -side * 0.48;
      frontWing.castShadow = true;
      e.turret.add(frontWing);

      // Side door hinge rib & stand-off mounting struts
      const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.025), slitMat);
      doorSeam.position.set(side * 1.02, 0.4, 0.16);
      e.turret.add(doorSeam);

      for (const sz of [-0.78, -0.1, 0.56]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.065), steelMat);
        strut.position.set(side * 0.88, 0.56, sz);
        e.turret.add(strut);
      }

      addBalkenkreuz(e.turret, side * 1.065, 0.42, -0.2, 0.38, side > 0 ? 'right' : 'left');
    }

    // Rear turret Schürzen with authentic central rear access/Rommelkiste cutout!
    for (const side of [-1, 1]) {
      const rearWing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.6, 0.07), mainMat);
      rearWing.position.set(side * 0.68, 0.4, -1.36);
      rearWing.castShadow = true;
      e.turret.add(rearWing);

      const rearStrut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.24), steelMat);
      rearStrut.position.set(side * 0.68, 0.56, -1.24);
      e.turret.add(rearStrut);
    }
    // Lower sill bridging under the rear cutout
    const rearSill = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.07), mainMat);
    rearSill.position.set(0, 0.18, -1.36);
    e.turret.add(rearSill);

    // Long 7.5cm KwK 40 L/48 + recuperator sleeve + double-baffle muzzle brake
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.46, 12), darkMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0.38, 1.12);
    e.turret.add(sleeve);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.65, 12), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.38, 2.25);
    barrel.castShadow = true;
    barrelGroup.add(barrel);

    addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0.38, 3.62, 1.0, steelMat);
    e.muzzle.position.set(0, 0.38, 3.84);
  } else {
    // Ausf. F1: smoke dischargers + turret-side Balkenkreuz behind side hatch + short stubby 7.5cm L/24
    addSmokeDischargers(e.turret, 0.78, 0.56, 0.56, steelMat);
    addSlopedFaceBalkenkreuz(e.turret, tBot[1], tBot[2], tTop[1], tTop[2], tHeight, 1, 0.34, -0.25);
    addSlopedFaceBalkenkreuz(e.turret, tBot[5], tBot[0], tTop[5], tTop[0], tHeight, -1, 0.34, -0.25);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.175, 0.34, 12), darkMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0.38, 1.12);
    e.turret.add(sleeve);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 1.32, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.38, 1.54);
    barrel.castShadow = true;
    barrelGroup.add(barrel);
    addMuzzleLipAndBore(barrelGroup, 0, 0.38, 2.2, 0.115, steelMat);
    e.muzzle.position.set(0, 0.38, 2.24);
  }
  e.turret.add(e.muzzle);

  addCritterCommander(e.turret, 'badger', 0.94, 1.08, -0.28, -0.08);
}

// ============================================================================
// 3. STUG III AUSF. G (7.5cm L/48) & STUH 42 (10.5cm Howitzer)
// ============================================================================

let _saukopfMantletGeo = null;

/**
 * High-poly sculpted cast-steel "Saukopf" (Pig's Head / Topfblende) mantlet:
 * wider-than-tall organic curved casting with flat rear mounting plane,
 * bulging trunnion cheeks, arched upper brow, rounded undercut chin (no shot trap),
 * and smooth forward snout collar where the barrel emerges.
 */
function getSaukopfMantletGeo() {
  if (_saukopfMantletGeo) return _saukopfMantletGeo;
  const geo = new THREE.SphereGeometry(1, 32, 24);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    if (uz <= 0) {
      // Flush rear face seated tightly against the 80° front casemate cut-out
      const taperTop = uy > 0 ? 1 - uy * 0.14 : 1 + Math.abs(uy) * 0.04;
      pos.setXYZ(i, ux * 0.42 * taperTop, uy * 0.275, uz * 0.05);
    } else {
      // Organic Pig's Head forward sweep: broad cheeks tapering cleanly into barrel snout
      const fwd = Math.pow(uz, 0.85);
      const cheekPinch = 1 - fwd * 0.58;
      const topArch = uy > 0 ? 1 - uy * (0.16 + fwd * 0.14) : 1;
      const chinSlope = uy < 0 ? 1 - Math.abs(uy) * fwd * 0.24 : 1;

      const x = ux * 0.42 * cheekPinch * topArch;
      let y = uy * 0.275 * (1 - fwd * 0.42) * chinSlope;
      // Subtle cast-housing trunnion bulge on left/right sides near base
      const bulge = Math.exp(-Math.pow((uz - 0.34) / 0.28, 2)) * (1 - uy * uy) * 0.04;
      const z = Math.pow(uz, 0.78) * 0.54 + bulge * 0.35;
      // Slightly lift snout tip to align smoothly with barrel axis
      y += fwd * 0.015;
      pos.setXYZ(i, x + Math.sign(ux) * bulge * Math.abs(ux), y, z);
    }
  }
  geo.computeVertexNormals();
  _saukopfMantletGeo = geo;
  return geo;
}

export function buildStug3(e, isStuh42) {
  const baseHex = isStuh42 ? 0x867d59 : 0x747764;
  const darkHex = isStuh42 ? 0x5c553b : 0x4f5244;
  const mainMat = e._track(
    createAxisPaintMaterial(baseHex, {
      camo: isStuh42 ? 'autumn_ambush' : 'late_tri',
      roughness: 0.72,
      metalness: 0.2,
    })
  );
  const darkMat = e._track(makeStyledMaterial(darkHex, { roughness: 0.78, metalness: 0.24 }));
  const steelMat = makeStyledMaterial(0x3a3f3e, { roughness: 0.56, metalness: 0.46 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });

  // Authentic Panzer III chassis hull with stepped vertical front nose & long exposed front glacis deck!
  const hullProfile = [
    [-1.66, 0.36],
    [1.46, 0.36],
    [1.72, 0.66], // Sloped lower glacis
    [1.68, 0.88], // Crisp vertical 80mm Panzer III nose plate
    [0.84, 0.96], // Long low gently sloped front transmission glacis deck
    [-1.6, 0.98], // Low horizontal rear Panzer III engine deck
    [-1.7, 0.68], // Rear transom
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.66), darkMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Twin Panzer III front transmission access hatches on the exposed front glacis deck
  for (const sx of [-0.44, 0.44]) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.045, 0.44), mainMat);
    hatch.position.set(sx, 0.945, 1.24);
    hatch.rotation.x = 0.095;
    e.root.add(hatch);

    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.05), steelMat);
    hinge.position.set(sx, 0.97, 1.03);
    e.root.add(hinge);
  }

  // ============================================================================
  // AUTHENTIC STUG III AUSF. G SUPERSTRUCTURE (BUILT DIRECTLY FROM MUSEUM PHOTOS
  // & TANK ENCYCLOPEDIA BLUEPRINTS):
  // Note: +Z = forward, +Y = up, +X = vehicle LEFT (driver/cupola), -X = vehicle RIGHT (loader/MG)
  // ============================================================================

  // 1. Single wide continuous Ausf. G superstructure spanning full width out over the fenders
  //    (pure rectangular flanks z = -0.80..+0.24 with ~10° inward-sloped flat continuous side walls,
  //     rear sloping bulkhead onto engine deck, and crisp angled outer front cheek transitions!)
  const caseBot = [
    [-1.14, -0.8], // rear-right
    [1.14, -0.8], // rear-left
    [1.14, 0.24], // front-outer-left (full rectangular flank over left fender)
    [0.86, 0.72], // front-inner-left (meets outer edge of driver front cheek)
    [-0.86, 0.72], // front-inner-right (meets outer edge of right front cheek)
    [-1.14, 0.24], // front-outer-right (full rectangular flank over right fender)
  ];
  const caseTop = [
    [-1.04, -0.68], // rear-right
    [1.04, -0.68], // rear-left
    [1.04, 0.2], // front-outer-left (~10° continuous flat Ausf. G side armor plate)
    [0.78, 0.56], // front-inner-left (crisp sloped outer front cheek facet)
    [-0.78, 0.56], // front-inner-right (crisp sloped outer front cheek facet)
    [-1.04, 0.2], // front-outer-right
  ];
  const mainCasemate = new THREE.Mesh(
    withPlanarUVs(createLoftedArmorGeo(caseBot, caseTop, 0.56)),
    mainMat
  );
  mainCasemate.position.y = 0.92;
  mainCasemate.castShadow = true;
  mainCasemate.receiveShadow = true;
  e.root.add(mainCasemate);

  // Subtle dark underside soffits where the wide Ausf. G superstructure overhangs the fenders
  for (const side of [-1, 1]) {
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 1.06), darkMat);
    soffit.position.set(side * 0.98, 0.94, -0.28);
    e.root.add(soffit);
  }

  // 2. THE TWO SIGNATURE FORWARD-SLOPING STUG III AUSF. G FRONT CHEEK PROTRUSIONS
  //    Flanking BOTH the left (+X, driver) and right (-X, gunner/loader) sides of the Saukopf mantlet:
  //    vertical 80mm lower front wall (y = 0.92..1.17) + bold ~35° sloped upper glacis cheek rising to the roof!
  const gunX = -0.05;
  const frontCheekProfile = [
    [0.32, 0.92], // Embedded seamlessly into main superstructure
    [0.96, 0.92], // Lower 80mm vertical front armor base on front transmission deck
    [0.93, 1.17], // Crisp vertical 80mm lower front bulkhead
    [0.48, 1.476], // Bold ~35° forward-sloping upper glacis cheek rising to roof
    [0.32, 1.476], // Flush tie-in just under main casemate roof (zero z-fighting)
  ];

  // Left cheek (Driver's side, +X: x = +0.24 .. +0.82, width 0.58)
  const leftCheek = new THREE.Mesh(
    withPlanarUVs(createSideExtrudeGeo(frontCheekProfile, 0.58)),
    mainMat
  );
  leftCheek.position.x = 0.53;
  leftCheek.castShadow = true;
  leftCheek.receiveShadow = true;
  e.root.add(leftCheek);

  // Right cheek (Right side, -X: x = -0.82 .. -0.34, width 0.48)
  const rightCheek = new THREE.Mesh(
    withPlanarUVs(createSideExtrudeGeo(frontCheekProfile, 0.48)),
    mainMat
  );
  rightCheek.position.x = -0.58;
  rightCheek.castShadow = true;
  rightCheek.receiveShadow = true;
  e.root.add(rightCheek);

  // Recessed armored driver's twin-periscope visor housing at the base of the LEFT (+X) front cheek
  const driverFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 0.06), darkMat);
  driverFrame.position.set(0.54, 1.05, 0.955);
  driverFrame.rotation.x = -0.12;
  driverFrame.castShadow = true;
  e.root.add(driverFrame);

  const driverVisorHood = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.09), steelMat);
  driverVisorHood.position.set(0.54, 1.06, 0.975);
  e.root.add(driverVisorHood);
  const driverSlit = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.095), slitMat);
  driverSlit.position.set(0.54, 1.055, 0.985);
  e.root.add(driverSlit);

  // Bolted 80mm vertical lower appliqué plate on the RIGHT (-X) front cheek matching museum reference
  const rightApplique = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.055), darkMat);
  rightApplique.position.set(-0.58, 1.05, 0.95);
  rightApplique.rotation.x = -0.12;
  rightApplique.castShadow = true;
  e.root.add(rightApplique);
  for (const bx of [-0.73, -0.58, -0.43]) {
    for (const by of [0.98, 1.12]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.045, 6), steelMat);
      bolt.rotation.x = Math.PI / 2 - 0.12;
      bolt.position.set(bx, by, 0.975 - (by - 1.05) * 0.12);
      e.root.add(bolt);
    }
  }

  // Detailed StuG track run (6 road wheels + 3 return rollers; bespoke tapered StuG G Schürzen built below!)
  addDetailedTrackRun(e, {
    trackX: 1.02,
    trackW: 0.38,
    length: 3.36,
    trackTopY: 0.92,
    wheelCount: 6,
    wheelR: 0.25,
    returnRollers: 3,
    schurzen: false,
    fenderColor: darkHex,
    wheelColor: darkHex,
  });

  // ============================================================================
  // AUTHENTIC TAPERED 4-PLATE STUG III AUSF. G SCHÜRZEN SIDE ARMOR:
  // Straight horizontal bottom edge right at road-wheel tops (y = 0.48), stopping cleanly
  // behind the front drive sprocket (z = +1.26) & ahead of the rear idler (z = -1.30).
  // Middle 2 plates stand full casemate height (y = 1.47); Plate 1 tapers steeply downward
  // toward the front (~38°), and Plate 4 tapers gently downward toward the rear (~22°)!
  // All mounting brackets stay tucked neatly behind the plates!
  // ============================================================================
  const schurzenPlatesZY = [
    // Plate 1 (Frontmost — steeply tapered front top edge!)
    [
      [0.6, 0.48],
      [1.26, 0.48],
      [1.26, 0.94],
      [0.6, 1.47],
    ],
    // Plate 2 (Front-Mid — full casemate height)
    [
      [-0.04, 0.48],
      [0.575, 0.48],
      [0.575, 1.47],
      [-0.04, 1.47],
    ],
    // Plate 3 (Rear-Mid — full casemate height, carries Balkenkreuz on upper half)
    [
      [-0.68, 0.48],
      [-0.065, 0.48],
      [-0.065, 1.47],
      [-0.68, 1.47],
    ],
    // Plate 4 (Rearmost — gently tapered rear top edge!)
    [
      [-1.3, 0.48],
      [-0.705, 0.48],
      [-0.705, 1.47],
      [-1.3, 1.24],
    ],
  ];

  for (const side of [-1, 1]) {
    const skirtX = side * 1.28;

    // 4 individual tapered/segmented steel Schürzen plates
    for (let p = 0; p < schurzenPlatesZY.length; p++) {
      const plateGeo = withPlanarUVs(createSideExtrudeGeo(schurzenPlatesZY[p], 0.046));
      const plate = new THREE.Mesh(plateGeo, mainMat);
      plate.position.x = skirtX;
      plate.castShadow = true;
      plate.receiveShadow = true;
      e.root.add(plate);
    }

    // Subtle mid-height horizontal reinforcement seam bar across the two center plates (seen in museum refs)
    for (const [zStart, zEnd] of [[-0.04, 0.575], [-0.68, -0.065]]) {
      const midSeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.054, 0.026, zEnd - zStart),
        darkMat
      );
      midSeam.position.set(skirtX, 1.06, (zStart + zEnd) * 0.5);
      e.root.add(midSeam);
    }

    // Subtle weathered lower hem trim along the straight bottom edge
    const bottomHem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 2.55), darkMat);
    bottomHem.position.set(skirtX, 0.508, -0.02);
    e.root.add(bottomHem);

    // Clean internal standoff mounting brackets tucked BEHIND the plates (never poking above the tapered edges!)
    for (const [bz, by, innerX] of [
      [-1.12, 0.96, side * 1.08],
      [-0.64, 1.36, side * 1.04],
      [-0.02, 1.36, side * 1.04],
      [0.48, 1.36, side * 1.04],
      [1.06, 0.92, side * 1.08],
    ]) {
      const span = Math.abs(skirtX - innerX);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(span, 0.042, 0.055), steelMat);
      strut.position.set((skirtX + innerX) * 0.5, by, bz);
      e.root.add(strut);
    }

    // Internal horizontal hanger rail hidden neatly on the inner face of the plates
    const innerRail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.045, 2.32), steelMat);
    innerRail.position.set(skirtX - side * 0.042, 0.96, -0.02);
    e.root.add(innerRail);

    // Crisp Balkenkreuz stenciled cleanly on the upper half of Plate 3 (matching orthographic reference)
    addBalkenkreuz(
      e.root,
      skirtX + side * 0.032,
      1.26,
      -0.37,
      0.36,
      side > 0 ? 'right' : 'left'
    );
  }

  // Lower vertical 80mm nose bolted appliqué armor plate + front/rear tow hooks
  const noseApplique = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 0.06), darkMat);
  noseApplique.position.set(0, 0.77, 1.71);
  noseApplique.rotation.x = -0.16;
  e.root.add(noseApplique);

  addTowHooks(e.root, 0.64, 0.68, 1.74, steelMat);
  addTowHooks(e.root, 0.64, 0.72, -1.72, steelMat);

  // Spare track links mounted cleanly across the lower vertical nose / front glacis edge
  addSpareTrackRow(e.root, 0, 0.94, 1.54, 4, 0.08, 0, 0.82);

  // Authentic StuG III Ausf. G folded/upright gun travel lock base on the front glacis deck
  const lockBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.1), steelMat);
  lockBase.position.set(gunX, 0.97, 1.48);
  e.root.add(lockBase);
  const lockStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.18, 8), steelMat);
  lockStem.position.set(gunX, 1.07, 1.48);
  e.root.add(lockStem);

  // AUTHENTIC SCULPTED CAST-STEEL "SAUKOPF" (PIG'S HEAD / TOPFBLENDE) MANTLET
  // Seated directly in the central gun recess between the two forward-sloping front cheek protrusions!
  const mantletBack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.5, 0.16), darkMat);
  mantletBack.position.set(gunX, 1.19, 0.68);
  mantletBack.castShadow = true;
  e.root.add(mantletBack);

  // Organic cast Saukopf ("Pig's Head") casting spanning cleanly between left & right sloped cheeks
  const saukopf = new THREE.Mesh(getSaukopfMantletGeo(), mainMat);
  saukopf.position.set(gunX, 1.19, 0.73);
  if (isStuh42) {
    saukopf.scale.set(0.92, 1.04, 1.14);
  } else {
    saukopf.scale.set(0.88, 1.02, 1.16);
  }
  saukopf.castShadow = true;
  saukopf.receiveShadow = true;
  e.root.add(saukopf);

  // Flush recessed coaxial MG34 bore right inside the cheek of the cast Saukopf
  const coaxBore = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.06, 8), slitMat);
  coaxBore.rotation.x = Math.PI / 2;
  coaxBore.position.set(gunX - 0.22, 1.17, 1.06);
  e.root.add(coaxBore);

  // Heavy cylindrical barrel recoil collar emerging cleanly from the Saukopf snout
  const barrelCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(isStuh42 ? 0.14 : 0.118, isStuh42 ? 0.16 : 0.136, 0.34, 14),
    darkMat
  );
  barrelCollar.rotation.x = Math.PI / 2;
  barrelCollar.position.set(gunX, 1.19, 1.42);
  barrelCollar.castShadow = true;
  e.root.add(barrelCollar);

  // Low-profile commander cupola on the LEFT (+X) casemate roof + "rabbit-ear" scissor periscope
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.16, 14), darkMat);
  cupola.position.set(0.48, 1.56, -0.18);
  cupola.castShadow = true;
  e.root.add(cupola);
  addCupolaDetails(e.root, 0.48, 1.56, -0.18, 0.29, 0.16, darkMat, slitMat, 6);

  // Scissor periscope twin stalks poking above front-left of cupola
  const periStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 6), steelMat);
  periStem.position.set(0.64, 1.72, -0.02);
  e.root.add(periStem);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.2, 6), steelMat);
    ear.position.set(0.64 + s * 0.065, 1.84, -0.02);
    ear.rotation.z = -s * 0.55;
    e.root.add(ear);
  }

  // Loader's hinged armored MG34 roof shield + MG34 & saddle drum magazine on RIGHT (-X) roof
  const mgShield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.055), darkMat);
  mgShield.position.set(-0.36, 1.62, 0.04);
  mgShield.castShadow = true;
  e.root.add(mgShield);

  const shieldFlap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.075, 0.13), darkMat);
  shieldFlap.position.set(-0.36, 1.76, -0.02);
  shieldFlap.rotation.x = 0.28;
  e.root.add(shieldFlap);

  const mg34 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.56, 8), steelMat);
  mg34.rotation.x = Math.PI / 2;
  mg34.position.set(-0.36, 1.66, 0.28);
  e.root.add(mg34);

  const mgDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 10), steelMat);
  mgDrum.rotation.z = Math.PI / 2;
  mgDrum.position.set(-0.44, 1.68, -0.02);
  e.root.add(mgDrum);

  // Notek headlamp on front-left fender (+X, ahead of Schürzen) + twin stacked spare road wheels on rear deck
  addNotekHeadlamp(e.root, 0.98, 1.07, 1.48, darkMat);
  addFenderTools(e.root, -1.0, 1.06, -1.46, darkMat);
  addSpareRoadWheel(e.root, 0.68, 1.05, -1.44, 0.22, darkMat, steelMat);
  addSpareRoadWheel(e.root, 0.68, 1.15, -1.44, 0.22, darkMat, steelMat);

  // Rear Panzer III engine deck cooling louvers + tubular stowage rack with spare tracks
  addEngineDeckGrilles(e.root, 0.99, -1.04, 0.44, 0.54, 0.44, darkMat);

  for (const s of [-0.74, 0.74]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.52), steelMat);
    post.position.set(s, 1.07, -1.32);
    e.root.add(post);
  }
  const rackBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.04), steelMat);
  rackBack.position.set(0, 1.07, -1.58);
  e.root.add(rackBack);
  addSpareTrackRow(e.root, -0.26, 1.03, -1.42, 3, 0, 0, 0.82);

  // Horizontal rear muffler & twin exhaust pipes
  addHorizontalRearMuffler(e.root, 0.82, -1.74, 1.32, 0.12, rustMat, steelMat);

  // Whip antenna on rear-right casemate roof corner (-X)
  addWhipAntenna(e.root, -0.84, 1.5, -0.58, 1.56);

  // Fixed casemate gun mount (aligned cleanly with the Saukopf snout at x = gunX, y = 1.19)
  e.turret.position.set(0, 1.19, 0);
  e.root.add(e.turret);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  if (isStuh42) {
    // Authentic compact 10.5cm StuH 42 L/28 howitzer emerging cleanly from the Saukopf
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.124, 1.14, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(gunX, 0, 2.04);
    barrel.castShadow = true;
    barrelGroup.add(barrel);

    addDoubleBaffleMuzzleBrake(barrelGroup, gunX, 0, 2.68, 0.92, steelMat);
    e.muzzle.position.set(gunX, 0, 2.9);
  } else {
    // Authentic 7.5cm StuK 40 L/48 gun emerging cleanly from the Saukopf (~30% hull overhang)
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.106, 1.98, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(gunX, 0, 2.48);
    barrel.castShadow = true;
    barrelGroup.add(barrel);

    addDoubleBaffleMuzzleBrake(barrelGroup, gunX, 0, 3.54, 0.9, steelMat);
    e.muzzle.position.set(gunX, 0, 3.76);
  }
  e.turret.add(e.muzzle);

  // High-poly Bandit Raccoon seated cleanly inside the low-profile StuG cupola (LEFT roof, +X)
  addCritterCommander(e.root, 'raccoon', 0.86, 1.8, -0.18, 0.48);
}

// ============================================================================
// 4. JAGDPANZER IV /70 (V) — Razor-Low Pike-Nose Wedge + Long 7.5cm L/70 (NO brake)
// ============================================================================
export function buildJagdpanzer4(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x93855d, {
      camo: 'late_tri',
      roughness: 0.7,
      metalness: 0.2,
    })
  );
  const darkMat = e._track(makeStyledMaterial(0x63593d, { roughness: 0.76, metalness: 0.25 }));
  const steelMat = makeStyledMaterial(0x3a3f42, { roughness: 0.54, metalness: 0.48 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });

  // Iconic continuous low-slung arrowhead/wedge side silhouette (50° sloped glacis straight into casemate)
  const wedgeProfile = [
    [-1.78, 0.36],
    [1.64, 0.36],
    [1.92, 0.86], // Sharp nose beak
    [0.72, 1.56], // Continuous 50° sloped casemate front
    [-1.08, 1.56], // Low flat casemate roof
    [-1.22, 1.18], // Sloped rear casemate drop
    [-1.82, 1.14], // Engine deck
    [-1.9, 0.74],
  ];
  const body = new THREE.Mesh(createSideExtrudeGeo(wedgeProfile, 2.08), mainMat);
  body.castShadow = true;
  body.receiveShadow = true;
  e.root.add(body);

  // Subtle inward-angled upper side cheek bevel cap
  const cBot = [
    [-1.04, -1.06],
    [1.04, -1.06],
    [1.04, 0.72],
    [-1.04, 0.72],
  ];
  const cTop = [
    [-0.86, -1.02],
    [0.86, -1.02],
    [0.86, 0.68],
    [-0.86, 0.68],
  ];
  const cap = new THREE.Mesh(withPlanarUVs(createLoftedArmorGeo(cBot, cTop, 0.14)), darkMat);
  cap.position.y = 1.55;
  cap.castShadow = true;
  e.root.add(cap);

  // Detailed Panzer IV suspension (8 small road wheels + 4 return rollers + Schürzen with Balkenkreuz)
  addDetailedTrackRun(e, {
    trackX: 1.14,
    trackW: 0.4,
    length: 3.65,
    trackTopY: 0.98,
    wheelCount: 8,
    wheelR: 0.21,
    returnRollers: 4,
    schurzen: true,
    skirtMat: mainMat,
    skirtColor: 0x93855d,
    fenderColor: 0x63593d,
    wheelColor: 0x5d5642,
    skirtBalkenkreuz: true,
  });

  // Folded A-frame gun travel lock on the sharp nose beak
  const lockBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.14), steelMat);
  lockBase.position.set(0.16, 0.93, 1.82);
  lockBase.rotation.x = 0.52;
  e.root.add(lockBase);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.34), steelMat);
    leg.position.set(0.16 + s * 0.1, 0.99, 1.72);
    leg.rotation.y = -s * 0.24;
    leg.rotation.x = 0.52;
    e.root.add(leg);
  }
  const lockClamp = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.025, 6, 10, Math.PI),
    steelMat
  );
  lockClamp.position.set(0.16, 1.07, 1.56);
  lockClamp.rotation.x = -0.6;
  e.root.add(lockClamp);

  // Bolted cast Saukopf gun collar + bow MG armored plug on sloped wedge front
  const collarFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.42, 0.12, 14), darkMat);
  collarFlange.rotation.x = Math.PI / 2;
  collarFlange.position.set(0.16, 1.24, 1.24);
  e.root.add(collarFlange);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6), steelMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0.16 + Math.cos(a) * 0.35, 1.24 + Math.sin(a) * 0.35, 1.3);
    e.root.add(bolt);
  }

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 0.56, 16), darkMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0.16, 1.24, 1.44);
  collar.castShadow = true;
  e.root.add(collar);

  // Conical bow MG armored cover plug flush on left side of 50° sloped front
  const mgPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.1, 10), darkMat);
  mgPlug.rotation.x = 0.53;
  mgPlug.position.set(-0.54, 1.22, 1.34);
  e.root.add(mgPlug);

  // Armor rivets running neatly along the casemate roof perimeter edges
  for (let rz = -0.96; rz <= 0.64; rz += 0.26) {
    for (const sx of [-0.84, 0.84]) {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 6), steelMat);
      rivet.position.set(sx, 1.7, rz);
      e.root.add(rivet);
    }
  }
  for (let rx = -0.68; rx <= 0.68; rx += 0.27) {
    const rivetF = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 6), steelMat);
    rivetF.position.set(rx, 1.7, 0.66);
    e.root.add(rivetF);
  }

  // Twin armored roof periscope hoods (driver/commander left + gunner right)
  for (const [px, pz] of [[-0.46, 0.42], [0.34, 0.34]]) {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.22), darkMat);
    hood.position.set(px, 1.73, pz);
    hood.castShadow = true;
    e.root.add(hood);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), slitMat);
    lens.position.set(px, 1.74, pz + 0.1);
    e.root.add(lens);
  }

  // Circular commander hatch rim (open for raccoon commander) + circular loader hatch rim (closed)
  const cmdRim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.038, 6, 16), darkMat);
  cmdRim.rotation.x = Math.PI / 2;
  cmdRim.position.set(-0.35, 1.71, -0.35);
  e.root.add(cmdRim);

  const cmdLid = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.045, 14), darkMat);
  cmdLid.position.set(-0.35, 1.88, -0.68);
  cmdLid.rotation.x = -1.25;
  e.root.add(cmdLid);

  const loaderHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 14), darkMat);
  loaderHatch.position.set(0.42, 1.71, -0.34);
  e.root.add(loaderHatch);
  const loaderRim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.028, 6, 16), steelMat);
  loaderRim.rotation.x = Math.PI / 2;
  loaderRim.position.set(0.42, 1.74, -0.34);
  e.root.add(loaderRim);

  // Rear deck slatted engine grilles + spare track links + horizontal rear muffler
  addEngineDeckGrilles(e.root, 1.17, -1.48, 0.48, 0.68, 0.44, darkMat);
  addSpareTrackRow(e.root, 0, 1.18, -1.78, 5, 0, 0, 0.84);
  addHorizontalRearMuffler(e.root, 0.8, -1.96, 1.56, 0.15, rustMat, steelMat);

  // Front & rear tow hooks + Notek headlamp + rear fender toolbox
  addTowHooks(e.root, 0.76, 0.76, 1.94, steelMat);
  addTowHooks(e.root, 0.74, 0.72, -1.94, steelMat);
  addNotekHeadlamp(e.root, -1.12, 1.2, 1.6, darkMat);
  addFenderTools(e.root, 1.14, 1.21, -1.32, darkMat);

  // Whip antenna on rear-right casemate roof corner
  addWhipAntenna(e.root, 0.8, 1.69, -0.92, 1.62);

  // Fixed casemate gun mount: extraordinarily long 7.5cm PaK 42 L/70 — NO muzzle brake!
  e.turret.position.set(0, 1.24, 0);
  e.root.add(e.turret);

  const breechJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.165, 0.56, 14), darkMat);
  breechJacket.rotation.x = Math.PI / 2;
  breechJacket.position.set(0.16, 0, 1.78);
  e.turret.add(breechJacket);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.128, 3.45, 14), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.16, 0, 3.22);
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  // Clean chamfered muzzle lip + dark bore (historically NO muzzle brake on L/70 (V))
  addMuzzleLipAndBore(barrelGroup, 0.16, 0, 4.95, 0.082, steelMat);

  e.muzzle.position.set(0.16, 0, 4.98);
  e.turret.add(e.muzzle);

  addCritterCommander(e.root, 'raccoon', 0.88, 1.9, -0.35, -0.35);
}

// ============================================================================
// 5. PANTHER AUSF. G — 2.0:1 55° Sloped Hull, Interleaved Wheels, Chin Mantlet, L/70
// ============================================================================
export function buildPantherG(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x8e835f, {
      camo: 'late_tri',
      roughness: 0.68,
      metalness: 0.22,
    })
  );
  const darkMat = e._track(makeStyledMaterial(0x5b553d, { roughness: 0.74, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x3a3f42, { roughness: 0.54, metalness: 0.48 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });

  // Authentic Panther Ausf. G hull: continuous straight sponson + steep 55° front glacis (2.0:1)
  const hullProfile = [
    [-2.05, 0.4],
    [1.72, 0.4],
    [2.18, 0.86], // Sharp sloped lower/upper nose seam
    [1.24, 1.46], // Steep 55° Panther glacis
    [-1.92, 1.46], // Flat engine deck
    [-2.18, 0.86], // Sloped rear plate
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.06), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Interleaved Schachtellaufwerk Panther suspension (8 overlapping large road wheels)
  addDetailedTrackRun(e, {
    trackX: 1.24,
    trackW: 0.46,
    length: 4.18,
    trackTopY: 1.14,
    wheelCount: 8,
    wheelR: 0.36,
    interleaved: true,
    fenderColor: 0x5b553d,
    wheelColor: 0x6f674c,
  });

  // Bow MG ball mount (Kugelblende) on the 55° glacis right side + driver armored periscope hood on left
  addBowMgBallMount(e.root, 0.54, 1.21, 1.62, steelMat, darkMat, -0.56);

  const driverPeriscope = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.22), darkMat);
  driverPeriscope.position.set(-0.46, 1.51, 1.16);
  driverPeriscope.castShadow = true;
  e.root.add(driverPeriscope);
  const periSlit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.04), slitMat);
  periSlit.position.set(-0.46, 1.52, 1.26);
  e.root.add(periSlit);

  // Driver & radio operator circular roof hatches
  for (const sx of [-0.5, 0.5]) {
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.05, 12), darkMat);
    hatch.position.set(sx, 1.48, 0.94);
    e.root.add(hatch);
  }

  // Heavy front & rear tow clevises protruding from the nose and rear transom seams
  addTowHooks(e.root, 0.78, 0.86, 2.22, steelMat);
  addTowHooks(e.root, 0.78, 0.86, -2.22, steelMat);
  for (const s of [-0.78, 0.78]) {
    const lugF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), darkMat);
    lugF.position.set(s, 0.86, 2.12);
    e.root.add(lugF);
    const lugR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), darkMat);
    lugR.position.set(s, 0.86, -2.12);
    e.root.add(lugR);
  }

  // Notek blackout headlamp on left front fender
  const lampPed = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.12), steelMat);
  lampPed.position.set(-1.16, 1.29, 1.76);
  e.root.add(lampPed);
  addNotekHeadlamp(e.root, -1.16, 1.36, 1.76, darkMat);

  // Side hull racks carrying spare track links (both rear sides) & cylindrical gun-cleaning rod tube (left)
  const trackLinkMat = makeStyledMaterial(0x31302d, { roughness: 0.88, metalness: 0.38 });
  for (const side of [-1, 1]) {
    // Upper sponson track hanger rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.1), steelMat);
    rail.position.set(side * 1.06, 1.42, -1.26);
    e.root.add(rail);

    // 3 hanging spare Panther track links per side
    for (let k = 0; k < 3; k++) {
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.26), trackLinkMat);
      link.position.set(side * 1.07, 1.32, -0.92 - k * 0.34);
      link.castShadow = true;
      e.root.add(link);
    }

    // Crisp hull-side Balkenkreuz forward of the spare track racks
    addBalkenkreuz(e.root, side * 1.045, 1.33, 0.42, 0.34, side > 0 ? 'right' : 'left');
  }

  // Iconic Panther cylindrical gun-cleaning rod tube strapped along left hull side
  const rodTube = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.48, 10), darkMat);
  rodTube.rotation.x = Math.PI / 2;
  rodTube.position.set(-1.09, 1.36, -0.05);
  rodTube.castShadow = true;
  e.root.add(rodTube);
  for (const cz of [-0.56, 0.0, 0.46]) {
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.05, 10), steelMat);
    clamp.rotation.x = Math.PI / 2;
    clamp.position.set(-1.09, 1.36, cz);
    e.root.add(clamp);
  }

  // Pioneer shovel & crowbar strapped neatly on right hull side
  const woodMat = makeStyledMaterial(0x7c5432, { roughness: 0.9 });
  const toolHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.15, 6), woodMat);
  toolHandle.rotation.x = Math.PI / 2;
  toolHandle.position.set(1.08, 1.37, -0.08);
  e.root.add(toolHandle);
  const toolBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.22), steelMat);
  toolBlade.position.set(1.08, 1.37, 0.56);
  e.root.add(toolBlade);

  // Classic Panther rear engine deck: 4 rectangular slatted grilles + twin circular armored fan domes
  addEngineDeckGrilles(e.root, 1.47, -0.96, 0.54, 0.62, 0.34, darkMat);
  addEngineDeckGrilles(e.root, 1.47, -1.79, 0.54, 0.56, 0.2, darkMat);

  for (const s of [-0.54, 0.54]) {
    // Raised armored fan dome (left side slightly taller for Ausf. G crew-heater housing)
    const domeH = s < 0 ? 0.14 : 0.09;
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, domeH, 14), darkMat);
    fan.position.set(s, 1.46 + domeH * 0.5, -1.42);
    fan.castShadow = true;
    e.root.add(fan);

    const meshCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12), slitMat);
    meshCap.position.set(s, 1.46 + domeH + 0.01, -1.42);
    e.root.add(meshCap);
  }

  // Central engine access hatch between the grilles
  const engineHatch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.88), darkMat);
  engineHatch.position.set(0, 1.47, -1.36);
  e.root.add(engineHatch);

  // Twin armored vertical rear exhaust stacks (with flame-damper jackets) & flanking rear stowage boxes
  for (const s of [-1, 1]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.68, 12), rustMat);
    stack.position.set(s * 0.34, 1.12, -2.18);
    stack.castShadow = true;
    e.root.add(stack);

    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.32, 12), darkMat);
    shroud.position.set(s * 0.34, 0.96, -2.18);
    e.root.add(shroud);

    const stauBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.28), darkMat);
    stauBox.position.set(s * 0.82, 1.06, -2.14);
    stauBox.castShadow = true;
    e.root.add(stauBox);

    const stauLid = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.31), darkMat);
    stauLid.position.set(s * 0.82, 1.29, -2.14);
    e.root.add(stauLid);
  }

  // Whip antenna on rear-left engine deck corner
  addWhipAntenna(e.root, -0.86, 1.46, -1.82, 1.72);

  // Iconic Panther Ausf. G angled hexagonal turret (narrower front, sloped side walls)
  e.turret.position.set(0, 1.46, 0.08);
  e.root.add(e.turret);

  const tBot = [
    [-0.64, -1.16],
    [0.64, -1.16],
    [0.92, 0.16],
    [0.68, 1.04],
    [-0.68, 1.04],
    [-0.92, 0.16],
  ];
  const tTop = [
    [-0.48, -1.04],
    [0.48, -1.04],
    [0.68, 0.14],
    [0.54, 0.92],
    [-0.54, 0.92],
    [-0.68, 0.14],
  ];
  const tHeight = 0.82;
  const tMesh = new THREE.Mesh(withPlanarUVs(createLoftedArmorGeo(tBot, tTop, tHeight)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Crisp Balkenkreuz emblems flush on the sloped Panther turret cheeks
  addSlopedFaceBalkenkreuz(e.turret, tBot[1], tBot[2], tTop[1], tTop[2], tHeight, 1, 0.42);
  addSlopedFaceBalkenkreuz(e.turret, tBot[5], tBot[0], tTop[5], tTop[0], tHeight, -1, 0.42);

  // Authentic Ausf. G rounded "chin" gun mantlet (curved cylinder + flat lower chin) + coax MG & sight
  const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.28, 16), darkMat);
  mantlet.rotation.z = Math.PI / 2;
  mantlet.position.set(0, 0.42, 1.08);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const chin = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 0.32), darkMat);
  chin.position.set(0, 0.18, 1.12);
  chin.castShadow = true;
  e.turret.add(chin);

  // Coaxial MG34 port & binocular gunner sight apertures on the mantlet
  const coaxPort = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.16, 8), steelMat);
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(0.32, 0.44, 1.44);
  e.turret.add(coaxPort);

  for (const ox of [-0.36, -0.24]) {
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 8), slitMat);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(ox, 0.48, 1.44);
    e.turret.add(optic);
  }

  // Turret corner lifting lugs (4 hooks on roof corners) + roof ventilator dome
  for (const [lx, lz] of [[-0.44, -0.96], [0.44, -0.96], [-0.48, 0.8], [0.48, 0.8]]) {
    const lug = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 10), steelMat);
    lug.position.set(lx, 0.85, lz);
    e.turret.add(lug);
  }

  const ventFan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.07, 12), darkMat);
  ventFan.position.set(0.18, 0.85, 0.28);
  e.turret.add(ventFan);

  // Rear circular turret escape hatch on sloped rear turret wall
  const rearHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.06, 14), darkMat);
  rearHatch.rotation.x = Math.PI / 2 + 0.15;
  rearHatch.position.set(0, 0.42, -1.11);
  e.turret.add(rearHatch);

  const hatchHinge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.06), steelMat);
  hatchHinge.position.set(0.22, 0.42, -1.12);
  e.turret.add(hatchHinge);

  // Commander cupola with periscope ring & AA MG rail
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.22, 14), darkMat);
  cupola.position.set(-0.28, 0.9, -0.32);
  cupola.castShadow = true;
  e.turret.add(cupola);
  addCupolaDetails(e.turret, -0.28, 0.9, -0.32, 0.35, 0.22, darkMat, slitMat, 7);

  // Long slender 7.5cm KwK 42 L/70 + armored collar + double-baffle muzzle brake
  const gunCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.44, 14), darkMat);
  gunCollar.rotation.x = Math.PI / 2;
  gunCollar.position.set(0, 0.44, 1.38);
  e.turret.add(gunCollar);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.132, 3.35, 14), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.44, 2.75);
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0.44, 4.46, 1.0, steelMat);
  e.muzzle.position.set(0, 0.44, 4.68);
  e.turret.add(e.muzzle);

  addCritterCommander(e.turret, 'raccoon', 0.95, 1.18, -0.32, -0.28);
}
