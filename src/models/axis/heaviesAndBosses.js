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
  addEngineDeckGrilles,
  addWhipAntenna,
  addCritterCommander,
} from './shared.js';

// ============================================================================
// INTERNAL KV-2-GRADE DETAILING HELPERS FOR HEAVY & SUPER-HEAVY AXIS VEHICLES
// ============================================================================

/**
 * Adds crisp planar box-projected UVs to non-indexed geometries (such as
 * createLoftedArmorGeo) so painted camo textures wrap cleanly across every
 * sloped armor plate without stretching.
 */
function withBoxUVs(geo, scale = 0.26) {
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
      uvs[i * 2] = x * scale;
      uvs[i * 2 + 1] = z * scale;
    } else if (ax >= az) {
      uvs[i * 2] = z * scale;
      uvs[i * 2 + 1] = y * scale;
    } else {
      uvs[i * 2] = x * scale;
      uvs[i * 2 + 1] = y * scale;
    }
  }

  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Computes the midpoint and outward unit normal of a quad face (p0 -> p1 along bottom,
 * p3 -> p2 along top, where p0->p1 runs in the CCW winding direction of the loft).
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
  // Matches createLoftedArmorGeo outward winding (b0 -> t1 -> b1)
  const normal = new THREE.Vector3().crossVectors(edgeUp, edgeHoriz).normalize();
  return { point, normal, tangent: edgeHoriz.normalize() };
}

/**
 * Aligns a PlaneGeometry-based emblem (such as addBalkenkreuz, whose face normal
 * is +Z and upright axis is +Y) flush onto an arbitrary sloped armor face.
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
 * Mounts an addSpareTrackRow flush onto a sloped armor wall (or glacis) with a
 * subtle steel hanging rail so links never clip into or float off sloped armor.
 */
function placeSpareTrackOnFace(parent, frame, count, scale = 1, steelMat = null, offset = 0.042) {
  const pos = frame.point.clone().addScaledVector(frame.normal, offset);
  const row = addSpareTrackRow(parent, pos.x, pos.y, pos.z, count, 0, 0, scale);

  const n = frame.normal.clone().normalize();
  // Local +Y of addSpareTrackRow is the thin thickness; local +X is the row span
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
 * Armored roof ventilator mushroom dome.
 */
function addRoofVentilator(parent, x, y, z, radius, mat) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 1.04, 0.07, 12), mat);
  base.position.set(x, y + 0.035, z);
  parent.add(base);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
    mat
  );
  cap.position.set(x, y + 0.055, z);
  parent.add(cap);
}

/**
 * German armored periscope hood with recessed dark optical slit.
 */
function addPeriscopeHood(parent, x, y, z, rotY, bodyMat, darkMat, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.16), bodyMat);
  hood.position.y = 0.055;
  g.add(hood);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.19), darkMat);
  brow.position.set(0, 0.11, 0.015);
  g.add(brow);

  const lens = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.04, 0.03),
    makeStyledMaterial(0x15191d, { roughness: 0.2, metalness: 0.6 })
  );
  lens.position.set(0, 0.065, 0.08);
  g.add(lens);

  parent.add(g);
  return g;
}

/**
 * Heavy cast roof lifting lug / crane hook eye.
 */
function addLiftingHook(parent, x, y, z, mat, rotY = 0, scale = 1) {
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.068 * scale, 0.022 * scale, 6, 10), mat);
  hook.position.set(x, y + 0.05 * scale, z);
  hook.rotation.y = rotY;
  parent.add(hook);
  return hook;
}

/**
 * Cast German Kugelblende bow MG ball mount + MG34 barrel and armored driver
 * visor flap with dark vision slit, oriented onto a sloped front plate.
 */
function addGlacisMgAndVisor(
  parent,
  { mgPos, visorPos, slopeTiltX, bodyMat, darkMat, steelMat, scale = 1 }
) {
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.35, metalness: 0.5 });

  // Kugelblende armored ball mount + MG34 barrel
  const mgGroup = new THREE.Group();
  mgGroup.position.set(mgPos[0], mgPos[1], mgPos[2]);
  mgGroup.scale.setScalar(scale);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.09, 12), darkMat);
  ring.rotation.x = Math.PI / 2 - slopeTiltX;
  mgGroup.add(ring);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), steelMat);
  ball.position.z = 0.04;
  mgGroup.add(ball);

  const mgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.44, 8), steelMat);
  mgBarrel.rotation.x = Math.PI / 2;
  mgBarrel.position.z = 0.24;
  mgGroup.add(mgBarrel);

  parent.add(mgGroup);

  // Armored driver visor frame + recessed vision slit
  const vGroup = new THREE.Group();
  vGroup.position.set(visorPos[0], visorPos[1], visorPos[2]);
  vGroup.rotation.x = -slopeTiltX;
  vGroup.scale.setScalar(scale);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.12), bodyMat);
  vGroup.add(frame);

  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.15), darkMat);
  flap.position.set(0, 0.06, 0.02);
  vGroup.add(flap);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.14), slitMat);
  slit.position.set(0, -0.01, 0.015);
  vGroup.add(slit);

  parent.add(vGroup);
}

/**
 * Heavy cast tow clevis brackets paired with addTowHooks shackles.
 */
function addHeavyTowShackles(parent, halfSpanX, y, z, mat, dirZ = 1, scale = 1) {
  addTowHooks(parent, halfSpanX, y, z + dirZ * 0.07 * scale, mat);
  for (const s of [-1, 1]) {
    const clevis = new THREE.Mesh(
      new THREE.BoxGeometry(0.16 * scale, 0.2 * scale, 0.24 * scale),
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

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, 0.08, 16), darkMat);
  g.add(rim);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 0.92, 0.06, 16), bodyMat);
  lid.position.y = 0.045;
  g.add(lid);

  const hinge = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.55, 0.07, 0.09), steelMat);
  hinge.position.set(0, 0.045, -radius * 0.92);
  g.add(hinge);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.45, 0.04, 0.045), steelMat);
  handle.position.set(0, 0.09, radius * 0.48);
  g.add(handle);

  if (normalAxis === '-z') {
    g.rotation.x = -Math.PI / 2;
  } else if (normalAxis === '+z') {
    g.rotation.x = Math.PI / 2;
  }

  parent.add(g);
  return g;
}

// ============================================================================
// 1. JAGDTIGER (Sd.Kfz. 186) — 12.8cm PaK 44 L/55 Super-Heavy Tank Destroyer
// ============================================================================

export function buildJagdtiger(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x6b7477, { camo: 'winter_wash', roughness: 0.68, metalness: 0.24 })
  );
  const darkMat = e._track(makeStyledMaterial(0x454d52, { roughness: 0.74, metalness: 0.28 }));
  const steelMat = makeStyledMaterial(0x353b40, { roughness: 0.52, metalness: 0.5 });
  const boreMat = makeStyledMaterial(0x111111, { roughness: 0.95 });

  // Elongated 2.13:1 Tiger II sloped hull (Length ~5.45, Width ~2.56)
  const hullProfile = [
    [-2.58, 0.42],
    [2.16, 0.42],
    [2.68, 0.96], // Sharp 50° Tiger II nose
    [1.68, 1.56], // Steep 50° glacis
    [-2.38, 1.56],
    [-2.68, 0.98],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.26), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Subtle inward-angled Tiger II upper hull sponson side armor
  const sideBevel = withBoxUVs(
    createLoftedArmorGeo(
      [[-1.34, -2.36], [1.34, -2.36], [1.34, 1.66], [-1.34, 1.66]],
      [[-1.13, -2.32], [1.13, -2.32], [1.13, 1.62], [-1.13, 1.62]],
      0.34
    )
  );
  const bevelMesh = new THREE.Mesh(sideBevel, mainMat);
  bevelMesh.position.y = 1.22;
  bevelMesh.castShadow = true;
  e.root.add(bevelMesh);

  // Heavy front & rear cast tow shackles with clevis brackets
  addHeavyTowShackles(e.root, 0.86, 0.84, 2.58, steelMat, 1, 1.05);
  addHeavyTowShackles(e.root, 0.84, 0.98, -2.62, steelMat, -1, 1.05);

  // Bow MG ball mount & armored driver visor on steep 50° front glacis
  addGlacisMgAndVisor(e.root, {
    mgPos: [0.64, 1.23, 2.24],
    visorPos: [-0.58, 1.29, 2.14],
    slopeTiltX: 0.54,
    bodyMat: mainMat,
    darkMat,
    steelMat,
    scale: 1.02,
  });

  // Notek blackout headlamp on front-left glacis shoulder
  addNotekHeadlamp(e.root, -0.94, 1.38, 2.16, darkMat);

  // Folded gun travel lock resting neatly across the upper glacis center
  const lockBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.16), darkMat);
  lockBase.position.set(0, 1.35, 2.04);
  lockBase.rotation.x = 0.54;
  e.root.add(lockBase);
  for (const s of [-0.15, 0.15]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.07, 0.52), steelMat);
    arm.position.set(s, 1.24, 2.25);
    arm.rotation.x = 0.54;
    e.root.add(arm);
  }
  const lockYoke = new THREE.Mesh(
    new THREE.TorusGeometry(0.15, 0.036, 6, 12, Math.PI),
    steelMat
  );
  lockYoke.position.set(0, 1.13, 2.48);
  lockYoke.rotation.x = Math.PI + 0.54;
  e.root.add(lockYoke);

  // Towering 250mm sloped Jagdtiger casemate superstructure
  const cBot = [[-1.18, -1.22], [1.18, -1.22], [1.26, 1.32], [-1.26, 1.32]];
  const cTop = [[-0.96, -1.16], [0.96, -1.16], [1.02, 0.96], [-1.02, 0.96]];
  const casemate = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(cBot, cTop, 1.08)), mainMat);
  casemate.position.y = 1.54;
  casemate.castShadow = true;
  casemate.receiveShadow = true;
  e.root.add(casemate);

  // Heavy bolted external conical Saukopf mantlet + cast flange bolts + gunner optic port
  const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 0.85, 18), darkMat);
  mantlet.rotation.x = Math.PI / 2;
  mantlet.position.set(0, 2.04, 1.56);
  mantlet.castShadow = true;
  e.root.add(mantlet);

  const mantletCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.16, 18), steelMat);
  mantletCollar.rotation.x = Math.PI / 2;
  mantletCollar.position.set(0, 2.04, 1.22);
  e.root.add(mantletCollar);

  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2 + Math.PI / 8;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 6), steelMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 0.55, 2.04 + Math.sin(a) * 0.55, 1.29);
    e.root.add(bolt);
  }

  // Gunner optic port on front-left of casemate
  const opticHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.18), darkMat);
  opticHousing.position.set(-0.62, 2.26, 1.12);
  opticHousing.rotation.x = -0.32;
  e.root.add(opticHousing);

  const opticLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.065, 10),
    makeStyledMaterial(0x161b20, { roughness: 0.2, metalness: 0.7 })
  );
  opticLens.position.set(-0.62, 2.26, 1.215);
  opticLens.rotation.x = -0.32;
  e.root.add(opticLens);

  // Spare track links hung neatly along both sloping casemate side walls + crisp Balkenkreuz
  // Right casemate side: index 1 (back-right) -> index 2 (front-right)
  const rightTrackFrame = quadFaceFrame(cBot[1], cBot[2], cTop[1], cTop[2], 1.54, 1.08, 0.36, 0.56);
  placeSpareTrackOnFace(e.root, rightTrackFrame, 5, 1.04, steelMat, 0.045);

  const rightCrossFrame = quadFaceFrame(cBot[1], cBot[2], cTop[1], cTop[2], 1.54, 1.08, 0.8, 0.5);
  placeEmblemOnFace(e.root, rightCrossFrame, 0.5, 0.02);

  // Left casemate side: index 3 (front-left) -> index 0 (back-left)
  const leftTrackFrame = quadFaceFrame(cBot[3], cBot[0], cTop[3], cTop[0], 1.54, 1.08, 0.64, 0.56);
  placeSpareTrackOnFace(e.root, leftTrackFrame, 5, 1.04, steelMat, 0.045);

  const leftCrossFrame = quadFaceFrame(cBot[3], cBot[0], cTop[3], cTop[0], 1.54, 1.08, 0.2, 0.5);
  placeEmblemOnFace(e.root, leftCrossFrame, 0.5, 0.02);

  // Roof details: ventilator dome, periscope hoods, commander hatch ring, and 4 casemate lifting hooks
  addRoofVentilator(e.root, 0.0, 2.62, 0.42, 0.22, darkMat);
  addPeriscopeHood(e.root, -0.58, 2.62, 0.56, 0.0, mainMat, darkMat, 1.05);
  addPeriscopeHood(e.root, 0.56, 2.62, 0.32, -0.18, mainMat, darkMat, 1.05);

  const hatchRing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.1, 14), darkMat);
  hatchRing.position.set(0, 2.65, -0.35);
  e.root.add(hatchRing);

  for (const [hx, hz] of [[-0.86, 0.78], [0.86, 0.78], [-0.82, -0.96], [0.82, -0.96]]) {
    addLiftingHook(e.root, hx, 2.62, hz, steelMat, Math.PI / 4, 1.05);
  }

  // Large twin rear casemate ammo-loading doors (with hinges, center seam & latch)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.84, 0.08), darkMat);
  doorFrame.position.set(0, 2.08, -1.21);
  e.root.add(doorFrame);

  for (const s of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.76, 0.09), mainMat);
    door.position.set(s * 0.33, 2.08, -1.225);
    e.root.add(door);

    for (const hy of [1.82, 2.32]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8), steelMat);
      hinge.position.set(s * 0.66, hy, -1.25);
      e.root.add(hinge);
    }
    const grab = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.055), steelMat);
    grab.position.set(s * 0.1, 2.08, -1.28);
    e.root.add(grab);
  }

  // Rear engine deck: twin circular armored fan domes, rectangular slatted grilles,
  // cylindrical gun-cleaning rod tube, and twin armored rear exhaust pipes
  for (const sx of [-0.58, 0.58]) {
    addCircularFanDome(e.root, sx, 1.57, -1.96, 0.34, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.57, -1.46, 0.58, 0.74, 0.36, darkMat);

  // Cylindrical gun-cleaning rod stowage tube mounted on rear-right deck edge
  const rodTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.18, 10), darkMat);
  rodTube.rotation.x = Math.PI / 2;
  rodTube.position.set(1.04, 1.65, -1.78);
  e.root.add(rodTube);
  for (const rz of [-1.2, -2.36]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 10), steelMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(1.04, 1.65, rz);
    e.root.add(cap);
  }

  // Twin armored rear exhaust pipes with flame-damper cowls
  for (const s of [-0.58, 0.58]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.84, 10), steelMat);
    pipe.position.set(s, 1.1, -2.62);
    e.root.add(pipe);

    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.56, 10), darkMat);
    shroud.position.set(s, 1.0, -2.62);
    e.root.add(shroud);
  }

  // Whip antenna on rear-left hull deck corner
  addWhipAntenna(e.root, -0.96, 1.62, -2.2, 1.75);

  // Authentic Tiger II interleaved 9-wheel Schachtellaufwerk track run
  addDetailedTrackRun(e, {
    trackX: 1.38,
    trackW: 0.54,
    length: 5.22,
    trackTopY: 1.24,
    wheelCount: 9,
    wheelR: 0.39,
    interleaved: true,
    fenderColor: 0x454d52,
    wheelColor: 0x555e63,
  });

  // Casemate fixed gun mount contract
  e.turret.position.set(0, 2.04, 0);
  e.root.add(e.turret);

  // Colossal 12.8cm PaK 44 L/55 barrel (no muzzle brake, reinforced breech sleeve & darkened bore)
  const breechSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.95, 16), darkMat);
  breechSleeve.rotation.x = Math.PI / 2;
  breechSleeve.position.set(0, 0, 2.15);
  breechSleeve.castShadow = true;
  e.turret.add(breechSleeve);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.24, 4.15, 16), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0, 3.85);
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  const muzzleLip = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.175, 0.14, 16), steelMat);
  muzzleLip.rotation.x = Math.PI / 2;
  muzzleLip.position.set(0, 0, 5.88);
  barrelGroup.add(muzzleLip);

  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.125, 14), boreMat);
  bore.position.set(0, 0, 5.955);
  barrelGroup.add(bore);

  e.muzzle.position.set(0, 0, 5.98);
  e.turret.add(e.muzzle);

  // Badger commander peeking from casemate roof
  addCritterCommander(e.root, 'badger', 1.15, 2.9, -0.35);
}

// ============================================================================
// 2. STAGE 1 BOSS: TIGER II "KÖNIGSTIGER" (Henschel Turret, 8.8cm KwK 43 L/71)
// ============================================================================

export function buildTiger2Boss(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x98885e, { camo: 'late_tri', roughness: 0.68, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x63583c, { roughness: 0.74, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x3a3e40, { roughness: 0.52, metalness: 0.5 });
  const woodMat = makeStyledMaterial(0x7c5432, { roughness: 0.9 });

  // TRUE Tiger II elongated 1.97:1 sloped hull (Length ~5.18, Width ~2.62 across tracks)
  const hullProfile = [
    [-2.42, 0.42],
    [2.05, 0.42],
    [2.62, 0.96], // Sharp iconic Tiger II nose wedge
    [1.48, 1.56], // Steep 50° sloped upper front glacis
    [-2.24, 1.56], // Long flat engine deck
    [-2.58, 0.94], // Sloped rear transom
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.22), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Inward-angled Tiger II upper hull sponson side armor
  const sBot = [[-1.32, -2.24], [1.32, -2.24], [1.32, 1.48], [-1.32, 1.48]];
  const sTop = [[-1.12, -2.2], [1.12, -2.2], [1.12, 1.44], [-1.12, 1.44]];
  const sideBevel = withBoxUVs(createLoftedArmorGeo(sBot, sTop, 0.34));
  const bevelMesh = new THREE.Mesh(sideBevel, mainMat);
  bevelMesh.position.y = 1.22;
  bevelMesh.castShadow = true;
  e.root.add(bevelMesh);

  // Crisp Balkenkreuz on angled upper hull sponson sides
  const hullRightFrame = quadFaceFrame(sBot[1], sBot[2], sTop[1], sTop[2], 1.22, 0.34, 0.58, 0.5);
  placeEmblemOnFace(e.root, hullRightFrame, 0.34, 0.018);

  const hullLeftFrame = quadFaceFrame(sBot[3], sBot[0], sTop[3], sTop[0], 1.22, 0.34, 0.42, 0.5);
  placeEmblemOnFace(e.root, hullLeftFrame, 0.34, 0.018);

  // Heavy front & rear tow shackles with cast nose clevis brackets
  addHeavyTowShackles(e.root, 0.85, 0.86, 2.54, steelMat, 1, 1.05);
  addHeavyTowShackles(e.root, 0.84, 0.94, -2.52, steelMat, -1, 1.05);

  // Bow MG ball mount + armored driver visor + Notek headlamp on steep 50° glacis
  addGlacisMgAndVisor(e.root, {
    mgPos: [0.58, 1.24, 2.08],
    visorPos: [-0.56, 1.3, 1.98],
    slopeTiltX: 0.484,
    bodyMat: mainMat,
    darkMat,
    steelMat,
    scale: 1.02,
  });
  addNotekHeadlamp(e.root, -0.92, 1.34, 2.1, darkMat);

  // Detailed rear engine deck: twin circular radiator fans + 4 rectangular slatted cooling grilles
  for (const sx of [-0.56, 0.56]) {
    addCircularFanDome(e.root, sx, 1.57, -1.78, 0.32, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.57, -1.26, 0.62, 0.72, 0.34, darkMat);
  addEngineDeckGrilles(e.root, 1.57, -2.06, 0.56, 0.66, 0.22, darkMat);

  // Twin armored rear exhausts with shrouds + rear wooden jack block & heavy jack
  for (const s of [-0.64, 0.64]) {
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.84, 10), steelMat);
    exPipe.position.set(s, 1.08, -2.56);
    e.root.add(exPipe);

    const exShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.58, 10), darkMat);
    exShroud.position.set(s, 0.98, -2.56);
    e.root.add(exShroud);
  }

  // Heavy rear jack & wooden jack block on rear transom center
  const jackBlock = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.18), woodMat);
  jackBlock.position.set(0.0, 1.24, -2.48);
  e.root.add(jackBlock);

  const jackBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), steelMat);
  jackBody.position.set(0.28, 1.06, -2.56);
  e.root.add(jackBody);

  // Authentic Tiger II interleaved 9-wheel Schachtellaufwerk + wide tracks
  addDetailedTrackRun(e, {
    trackX: 1.36,
    trackW: 0.54,
    length: 5.02,
    trackTopY: 1.22,
    wheelCount: 9,
    wheelR: 0.39,
    interleaved: true,
    fenderColor: 0x63583c,
    wheelColor: 0x73684a,
  });

  // ICONIC TIGER II HENSCHEL TURRET:
  // Narrower sloped-back trapezoidal front face, long inward-sloping side cheeks, overhanging rear bustle
  e.turret.position.set(0, 1.56, 0.14);
  e.root.add(e.turret);

  const tBot = [
    [-0.78, -1.76], [0.78, -1.76], // Tapered overhanging rear bustle
    [1.06, -0.18], // Widest turret cheeks
    [0.72, 1.28], [-0.72, 1.28], // Narrower flat Henschel front plate
    [-1.06, -0.18],
  ];
  const tTop = [
    [-0.6, -1.62], [0.6, -1.62],
    [0.8, -0.16],
    [0.58, 1.12], [-0.58, 1.12],
    [-0.8, -0.16],
  ];
  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, 0.96)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Spare track link racks hung neatly along both angled rear Henschel turret cheeks
  // Right rear cheek: index 1 -> index 2; Left rear cheek: index 5 -> index 0
  const rightRearCheek = quadFaceFrame(tBot[1], tBot[2], tTop[1], tTop[2], 0, 0.96, 0.52, 0.52);
  placeSpareTrackOnFace(e.turret, rightRearCheek, 4, 0.95, steelMat, 0.042);

  const leftRearCheek = quadFaceFrame(tBot[5], tBot[0], tTop[5], tTop[0], 0, 0.96, 0.48, 0.52);
  placeSpareTrackOnFace(e.turret, leftRearCheek, 4, 0.95, steelMat, 0.042);

  // Crisp Balkenkreuz on both angled forward Henschel turret cheeks
  // Right forward cheek: index 2 -> index 3; Left forward cheek: index 4 -> index 5
  const rightFwdCheek = quadFaceFrame(tBot[2], tBot[3], tTop[2], tTop[3], 0, 0.96, 0.5, 0.52);
  placeEmblemOnFace(e.turret, rightFwdCheek, 0.46, 0.02);

  const leftFwdCheek = quadFaceFrame(tBot[4], tBot[5], tTop[4], tTop[5], 0, 0.96, 0.5, 0.52);
  placeEmblemOnFace(e.turret, leftFwdCheek, 0.46, 0.02);

  // Commander cupola offset left-rear + ring of 7 armored periscope blocks
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.24, 14), darkMat);
  cupola.position.set(-0.34, 1.06, -0.34);
  e.turret.add(cupola);

  const cupolaLip = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.045, 14), steelMat);
  cupolaLip.position.set(-0.34, 1.18, -0.34);
  e.turret.add(cupolaLip);

  for (let p = 0; p < 7; p++) {
    const a = (p / 7) * Math.PI * 2;
    const peri = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.08), steelMat);
    peri.position.set(-0.34 + Math.cos(a) * 0.37, 1.12, -0.34 + Math.sin(a) * 0.37);
    peri.rotation.y = -a;
    e.turret.add(peri);
  }

  // Turret roof ventilator, loader hatch, and 3 classic Henschel turret lifting hooks
  addRoofVentilator(e.turret, 0.08, 0.96, 0.46, 0.19, darkMat);
  addCircularHatch(e.turret, 0.32, 0.98, -0.22, 0.26, mainMat, darkMat, steelMat, 'y');

  for (const [lx, lz] of [[-0.44, 0.84], [0.44, 0.84], [0.0, -1.28]]) {
    addLiftingHook(e.turret, lx, 0.96, lz, steelMat, Math.PI / 2, 1.0);
  }

  // Large circular rear turret escape / ammo hatch on overhanging rear bustle plate
  const escapeHatch = addCircularHatch(e.turret, 0, 0.46, -1.72, 0.34, mainMat, darkMat, steelMat, '-z');
  escapeHatch.rotation.x = -Math.PI / 2 + 0.145;

  // Cast conical Saukopf mantlet with bolted flange, coaxial MG port & gunner optic
  const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 0.78, 18), darkMat);
  mantlet.rotation.x = Math.PI / 2;
  mantlet.position.set(0, 0.48, 1.56);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const mantletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.52, 0.14, 16), steelMat);
  mantletBase.rotation.x = Math.PI / 2;
  mantletBase.position.set(0, 0.48, 1.22);
  e.turret.add(mantletBase);

  const coaxPort = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.28, 8), steelMat);
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(0.32, 0.48, 1.48);
  e.turret.add(coaxPort);

  const sightAperture = new THREE.Mesh(
    new THREE.CircleGeometry(0.055, 10),
    makeStyledMaterial(0x131618, { roughness: 0.2, metalness: 0.7 })
  );
  sightAperture.position.set(-0.32, 0.52, 1.38);
  e.turret.add(sightAperture);

  // Authentic two-section stepped 8.8cm KwK 43 L/71 barrel (thick rear section stepping cleanly down to slender front tube)
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.195, 1.85, 16), steelMat);
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.set(0, 0.48, 2.75);
  barrelRear.castShadow = true;
  barrelGroup.add(barrelRear);

  const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.138, 2.28, 16), steelMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0, 0.48, 4.78);
  barrelFront.castShadow = true;
  barrelGroup.add(barrelFront);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0.48, 5.98, 1.22, steelMat);

  // Command radio mast + red pennant on rear bustle
  const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 8), darkMat);
  mastBase.position.set(0.54, 1.0, -1.35);
  e.turret.add(mastBase);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 1.85, 6), steelMat);
  mast.position.set(0.54, 1.85, -1.35);
  e.turret.add(mast);

  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.34, 0.78),
    makeStyledMaterial(0xd93829, { roughness: 0.65 })
  );
  pennant.position.set(0.54, 2.58, -1.72);
  e.turret.add(pennant);

  e.muzzle.position.set(0, 0.48, 6.26);
  e.turret.add(e.muzzle);

  // General Badger commander peeking out of commander cupola
  addCritterCommander(e.turret, 'general_badger', 1.22, 1.38, -0.34, -0.34);
}

// ============================================================================
// 3. STAGE 2 BOSS: STURMTIGER (38cm RW 61 Rocket Mortar on Tiger I Hull)
// ============================================================================

export function buildSturmtigerBoss(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x826f50, { camo: 'autumn_ambush', roughness: 0.7, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x554834, { roughness: 0.76, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x3a3d3b, { roughness: 0.54, metalness: 0.48 });
  const boreMat = makeStyledMaterial(0x111111, { roughness: 0.95 });

  // Stout 1.70:1 wide Tiger I lower hull (Length ~4.55, Width ~2.68)
  const hullProfile = [
    [-2.16, 0.42],
    [2.05, 0.42],
    [2.28, 0.94],
    [2.16, 1.34],
    [-2.18, 1.34],
    [-2.26, 0.88],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.46), darkMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Heavy front & rear Tiger I tow shackles with cast clevis mounts
  addHeavyTowShackles(e.root, 0.92, 0.86, 2.24, steelMat, 1, 1.08);
  addHeavyTowShackles(e.root, 0.92, 0.88, -2.24, steelMat, -1, 1.08);

  // Spare track links mounted across lower front glacis with steel retainer bar
  const lowerGlacisTracks = addSpareTrackRow(e.root, 0, 1.14, 2.26, 6, 1.3, 0, 1.06);
  const trackBar = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.05, 0.06), steelMat);
  trackBar.position.set(0, 0.04, 0);
  lowerGlacisTracks.add(trackBar);

  // Classic Tiger I twin vertical cylindrical rear exhaust mufflers with armored heat shields
  for (const s of [-0.62, 0.62]) {
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.96, 12), steelMat);
    muffler.position.set(s, 0.98, -2.32);
    e.root.add(muffler);

    const heatShield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.82, 12, 1, true, Math.PI * 0.45, Math.PI * 1.1),
      darkMat
    );
    heatShield.position.set(s, 0.96, -2.32);
    e.root.add(heatShield);

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 8), steelMat);
    tip.position.set(s, 1.48, -2.32);
    tip.rotation.x = -0.35;
    e.root.add(tip);
  }

  // Rear engine deck circular fan grilles & slatted cooling vents
  for (const sx of [-0.66, 0.66]) {
    addCircularFanDome(e.root, sx, 1.35, -1.72, 0.3, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.35, -1.36, 0.64, 0.72, 0.28, darkMat);

  // Iconic tall, steeply sloped 150mm Sturmtiger pillbox casemate
  const cBot = [[-1.42, -1.16], [1.42, -1.16], [1.42, 2.12], [-1.42, 2.12]];
  const cTop = [[-1.24, -1.04], [1.24, -1.04], [1.24, 0.98], [-1.24, 0.98]];
  const casemate = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(cBot, cTop, 1.24)), mainMat);
  casemate.position.y = 1.32;
  casemate.castShadow = true;
  casemate.receiveShadow = true;
  e.root.add(casemate);

  // Bow MG ball mount & armored driver visor plate on steep front 150mm casemate
  // Front casemate face slopes from (z=2.12, y=1.32) to (z=0.98, y=2.56) -> angle = atan2(1.14, 1.24) = 0.743 rad
  addGlacisMgAndVisor(e.root, {
    mgPos: [0.88, 1.72, 1.78],
    visorPos: [-0.86, 1.78, 1.72],
    slopeTiltX: 0.743,
    bodyMat: mainMat,
    darkMat,
    steelMat,
    scale: 1.05,
  });

  // Notek headlamp on front-left casemate shoulder
  addNotekHeadlamp(e.root, -1.12, 1.44, 2.14, darkMat);

  // Bolted front armor seams & heavy corner rivets along steeply sloped 150mm casemate
  const frontEdgeLen = Math.hypot(0.18, 1.24, 1.14);
  for (const s of [-1, 1]) {
    const start = new THREE.Vector3(s * 1.42, 1.32, 2.12);
    const end = new THREE.Vector3(s * 1.24, 2.56, 0.98);
    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    const mid = start.clone().lerp(end, 0.5);

    const seamPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, frontEdgeLen, 0.11), darkMat);
    seamPlate.position.copy(mid);
    seamPlate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    e.root.add(seamPlate);

    for (let r = 0; r < 6; r++) {
      const t = (r + 0.5) / 6;
      const p = start.clone().lerp(end, t);
      const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), steelMat);
      rivet.position.set(p.x + s * 0.03, p.y + 0.02, p.z + 0.04);
      e.root.add(rivet);
    }
  }
  // Top front roof edge weld/bolt strip
  const roofBoltStrip = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.06, 0.12), darkMat);
  roofBoltStrip.position.set(0, 2.56, 1.02);
  e.root.add(roofBoltStrip);
  for (let i = -4; i <= 4; i++) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 6), steelMat);
    bolt.position.set(i * 0.27, 2.59, 1.02);
    e.root.add(bolt);
  }

  // Crisp Balkenkreuz on both steeply sloped casemate side walls
  const rightSideFrame = quadFaceFrame(cBot[1], cBot[2], cTop[1], cTop[2], 1.32, 1.24, 0.45, 0.5);
  placeEmblemOnFace(e.root, rightSideFrame, 0.56, 0.02);

  const leftSideFrame = quadFaceFrame(cBot[3], cBot[0], cTop[3], cTop[0], 1.32, 1.24, 0.55, 0.5);
  placeEmblemOnFace(e.root, leftSideFrame, 0.56, 0.02);

  // Roof details: large 380mm loading hatch, armored ventilator, periscope, lifting hooks, whip antenna
  const loadingHatch = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.72), darkMat);
  loadingHatch.position.set(0.04, 2.59, 0.46);
  e.root.add(loadingHatch);
  const hatchLid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.62), mainMat);
  hatchLid.position.set(0.04, 2.64, 0.46);
  e.root.add(hatchLid);
  const hatchHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.045), steelMat);
  hatchHandle.position.set(0.04, 2.68, 0.66);
  e.root.add(hatchHandle);

  addRoofVentilator(e.root, -0.74, 2.56, 0.48, 0.18, darkMat);
  addPeriscopeHood(e.root, -0.78, 2.56, -0.22, 0.0, mainMat, darkMat, 1.1);

  const cmdRing = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.43, 0.1, 14), darkMat);
  cmdRing.position.set(0, 2.59, -0.22);
  e.root.add(cmdRing);

  for (const [lx, lz] of [[-1.08, 0.78], [1.08, 0.78], [-1.08, -0.88], [0.56, -0.88]]) {
    addLiftingHook(e.root, lx, 2.56, lz, steelMat, Math.PI / 4, 1.05);
  }

  addWhipAntenna(e.root, -1.08, 2.58, -0.94, 1.7);

  // Detailed roof-mounted 380mm rocket loading jib crane with winch drum & hanging cable hook
  const cranePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.18, 10), darkMat);
  cranePedestal.position.set(1.06, 2.64, -0.78);
  e.root.add(cranePedestal);

  const cranePost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 10), steelMat);
  cranePost.position.set(1.06, 3.05, -0.78);
  cranePost.castShadow = true;
  e.root.add(cranePost);

  const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.28), steelMat);
  craneBoom.position.set(1.06, 3.55, -1.32);
  craneBoom.rotation.x = 0.25;
  craneBoom.castShadow = true;
  e.root.add(craneBoom);

  const craneGusset = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.72), darkMat);
  craneGusset.position.set(1.06, 3.24, -1.04);
  craneGusset.rotation.x = -0.68;
  e.root.add(craneGusset);

  // Winch drum + hand crank wheel
  const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 12), darkMat);
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(1.06, 2.94, -0.94);
  e.root.add(winchDrum);

  const winchWheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 12), steelMat);
  winchWheel.rotation.y = Math.PI / 2;
  winchWheel.position.set(1.18, 2.94, -0.94);
  e.root.add(winchWheel);

  // Hanging steel cable + pulley block + crane hook
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 6), steelMat);
  cable.position.set(1.06, 3.3, -1.86);
  e.root.add(cable);

  const pulleyBlock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), darkMat);
  pulleyBlock.position.set(1.06, 2.86, -1.86);
  e.root.add(pulleyBlock);

  const craneHook = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.024, 6, 10, Math.PI * 1.35),
    steelMat
  );
  craneHook.position.set(1.06, 2.74, -1.86);
  craneHook.rotation.z = Math.PI * 0.8;
  e.root.add(craneHook);

  // Wide Tiger I interleaved tracks
  addDetailedTrackRun(e, {
    trackX: 1.46,
    trackW: 0.6,
    length: 4.46,
    trackTopY: 1.22,
    wheelCount: 8,
    wheelR: 0.39,
    interleaved: true,
    fenderColor: 0x554834,
    wheelColor: 0x695a42,
  });

  // Massive recessed ball-socket mount + armored flange ring
  const ballMantlet = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 14), darkMat);
  ballMantlet.position.set(0, 1.88, 1.56);
  ballMantlet.castShadow = true;
  e.root.add(ballMantlet);

  const socketRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.07, 8, 18), steelMat);
  socketRing.position.set(0, 1.88, 1.58);
  socketRing.rotation.x = -0.74;
  e.root.add(socketRing);

  // Casemate fixed gun mount contract
  e.turret.position.set(0, 1.88, 0);
  e.root.add(e.turret);

  // Unmistakable HOLLOW gaping 380mm RW 61 rocket mortar with counterweight muzzle collar,
  // 12 radial gas-vent holes, thick muzzle face ring, and deep hollow inner bore cavity!
  const mortarPitch = -0.16;
  const mortarGroup = new THREE.Group();
  mortarGroup.position.set(0, 0, 1.56);
  mortarGroup.rotation.x = mortarPitch;
  e.turret.add(mortarGroup);

  const barrelGroup = new THREE.Group();
  mortarGroup.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  // Open-ended outer 380mm mortar barrel shell (no solid plug!)
  const rocketBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.49, 1.72, 24, 1, true),
    steelMat
  );
  rocketBarrel.rotation.x = Math.PI / 2;
  rocketBarrel.position.set(0, 0, 0.78);
  rocketBarrel.castShadow = true;
  barrelGroup.add(rocketBarrel);

  // Open-ended outer counterweight muzzle collar
  const muzzleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.28, 24, 1, true),
    darkMat
  );
  muzzleCollar.rotation.x = Math.PI / 2;
  muzzleCollar.position.set(0, 0, 1.56);
  muzzleCollar.castShadow = true;
  barrelGroup.add(muzzleCollar);

  // Rear step ring of counterweight collar
  const collarBack = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.54, 24), darkMat);
  collarBack.rotation.y = Math.PI;
  collarBack.position.set(0, 0, 1.42);
  barrelGroup.add(collarBack);

  // Flat annular front muzzle face (hollow hole of radius 0.375 in the center!)
  const collarFace = new THREE.Mesh(new THREE.RingGeometry(0.375, 0.54, 24), darkMat);
  collarFace.position.set(0, 0, 1.7);
  barrelGroup.add(collarFace);

  // Iconic ring of 12 rocket exhaust vent holes around the annular muzzle face
  for (let v = 0; v < 12; v++) {
    const a = (v / 12) * Math.PI * 2;
    const vent = new THREE.Mesh(new THREE.CircleGeometry(0.032, 8), boreMat);
    vent.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 1.706);
    barrelGroup.add(vent);
  }

  // Deep hollow inner bore cylinder wall (BackSide so you can look deep inside!) + inner breech cap
  const innerBoreWallMat = makeStyledMaterial(0x161618, { roughness: 0.92, metalness: 0.2 });
  innerBoreWallMat.side = THREE.BackSide;
  const innerBoreWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.375, 0.375, 1.55, 22, 1, true),
    innerBoreWallMat
  );
  innerBoreWall.rotation.x = Math.PI / 2;
  innerBoreWall.position.set(0, 0, 0.925);
  barrelGroup.add(innerBoreWall);

  const deepBreechCap = new THREE.Mesh(new THREE.CircleGeometry(0.375, 20), boreMat);
  deepBreechCap.position.set(0, 0, 0.16);
  barrelGroup.add(deepBreechCap);

  // Subtle metallic inner rifling rim right at the hollow opening
  const riflingLip = new THREE.Mesh(new THREE.TorusGeometry(0.378, 0.018, 8, 24), steelMat);
  riflingLip.position.set(0, 0, 1.698);
  barrelGroup.add(riflingLip);

  // Place muzzle dead-center at the hollow 380mm barrel mouth inside mortarGroup
  e.muzzle.position.set(0, 0, 1.76);
  mortarGroup.add(e.muzzle);

  // Brigadier Boar commander
  addCritterCommander(e.root, 'brigadier_boar', 1.32, 2.86, -0.22);
}

// ============================================================================
// 4. STAGE 3 FINALE BOSS: PANZER VIII "MAUS" (188-Ton Super-Heavy Tank)
// ============================================================================

export function buildMausBoss(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x5b6978, { camo: 'grey_weathered', roughness: 0.64, metalness: 0.3 })
  );
  const turretMat = e._track(
    createAxisPaintMaterial(0x465260, { camo: 'grey_weathered', roughness: 0.68, metalness: 0.34 })
  );
  const darkMat = e._track(makeStyledMaterial(0x3a4552, { roughness: 0.72, metalness: 0.35 }));
  const steelMat = makeStyledMaterial(0x2b323b, { roughness: 0.52, metalness: 0.5 });
  const boreMat = makeStyledMaterial(0x111111, { roughness: 0.95 });

  // Colossal elongated 188-ton Maus hull (Length ~6.3, Width ~3.2 across full skirt aprons)
  const hullProfile = [
    [-3.05, 0.44],
    [2.6, 0.44],
    [3.16, 1.05], // Sloped lower/upper Maus nose
    [2.28, 1.76], // Heavy 200mm sloped upper front hull
    [-2.96, 1.76], // Enormous flat top hull deck
    [-3.16, 1.1],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.65), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Massive heavy tow shackles front & rear with heavy cast eye brackets
  addHeavyTowShackles(e.root, 1.02, 0.98, 3.12, steelMat, 1, 1.25);
  addHeavyTowShackles(e.root, 1.02, 1.04, -3.14, steelMat, -1, 1.25);

  // Armored driver & radio-operator periscope hoods on sloped upper glacis + front hatches
  // Upper glacis runs from (z=3.16, y=1.05) to (z=2.28, y=1.76) -> slope ~0.68 rad
  for (const sx of [-0.66, 0.66]) {
    addPeriscopeHood(e.root, sx, 1.68, 2.38, 0.0, mainMat, darkMat, 1.18);
    addCircularHatch(e.root, sx, 1.77, 1.92, 0.27, mainMat, darkMat, steelMat, 'y');
  }
  addNotekHeadlamp(e.root, -1.04, 1.62, 2.52, darkMat);

  // Massive full-length vertical armored track skirt aprons with recessed mud-clearance cutouts,
  // vertical armor bolt strips, and crisp large Balkenkreuz emblems
  for (const side of [-1, 1]) {
    const ax = side * 1.82;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.34, 6.08), darkMat);
    apron.position.set(ax, 1.08, -0.02);
    apron.castShadow = true;
    apron.receiveShadow = true;
    e.root.add(apron);

    // Upper armor cap bevel strip along top of apron
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.09, 6.1), steelMat);
    topTrim.position.set(ax, 1.74, -0.02);
    e.root.add(topTrim);

    // Recessed mud-clearance cutouts along the lower edge of the track skirt apron
    for (let m = 0; m < 6; m++) {
      const mz = -2.35 + m * 0.94;
      const cutout = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.42), boreMat);
      cutout.position.set(ax + side * 0.145, 0.56, mz);
      e.root.add(cutout);

      const cutoutRim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.46), steelMat);
      cutoutRim.position.set(ax + side * 0.16, 0.72, mz);
      e.root.add(cutoutRim);
    }

    // Vertical armor plate seam & bolt strips dividing the heavy side apron
    for (const bz of [-2.4, -1.2, 0.0, 1.2, 2.4]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.26, 0.09), steelMat);
      strip.position.set(ax + side * 0.165, 1.08, bz);
      e.root.add(strip);

      for (let b = 0; b < 4; b++) {
        const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.055), mainMat);
        bolt.position.set(ax + side * 0.185, 0.62 + b * 0.32, bz);
        e.root.add(bolt);
      }
    }

    // Crisp large Balkenkreuz on hull skirt aprons
    addBalkenkreuz(e.root, ax + side * 0.175, 1.18, 0.6, 0.68, side > 0 ? 'right' : 'left');
  }

  // Huge flat hull deck: twin long armored radiator louver banks + circular inspection hatches
  // Kept cleanly low-profile so the rear-mounted Maus turret rotates 360° with zero clipping
  addEngineDeckGrilles(e.root, 1.77, 1.22, 0.68, 0.88, 1.16, darkMat);
  addEngineDeckGrilles(e.root, 1.77, -2.66, 0.72, 0.92, 0.44, darkMat);

  for (const [hx, hz, hr] of [
    [-0.95, 0.22, 0.24],
    [0.95, 0.22, 0.24],
    [0.0, -2.68, 0.26],
    [0.0, 1.38, 0.22],
  ]) {
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr * 1.05, 0.055, 14), darkMat);
    hatch.position.set(hx, 1.78, hz);
    e.root.add(hatch);
    const centerBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 6), steelMat);
    centerBolt.position.set(hx, 1.79, hz);
    e.root.add(centerBolt);
  }

  // Iconic rear cylindrical external auxiliary fuel drum with steel mounting straps & fuel pipes
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 2.45, 18), darkMat);
  fuelTank.rotation.z = Math.PI / 2;
  fuelTank.position.set(0, 1.38, -3.52);
  fuelTank.castShadow = true;
  e.root.add(fuelTank);

  for (const sx of [-1.22, 1.22]) {
    const endRim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.06, 18), steelMat);
    endRim.rotation.z = Math.PI / 2;
    endRim.position.set(sx, 1.38, -3.52);
    e.root.add(endRim);
  }

  // Three heavy steel mounting straps & rear hull brackets securing the auxiliary drum
  for (const sx of [-0.82, 0, 0.82]) {
    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.555, 0.555, 0.1, 18), steelMat);
    strap.rotation.z = Math.PI / 2;
    strap.position.set(sx, 1.38, -3.52);
    e.root.add(strap);

    const upperBracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.54), steelMat);
    upperBracket.position.set(sx, 1.72, -3.26);
    e.root.add(upperBracket);

    const lowerBracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.52), steelMat);
    lowerBracket.position.set(sx, 1.04, -3.28);
    e.root.add(lowerBracket);
  }

  // Twin armored fuel feed pipes linking drum to rear hull
  for (const sx of [-0.36, 0.36]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.52, 8), steelMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx, 1.56, -3.22);
    e.root.add(pipe);
  }

  // Super-heavy rear-drive track run (10 road wheels per side, wide 0.68m tracks)
  addDetailedTrackRun(e, {
    trackX: 1.54,
    trackW: 0.68,
    length: 5.95,
    trackTopY: 1.32,
    wheelCount: 10,
    wheelR: 0.36,
    interleaved: false,
    fenderColor: 0x3a4552,
    wheelColor: 0x4b5866,
    rearDrive: true,
  });

  // Rear-mounted colossal Maus turret with ICONIC CURVED CYLINDRICAL FRONT MANTLET
  e.turret.position.set(0, 1.76, -0.68);
  e.root.add(e.turret);

  const tBot = [
    [-1.24, -1.78], [1.24, -1.78],
    [1.46, 0.3],
    [1.26, 1.48], [-1.26, 1.48],
    [-1.46, 0.3],
  ];
  const tTop = [
    [-0.96, -1.66], [0.96, -1.66],
    [1.14, 0.25],
    [1.04, 1.32], [-1.04, 1.32],
    [-1.14, 0.25],
  ];
  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, 1.36)), turretMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Crisp large Balkenkreuz on both sloped Maus turret side cheeks
  // Right side rear cheek: index 1 -> index 2; Left side rear cheek: index 5 -> index 0
  const tRightFrame = quadFaceFrame(tBot[1], tBot[2], tTop[1], tTop[2], 0, 1.36, 0.56, 0.52);
  placeEmblemOnFace(e.turret, tRightFrame, 0.64, 0.022);

  const tLeftFrame = quadFaceFrame(tBot[5], tBot[0], tTop[5], tTop[0], 0, 1.36, 0.44, 0.52);
  placeEmblemOnFace(e.turret, tLeftFrame, 0.64, 0.022);

  // Iconic huge curved cylindrical Maus front turret mantlet + side trunnion caps
  const curvedFront = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.38, 22), mainMat);
  curvedFront.rotation.z = Math.PI / 2;
  curvedFront.position.set(0, 0.68, 1.46);
  curvedFront.castShadow = true;
  e.turret.add(curvedFront);

  for (const sx of [-1.2, 1.2]) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 14), steelMat);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx, 0.68, 1.46);
    e.turret.add(trunnion);
  }

  // Gunner optic aperture & coaxial MG slit on curved mantlet front
  const opticRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.18, 10), darkMat);
  opticRecess.rotation.x = Math.PI / 2;
  opticRecess.position.set(-0.76, 0.78, 2.08);
  e.turret.add(opticRecess);

  const opticGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.068, 10),
    makeStyledMaterial(0x14181e, { roughness: 0.2, metalness: 0.75 })
  );
  opticGlass.position.set(-0.76, 0.78, 2.175);
  e.turret.add(opticGlass);

  // 12.8cm KwK 44 main gun (with reinforced mantlet collar & darkened bore) + coaxial 75mm KwK 44
  const mainCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.56, 16), darkMat);
  mainCollar.rotation.x = Math.PI / 2;
  mainCollar.position.set(-0.24, 0.72, 2.08);
  e.turret.add(mainCollar);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const mainBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 4.1, 16), steelMat);
  mainBarrel.rotation.x = Math.PI / 2;
  mainBarrel.position.set(-0.24, 0.72, 3.65);
  mainBarrel.castShadow = true;
  barrelGroup.add(mainBarrel);

  const mainMuzzleLip = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.22, 0.14, 16), steelMat);
  mainMuzzleLip.rotation.x = Math.PI / 2;
  mainMuzzleLip.position.set(-0.24, 0.72, 5.65);
  barrelGroup.add(mainMuzzleLip);

  const mainBore = new THREE.Mesh(new THREE.CircleGeometry(0.165, 16), boreMat);
  mainBore.position.set(-0.24, 0.72, 5.725);
  barrelGroup.add(mainBore);

  const coaxCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 12), darkMat);
  coaxCollar.rotation.x = Math.PI / 2;
  coaxCollar.position.set(0.46, 0.72, 2.04);
  e.turret.add(coaxCollar);

  const coaxBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 2.25, 12), steelMat);
  coaxBarrel.rotation.x = Math.PI / 2;
  coaxBarrel.position.set(0.46, 0.72, 2.75);
  coaxBarrel.castShadow = true;
  e.turret.add(coaxBarrel);

  const coaxBore = new THREE.Mesh(new THREE.CircleGeometry(0.088, 12), boreMat);
  coaxBore.position.set(0.46, 0.72, 3.88);
  e.turret.add(coaxBore);

  // Turret roof hatches, ventilator, periscopes, 4 lifting hooks, rear pistol/ammo escape hatch,
  // and twin tall radio whip antennas
  addCircularHatch(e.turret, 0.52, 1.37, -0.34, 0.34, mainMat, darkMat, steelMat, 'y');
  const cmdCupolaRing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 0.14, 16), darkMat);
  cmdCupolaRing.position.set(0, 1.4, -0.22);
  e.turret.add(cmdCupolaRing);

  addRoofVentilator(e.turret, 0.0, 1.36, 0.68, 0.24, darkMat);
  addPeriscopeHood(e.turret, -0.62, 1.36, 0.62, 0.0, mainMat, darkMat, 1.15);
  addPeriscopeHood(e.turret, 0.62, 1.36, 0.62, 0.0, mainMat, darkMat, 1.15);

  for (const [lx, lz] of [[-0.88, 1.06], [0.88, 1.06], [-0.82, -1.46], [0.82, -1.46]]) {
    addLiftingHook(e.turret, lx, 1.36, lz, steelMat, Math.PI / 4, 1.2);
  }

  // Rear turret circular pistol/ammo escape hatch
  const rearHatch = addCircularHatch(e.turret, 0, 0.68, -1.73, 0.38, mainMat, darkMat, steelMat, '-z');
  rearHatch.rotation.x = -Math.PI / 2 + 0.088;

  // Twin tall radio whip antennas on rear turret roof corners
  addWhipAntenna(e.turret, -0.78, 1.38, -1.48, 2.25);
  addWhipAntenna(e.turret, 0.78, 1.38, -1.48, 2.25);

  e.muzzle.position.set(-0.24, 0.72, 5.75);
  e.turret.add(e.muzzle);

  // Marshal Bear commander peeking from the Maus turret roof
  addCritterCommander(e.turret, 'marshal_bear', 1.36, 1.72, -0.22);
}
