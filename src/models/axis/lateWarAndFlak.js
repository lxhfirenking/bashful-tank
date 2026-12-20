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

// ============================================================================
// INTERNAL KV-2-GRADE DETAILING HELPERS FOR LATE-WAR, FLAK & BLUEPRINT VEHICLES
// ============================================================================

/**
 * Generates clean triplanar/box-projected UVs for non-indexed lofted armor geometry
 * so procedural WWII camo textures wrap seamlessly across sloped turrets & casemates.
 */
function withBoxUVs(geo, scale = 0.34) {
  if (geo.attributes.uv) return geo;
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
 * Computes the midpoint and outward unit normal of a quad face from createLoftedArmorGeo
 * (b0 -> b1 along bottom at yBase, t0 -> t1 along top at yBase + height).
 */
function quadFaceFrame(b0, b1, t0, t1, yBase = 0, height = 1, u = 0.5, v = 0.5) {
  const pB = new THREE.Vector3(
    b0[0] + (b1[0] - b0[0]) * u,
    yBase,
    b0[1] + (b1[1] - b0[1]) * u
  );
  const pT = new THREE.Vector3(
    t0[0] + (t1[0] - t0[0]) * u,
    yBase + height,
    t0[1] + (t1[1] - t0[1]) * u
  );
  const point = pB.clone().lerp(pT, v);

  const edgeHoriz = new THREE.Vector3(b1[0] - b0[0], 0, b1[1] - b0[1]);
  const edgeUp = new THREE.Vector3(pT.x - pB.x, pT.y - pB.y, pT.z - pB.z);
  const normal = new THREE.Vector3().crossVectors(edgeUp, edgeHoriz).normalize();
  return { point, normal, tangent: edgeHoriz.normalize() };
}

/**
 * Aligns a crisp Balkenkreuz emblem flush onto an arbitrary sloped armor face.
 */
function placeEmblemOnFace(parent, frame, size, offset = 0.018) {
  const pos = frame.point.clone().addScaledVector(frame.normal, offset);
  const emblem = addBalkenkreuz(parent, pos.x, pos.y, pos.z, size, 'front');

  const n = frame.normal.clone().normalize();
  const upRef = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(upRef, n);
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  else right.normalize();
  const trueUp = new THREE.Vector3().crossVectors(n, right).normalize();

  const basis = new THREE.Matrix4().makeBasis(right, trueUp, n);
  emblem.quaternion.setFromRotationMatrix(basis);
  return emblem;
}

/**
 * Mounts an addSpareTrackRow flush onto a sloped armor wall with a steel hanging rail.
 */
function placeSpareTrackOnFace(parent, frame, count, scale = 1, steelMat = null, offset = 0.042) {
  const pos = frame.point.clone().addScaledVector(frame.normal, offset);
  const row = addSpareTrackRow(parent, pos.x, pos.y, pos.z, count, 0, 0, scale);

  const n = frame.normal.clone().normalize();
  const upRef = new THREE.Vector3(0, 1, 0);
  const rowDir = new THREE.Vector3().crossVectors(upRef, n);
  if (rowDir.lengthSq() < 1e-4) rowDir.set(1, 0, 0);
  else rowDir.normalize();
  const zAxis = new THREE.Vector3().crossVectors(rowDir, n).normalize();

  const basis = new THREE.Matrix4().makeBasis(rowDir, n, zAxis);
  row.quaternion.setFromRotationMatrix(basis);

  if (steelMat) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(count * 0.29 * scale + 0.06, 0.04 * scale, 0.055 * scale),
      steelMat
    );
    bar.position.set(0, 0.015 * scale, -0.1 * scale);
    row.add(bar);
  }
  return row;
}

/**
 * Heavy German circular armored radiator fan dome with outer bolted ring,
 * recessed dark cavity, radial spokes, and central fan hub.
 */
function addCircularFanDome(parent, x, y, z, radius, bodyMat, darkMat, steelMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const outerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.05, 0.07, 16),
    darkMat
  );
  g.add(outerRing);

  const cavity = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, 0.075, 14),
    makeStyledMaterial(0x1b1e1c, { roughness: 0.94 })
  );
  cavity.position.y = 0.005;
  g.add(cavity);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.62, 0.035, 0.045),
      steelMat
    );
    spoke.rotation.y = (i * Math.PI) / 4;
    spoke.position.y = 0.032;
    g.add(spoke);
  }

  const centerHub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.24, radius * 0.28, 0.06, 10),
    bodyMat
  );
  centerHub.position.y = 0.03;
  g.add(centerHub);

  parent.add(g);
  return g;
}

/**
 * Adds a ring of armored cupola periscope hoods + top hatch rim around a German cupola.
 */
function addCupolaDetails(parent, x, y, z, radius, height, bodyMat, slitMat, count = 7) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.9, 0.034, 6, 16),
    bodyMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height * 0.5;
  g.add(rim);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.22;
    const bx = Math.sin(a) * (radius * 0.95);
    const bz = Math.cos(a) * (radius * 0.95);

    const block = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.072), bodyMat);
    block.position.set(bx, 0.02, bz);
    block.rotation.y = a;
    g.add(block);

    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.084), slitMat);
    slit.position.set(bx, 0.02, bz);
    slit.rotation.y = a;
    g.add(slit);
  }

  parent.add(g);
  return g;
}

/**
 * Adds a spherical German Kugelblende bow MG ball mount + MG34 barrel.
 */
function addBowMgBallMount(parent, x, y, z, steelMat, collarMat, tiltX = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.145, 0.09, 12), collarMat);
  collar.rotation.x = Math.PI / 2 + tiltX;
  g.add(collar);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), steelMat);
  ball.position.z = 0.035;
  g.add(ball);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.38, 8), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.22;
  g.add(barrel);

  parent.add(g);
  return g;
}

/**
 * Heavy cast tow clevis brackets paired with addTowHooks shackles.
 */
function addHeavyTowShackles(parent, halfSpanX, y, z, mat, dirZ = 1, scale = 1) {
  addTowHooks(parent, halfSpanX, y, z + dirZ * 0.07 * scale, mat);
  for (const s of [-1, 1]) {
    const clevis = new THREE.Mesh(
      new THREE.BoxGeometry(0.15 * scale, 0.19 * scale, 0.22 * scale),
      mat
    );
    clevis.position.set(s * halfSpanX, y + 0.01 * scale, z - dirZ * 0.05 * scale);
    parent.add(clevis);
  }
}

/**
 * Bolted circular escape or crew roof hatch with hinge and grab handle.
 */
function addCircularHatch(parent, x, y, z, radius, bodyMat, darkMat, steelMat, normalAxis = 'y') {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, 0.075, 16), darkMat);
  g.add(rim);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 0.92, 0.055, 16), bodyMat);
  lid.position.y = 0.042;
  g.add(lid);

  const hinge = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.55, 0.065, 0.085), steelMat);
  hinge.position.set(0, 0.042, -radius * 0.92);
  g.add(hinge);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.45, 0.038, 0.042), steelMat);
  handle.position.set(0, 0.082, radius * 0.48);
  g.add(handle);

  if (normalAxis === '-z') g.rotation.x = -Math.PI / 2;
  else if (normalAxis === '+z') g.rotation.x = Math.PI / 2;

  parent.add(g);
  return g;
}

/**
 * Armored roof ventilator mushroom dome.
 */
function addRoofVentilator(parent, x, y, z, radius, mat) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 1.04, 0.065, 12), mat);
  base.position.set(x, y + 0.032, z);
  parent.add(base);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
    mat
  );
  cap.position.set(x, y + 0.052, z);
  parent.add(cap);
}

/**
 * Heavy cast roof lifting lug / crane hook eye.
 */
function addLiftingHook(parent, x, y, z, mat, rotY = 0, scale = 1) {
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.062 * scale, 0.02 * scale, 6, 10), mat);
  hook.position.set(x, y + 0.045 * scale, z);
  hook.rotation.y = rotY;
  parent.add(hook);
  return hook;
}

/**
 * Armored Rommelkiste rear turret stowage bin with beveled rain lid & latches.
 */
function addRommelkiste(parent, y, z, w, h, d, bodyMat, steelMat) {
  const g = new THREE.Group();
  g.position.set(0, y, z);

  const bin = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  bin.castShadow = true;
  g.add(bin);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.055, d + 0.05), bodyMat);
  lid.position.y = h * 0.5 + 0.01;
  g.add(lid);

  for (const sx of [-w * 0.34, 0, w * 0.34]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.48, 0.042), steelMat);
    latch.position.set(sx, 0.04, -d * 0.5 - 0.015);
    g.add(latch);
  }

  parent.add(g);
  return g;
}

/**
 * Horizontal WWII German rear cylindrical exhaust muffler with mounting straps & inlet elbows.
 */
function addHorizontalRearMuffler(parent, y, z, length, radius, rustMat, steelMat) {
  const g = new THREE.Group();
  g.position.set(0, y, z);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 14), rustMat);
  drum.rotation.z = Math.PI / 2;
  drum.castShadow = true;
  g.add(drum);

  for (const s of [-1, 1]) {
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.1, radius * 1.1, 0.06, 12),
      steelMat
    );
    strap.rotation.z = Math.PI / 2;
    strap.position.x = s * (length * 0.34);
    g.add(strap);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.24, 8), rustMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s * (length * 0.24), 0.02, 0.12);
    g.add(pipe);
  }

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.22, 8), rustMat);
  spout.rotation.z = 0.55;
  spout.position.set(-length * 0.46, -radius * 0.72, -0.02);
  g.add(spout);

  parent.add(g);
  return g;
}

/**
 * Chamfered heavy muzzle collar + dark recessed bore for guns without a muzzle brake.
 */
function addMuzzleLipAndBore(parent, x, y, z, radius, steelMat, collarLen = 0.12) {
  const lip = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.16, radius * 1.08, collarLen, 16),
    steelMat
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.set(x, y, z - collarLen * 0.42);
  parent.add(lip);

  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.78, 14),
    makeStyledMaterial(0x111111, { roughness: 0.95 })
  );
  bore.position.set(x, y, z + collarLen * 0.1);
  parent.add(bore);
}

/**
 * Spare German road wheel lying flat on a fender with tire, painted rim, hub & hold-down clamp.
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

// ============================================================================
// 1. TIGER I AUSF. E (Pz.Kpfw. VI) — 8.8cm KwK 36 L/56 Heavy Tank
// ============================================================================

export function buildTiger1E(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x91835e, { camo: 'late_tri', roughness: 0.68, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x5e543b, { roughness: 0.74, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x383d3f, { roughness: 0.54, metalness: 0.48 });
  const rustMat = makeStyledMaterial(0x6b452f, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });
  const woodMat = makeStyledMaterial(0x7c5432, { roughness: 0.9 });

  // Unmistakable wide, boxy ~1.72:1 Tiger I hull (Length ~4.45, Width ~2.46 hull / ~3.28 across tracks)
  // Distinct stepped lower glacis + vertical 100mm driver front plate!
  const hullProfile = [
    [-2.14, 0.4],
    [1.9, 0.4],
    [2.24, 0.86], // Angled lower front hull nose
    [1.72, 1.0], // Flat stepped glacis deck (carries spare track row)
    [1.66, 1.44], // Classic vertical 100mm Tiger I driver front plate
    [-2.14, 1.44], // Flat boxy Tiger I roof & engine deck
    [-2.22, 0.88], // Nearly vertical rear armored transom
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.46), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Wide interleaved Tiger I Schachtellaufwerk track run (8 large overlapping road wheels, wide 0.56 tracks)
  addDetailedTrackRun(e, {
    trackX: 1.36,
    trackW: 0.56,
    length: 4.38,
    trackTopY: 1.14,
    wheelCount: 8,
    wheelR: 0.37,
    interleaved: true,
    fenderColor: 0x5e543b,
    wheelColor: 0x6f6548,
  });

  // Stepped lower front glacis spare track row + steel retaining bar
  const frontTracks = addSpareTrackRow(e.root, 0, 0.98, 1.98, 6, 0.26, 0, 1.0);
  const trackRetainer = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.045, 0.05), steelMat);
  trackRetainer.position.set(0, 0.045, 0);
  frontTracks.add(trackRetainer);

  // Heavy cast front & rear Tiger I tow shackles
  addHeavyTowShackles(e.root, 0.94, 0.84, 2.22, steelMat, 1, 1.06);
  addHeavyTowShackles(e.root, 0.94, 0.88, -2.2, steelMat, -1, 1.06);

  // Vertical 100mm driver front plate: recessed armored driver visor slit (left) & bow MG34 ball mount (right)
  const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.16), darkMat);
  visorFrame.position.set(-0.66, 1.24, 1.69);
  visorFrame.castShadow = true;
  e.root.add(visorFrame);

  const visorBrow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.055, 0.2), steelMat);
  visorBrow.position.set(-0.66, 1.34, 1.71);
  e.root.add(visorBrow);

  const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.048, 0.18), slitMat);
  visorSlit.position.set(-0.66, 1.23, 1.71);
  e.root.add(visorSlit);

  addBowMgBallMount(e.root, 0.66, 1.22, 1.69, steelMat, darkMat, 0);

  // Central Notek blackout headlamp on upper hull front edge (iconic late Tiger I Ausf. E placement)
  const lampPed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.14), steelMat);
  lampPed.position.set(0, 1.47, 1.64);
  e.root.add(lampPed);
  addNotekHeadlamp(e.root, 0, 1.54, 1.66, darkMat);

  // Driver & radio operator circular roof hatches + armored front mudflap guards
  for (const sx of [-0.64, 0.64]) {
    addCircularHatch(e.root, sx, 1.46, 1.28, 0.25, mainMat, darkMat, steelMat, 'y');
  }

  // Side sponson pioneer tools, tow cable rail, and crisp hull-side Balkenkreuz emblems
  for (const side of [-1, 1]) {
    addBalkenkreuz(e.root, side * 1.245, 1.26, 0.46, 0.36, side > 0 ? 'right' : 'left');

    // Heavy armored tow cable draped neatly along upper hull deck edge
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.75, 8), steelMat);
    cable.rotation.x = Math.PI / 2;
    cable.position.set(side * 1.12, 1.47, -0.08);
    e.root.add(cable);
  }
  addFenderTools(e.root, 1.32, 1.34, -0.58, darkMat);

  // Classic Tiger I rear engine deck: twin circular armored fan grilles + slatted cooling vents + central hatch
  for (const sx of [-0.64, 0.64]) {
    addCircularFanDome(e.root, sx, 1.45, -1.72, 0.3, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.45, -1.24, 0.64, 0.74, 0.34, darkMat);

  const engineHatch = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.92), darkMat);
  engineHatch.position.set(0, 1.46, -1.5);
  e.root.add(engineHatch);

  // Iconic Tiger I twin vertical cylindrical rear exhaust mufflers with curved armored heat shields
  for (const s of [-0.62, 0.62]) {
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.92, 14), rustMat);
    muffler.position.set(s, 1.0, -2.28);
    muffler.castShadow = true;
    e.root.add(muffler);

    const heatShield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.78, 14, 1, true, Math.PI * 0.45, Math.PI * 1.1),
      darkMat
    );
    heatShield.position.set(s, 0.98, -2.28);
    heatShield.castShadow = true;
    e.root.add(heatShield);

    const exTip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.22, 8), rustMat);
    exTip.position.set(s, 1.48, -2.28);
    exTip.rotation.x = -0.32;
    e.root.add(exTip);
  }

  // Rear heavy jack, wooden jack block & coiled rear tow cable on transom center
  const jackBlock = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.16), woodMat);
  jackBlock.position.set(-0.22, 1.18, -2.24);
  e.root.add(jackBlock);

  const jackBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.14), steelMat);
  jackBody.position.set(0.18, 0.96, -2.28);
  e.root.add(jackBody);

  const rearCable = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 14), steelMat);
  rearCable.position.set(0, 0.72, -2.26);
  e.root.add(rearCable);

  // Whip antenna on rear-right hull corner
  addWhipAntenna(e.root, 1.08, 1.44, -1.94, 1.66);

  // ICONIC HORSESHOE / U-SHAPED CYLINDRICAL TIGER I TURRET
  e.turret.position.set(0, 1.44, 0.14);
  e.root.add(e.turret);

  // 12-vertex convex horseshoe profile ordered in strictly increasing atan2(z, x) for outward normals
  const tBot = [
    [-0.74, -0.84], // 0: rear-left curve
    [-0.38, -1.04], // 1: rear-left-center
    [0.38, -1.04],  // 2: rear-right-center
    [0.74, -0.84],  // 3: rear-right curve
    [1.0, -0.46],   // 4: right-rear flank
    [1.06, 0.18],   // 5: right mid flank
    [0.96, 0.72],   // 6: right front cheek
    [0.74, 1.02],   // 7: front-right corner
    [-0.74, 1.02],  // 8: front-left corner
    [-0.96, 0.72],  // 9: left front cheek
    [-1.06, 0.18],  // 10: left mid flank
    [-1.0, -0.46],  // 11: left-rear flank
  ];
  const tTop = tBot.map(([x, z]) => [x * 0.94, z * 0.94]);
  const tHeight = 0.84;

  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, tHeight), 0.32), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Crisp Balkenkreuz emblems flush on left & right horseshoe turret flanks
  const rightFlank = quadFaceFrame(tBot[4], tBot[5], tTop[4], tTop[5], 0, tHeight, 0.52, 0.52);
  placeEmblemOnFace(e.turret, rightFlank, 0.4, 0.018);

  const leftFlank = quadFaceFrame(tBot[10], tBot[11], tTop[10], tTop[11], 0, tHeight, 0.48, 0.52);
  placeEmblemOnFace(e.turret, leftFlank, 0.4, 0.018);

  // Side turret vision ports (left & right forward cheeks) + right-rear circular escape hatch
  for (const side of [-1, 1]) {
    const portVisor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.22), darkMat);
    portVisor.position.set(side * 1.02, 0.46, 0.42);
    portVisor.rotation.y = side * 0.18;
    e.turret.add(portVisor);

    const portSlit = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.038, 0.14), slitMat);
    portSlit.position.set(side * 1.02, 0.46, 0.42);
    portSlit.rotation.y = side * 0.18;
    e.turret.add(portSlit);
  }

  const escapeHatch = addCircularHatch(e.turret, 0.9, 0.42, -0.64, 0.24, mainMat, darkMat, steelMat, 'y');
  escapeHatch.rotation.set(0, -0.95, -Math.PI / 2);

  // Iconic rear Rommelkiste stowage bin strapped onto rounded turret rear
  addRommelkiste(e.turret, 0.44, -1.22, 1.18, 0.48, 0.42, darkMat, steelMat);

  // Tall cylindrical Tiger I commander cupola with 7 periscope slits
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.28, 16), darkMat);
  cupola.position.set(-0.44, 0.96, -0.24);
  cupola.castShadow = true;
  e.turret.add(cupola);
  addCupolaDetails(e.turret, -0.44, 0.96, -0.24, 0.37, 0.28, darkMat, slitMat, 7);

  // Loader circular hatch + armored roof ventilator + 3 turret lifting hooks
  addCircularHatch(e.turret, 0.42, 0.86, 0.14, 0.25, mainMat, darkMat, steelMat, 'y');
  addRoofVentilator(e.turret, 0.04, 0.84, 0.56, 0.16, darkMat);
  for (const [lx, lz] of [[-0.58, 0.78], [0.58, 0.78], [0, -0.82]]) {
    addLiftingHook(e.turret, lx, 0.84, lz, steelMat, Math.PI / 2, 0.95);
  }

  // Twin triple-barrel Nebelwurfgerät smoke dischargers on turret front cheeks
  addSmokeDischargers(e.turret, 0.96, 0.62, 0.74, steelMat);

  // Wide external flat Tiger I gun mantlet with horizontal reinforced armor rib, sight holes & coax MG34
  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.26), darkMat);
  mantlet.position.set(0, 0.44, 1.08);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const mantletRib = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.12), mainMat);
  mantletRib.position.set(0, 0.44, 1.2);
  e.turret.add(mantletRib);

  const coaxMg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.3, 8), steelMat);
  coaxMg.rotation.x = Math.PI / 2;
  coaxMg.position.set(0.36, 0.44, 1.3);
  e.turret.add(coaxMg);

  for (const ox of [-0.42, -0.28]) {
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 8), slitMat);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(ox, 0.48, 1.24);
    e.turret.add(optic);
  }

  // Clean two-section stepped 8.8cm KwK 36 L/56 barrel + heavy armored sleeve + double-baffle muzzle brake
  const barrelSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.21, 0.56, 16), darkMat);
  barrelSleeve.rotation.x = Math.PI / 2;
  barrelSleeve.position.set(0, 0.44, 1.38);
  barrelSleeve.castShadow = true;
  e.turret.add(barrelSleeve);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.164, 1.46, 16), steelMat);
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.set(0, 0.44, 2.28);
  barrelRear.castShadow = true;
  barrelGroup.add(barrelRear);

  const stepRing = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.145, 0.08, 14), darkMat);
  stepRing.rotation.x = Math.PI / 2;
  stepRing.position.set(0, 0.44, 3.02);
  barrelGroup.add(stepRing);

  const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.124, 1.46, 16), steelMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0, 0.44, 3.74);
  barrelFront.castShadow = true;
  barrelGroup.add(barrelFront);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0.44, 4.54, 1.15, steelMat);

  e.muzzle.position.set(0, 0.44, 4.8);
  e.turret.add(e.muzzle);

  // Badger commander peeking from Tiger I commander cupola
  addCritterCommander(e.turret, 'badger', 1.02, 1.24, -0.24, -0.44);
}

// ============================================================================
// 2. FERDINAND / ELEFANT (Sd.Kfz. 184) — 8.8cm PaK 43/2 L/71 Casemate Heavy TD
// ============================================================================

export function buildFerdinand(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x887653, { camo: 'autumn_ambush', roughness: 0.7, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x574c36, { roughness: 0.76, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x373c3d, { roughness: 0.54, metalness: 0.48 });
  const rustMat = makeStyledMaterial(0x6b452f, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });

  // Authentic Porsche Tiger (P) hull (Length ~4.75, Width ~2.40) with front driver bay & mid-front engine deck
  const hullProfile = [
    [-2.32, 0.4],
    [2.12, 0.4],
    [2.38, 0.88], // Angled Porsche lower glacis
    [2.16, 1.04], // Front nose ledge
    [1.76, 1.42], // Steep heavy bolted 200mm front glacis
    [-2.24, 1.42], // Long flat hull deck
    [-2.38, 0.86],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.38), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Porsche Tiger (P) suspension: 6 twin-bogie road wheels + prominent rear electric drive sprockets
  addDetailedTrackRun(e, {
    trackX: 1.38,
    trackW: 0.52,
    length: 4.68,
    trackTopY: 1.12,
    wheelCount: 6,
    wheelR: 0.34,
    rearDrive: true,
    interleaved: false,
    fenderColor: 0x574c36,
    wheelColor: 0x675b42,
  });

  // Extra prominent rear Porsche electric-drive sprocket gear rings
  for (const side of [-1, 1]) {
    const driveGear = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 6, 14), steelMat);
    driveGear.rotation.y = Math.PI / 2;
    driveGear.position.set(side * 1.66, 0.69, -2.06);
    e.root.add(driveGear);
  }

  // Heavy bolted 200mm front appliqué glacis plate + crisp rows of hex armor bolts
  const glacisSlope = Math.atan2(2.16 - 1.76, 1.42 - 1.04); // ~0.81 rad
  const applique = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.5, 0.11), darkMat);
  applique.position.set(0, 1.24, 2.0);
  applique.rotation.x = -glacisSlope;
  applique.castShadow = true;
  e.root.add(applique);

  for (let i = -3; i <= 3; i++) {
    for (const [dy, dz] of [[-0.14, 0.15], [0.14, -0.14]]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 6), steelMat);
      bolt.rotation.x = Math.PI / 2 - glacisSlope;
      bolt.position.set(i * 0.31, 1.24 + dy, 2.04 + dz);
      e.root.add(bolt);
    }
  }

  // Elefant bow MG34 ball mount (right) & armored driver visor hood (left) on front glacis
  addBowMgBallMount(e.root, 0.64, 1.25, 2.02, steelMat, darkMat, -glacisSlope * 0.7);

  const driverVisor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.16), mainMat);
  driverVisor.position.set(-0.62, 1.32, 1.92);
  driverVisor.rotation.x = -glacisSlope;
  e.root.add(driverVisor);
  const driverSlit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.18), slitMat);
  driverSlit.position.set(-0.62, 1.32, 1.93);
  driverSlit.rotation.x = -glacisSlope;
  e.root.add(driverSlit);

  // Driver & radio operator roof hatches ahead of mid-front engine bay
  for (const sx of [-0.58, 0.58]) {
    addCircularHatch(e.root, sx, 1.44, 1.46, 0.24, mainMat, darkMat, steelMat, 'y');
  }

  // Heavy front & rear tow shackles + Notek headlamp on front-left nose
  addHeavyTowShackles(e.root, 0.88, 0.86, 2.38, steelMat, 1, 1.06);
  addHeavyTowShackles(e.root, 0.88, 0.84, -2.36, steelMat, -1, 1.06);
  addNotekHeadlamp(e.root, -1.04, 1.32, 2.14, darkMat);

  // ICONIC MID-FRONT ENGINE DECK COOLING GRILLES AHEAD OF THE REAR CASEMATE!
  addEngineDeckGrilles(e.root, 1.43, 0.88, 0.58, 0.86, 0.38, darkMat);
  addEngineDeckGrilles(e.root, 1.43, 0.36, 0.58, 0.86, 0.38, darkMat);

  // Raised armored cooling intake cowls & mid-hull exhaust stubs beside engine bay
  const engineSpine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.04), darkMat);
  engineSpine.position.set(0, 1.45, 0.62);
  e.root.add(engineSpine);

  for (const side of [-1, 1]) {
    const exhaustStub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.42, 10), rustMat);
    exhaustStub.rotation.x = Math.PI / 2;
    exhaustStub.position.set(side * 1.24, 1.32, 0.58);
    e.root.add(exhaustStub);
  }

  // ICONIC TOWERING, BOXY REAR-MOUNTED SLOPED FERDINAND/ELEFANT CASEMATE SUPERSTRUCTURE
  const cBot = [
    [-1.18, -2.18], // 0: rear-left
    [1.18, -2.18],  // 1: rear-right
    [1.18, 0.08],   // 2: front-right (casemate starts far aft behind engine bay!)
    [-1.18, 0.08],  // 3: front-left
  ];
  const cTop = [
    [-0.96, -1.96],
    [0.96, -1.96],
    [0.96, -0.14],
    [-0.96, -0.14],
  ];
  const cHeight = 1.12;
  const cBaseY = 1.4;
  const casemate = new THREE.Mesh(
    withBoxUVs(createLoftedArmorGeo(cBot, cTop, cHeight), 0.3),
    mainMat
  );
  casemate.position.y = cBaseY;
  casemate.castShadow = true;
  casemate.receiveShadow = true;
  e.root.add(casemate);

  // Crisp Balkenkreuz emblems flush on both sloped rear-mounted casemate side walls
  const rightSideFwd = quadFaceFrame(cBot[1], cBot[2], cTop[1], cTop[2], cBaseY, cHeight, 0.68, 0.54);
  placeEmblemOnFace(e.root, rightSideFwd, 0.46, 0.02);

  const leftSideFwd = quadFaceFrame(cBot[3], cBot[0], cTop[3], cTop[0], cBaseY, cHeight, 0.32, 0.54);
  placeEmblemOnFace(e.root, leftSideFwd, 0.46, 0.02);

  // Spare track links hung neatly along aft half of both sloped casemate sides
  const rightSideAft = quadFaceFrame(cBot[1], cBot[2], cTop[1], cTop[2], cBaseY, cHeight, 0.28, 0.48);
  placeSpareTrackOnFace(e.root, rightSideAft, 3, 0.96, steelMat, 0.042);

  const leftSideAft = quadFaceFrame(cBot[3], cBot[0], cTop[3], cTop[0], cBaseY, cHeight, 0.72, 0.48);
  placeSpareTrackOnFace(e.root, leftSideAft, 3, 0.96, steelMat, 0.042);

  // Rear circular ammo-loading & escape hatch flush on sloped rear casemate wall
  const rearSlopeAngle = Math.atan2(0.22, cHeight);
  const rearEscape = addCircularHatch(e.root, 0, 1.94, -2.08, 0.36, mainMat, darkMat, steelMat, '-z');
  rearEscape.rotation.x = -Math.PI / 2 + rearSlopeAngle;

  // Rear climbing grab rungs beside escape hatch
  for (const ry of [1.62, 1.92, 2.22]) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.08), steelMat);
    rung.position.set(0.66, ry, -2.14 + (ry - cBaseY) * 0.19);
    e.root.add(rung);
  }

  // Elefant commander cupola on casemate roof + gunner periscope hood + loader hatches + lifting hooks + antenna
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.22, 14), darkMat);
  cupola.position.set(-0.34, 2.61, -0.66);
  cupola.castShadow = true;
  e.root.add(cupola);
  addCupolaDetails(e.root, -0.34, 2.61, -0.66, 0.35, 0.22, darkMat, slitMat, 7);

  addCircularHatch(e.root, 0.38, 2.54, -0.66, 0.26, mainMat, darkMat, steelMat, 'y');
  addRoofVentilator(e.root, 0.0, 2.52, -1.46, 0.18, darkMat);

  // Gunner's scissor-periscope roof hood forward-left of gun centerline
  const gunSight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), darkMat);
  gunSight.position.set(-0.46, 2.58, -0.24);
  e.root.add(gunSight);
  const sightGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.04), slitMat);
  sightGlass.position.set(-0.46, 2.59, -0.12);
  e.root.add(sightGlass);

  for (const [lx, lz] of [[-0.82, -0.26], [0.82, -0.26], [-0.82, -1.82], [0.82, -1.82]]) {
    addLiftingHook(e.root, lx, 2.52, lz, steelMat, Math.PI / 4, 1.0);
  }
  addWhipAntenna(e.root, 0.86, 2.52, -1.82, 1.72);

  // Bolted heavy round/conical armored mantlet collar on the tall casemate front wall
  const mantletFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.2, 18), darkMat);
  mantletFlange.rotation.x = Math.PI / 2;
  mantletFlange.position.set(0, 1.98, 0.04);
  mantletFlange.castShadow = true;
  e.root.add(mantletFlange);

  // Ring of 8 massive hex bolts around the bolted Ferdinand mantlet collar
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2;
    const mBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 6), steelMat);
    mBolt.rotation.x = Math.PI / 2;
    mBolt.position.set(Math.cos(a) * 0.41, 1.98 + Math.sin(a) * 0.41, 0.14);
    e.root.add(mBolt);
  }

  const mantletCone = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.38, 0.56, 16), darkMat);
  mantletCone.rotation.x = Math.PI / 2;
  mantletCone.position.set(0, 1.98, 0.34);
  mantletCone.castShadow = true;
  e.root.add(mantletCone);

  // Fixed casemate turret contract + extraordinarily long stepped 8.8cm PaK 43/2 L/71 barrel
  e.turret.position.set(0, 1.98, 0);
  e.root.add(e.turret);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.174, 1.88, 16), steelMat);
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.set(0, 0, 1.38);
  barrelRear.castShadow = true;
  barrelGroup.add(barrelRear);

  const stepCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.152, 0.1, 14), darkMat);
  stepCollar.rotation.x = Math.PI / 2;
  stepCollar.position.set(0, 0, 2.34);
  barrelGroup.add(stepCollar);

  const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.124, 2.34, 16), steelMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0, 0, 3.52);
  barrelFront.castShadow = true;
  barrelGroup.add(barrelFront);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0, 4.74, 1.15, steelMat);

  e.muzzle.position.set(0, 0, 5.0);
  e.turret.add(e.muzzle);

  // Raccoon commander peeking from Elefant cupola
  addCritterCommander(e.root, 'raccoon', 0.96, 2.86, -0.66, -0.34);
}

// ============================================================================
// 3. FLAKPANZER IV "WIRBELWIND" — Quad 2cm Flakvierling 38 AA Tank
// ============================================================================

export function buildWirbelwind(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x968760, { camo: 'late_tri', roughness: 0.7, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x665b40, { roughness: 0.74, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x3a3f44, { roughness: 0.56, metalness: 0.46 });
  const gunMetalMat = makeStyledMaterial(0x282c30, { roughness: 0.48, metalness: 0.54 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });
  const innerTurretMat = makeStyledMaterial(0x2e312e, { roughness: 0.88, metalness: 0.24 });
  innerTurretMat.side = THREE.BackSide;

  // Authentic Panzer IV hull (Length ~3.62)
  const hullProfile = [
    [-1.72, 0.36],
    [1.56, 0.36],
    [1.8, 0.68],
    [1.72, 0.9],
    [1.22, 0.98],
    [1.16, 1.32], // Vertical Panzer IV driver plate
    [-1.66, 1.32], // Squared-off Panzer IV engine deck
    [-1.8, 0.78],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.84), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // 8 small Panzer IV road wheels + 4 return rollers
  addDetailedTrackRun(e, {
    trackX: 1.12,
    trackW: 0.4,
    length: 3.56,
    trackTopY: 1.02,
    wheelCount: 8,
    wheelR: 0.21,
    returnRollers: 4,
    fenderColor: 0x665b40,
    wheelColor: 0x665b40,
  });

  // Front glacis spare tracks + retaining bar
  addSpareTrackRow(e.root, 0, 0.99, 1.48, 5, 0.16, 0, 0.9);
  const trackBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.035, 0.04), steelMat);
  trackBar.position.set(0, 1.02, 1.48);
  e.root.add(trackBar);

  // Front & rear tow hooks + clevis blocks
  addTowHooks(e.root, 0.74, 0.73, 1.84, steelMat);
  addTowHooks(e.root, 0.72, 0.75, -1.84, steelMat);
  for (const s of [-0.74, 0.74]) {
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.16), darkMat);
    clevis.position.set(s, 0.74, 1.76);
    e.root.add(clevis);
  }

  // Driver visor slit & bow MG34 ball mount on vertical Panzer IV front plate
  const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.16), darkMat);
  visorFrame.position.set(-0.44, 1.18, 1.22);
  e.root.add(visorFrame);
  const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.18), slitMat);
  visorSlit.position.set(-0.44, 1.18, 1.23);
  e.root.add(visorSlit);
  addBowMgBallMount(e.root, 0.48, 1.16, 1.2, steelMat, darkMat);

  // Driver & radio operator roof hatches
  for (const sx of [-0.44, 0.44]) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.34), darkMat);
    hatch.position.set(sx, 1.34, 0.94);
    e.root.add(hatch);
  }

  // Notek blackout headlamp on front-left fender
  const lampPed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), steelMat);
  lampPed.position.set(-1.08, 1.17, 1.56);
  e.root.add(lampPed);
  addNotekHeadlamp(e.root, -1.08, 1.24, 1.56, darkMat);

  // Fender tools, 20mm spare ammo boxes, and pair of spare Pz IV road wheels
  addFenderTools(e.root, 1.12, 1.24, 0.22, darkMat);
  const ammoCrateL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.76), darkMat);
  ammoCrateL.position.set(-1.12, 1.24, -0.06);
  ammoCrateL.castShadow = true;
  e.root.add(ammoCrateL);
  addSpareRoadWheel(e.root, -1.12, 1.2, -1.05, 0.2, darkMat, steelMat);
  addSpareRoadWheel(e.root, -1.12, 1.2, -1.48, 0.2, darkMat, steelMat);

  // Horizontal Panzer IV rear muffler + aux generator muffler + slatted engine deck grilles
  addHorizontalRearMuffler(e.root, 0.84, -1.88, 1.48, 0.16, rustMat, steelMat);
  const auxMuffler = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 10), rustMat);
  auxMuffler.rotation.z = Math.PI / 2;
  auxMuffler.position.set(-0.56, 0.62, -1.84);
  e.root.add(auxMuffler);

  addEngineDeckGrilles(e.root, 1.34, -1.24, 0.48, 0.66, 0.64, darkMat);
  const deckHatch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.66), darkMat);
  deckHatch.position.set(0, 1.34, -1.24);
  e.root.add(deckHatch);

  // Whip antenna & crisp hull-side Balkenkreuz emblems
  addWhipAntenna(e.root, 0.86, 1.32, -0.94, 1.58);
  for (const side of [-1, 1]) {
    addBalkenkreuz(e.root, side * 0.935, 1.16, 0.14, 0.32, side > 0 ? 'right' : 'left');
  }

  // UNMISTAKABLE OPEN-TOP 9-SIDED ANGLED "FLOWER-POT" WIRBELWIND TURRET
  e.turret.position.set(0, 1.32, 0.08);
  e.root.add(e.turret);

  const sides = 9;
  const rTop = 0.98;
  const rBot = 0.78;
  const tH = 0.78;
  const rotOffset = Math.PI / sides; // Aligns flat facet squarely facing forward (+Z)

  // Outer open-ended 9-sided flared turret armor
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, tH, sides, 1, true),
    mainMat
  );
  outerWall.position.y = tH * 0.5;
  outerWall.rotation.y = rotOffset;
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  e.turret.add(outerWall);

  // Dark inner wall lining + interior turret floor plate
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop - 0.045, rBot - 0.045, tH, sides, 1, true),
    innerTurretMat
  );
  innerWall.position.y = tH * 0.5;
  innerWall.rotation.y = rotOffset;
  e.turret.add(innerWall);

  const floorPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(rBot - 0.03, rBot - 0.03, 0.06, sides),
    makeStyledMaterial(0x272a28, { roughness: 0.9 })
  );
  floorPlate.position.y = 0.03;
  floorPlate.rotation.y = rotOffset;
  e.turret.add(floorPlate);

  // Top beveled 9-sided rim bars + 9 external welded corner seam ribs
  const upVec = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < sides; k++) {
    const a0 = (k / sides) * Math.PI * 2 + rotOffset;
    const a1 = ((k + 1) / sides) * Math.PI * 2 + rotOffset;

    const pBot0 = new THREE.Vector3(Math.sin(a0) * rBot, 0, Math.cos(a0) * rBot);
    const pTop0 = new THREE.Vector3(Math.sin(a0) * rTop, tH, Math.cos(a0) * rTop);
    const pTop1 = new THREE.Vector3(Math.sin(a1) * rTop, tH, Math.cos(a1) * rTop);

    // External vertical-flared welded seam rib at each of the 9 turret corners
    const seamDir = new THREE.Vector3().subVectors(pTop0, pBot0);
    const seamLen = seamDir.length();
    const seamRib = new THREE.Mesh(new THREE.BoxGeometry(0.042, seamLen, 0.042), darkMat);
    seamRib.position.copy(pBot0).lerp(pTop0, 0.5);
    seamRib.quaternion.setFromUnitVectors(upVec, seamDir.clone().normalize());
    e.turret.add(seamRib);

    // Top beveled rim segment closing the gap between outer & inner armor plates
    const rimDir = new THREE.Vector3().subVectors(pTop1, pTop0);
    const rimLen = rimDir.length() + 0.03;
    const midA = (a0 + a1) * 0.5;
    const rimMid = pTop0.clone().lerp(pTop1, 0.5);
    rimMid.x -= Math.sin(midA) * 0.022;
    rimMid.z -= Math.cos(midA) * 0.022;

    const rimBar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, rimLen), darkMat);
    rimBar.position.copy(rimMid);
    rimBar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), rimDir.clone().normalize());
    e.turret.add(rimBar);
  }

  // Crisp Balkenkreuz decals mathematically flush on left & right flared 9-sided turret facets
  for (const facetIdx of [1, 6]) {
    const a0 = (facetIdx / sides) * Math.PI * 2 + rotOffset;
    const a1 = ((facetIdx + 1) / sides) * Math.PI * 2 + rotOffset;
    const b0 = [Math.sin(a0) * rBot, Math.cos(a0) * rBot];
    const b1 = [Math.sin(a1) * rBot, Math.cos(a1) * rBot];
    const t0 = [Math.sin(a0) * rTop, Math.cos(a0) * rTop];
    const t1 = [Math.sin(a1) * rTop, Math.cos(a1) * rTop];
    // CylinderGeometry vertices go CCW when viewed from +Y, so swap (b1, b0) for outward cross product
    const frame = quadFaceFrame(b1, b0, t1, t0, 0, tH, 0.5, 0.52);
    placeEmblemOnFace(e.turret, frame, 0.34, 0.018);
  }

  // Interior turret details: central Flakvierling 38 pedestal, traverse ring & spare magazine racks
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.52, 12), darkMat);
  pedestal.position.set(0, 0.28, 0.04);
  e.turret.add(pedestal);

  const trunnionYoke = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.3), steelMat);
  trunnionYoke.position.set(0, 0.54, 0.08);
  e.turret.add(trunnionYoke);

  for (const side of [-1, 1]) {
    const innerRack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.42), darkMat);
    innerRack.position.set(side * 0.54, 0.24, -0.26);
    e.turret.add(innerRack);
  }

  // QUAD 2cm FLAKVIERLING 38 MOUNT (all 4 barrels strictly collinear inside one pitched gunPivot!)
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.62, 0.24);
  gunPivot.rotation.x = -0.12; // Classic alert anti-aircraft slight upward elevation
  e.turret.add(gunPivot);

  // Perforated angled Flakvierling gun shield flanking the 4 barrels
  for (const side of [-1, 1]) {
    const shieldWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, 0.045), darkMat);
    shieldWing.position.set(side * 0.34, 0.02, 0.32);
    shieldWing.rotation.y = -side * 0.26;
    shieldWing.castShadow = true;
    gunPivot.add(shieldWing);

    // Shield sight / ventilation slots
    for (const sy of [-0.08, 0.08]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.032, 0.055), slitMat);
      slot.position.set(side * 0.35, sy, 0.32);
      slot.rotation.y = -side * 0.26;
      gunPivot.add(slot);
    }
  }
  const shieldCenter = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.045), darkMat);
  shieldCenter.position.set(0, -0.22, 0.35);
  gunPivot.add(shieldCenter);

  // Central AA reflex ring sight (Flakvisier)
  const aaSight = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 12), steelMat);
  aaSight.position.set(0, 0.28, 0.24);
  gunPivot.add(aaSight);

  // 4 parallel 20mm Flak 38 barrels in a crisp 2×2 quad cluster + side ammo magazine drums
  const barrelGroup = new THREE.Group();
  gunPivot.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const quadOffsets = [
    [-0.17, 0.12],  // Upper-left
    [0.17, 0.12],   // Upper-right
    [-0.17, -0.11], // Lower-left
    [0.17, -0.11],  // Lower-right
  ];
  for (const [bx, by] of quadOffsets) {
    const sideSign = Math.sign(bx);

    // Receiver / breech housing
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.46), steelMat);
    receiver.position.set(bx, by, -0.02);
    gunPivot.add(receiver);

    // Side-mounted 20mm magazine drum / box sticking outward from each breech
    const magDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 12), darkMat);
    magDrum.rotation.z = Math.PI / 2;
    magDrum.position.set(bx + sideSign * 0.12, by + 0.02, 0.02);
    gunPivot.add(magDrum);

    // Barrel jacket sleeve
    const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.42, 10), steelMat);
    jacket.rotation.x = Math.PI / 2;
    jacket.position.set(bx, by, 0.42);
    gunPivot.add(jacket);

    // Slender 20mm barrel tube
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 1.48, 10), gunMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(bx, by, 1.32);
    barrel.castShadow = true;
    barrelGroup.add(barrel);

    // Iconic tiny conical 2cm Flak 38 flash hider + bore dot
    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.024, 0.15, 10), gunMetalMat);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(bx, by, 2.12);
    barrelGroup.add(flashHider);

    const tinyBore = new THREE.Mesh(new THREE.CircleGeometry(0.028, 8), slitMat);
    tinyBore.position.set(bx, by, 2.198);
    barrelGroup.add(tinyBore);
  }

  // Muzzle positioned cleanly at front center of the quad 20mm cluster inside gunPivot
  e.muzzle.position.set(0, 0.005, 2.24);
  gunPivot.add(e.muzzle);

  // Squirrel commander peeking out of open Wirbelwind turret!
  addCritterCommander(e.turret, 'squirrel', 0.92, 0.86, -0.44, -0.22);
}

// ============================================================================
// 4. HUMMEL (Sd.Kfz. 165) — 15cm sFH 18/1 L/30 Heavy Self-Propelled Howitzer
// ============================================================================

export function buildHummel(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x93855d, { camo: 'late_tri', roughness: 0.7, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x62573d, { roughness: 0.76, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x3a3f42, { roughness: 0.54, metalness: 0.48 });
  const gunMetalMat = makeStyledMaterial(0x2e3236, { roughness: 0.5, metalness: 0.52 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.28 });
  const brassMat = makeStyledMaterial(0xd4a437, { roughness: 0.32, metalness: 0.74 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });

  // Authentic elongated Geschützwagen III/IV chassis (Length ~4.15, Width ~2.12)
  const hullProfile = [
    [-2.0, 0.36],
    [1.82, 0.36],
    [2.08, 0.68], // Lower nose wedge
    [1.96, 0.94], // Sloped front nose glacis
    [1.34, 1.18], // Stepped upper nose deck
    [-2.02, 1.18], // Flat elongated hull deck
    [-2.08, 0.76],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.12), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // 8 small Panzer IV road wheels + 4 return rollers on elongated chassis
  addDetailedTrackRun(e, {
    trackX: 1.24,
    trackW: 0.4,
    length: 4.1,
    trackTopY: 1.04,
    wheelCount: 8,
    wheelR: 0.21,
    returnRollers: 4,
    fenderColor: 0x62573d,
    wheelColor: 0x62573d,
  });

  // Classic Hummel front-left armored driver/radio cab box + front-right engine louvers
  const cabBot = [
    [-1.02, 0.76],
    [-0.08, 0.76],
    [-0.08, 1.66],
    [-1.02, 1.66],
  ];
  const cabTop = [
    [-0.96, 0.8],
    [-0.14, 0.8],
    [-0.14, 1.52],
    [-0.96, 1.52],
  ];
  const driverCab = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(cabBot, cabTop, 0.44), 0.36), mainMat);
  driverCab.position.y = 1.16;
  driverCab.castShadow = true;
  driverCab.receiveShadow = true;
  e.root.add(driverCab);

  // Driver visor flap + dark slit + top driver hatch on cab box
  const cabVisor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), darkMat);
  cabVisor.position.set(-0.55, 1.4, 1.6);
  cabVisor.rotation.x = -0.3;
  e.root.add(cabVisor);
  const cabSlit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.038, 0.14), slitMat);
  cabSlit.position.set(-0.55, 1.4, 1.62);
  cabSlit.rotation.x = -0.3;
  e.root.add(cabSlit);

  const cabHatch = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.46), darkMat);
  cabHatch.position.set(-0.55, 1.62, 1.16);
  e.root.add(cabHatch);

  // Front-right armored engine deck air-intake louver box beside driver cab
  const frontDeckLouvers = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.68), darkMat);
  frontDeckLouvers.position.set(0.46, 1.21, 1.18);
  e.root.add(frontDeckLouvers);
  for (let k = -2; k <= 2; k++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.055), slitMat);
    slat.position.set(0.46, 1.25, 1.18 + k * 0.12);
    e.root.add(slat);
  }

  // Folded front gun travel-lock A-frame on nose glacis + front spare tracks + tow hooks + Notek lamp
  for (const s of [-0.2, 0.2]) {
    const lockArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), steelMat);
    lockArm.position.set(s, 1.24, 1.54);
    lockArm.rotation.x = 0.72;
    e.root.add(lockArm);
  }
  const lockCradle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 12, Math.PI), steelMat);
  lockCradle.position.set(0, 1.44, 1.66);
  lockCradle.rotation.z = Math.PI;
  e.root.add(lockCradle);

  addSpareTrackRow(e.root, 0, 1.01, 1.88, 5, 0.32, 0, 0.92);
  addHeavyTowShackles(e.root, 0.82, 0.74, 2.08, steelMat, 1, 0.96);
  addHeavyTowShackles(e.root, 0.82, 0.74, -2.08, steelMat, -1, 0.96);
  addNotekHeadlamp(e.root, -1.18, 1.24, 1.82, darkMat);
  addFenderTools(e.root, 1.22, 1.24, 0.96, darkMat);

  // Rear horizontal muffler + rear stowage rack
  addHorizontalRearMuffler(e.root, 0.8, -2.14, 1.62, 0.15, rustMat, steelMat);
  const rearStowBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.24), darkMat);
  rearStowBox.position.set(0, 1.06, -2.12);
  e.root.add(rearStowBox);

  // HUGE TALL REAR OPEN-TOP SLOPED-WALL HUMMEL FIGHTING COMPARTMENT
  // Built from thick watertight sloped armored walls so the open top reveals interior ammo & gun!
  const fcBaseY = 1.18;
  const fcH = 1.1; // Roof rim at y = 2.28!
  const wallT = 0.09;

  // Dark fighting compartment interior floor
  const fcFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.06, 2.66),
    makeStyledMaterial(0x282b27, { roughness: 0.92 })
  );
  fcFloor.position.set(0, fcBaseY + 0.03, -0.58);
  e.root.add(fcFloor);

  // Left & right tall sloped armored side walls (wide at hull bottom, tapering neatly upward)
  for (const side of [-1, 1]) {
    const outXBot = side * 1.14;
    const inXBot = side * (1.14 - wallT);
    const outXTop = side * 1.0;
    const inXTop = side * (1.0 - wallT);

    // Order vertices in increasing atan2(z, x) for outward normals on all 4 side faces + top rim
    const wBot =
      side > 0
        ? [
            [inXBot, -1.96],
            [outXBot, -1.96],
            [outXBot, 0.82],
            [inXBot, 0.82],
          ]
        : [
            [outXBot, -1.96],
            [inXBot, -1.96],
            [inXBot, 0.82],
            [outXBot, 0.82],
          ];
    const wTop =
      side > 0
        ? [
            [inXTop, -1.86],
            [outXTop, -1.86],
            [outXTop, 0.54],
            [inXTop, 0.54],
          ]
        : [
            [outXTop, -1.86],
            [inXTop, -1.86],
            [inXTop, 0.54],
            [outXTop, 0.54],
          ];

    const sideWall = new THREE.Mesh(
      withBoxUVs(createLoftedArmorGeo(wBot, wTop, fcH), 0.34),
      mainMat
    );
    sideWall.position.y = fcBaseY;
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    e.root.add(sideWall);

    // Top armored trim rail along side wall rim
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 2.44), darkMat);
    topRail.position.set(side * 0.96, fcBaseY + fcH + 0.02, -0.66);
    e.root.add(topRail);

    // Crisp Balkenkreuz flush on the outer sloped fighting compartment wall
    const outerFrame =
      side > 0
        ? quadFaceFrame(wBot[1], wBot[2], wTop[1], wTop[2], fcBaseY, fcH, 0.48, 0.52)
        : quadFaceFrame(wBot[3], wBot[0], wTop[3], wTop[0], fcBaseY, fcH, 0.52, 0.52);
    placeEmblemOnFace(e.root, outerFrame, 0.44, 0.02);

    // Interior side ammo racks holding big gleaming 15cm brass artillery shells!
    const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.54, 1.48), darkMat);
    rackFrame.position.set(side * 0.86, fcBaseY + 0.32, -0.86);
    e.root.add(rackFrame);

    for (let sIdx = 0; sIdx < 5; sIdx++) {
      const sz = -1.44 + sIdx * 0.28;
      // Gleaming 15cm brass casing standing in interior ready-rack
      const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.52, 10), brassMat);
      casing.position.set(side * 0.82, fcBaseY + 0.54, sz);
      e.root.add(casing);

      // Dark steel 15cm HE projectile nose cone
      const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.22, 10), gunMetalMat);
      warhead.position.set(side * 0.82, fcBaseY + 0.91, sz);
      e.root.add(warhead);
    }
  }

  // Sloped rear fighting compartment armored wall + twin rear access doors
  const rBot = [
    [-1.14, -1.96],
    [1.14, -1.96],
    [1.14, -1.87],
    [-1.14, -1.87],
  ];
  const rTop = [
    [-1.0, -1.86],
    [1.0, -1.86],
    [1.0, -1.77],
    [-1.0, -1.77],
  ];
  const rearWall = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(rBot, rTop, fcH), 0.34), mainMat);
  rearWall.position.y = fcBaseY;
  rearWall.castShadow = true;
  rearWall.receiveShadow = true;
  e.root.add(rearWall);

  const rearRim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.05, 0.11), darkMat);
  rearRim.position.set(0, fcBaseY + fcH + 0.02, -1.82);
  e.root.add(rearRim);

  // Twin rear access doors with vertical seam, hinges & metallic latches
  const rearTilt = Math.atan2(0.1, fcH);
  for (const s of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.86, 0.05), darkMat);
    door.position.set(s * 0.26, fcBaseY + 0.5, -1.93);
    door.rotation.x = rearTilt;
    e.root.add(door);

    const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.06), steelMat);
    doorHandle.position.set(s * 0.09, fcBaseY + 0.56, -1.95);
    e.root.add(doorHandle);
  }
  const doorGap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.88, 0.06), slitMat);
  doorGap.position.set(0, fcBaseY + 0.5, -1.94);
  doorGap.rotation.x = rearTilt;
  e.root.add(doorGap);

  // Sloped front fighting compartment shield walls (left cheek, right cheek, and lower apron under gun)
  const frontLowerBot = [
    [-1.14, 0.72],
    [1.14, 0.72],
    [1.14, 0.82],
    [-1.14, 0.82],
  ];
  const frontLowerTop = [
    [-1.07, 0.59],
    [1.07, 0.59],
    [1.07, 0.69],
    [-1.07, 0.69],
  ];
  const frontLower = new THREE.Mesh(
    withBoxUVs(createLoftedArmorGeo(frontLowerBot, frontLowerTop, 0.52), 0.34),
    mainMat
  );
  frontLower.position.y = fcBaseY;
  frontLower.castShadow = true;
  e.root.add(frontLower);

  for (const side of [-1, 1]) {
    const xOutB = side * 1.07;
    const xInB = side * 0.38;
    const xOutT = side * 1.0;
    const xInT = side * 0.38;

    const cheekBot =
      side > 0
        ? [
            [xInB, 0.59],
            [xOutB, 0.59],
            [xOutB, 0.69],
            [xInB, 0.69],
          ]
        : [
            [xOutB, 0.59],
            [xInB, 0.59],
            [xInB, 0.69],
            [xOutB, 0.69],
          ];
    const cheekTop =
      side > 0
        ? [
            [xInT, 0.45],
            [xOutT, 0.45],
            [xOutT, 0.55],
            [xInT, 0.55],
          ]
        : [
            [xOutT, 0.45],
            [xInT, 0.45],
            [xInT, 0.55],
            [xOutT, 0.55],
          ];

    const cheek = new THREE.Mesh(
      withBoxUVs(createLoftedArmorGeo(cheekBot, cheekTop, fcH - 0.52), 0.34),
      mainMat
    );
    cheek.position.y = fcBaseY + 0.52;
    cheek.castShadow = true;
    e.root.add(cheek);

    const frontRim = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.11), darkMat);
    frontRim.position.set(side * 0.69, fcBaseY + fcH + 0.02, 0.5);
    e.root.add(frontRim);
  }

  // Interior radio set on front-right inner wall + whip antenna on rear-right rim
  const radioBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.38), steelMat);
  radioBox.position.set(0.76, fcBaseY + 0.72, 0.14);
  e.root.add(radioBox);
  const radioDial = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.18), slitMat);
  radioDial.position.set(0.61, fcBaseY + 0.74, 0.14);
  e.root.add(radioDial);

  addWhipAntenna(e.root, 0.96, fcBaseY + fcH, -1.82, 1.72);

  // 100% STRAIGHT COLLINEAR ELEVATED 15cm sFH 18/1 L/30 HOWITZER
  e.turret.position.set(0, 1.88, 0);
  e.root.add(e.turret);

  // Heavy central gun carriage pedestal & trunnion cheeks inside the fighting compartment
  const carriageBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.56, 12), darkMat);
  carriageBase.position.set(0, -0.4, 0.24);
  e.turret.add(carriageBase);

  for (const s of [-0.28, 0.28]) {
    const trunnion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.46), steelMat);
    trunnion.position.set(s, -0.08, 0.32);
    e.turret.add(trunnion);
  }

  // Single collinear gunPivot elevated cleanly upward (-0.30 rad around X pitches +Z upward!)
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.02, 0.38);
  gunPivot.rotation.x = -0.3;
  e.turret.add(gunPivot);

  // Armored inner gun shield moving cleanly with the elevated howitzer
  const gunShield = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.06), darkMat);
  gunShield.position.set(0, 0.04, 0.32);
  gunShield.castShadow = true;
  gunPivot.add(gunShield);

  // Heavy horizontal sliding breech block + operating crank lever
  const breech = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.58), steelMat);
  breech.position.set(0, 0, -0.34);
  breech.castShadow = true;
  gunPivot.add(breech);

  const breechHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 8), gunMetalMat);
  breechHandle.rotation.z = Math.PI / 2;
  breechHandle.position.set(0.28, 0.08, -0.48);
  gunPivot.add(breechHandle);

  // Under-barrel recoil recuperator sled + twin parallel recuperator cylinders (100% collinear!)
  const recoilSled = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.88), darkMat);
  recoilSled.position.set(0, -0.21, 0.68);
  recoilSled.castShadow = true;
  gunPivot.add(recoilSled);

  for (const rx of [-0.09, 0.09]) {
    const recupTube = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 1.72, 10), steelMat);
    recupTube.rotation.x = Math.PI / 2;
    recupTube.position.set(rx, -0.22, 0.78);
    gunPivot.add(recupTube);
  }

  // Heavy 15cm sFH 18/1 L/30 barrel: rear reinforced jacket + long heavy tube (NO muzzle brake!)
  const barrelGroup = new THREE.Group();
  gunPivot.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const rearJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.188, 1.38, 16), gunMetalMat);
  rearJacket.rotation.x = Math.PI / 2;
  rearJacket.position.set(0, 0, 0.62);
  rearJacket.castShadow = true;
  barrelGroup.add(rearJacket);

  const mainBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.162, 2.08, 16), gunMetalMat);
  mainBarrel.rotation.x = Math.PI / 2;
  mainBarrel.position.set(0, 0, 2.28);
  mainBarrel.castShadow = true;
  barrelGroup.add(mainBarrel);

  // Authentic heavy 15cm muzzle collar + deep dark open bore (NO muzzle brake on sFH 18/1 L/30!)
  addMuzzleLipAndBore(barrelGroup, 0, 0, 3.34, 0.138, steelMat, 0.16);

  // Muzzle positioned inside the exact same gunPivot at the barrel tip!
  e.muzzle.position.set(0, 0, 3.4);
  gunPivot.add(e.muzzle);

  // Owl commander keeping watch from the open Hummel fighting compartment
  addCritterCommander(e.root, 'owl', 0.98, 2.24, -0.76, -0.46);
}

// ============================================================================
// 5. E 50 "STANDARDPANZER" — 8.8cm KwK L/71 Blueprint Medium-Heavy Tank
// ============================================================================

export function buildE50(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x888160, { camo: 'late_tri', roughness: 0.66, metalness: 0.24 })
  );
  const darkMat = e._track(makeStyledMaterial(0x57523c, { roughness: 0.74, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x373c40, { roughness: 0.52, metalness: 0.48 });
  const rustMat = makeStyledMaterial(0x6b452f, { roughness: 0.84, metalness: 0.28 });
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.92 });
  const woodMat = makeStyledMaterial(0x7c5432, { roughness: 0.9 });

  // Sleek ~2.08:1 late-war E 50 blueprint hull (Length ~4.55, Width ~2.16)
  // Clean continuous 55° sloped upper glacis (NO bow MG — authentic blueprint detail!)
  const hullProfile = [
    [-2.18, 0.42],
    [1.84, 0.42],
    [2.28, 0.88], // Crisp interlocking nose seam
    [1.26, 1.48], // Clean unbroken 55° sloped upper glacis
    [-2.04, 1.48], // Flat roof & clean rear engine deck
    [-2.28, 0.9], // Sloped rear armored transom
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.16), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Authentic E-series suspension: 6 large interleaved road wheels + rear drive sprocket
  addDetailedTrackRun(e, {
    trackX: 1.3,
    trackW: 0.48,
    length: 4.48,
    trackTopY: 1.18,
    wheelCount: 6,
    wheelR: 0.41,
    interleaved: true,
    rearDrive: true,
    fenderColor: 0x57523c,
    wheelColor: 0x6c6549,
  });

  // External E-series Belleville-spring suspension bogie housings along lower hull flanks
  for (const side of [-1, 1]) {
    for (let b = -1; b <= 1; b++) {
      const bogieBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.44), darkMat);
      bogieBox.position.set(side * 1.1, 0.72, b * 1.18);
      e.root.add(bogieBox);
    }
  }

  // Clean unbroken 55° glacis (no bow MG!) with driver periscope hood & twin crew roof hatches behind crest
  const driverPeriscope = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.22), darkMat);
  driverPeriscope.position.set(-0.48, 1.52, 1.18);
  driverPeriscope.castShadow = true;
  e.root.add(driverPeriscope);
  const periSlit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.04), slitMat);
  periSlit.position.set(-0.48, 1.53, 1.28);
  e.root.add(periSlit);

  for (const sx of [-0.52, 0.52]) {
    addCircularHatch(e.root, sx, 1.5, 0.92, 0.24, mainMat, darkMat, steelMat, 'y');
  }

  // Heavy front & rear tow clevises + Notek headlamp on front-left fender
  addHeavyTowShackles(e.root, 0.82, 0.88, 2.26, steelMat, 1, 1.02);
  addHeavyTowShackles(e.root, 0.82, 0.9, -2.26, steelMat, -1, 1.02);

  const lampPed = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.12), steelMat);
  lampPed.position.set(-1.18, 1.32, 1.88);
  e.root.add(lampPed);
  addNotekHeadlamp(e.root, -1.18, 1.39, 1.88, darkMat);

  // Side hull spare track rack (both rear flanks), gun-cleaning rod tube (left), pioneer shovel (right) & Balkenkreuz
  const trackLinkMat = makeStyledMaterial(0x31302d, { roughness: 0.88, metalness: 0.38 });
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.16), steelMat);
    rail.position.set(side * 1.11, 1.44, -1.32);
    e.root.add(rail);

    for (let k = 0; k < 3; k++) {
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.28), trackLinkMat);
      link.position.set(side * 1.12, 1.33, -0.96 - k * 0.36);
      link.castShadow = true;
      e.root.add(link);
    }

    addBalkenkreuz(e.root, side * 1.095, 1.35, 0.44, 0.34, side > 0 ? 'right' : 'left');
  }

  // Cylindrical gun-cleaning rod tube with 3 mounting clamps along left hull side
  const rodTube = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.56, 10), darkMat);
  rodTube.rotation.x = Math.PI / 2;
  rodTube.position.set(-1.14, 1.38, -0.06);
  rodTube.castShadow = true;
  e.root.add(rodTube);
  for (const cz of [-0.6, 0.0, 0.5]) {
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.05, 10), steelMat);
    clamp.rotation.x = Math.PI / 2;
    clamp.position.set(-1.14, 1.38, cz);
    e.root.add(clamp);
  }

  // Pioneer shovel mounted neatly on right hull side
  const shovelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.18, 6), woodMat);
  shovelHandle.rotation.x = Math.PI / 2;
  shovelHandle.position.set(1.13, 1.39, -0.06);
  e.root.add(shovelHandle);
  const shovelBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.22), steelMat);
  shovelBlade.position.set(1.13, 1.39, 0.6);
  e.root.add(shovelBlade);

  // Clean rear E 50 engine deck: twin circular armored fan domes + 4 slatted louvers + central hatch
  for (const sx of [-0.56, 0.56]) {
    addCircularFanDome(e.root, sx, 1.49, -1.5, 0.28, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.49, -1.04, 0.58, 0.66, 0.32, darkMat);
  addEngineDeckGrilles(e.root, 1.49, -1.88, 0.56, 0.62, 0.22, darkMat);

  const engineHatch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.94), darkMat);
  engineHatch.position.set(0, 1.49, -1.46);
  e.root.add(engineHatch);

  // Twin rear armored exhaust pipes with flame-damper shrouds + flanking rear stowage bins
  for (const s of [-1, 1]) {
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.72, 12), rustMat);
    exPipe.position.set(s * 0.42, 1.14, -2.28);
    exPipe.castShadow = true;
    e.root.add(exPipe);

    const exShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.44, 12), darkMat);
    exShroud.position.set(s * 0.42, 1.0, -2.28);
    e.root.add(exShroud);

    const rearBin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.26), darkMat);
    rearBin.position.set(s * 0.86, 1.08, -2.24);
    rearBin.castShadow = true;
    e.root.add(rearBin);
  }

  // Whip antenna on rear-left engine deck corner
  addWhipAntenna(e.root, -0.92, 1.48, -1.94, 1.72);

  // SLEEK NARROW-FRONT SCHMALTURM-STYLE SLOPED HEXAGONAL TURRET
  e.turret.position.set(0, 1.48, 0.12);
  e.root.add(e.turret);

  const tBot = [
    [-0.64, -1.34], // 0: rear-left bustle
    [0.64, -1.34],  // 1: rear-right bustle
    [0.88, -0.1],   // 2: widest right cheek
    [0.54, 1.18],   // 3: sleek narrow Schmalturm front-right
    [-0.54, 1.18],  // 4: sleek narrow Schmalturm front-left
    [-0.88, -0.1],  // 5: widest left cheek
  ];
  const tTop = [
    [-0.48, -1.2],
    [0.48, -1.2],
    [0.64, -0.08],
    [0.44, 1.06],
    [-0.44, 1.06],
    [-0.64, -0.08],
  ];
  const tHeight = 0.84;

  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, tHeight), 0.32), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Crisp Balkenkreuz emblems flush on both sloped rear Schmalturm turret cheeks
  const rightCheek = quadFaceFrame(tBot[1], tBot[2], tTop[1], tTop[2], 0, tHeight, 0.5, 0.52);
  placeEmblemOnFace(e.turret, rightCheek, 0.38, 0.02);

  const leftCheek = quadFaceFrame(tBot[5], tBot[0], tTop[5], tTop[0], 0, tHeight, 0.5, 0.52);
  placeEmblemOnFace(e.turret, leftCheek, 0.38, 0.02);

  // ICONIC STEREOSCOPIC RANGEFINDER "EAR" BLISTERS PROTRUDING FROM BOTH UPPER TURRET CHEEKS!
  for (const side of [-1, 1]) {
    const blisterGroup = new THREE.Group();
    blisterGroup.position.set(side * 0.72, 0.62, 0.46);

    // Armored conical rangefinder housing protruding laterally
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.36, 14), darkMat);
    housing.rotation.z = -side * (Math.PI / 2);
    housing.castShadow = true;
    blisterGroup.add(housing);

    // Beveled outer end cap
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mainMat);
    cap.position.x = side * 0.18;
    blisterGroup.add(cap);

    // Forward-facing armored optical hood & recessed dark rangefinder lens
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 12), steelMat);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(side * 0.13, 0, 0.12);
    blisterGroup.add(hood);

    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.068, 12),
      makeStyledMaterial(0x131920, { roughness: 0.15, metalness: 0.75 })
    );
    lens.position.set(side * 0.13, 0, 0.184);
    blisterGroup.add(lens);

    e.turret.add(blisterGroup);
  }

  // Commander cupola with periscope ring + roof ventilator + 3 lifting hooks + rear circular escape hatch
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.22, 14), darkMat);
  cupola.position.set(-0.26, 0.93, -0.34);
  cupola.castShadow = true;
  e.turret.add(cupola);
  addCupolaDetails(e.turret, -0.26, 0.93, -0.34, 0.34, 0.22, darkMat, slitMat, 7);

  addRoofVentilator(e.turret, 0.2, 0.84, 0.34, 0.15, darkMat);
  for (const [lx, lz] of [[-0.38, 0.92], [0.38, 0.92], [0, -1.04]]) {
    addLiftingHook(e.turret, lx, 0.84, lz, steelMat, Math.PI / 2, 0.95);
  }

  const rearTurretSlope = Math.atan2(0.14, tHeight);
  const escapeHatch = addCircularHatch(e.turret, 0, 0.42, -1.28, 0.26, mainMat, darkMat, steelMat, '-z');
  escapeHatch.rotation.x = -Math.PI / 2 + rearTurretSlope;

  // Cast conical Saukopf gun mantlet + bolted base collar + coaxial MG34 port + gunner sight
  const mantletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.14, 16), steelMat);
  mantletBase.rotation.x = Math.PI / 2;
  mantletBase.position.set(0, 0.44, 1.14);
  e.turret.add(mantletBase);

  const saukopf = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.39, 0.74, 18), darkMat);
  saukopf.rotation.x = Math.PI / 2;
  saukopf.position.set(0, 0.44, 1.48);
  saukopf.castShadow = true;
  e.turret.add(saukopf);

  const coaxPort = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.26, 8), steelMat);
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(0.26, 0.44, 1.38);
  e.turret.add(coaxPort);

  const optic = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), slitMat);
  optic.position.set(-0.26, 0.48, 1.24);
  e.turret.add(optic);

  // Two-section stepped 8.8cm KwK L/71 barrel + double-baffle muzzle brake
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.176, 1.78, 16), steelMat);
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.set(0, 0.44, 2.58);
  barrelRear.castShadow = true;
  barrelGroup.add(barrelRear);

  const stepRing = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.15, 0.09, 14), darkMat);
  stepRing.rotation.x = Math.PI / 2;
  stepRing.position.set(0, 0.44, 3.48);
  barrelGroup.add(stepRing);

  const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.128, 2.16, 16), steelMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0, 0.44, 4.56);
  barrelFront.castShadow = true;
  barrelGroup.add(barrelFront);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0.44, 5.7, 1.15, steelMat);

  e.muzzle.position.set(0, 0.44, 5.96);
  e.turret.add(e.muzzle);

  // Raccoon commander peeking from Schmalturm cupola
  addCritterCommander(e.turret, 'raccoon', 0.95, 1.22, -0.34, -0.26);
}
