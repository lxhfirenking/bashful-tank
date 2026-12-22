import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';
import {
  createAxisPaintMaterial,
  addBalkenkreuz,
  createSideExtrudeGeo,
  createLoftedArmorGeo,
  addDetailedTrackRun,
  addTowHooks,
  addNotekHeadlamp,
  addSpareTrackRow,
  addEngineDeckGrilles,
  addWhipAntenna,
  addCritterCommander,
} from './shared.js';

// ============================================================================
// INTERNAL MUSEUM-GRADE SIEGE ARTILLERY HELPERS
// ============================================================================

/**
 * Generates crisp planar box-projected UVs for non-indexed lofted armor geometry
 * so painted WWII camo textures wrap seamlessly across sloped faces.
 */
function withBoxUVs(geo, scale = 0.28) {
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
 * Builds a cylinder strut cleanly aligned between two 3D points pA and pB.
 */
function addStrutBetween(parent, pA, pB, radiusTop, radiusBot, mat, segs = 10) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBot, len, segs),
    mat
  );
  mesh.position.copy(pA).lerp(pB, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Heavy cast tow clevis brackets paired with addTowHooks shackles.
 */
function addHeavyTowShackles(parent, halfSpanX, y, z, mat, dirZ = 1, scale = 1) {
  addTowHooks(parent, halfSpanX, y, z + dirZ * 0.08 * scale, mat);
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
 * Heavy German circular armored radiator fan dome with recessed dark cavity,
 * radial spokes, and central hub.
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
    makeStyledMaterial(0x181b19, { roughness: 0.94 })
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
 * Bolted circular crew hatch with hinge and grab handle.
 */
function addCircularHatch(parent, x, y, z, radius, bodyMat, darkMat, steelMat) {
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

  parent.add(g);
  return g;
}

/**
 * Builds a single authentic WWII 15 cm Wurfgranate 41 spin-stabilized rocket
 * (standing upright along +Y, total height ~0.92m):
 * rear warhead section -> angled venturi nozzle ring -> forward motor body ->
 * yellow HE band -> tapered ballistic nose cone & fuze tip + stabilizer guide fins.
 */
function createWurfgranate41Mesh(rocketMat, bandMat, steelMat, brassMat, boreMat) {
  const g = new THREE.Group();

  // Rear fragmentation warhead base cup
  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.06, 12), steelMat);
  baseCap.position.y = 0.03;
  g.add(baseCap);

  // Rear HE warhead casing + 4 subtle stabilizing guide lugs/fins
  const warheadBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.066, 0.24, 14), rocketMat);
  warheadBody.position.y = 0.18;
  warheadBody.castShadow = true;
  g.add(warheadBody);

  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.14, 0.034), steelMat);
    fin.position.set(Math.sin(a) * 0.072, 0.12, Math.cos(a) * 0.072);
    fin.rotation.y = a;
    g.add(fin);
  }

  // Iconic Wurfgranate 41 canted-venturi exhaust collar ring
  const venturiRing = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.08, 14), steelMat);
  venturiRing.position.y = 0.34;
  g.add(venturiRing);

  for (let v = 0; v < 8; v++) {
    const a = (v / 8) * Math.PI * 2;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.032, 6), boreMat);
    nozzle.position.set(Math.cos(a) * 0.068, 0.325, Math.sin(a) * 0.068);
    nozzle.rotation.z = Math.cos(a) * 0.42;
    nozzle.rotation.x = -Math.sin(a) * 0.42;
    g.add(nozzle);
  }

  // Forward rocket motor body
  const motorTube = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.069, 0.34, 14), rocketMat);
  motorTube.position.y = 0.55;
  motorTube.castShadow = true;
  g.add(motorTube);

  // Yellow-ochre high-explosive identification stripe
  const heBand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.065, 14), bandMat);
  heBand.position.y = 0.66;
  g.add(heBand);

  // Tapered ballistic nose cone + brass percussion fuze tip
  const noseCone = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.068, 0.15, 14), rocketMat);
  noseCone.position.y = 0.795;
  noseCone.castShadow = true;
  g.add(noseCone);

  const fuze = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 10), brassMat);
  fuze.position.y = 0.9;
  g.add(fuze);

  return g;
}

/**
 * Builds a WWII German finger-jointed wooden 15 cm Nebelwerfer rocket crate (Kiste)
 * with plank seams, iron reinforcement bands, toggle latches & rope carrying handles.
 */
function createRocketCrate(woodMat, woodDarkMat, steelMat, ropeMat, openWithRockets = false, rocketMats = null) {
  const g = new THREE.Group();
  const w = 0.82;
  const h = 0.25;
  const d = 0.36;

  // Main wooden crate body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Recessed horizontal plank seams on front & back faces
  for (const sz of [-d * 0.502, d * 0.502]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.014, 0.008), woodDarkMat);
    seam.position.set(0, h * 0.52, sz);
    g.add(seam);
  }

  // Iron reinforcement corner straps & latches
  for (const bx of [-w * 0.44, 0, w * 0.44]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.042, h + 0.016, d + 0.018), steelMat);
    strap.position.set(bx, h * 0.5, 0);
    g.add(strap);
  }
  for (const lx of [-0.22, 0.22]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.028), steelMat);
    latch.position.set(lx, h * 0.72, d * 0.51);
    g.add(latch);
  }

  // Side rope carrying handles
  for (const sx of [-w * 0.51, w * 0.51]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 10, Math.PI), ropeMat);
    handle.rotation.y = Math.PI / 2;
    handle.rotation.x = Math.PI;
    handle.position.set(sx, h * 0.56, 0);
    g.add(handle);
  }

  if (openWithRockets && rocketMats) {
    // Dark recessed interior trough + wooden spacer cradles
    const recess = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.04, d - 0.08), woodDarkMat);
    recess.position.y = h - 0.01;
    g.add(recess);

    // Two horizontal 15 cm rockets nestled in the open crate
    for (const rz of [-0.08, 0.08]) {
      const rMesh = createWurfgranate41Mesh(
        rocketMats.rocketMat,
        rocketMats.bandMat,
        rocketMats.steelMat,
        rocketMats.brassMat,
        rocketMats.boreMat
      );
      rMesh.scale.setScalar(0.8);
      rMesh.rotation.z = -Math.PI / 2;
      rMesh.position.set(-0.36, h + 0.035, rz);
      g.add(rMesh);
    }

    // Hinged lid tilted open toward the back
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w, 0.036, d), woodMat);
    lid.position.set(0, h + 0.14, -d * 0.72);
    lid.rotation.x = -1.18;
    lid.castShadow = true;
    g.add(lid);
  } else {
    // Closed beveled top lid
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.04, d + 0.02), woodDarkMat);
    lid.position.y = h + 0.015;
    lid.castShadow = true;
    g.add(lid);
  }

  return g;
}

// ============================================================================
// 1. 15 cm NEBELWERFER 41 — Six-Barrel "Screaming Mimi" Rocket Battery
// ============================================================================

export function buildNebelwerferNest(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x9a895d, { camo: 'late_tri', roughness: 0.72, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x5e553b, { roughness: 0.76, metalness: 0.28 }));
  const tubeMat = e._track(
    createAxisPaintMaterial(0x766e50, { camo: 'late_tri', roughness: 0.64, metalness: 0.34 })
  );
  const steelMat = makeStyledMaterial(0x3a3e3c, { roughness: 0.52, metalness: 0.52 });
  const gunMetalMat = makeStyledMaterial(0x2b2f32, { roughness: 0.48, metalness: 0.58 });
  const tireMat = makeStyledMaterial(0x1f2022, { roughness: 0.92, metalness: 0.08 });
  const boreMat = makeStyledMaterial(0x101012, { roughness: 0.96 });
  const innerBoreWallMat = makeStyledMaterial(0x18181c, { roughness: 0.92, metalness: 0.22 });
  innerBoreWallMat.side = THREE.BackSide;

  const bagMat = e._track(makeStyledMaterial(0xa3906a, { roughness: 0.93 }));
  const bagAltMat = e._track(makeStyledMaterial(0x8e7c58, { roughness: 0.95 }));
  const earthMat = makeStyledMaterial(0x5d4c37, { roughness: 0.96 });
  const earthPadMat = makeStyledMaterial(0x4f402e, { roughness: 0.97 });
  const woodMat = makeStyledMaterial(0x855c37, { roughness: 0.88 });
  const woodDarkMat = makeStyledMaterial(0x5c3e23, { roughness: 0.92 });
  const ropeMat = makeStyledMaterial(0xb49c74, { roughness: 0.94 });
  const rocketMat = makeStyledMaterial(0x4b5342, { roughness: 0.68, metalness: 0.3 });
  const bandMat = makeStyledMaterial(0xd2a43a, { roughness: 0.44, metalness: 0.42 });
  const brassMat = makeStyledMaterial(0xd8b048, { roughness: 0.36, metalness: 0.64 });
  const tunicMat = makeStyledMaterial(0x4d5646, { roughness: 0.88 });

  // --------------------------------------------------------------------------
  // STATIC BASE (e.root): Packed earth pit disc, horseshoe sandbag blast wall,
  // stacked wooden 15 cm rocket crates & 3 upright Wurfgranate 41 rockets!
  // --------------------------------------------------------------------------

  // Packed earth pit disc (beveled earthen rim + tamped firing floor)
  const earthPit = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.82, 0.08, 28), earthMat);
  earthPit.position.y = 0.04;
  earthPit.receiveShadow = true;
  e.root.add(earthPit);

  const tampedFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.48, 0.016, 24), earthPadMat);
  tampedFloor.position.y = 0.082;
  tampedFloor.receiveShadow = true;
  e.root.add(tampedFloor);

  // Low horseshoe sandbag blast wall around front (+Z) and left/right flanks
  // (leaving rear -Z open for rocket loading & exhaust back-blast clearance!)
  const lowBags = 9;
  for (let i = 0; i < lowBags; i++) {
    const t = i / (lowBags - 1);
    const angle = -Math.PI * 0.62 + t * (Math.PI * 1.24); // centered around +Z (sin=x, cos=z)
    const bx = Math.sin(angle) * 1.54;
    const bz = Math.cos(angle) * 1.54;

    const bag = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16, 0.36, 5, 8),
      i % 2 === 0 ? bagMat : bagAltMat
    );
    bag.rotation.z = Math.PI / 2;
    bag.rotation.y = angle;
    bag.position.set(bx, 0.18, bz);
    bag.scale.set(1, 1, 0.82);
    bag.castShadow = true;
    bag.receiveShadow = true;
    e.root.add(bag);
  }

  // Second low staggered sandbag course along front & front-flanks
  const topBags = 6;
  for (let i = 0; i < topBags; i++) {
    const t = i / (topBags - 1);
    const angle = -Math.PI * 0.44 + t * (Math.PI * 0.88);
    const bx = Math.sin(angle) * 1.56;
    const bz = Math.cos(angle) * 1.56;

    const topBag = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.145, 0.33, 5, 8),
      i % 2 === 0 ? bagAltMat : bagMat
    );
    topBag.rotation.z = Math.PI / 2;
    topBag.rotation.y = angle;
    topBag.position.set(bx, 0.37, bz);
    topBag.scale.set(1, 1, 0.82);
    topBag.castShadow = true;
    topBag.receiveShadow = true;
    e.root.add(topBag);
  }

  // Short wooden revetment pickets bracing the ends of the horseshoe sandbag wall
  for (const side of [-1, 1]) {
    const angle = side * Math.PI * 0.64;
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.44, 7), woodDarkMat);
    stake.position.set(Math.sin(angle) * 1.46, 0.24, Math.cos(angle) * 1.46);
    stake.castShadow = true;
    e.root.add(stake);
  }

  // Stacked wooden 15 cm Nebelwerfer rocket crates at rear-left of pit
  const rocketMats = { rocketMat, bandMat, steelMat, brassMat, boreMat };
  const crateStack = new THREE.Group();
  crateStack.position.set(-1.12, 0.08, -0.96);
  crateStack.rotation.y = 0.46;
  e.root.add(crateStack);

  const bottomCrate = createRocketCrate(woodMat, woodDarkMat, steelMat, ropeMat, false);
  crateStack.add(bottomCrate);

  const topCrate = createRocketCrate(woodMat, woodDarkMat, steelMat, ropeMat, true, rocketMats);
  topCrate.position.set(0.03, 0.27, -0.02);
  topCrate.rotation.y = -0.14;
  crateStack.add(topCrate);

  // Wooden duckboard rack + 3 upright finned/nozzled 15 cm Wurfgranate 41 rockets ready at rear-right
  const ammoRack = new THREE.Group();
  ammoRack.position.set(1.08, 0.08, -0.92);
  ammoRack.rotation.y = -0.32;
  e.root.add(ammoRack);

  const duckboard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.42), woodDarkMat);
  duckboard.position.y = 0.022;
  duckboard.receiveShadow = true;
  ammoRack.add(duckboard);

  const rocketCoords = [
    [-0.18, 0.05],
    [0.02, -0.07],
    [0.2, 0.06],
  ];
  for (const [rx, rz] of rocketCoords) {
    const rocket = createWurfgranate41Mesh(rocketMat, bandMat, steelMat, brassMat, boreMat);
    rocket.position.set(rx, 0.045, rz);
    ammoRack.add(rocket);
  }

  // --------------------------------------------------------------------------
  // ROTATING LAUNCHER CARRIAGE (e.turret): Authentic modified 3.7 cm PaK 36
  // split-trail wheeled carriage + elevated 6-barrel Nebelwerfer 41 cluster!
  // --------------------------------------------------------------------------
  e.turret.position.set(0, 0, 0);
  e.root.add(e.turret);

  // Transverse tubular steel PaK 36 axle bar & torsion suspension brackets
  const axleY = 0.5;
  const axleZ = 0.16;
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.48, 12), darkMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, axleY, axleZ);
  axle.castShadow = true;
  e.turret.add(axle);

  // Leaf-spring suspension clamp blocks & central rotating carriage pintle saddle
  for (const side of [-1, 1]) {
    const springClamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.22), steelMat);
    springClamp.position.set(side * 0.46, axleY + 0.02, axleZ);
    e.turret.add(springClamp);
  }

  const lowerCarriage = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.48), mainMat);
  lowerCarriage.position.set(0, 0.62, 0.15);
  lowerCarriage.castShadow = true;
  lowerCarriage.receiveShadow = true;
  e.turret.add(lowerCarriage);

  const pintleTurntable = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.12, 14), darkMat);
  pintleTurntable.position.set(0, 0.78, 0.14);
  e.turret.add(pintleTurntable);

  // Twin vertical trunnion cheek forks rising cleanly to support gunPivot at y = 0.98
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.34, 0.26), darkMat);
    cheek.position.set(side * 0.28, 0.9, 0.14);
    cheek.castShadow = true;
    e.turret.add(cheek);

    const trunnionCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12), steelMat);
    trunnionCap.rotation.z = Math.PI / 2;
    trunnionCap.position.set(side * 0.31, 0.98, 0.14);
    e.turret.add(trunnionCap);
  }

  // Twin spoked steel/rubber-tired PaK 36 road wheels (r = 0.42, grounded cleanly at y = 0.08)
  for (const side of [-1, 1]) {
    const wGroup = new THREE.Group();
    wGroup.position.set(side * 0.74, axleY, axleZ);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.135, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    tire.receiveShadow = true;
    wGroup.add(tire);

    const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.15, 16), mainMat);
    outerRim.rotation.z = Math.PI / 2;
    wGroup.add(outerRim);

    const innerDish = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.125, 14), darkMat);
    innerDish.rotation.z = Math.PI / 2;
    wGroup.add(innerDish);

    // 6 stamped radial spokes
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.56), steelMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      wGroup.add(spoke);
    }

    // Protruding central hub cap + 6 wheel lug bolts
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.21, 12), steelMat);
    hubCap.rotation.z = Math.PI / 2;
    wGroup.add(hubCap);

    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), steelMat);
      lug.rotation.z = Math.PI / 2;
      lug.position.set(0, Math.cos(ba) * 0.175, Math.sin(ba) * 0.175);
      wGroup.add(lug);
    }

    e.turret.add(wGroup);

    // Curved sheet-metal mudguard arc hugging the top of each PaK 36 wheel
    const fender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.16, 14, 1, true, -0.75, 1.5),
      darkMat
    );
    fender.rotation.z = Math.PI / 2;
    fender.position.set(side * 0.74, axleY, axleZ);
    e.turret.add(fender);
  }

  // Two splayed tubular steel PaK 36 split-trail legs extending rearward (-Z) with digging spades
  for (const side of [-1, 1]) {
    const hingePt = new THREE.Vector3(side * 0.21, 0.48, 0.02);
    const tipPt = new THREE.Vector3(side * 0.84, 0.14, -1.24);

    // Cast hinge clevis at axle frame
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.2), steelMat);
    hinge.position.copy(hingePt);
    e.turret.add(hinge);

    // Tubular split-trail leg
    addStrutBetween(e.turret, hingePt, tipPt, 0.048, 0.056, mainMat, 10);

    // Reinforcement collar midway along trail tube
    const midPt = hingePt.clone().lerp(tipPt, 0.55);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.12, 10), darkMat);
    collar.position.copy(midPt);
    collar.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3().subVectors(tipPt, hingePt).normalize()
    );
    e.turret.add(collar);

    // Earth-anchoring digging spade & vertical bite blade at tip
    const trailYaw = Math.atan2(tipPt.x - hingePt.x, tipPt.z - hingePt.z);
    const spadeGroup = new THREE.Group();
    spadeGroup.position.set(tipPt.x, 0.16, tipPt.z);
    spadeGroup.rotation.y = trailYaw;
    e.turret.add(spadeGroup);

    const spadePlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.1), steelMat);
    spadePlate.position.set(0, 0.02, 0.04);
    spadePlate.rotation.x = -0.25;
    spadePlate.castShadow = true;
    spadeGroup.add(spadePlate);

    const spadeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.04), gunMetalMat);
    spadeBlade.position.set(0, -0.04, 0.09);
    spadeGroup.add(spadeBlade);

    // Rear lunette tow ring & crew lifting handle on trail tip
    const towRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 6, 10), steelMat);
    towRing.rotation.x = Math.PI / 2;
    towRing.position.set(0, 0.03, 0.16);
    spadeGroup.add(towRing);

    const liftHandle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.03), steelMat);
    liftHandle.position.set(side * 0.1, 0.09, -0.14);
    spadeGroup.add(liftHandle);
  }

  // Forward folding stabilizer prop leg (authentic Nebelwerfer 41 front firing anchor!)
  const propTop = new THREE.Vector3(0, 0.56, 0.34);
  const propFoot = new THREE.Vector3(0, 0.11, 0.96);
  addStrutBetween(e.turret, propTop, propFoot, 0.042, 0.048, darkMat, 10);

  // Diagonal bracing strut tying front prop leg back to lower axle frame
  addStrutBetween(
    e.turret,
    new THREE.Vector3(0, 0.48, 0.18),
    propTop.clone().lerp(propFoot, 0.58),
    0.024,
    0.024,
    steelMat,
    8
  );

  // Screw-jack collar & wide flat steel anchor footplate resting firmly on earth pad
  const jackCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 10), steelMat);
  jackCollar.position.copy(propTop.clone().lerp(propFoot, 0.35));
  jackCollar.rotation.x = 0.85;
  e.turret.add(jackCollar);

  const propPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.24), steelMat);
  propPlate.position.set(0, 0.105, 0.98);
  propPlate.castShadow = true;
  e.turret.add(propPlate);

  // Gunner's elevation handwheel, brass quadrant arc & panoramic firing sight post (left side)
  const elevWheel = new THREE.Group();
  elevWheel.position.set(-0.36, 0.84, 0.06);
  const ewRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 14), steelMat);
  ewRim.rotation.y = Math.PI / 2;
  elevWheel.add(ewRim);
  elevWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), steelMat));
  elevWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.22), steelMat));
  const ewCrank = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 6), woodMat);
  ewCrank.rotation.z = Math.PI / 2;
  ewCrank.position.set(-0.045, 0.1, 0);
  elevWheel.add(ewCrank);
  e.turret.add(elevWheel);

  // Brass elevation quadrant gear arc
  const elevArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.022, 6, 14, Math.PI * 0.52),
    brassMat
  );
  elevArc.rotation.y = Math.PI / 2;
  elevArc.rotation.z = -Math.PI * 0.35;
  elevArc.position.set(-0.29, 0.9, 0.14);
  e.turret.add(elevArc);

  // Upright panoramic artillery firing sight post & optical dial head
  const sightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.44, 8), steelMat);
  sightPost.position.set(-0.38, 1.06, -0.02);
  e.turret.add(sightPost);

  const sightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), darkMat);
  sightArm.position.set(-0.32, 0.92, -0.02);
  e.turret.add(sightArm);

  const sightDial = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 10), brassMat);
  sightDial.position.set(-0.38, 1.29, -0.02);
  e.turret.add(sightDial);

  const sightOptic = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.16, 8), gunMetalMat);
  sightOptic.rotation.x = Math.PI / 2;
  sightOptic.position.set(-0.38, 1.33, 0.02);
  e.turret.add(sightOptic);

  // --------------------------------------------------------------------------
  // ELEVATED GUN PIVOT (pitched upward ~32°, rotation.x = -0.56):
  // Stationary cradle, front & rear circular clamping rings, rear breech latch
  // frames, 6 HOLLOW 15 cm rocket tubes inside e.barrelGroup, and e.muzzle!
  // --------------------------------------------------------------------------
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.98, 0.14);
  gunPivot.rotation.x = -0.56; // ~32° upward rocket launch elevation!
  e.turret.add(gunPivot);

  // Stationary lower breech cradle bed
  const cradleBed = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.92), darkMat);
  cradleBed.position.set(0, -0.34, 0.12);
  cradleBed.castShadow = true;
  gunPivot.add(cradleBed);

  // Twin side trunnion arms linking cradle bed up to the clamping collars
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.32, 0.22), darkMat);
    arm.position.set(side * 0.29, -0.16, 0.0);
    gunPivot.add(arm);
  }

  // Heavy circular FRONT & REAR tube-bundle clamping rings/collars (stationary on gunPivot!)
  const ringR = 0.23; // exact hexagonal ring radius for the 6 tubes
  const tubeR = 0.088;
  const tubeLen = 1.58;
  const tubeCenterZ = 0.26;
  const tubeRearZ = tubeCenterZ - tubeLen * 0.5; // -0.53
  const tubeMuzzleZ = tubeCenterZ + tubeLen * 0.5; // +1.05

  for (const cz of [-0.28, 0.56]) {
    // Outer heavy clamping ring encircling the entire 6-tube bundle
    const clampOuter = new THREE.Mesh(
      new THREE.TorusGeometry(ringR + tubeR + 0.022, 0.028, 8, 24),
      darkMat
    );
    clampOuter.position.set(0, 0, cz);
    clampOuter.castShadow = true;
    gunPivot.add(clampOuter);

    // Support saddle web tying clamping collar down to the cradle bed
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), steelMat);
    web.position.set(0, -0.32, cz);
    gunPivot.add(web);

    // 6 radial clamping bolts around collar perimeter
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.065), steelMat);
      bolt.position.set(Math.cos(a) * (ringR + tubeR + 0.045), Math.sin(a) * (ringR + tubeR + 0.045), cz);
      bolt.rotation.z = a;
      gunPivot.add(bolt);
    }
  }

  // Stationary rear breech latch frame, electrical firing contact box & 6 spring latch arms
  const breechHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 12), steelMat);
  breechHub.rotation.x = Math.PI / 2;
  breechHub.position.set(0, 0, tubeRearZ - 0.04);
  gunPivot.add(breechHub);

  const firingJunction = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.16), gunMetalMat);
  firingJunction.position.set(-0.22, -0.24, -0.36);
  gunPivot.add(firingJunction);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tx = Math.cos(a) * ringR;
    const ty = Math.sin(a) * ringR;

    // Radial strut from central breech spider hub to each breech latch hinge
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.04), steelMat);
    strut.position.set(Math.cos(a) * (ringR * 0.58), Math.sin(a) * (ringR * 0.58), tubeRearZ - 0.05);
    strut.rotation.z = a;
    gunPivot.add(strut);

    // Hinged spring-operated rocket-retaining breech latch claw at rear of each tube
    const latchClaw = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.075, 0.06), gunMetalMat);
    latchClaw.position.set(
      tx + Math.cos(a) * (tubeR + 0.015),
      ty + Math.sin(a) * (tubeR + 0.015),
      tubeRearZ - 0.03
    );
    latchClaw.rotation.z = a;
    gunPivot.add(latchClaw);
  }

  // Recoiling barrel bundle ONLY inside e.barrelGroup (local (0,0,0) inside gunPivot!)
  const barrelGroup = new THREE.Group();
  gunPivot.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  // Central hollow spacer core & welded tube-bundle reinforcing rings moving with the tubes
  const coreTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, tubeLen - 0.18, 10),
    darkMat
  );
  coreTube.rotation.x = Math.PI / 2;
  coreTube.position.set(0, 0, tubeCenterZ - 0.04);
  barrelGroup.add(coreTube);

  for (const bz of [tubeRearZ + 0.12, tubeMuzzleZ - 0.14]) {
    const binder = new THREE.Mesh(
      new THREE.TorusGeometry(ringR, 0.024, 6, 18),
      steelMat
    );
    binder.position.set(0, 0, bz);
    barrelGroup.add(binder);
  }

  // 6 DISTINCT HOLLOW OPEN-ENDED 15 cm ROCKET LAUNCHER TUBES IN AN EXACT HEXAGONAL RING!
  const innerTubeR = 0.068;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tx = Math.cos(a) * ringR;
    const ty = Math.sin(a) * ringR;

    const tubeGroup = new THREE.Group();
    tubeGroup.position.set(tx, ty, 0);
    barrelGroup.add(tubeGroup);

    // 1. Open-ended outer 15 cm tube wall (NEVER a plugged cylinder!)
    const outerTube = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR, tubeR, tubeLen, 16, 1, true),
      tubeMat
    );
    outerTube.rotation.x = Math.PI / 2;
    outerTube.position.z = tubeCenterZ;
    outerTube.castShadow = true;
    outerTube.receiveShadow = true;
    tubeGroup.add(outerTube);

    // 2. Reinforced rolled muzzle lip collar (open-ended!)
    const lipCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.01, tubeR + 0.008, 0.075, 16, 1, true),
      steelMat
    );
    lipCollar.rotation.x = Math.PI / 2;
    lipCollar.position.z = tubeMuzzleZ - 0.036;
    tubeGroup.add(lipCollar);

    // 3. Flat annular front muzzle face (true open hole of radius 0.068!)
    const muzzleRing = new THREE.Mesh(
      new THREE.RingGeometry(innerTubeR, tubeR + 0.01, 16),
      steelMat
    );
    muzzleRing.position.z = tubeMuzzleZ;
    tubeGroup.add(muzzleRing);

    // 4. Flat annular rear breech face
    const rearRing = new THREE.Mesh(
      new THREE.RingGeometry(innerTubeR, tubeR, 16),
      steelMat
    );
    rearRing.rotation.y = Math.PI;
    rearRing.position.z = tubeRearZ;
    tubeGroup.add(rearRing);

    // 5. Deep hollow BackSide dark inner bore cylinder wall
    const innerBore = new THREE.Mesh(
      new THREE.CylinderGeometry(innerTubeR, innerTubeR, tubeLen - 0.02, 14, 1, true),
      innerBoreWallMat
    );
    innerBore.rotation.x = Math.PI / 2;
    innerBore.position.z = tubeCenterZ;
    tubeGroup.add(innerBore);

    // 6. Deep dark breech cap recessed far back inside the tube
    const deepCap = new THREE.Mesh(new THREE.CircleGeometry(innerTubeR, 12), boreMat);
    deepCap.position.z = tubeRearZ + 0.1;
    tubeGroup.add(deepCap);

    // 7. Subtle loaded 15 cm rocket nose-tip hint recessed deep inside the dark hollow bore!
    const tipHint = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 10), rocketMat);
    tipHint.rotation.x = Math.PI / 2;
    tipHint.position.z = tubeMuzzleZ - 0.36;
    tubeGroup.add(tipHint);

    const fuzeHint = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 8), brassMat);
    fuzeHint.rotation.x = Math.PI / 2;
    fuzeHint.position.z = tubeMuzzleZ - 0.27;
    tubeGroup.add(fuzeHint);
  }

  // e.muzzle OUTSIDE e.barrelGroup, centered right at the mouth of the 6-tube bundle!
  e.muzzle.position.set(0, 0, tubeMuzzleZ + 0.06);
  gunPivot.add(e.muzzle);

  // --------------------------------------------------------------------------
  // CREW: Plush Artillery Spotter Owl crouching beside the sight & elevation wheel!
  // --------------------------------------------------------------------------
  // Grounded crouching gunner seat & olive artillery tunic torso beneath the Owl head
  const owlSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 10), woodDarkMat);
  owlSeat.position.set(-0.45, 0.29, -0.78);
  owlSeat.castShadow = true;
  e.turret.add(owlSeat);

  const owlTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.46, 12), tunicMat);
  owlTorso.position.set(-0.45, 0.72, -0.78);
  owlTorso.castShadow = true;
  e.turret.add(owlTorso);

  const owlBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.23, 0.06, 12), steelMat);
  owlBelt.position.set(-0.45, 0.58, -0.78);
  e.turret.add(owlBelt);

  addCritterCommander(e.turret, 'owl', 0.8, 1.18, -0.78, -0.45);
}

// ============================================================================
// 2. 600 mm MÖRSER KARL-GERÄT (040) "Adam"/"Thor"/"Ziu" — 124-Ton Siege Mortar
// ============================================================================

export function buildKarlGerat(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x636c73, { camo: 'grey_weathered', roughness: 0.66, metalness: 0.28 })
  );
  const darkMat = e._track(makeStyledMaterial(0x3f464d, { roughness: 0.72, metalness: 0.34 }));
  const deckMat = e._track(
    createAxisPaintMaterial(0x525b63, { camo: 'grey_weathered', roughness: 0.68, metalness: 0.3 })
  );
  const steelMat = makeStyledMaterial(0x2e3338, { roughness: 0.5, metalness: 0.56 });
  const gunMetalMat = makeStyledMaterial(0x373c42, { roughness: 0.46, metalness: 0.62 });
  const chromeMat = makeStyledMaterial(0x9aa4ae, { roughness: 0.24, metalness: 0.82 });
  const rustMat = makeStyledMaterial(0x6e4730, { roughness: 0.84, metalness: 0.3 });
  const concreteMat = makeStyledMaterial(0x7c7a72, { roughness: 0.94, metalness: 0.04 });
  const concreteDarkMat = makeStyledMaterial(0x5d5b54, { roughness: 0.95, metalness: 0.06 });
  const railMat = makeStyledMaterial(0x43474c, { roughness: 0.52, metalness: 0.64 });
  const boreMat = makeStyledMaterial(0x0f1012, { roughness: 0.96 });
  const innerBoreWallMat = makeStyledMaterial(0x16181c, { roughness: 0.9, metalness: 0.24 });
  innerBoreWallMat.side = THREE.BackSide;

  const brassMat = makeStyledMaterial(0xdcb246, { roughness: 0.32, metalness: 0.68 });
  const shellSteelMat = makeStyledMaterial(0x485046, { roughness: 0.52, metalness: 0.46 });
  const shellBandMat = makeStyledMaterial(0xd2a236, { roughness: 0.42, metalness: 0.48 });
  const slitMat = makeStyledMaterial(0x13161a, { roughness: 0.25, metalness: 0.65 });
  const tunicMat = makeStyledMaterial(0x4a5248, { roughness: 0.88 });

  // --------------------------------------------------------------------------
  // STATIC BASE (e.root): Heavy flush circular reinforced-concrete siege firing
  // turntable apron (r = 4.95, outer skirt 5.15, height = 0.18) with bolted
  // steel rail track rings (r = 4.48 & 3.35), 28 rail tie-plates, 12 radial
  // expansion seams & 16 low perimeter bollards at r = 4.92 (100% clear of the
  // 8.00-long rotating chassis!).
  // --------------------------------------------------------------------------
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(4.95, 5.15, 0.18, 44), concreteMat);
  apron.position.y = 0.09;
  apron.receiveShadow = true;
  e.root.add(apron);

  const innerDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.36, 4.42, 0.016, 44), concreteDarkMat);
  innerDeck.position.y = 0.178;
  innerDeck.receiveShadow = true;
  e.root.add(innerDeck);

  // Outer & inner bolted steel circular rail track rings
  for (const [rRing, tubeR] of [[4.48, 0.048], [3.35, 0.032]]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(rRing, tubeR, 8, 56), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.185;
    rail.receiveShadow = true;
    e.root.add(rail);
  }

  // 28 bolted steel rail tie-plates around the outer traverse rail (r = 4.48)
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.15), steelMat);
    plate.position.set(Math.cos(a) * 4.48, 0.187, Math.sin(a) * 4.48);
    plate.rotation.y = -a;
    e.root.add(plate);
  }

  // 12 radial expansion seams across the reinforced-concrete apron
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(4.82, 0.012, 0.034), steelMat);
    seam.position.set(Math.cos(a) * 2.44, 0.182, Math.sin(a) * 2.44);
    seam.rotation.y = -a;
    e.root.add(seam);
  }

  // 16 low perimeter concrete/steel blast bollards around outer edge (r = 4.92)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
    const bx = Math.cos(a) * 4.92;
    const bz = Math.sin(a) * 4.92;

    const bollardBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.22, 8), concreteDarkMat);
    bollardBase.position.set(bx, 0.27, bz);
    bollardBase.castShadow = true;
    bollardBase.receiveShadow = true;
    e.root.add(bollardBase);

    const bollardCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.07, 8), steelMat);
    bollardCap.position.set(bx, 0.4, bz);
    e.root.add(bollardCap);
  }

  // --------------------------------------------------------------------------
  // ROTATING 124-TON KARL-GERÄT 040 VEHICLE (e.turret):
  // Real-world scale vs KV-2: 8.00 long (z = -4.00..+4.00), 3.52 track width,
  // low flat open hull deck at y = 1.24, firing toward +Z AWAY from rear engine!
  // --------------------------------------------------------------------------
  // Turntable top is y = 0.18; addDetailedTrackRun belt bottom is local y = 0.04,
  // so e.turret at y = 0.14 presses the wide steel tracks dead-flush onto y = 0.18!
  e.turret.position.set(0, 0.14, 0);
  e.root.add(e.turret);

  // Iconic 11-wheel torsion-bar suspension lowered to ground firing position!
  // rearDrive: true puts the larger final-drive sprockets at -Z (engine end)
  // and heavy track tensioner idlers at +Z (open firing end).
  const turretTrackAdapter = {
    root: e.turret,
    wheels: e.wheels,
    _track: (mat) => e._track(mat),
  };
  addDetailedTrackRun(turretTrackAdapter, {
    trackX: 1.44,
    trackW: 0.64,
    length: 8.0,
    trackTopY: 1.1,
    wheelCount: 11,
    wheelR: 0.255,
    returnRollers: 6,
    interleaved: false,
    rearDrive: true,
    fenderColor: 0x3f464d,
    wheelColor: 0x555f68,
  });

  // --------------------------------------------------------------------------
  // LOW FLAT ARMORED HULL CHASSIS (width 2.36 between tracks, flat top deck at
  // y = 1.24, ZERO raised side sponson walls hiding the gun mount!)
  // --------------------------------------------------------------------------
  const hullProfile = [
    [-3.72, 0.22], // Lowered recoil-absorbing belly at rear (-Z)
    [3.68, 0.22], // Lowered belly at front (+Z)
    [3.98, 0.72], // Beveled lower front glacis nose (+Z firing end)
    [3.72, 1.24], // Beveled upper front glacis meeting flat open deck
    [-3.76, 1.24], // Completely flat open top deck all the way to engine bay
    [-3.98, 0.76], // Beveled rear transom bulkhead (-Z engine end)
  ];
  const lowerHull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.36), mainMat);
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  e.turret.add(lowerHull);

  // Continuous flat upper hull armor deck plate spanning across track fenders (y = 1.24)
  const flatDeckPlate = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.06, 7.36), deckMat);
  flatDeckPlate.position.set(0, 1.21, -0.02);
  flatDeckPlate.castShadow = true;
  flatDeckPlate.receiveShadow = true;
  e.turret.add(flatDeckPlate);

  // Shallow dark armored recoil-pit deck inset directly beneath the breech swing
  const recoilPit = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.025, 1.72), steelMat);
  recoilPit.position.set(0, 1.245, 0.08);
  recoilPit.receiveShadow = true;
  e.turret.add(recoilPit);

  // Heavy bolted gun-mount steel base rails running along the flat center deck
  for (const side of [-1, 1]) {
    const baseRail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 3.05), darkMat);
    baseRail.position.set(side * 1.06, 1.26, 0.52);
    baseRail.receiveShadow = true;
    e.turret.add(baseRail);
  }

  // Low flat riveted armored hull side skirts (y = 0.68..1.24, clearly visible above
  // the 11 road wheels whose tops are at y = 0.56) + crisp Balkenkreuz + folding
  // narrow steel side crew catwalks extending outside tracks to x = ±2.15!
  for (const side of [-1, 1]) {
    // Low side hull skirt plate flanking the upper track run (leaves front idler & rear drive exposed)
    const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 6.84), mainMat);
    sideSkirt.position.set(side * 1.79, 0.96, 0);
    sideSkirt.castShadow = true;
    sideSkirt.receiveShadow = true;
    e.turret.add(sideSkirt);

    // Top bolted angle-iron trim strip flush with deck edge (y = 1.24)
    const skirtTrim = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 6.88), darkMat);
    skirtTrim.position.set(side * 1.79, 1.23, 0);
    e.turret.add(skirtTrim);

    // Vertical riveted armor panel seams along the low side skirt
    for (const sz of [-2.85, -1.75, -0.65, 0.45, 1.55, 2.65]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 0.055), steelMat);
      seam.position.set(side * 1.82, 0.96, sz);
      e.turret.add(seam);
    }

    // Crisp Balkenkreuz markings on the low flat hull side skirts (y = 0.96, clearly above road wheels!)
    addBalkenkreuz(
      e.turret,
      side * 1.83,
      0.96,
      0.55,
      0.44,
      side > 0 ? 'right' : 'left'
    );

    // FOLDING NARROW STEEL SIDE CREW CATWALK (outside tracks to ±2.15, at y = 1.18)
    // Low enough that it NEVER obstructs the exposed elevation gear arcs & trunnions above y = 1.30!
    const catX = side * 1.98; // spans 1.81..2.15
    const catY = 1.18;
    const catLen = 4.56;
    const catZ = -0.1; // z = -2.38..+2.18

    const catDeck = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, catLen), darkMat);
    catDeck.position.set(catX, catY, catZ);
    catDeck.castShadow = true;
    catDeck.receiveShadow = true;
    e.turret.add(catDeck);

    // Raised tread grating ribs across the narrow folding catwalk
    for (let r = -10; r <= 10; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.016, 0.036), steelMat);
      rib.position.set(catX, catY + 0.025, catZ + r * 0.21);
      e.turret.add(rib);
    }

    // Low outer steel toe-curb strip (y = 1.22, stays completely below y = 1.30!)
    const toeCurb = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.065, catLen), steelMat);
    toeCurb.position.set(side * 2.14, catY + 0.04, catZ);
    e.turret.add(toeCurb);

    // Diagonal triangular steel folding support brackets underneath catwalk
    for (let b = 0; b < 7; b++) {
      const bz = -2.15 + b * 0.68;
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.05), steelMat);
      brace.position.set(side * 1.92, catY - 0.13, bz);
      brace.rotation.z = side * 0.64;
      e.turret.add(brace);
    }

    // Delicate low foldable safety stanchions & thin handrails at aft & forward catwalk ends
    // (center gun-gear span z = -1.45..+1.35 left open so elevation gear arcs are 100% unobstructed!)
    const railX = side * 2.135;
    for (const [segStart, segEnd] of [[-2.34, -1.52], [1.42, 2.14]]) {
      const segLen = segEnd - segStart;
      const segMid = (segStart + segEnd) * 0.5;
      for (const pz of [segStart, segMid, segEnd]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.36, 6), steelMat);
        post.position.set(railX, catY + 0.19, pz);
        e.turret.add(post);
      }
      const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, segLen + 0.02, 6), steelMat);
      topRail.rotation.x = Math.PI / 2;
      topRail.position.set(railX, catY + 0.36, segMid);
      e.turret.add(topRail);
    }
  }

  // --------------------------------------------------------------------------
  // +Z FRONT / FIRING END (z = +2.20..+4.00):
  // LOW, FLAT, OPEN armored deck (y = 1.24) — NO cab, NO louvers, NO fans!
  // 100% clear open sky directly beneath and ahead of the 600 mm mortar muzzle!
  // --------------------------------------------------------------------------
  // Heavy front tow shackles & clevis mounts on beveled front glacis
  addHeavyTowShackles(e.turret, 0.92, 0.82, 3.94, steelMat, 1, 1.22);

  // Spare 600 mm track links mounted cleanly along the low sloped front glacis
  addSpareTrackRow(e.turret, 0, 0.98, 3.86, 6, 1.06, 0, 1.08);

  // Twin low flush circular access hatches on the open flat front deck (y = 1.24)
  for (const sx of [-0.62, 0.62]) {
    addCircularHatch(e.turret, sx, 1.25, 2.86, 0.25, mainMat, darkMat, steelMat);
  }

  // Stowed low-profile barrel travel-lock cradle folded flat on the front deck
  const lockBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.34), darkMat);
  lockBase.position.set(0, 1.28, 3.38);
  e.turret.add(lockBase);
  for (const sx of [-0.36, 0.36]) {
    const lockArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.38), steelMat);
    lockArm.position.set(sx, 1.34, 3.42);
    lockArm.rotation.x = 0.22;
    e.turret.add(lockArm);
  }

  // Front armored bolted inspection plates & heavy deck tie-down rings
  const frontDeckPanel = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.03, 0.82), darkMat);
  frontDeckPanel.position.set(0, 1.25, 2.28);
  e.turret.add(frontDeckPanel);

  for (const [rx, rz] of [[-1.38, 3.48], [1.38, 3.48], [-1.38, 2.38], [1.38, 2.38]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 10), steelMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(rx, 1.27, rz);
    e.turret.add(ring);
  }

  // Heavy front idler tensioner caps flanking the front nose
  for (const side of [-1, 1]) {
    const tensionCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.14, 12), gunMetalMat);
    tensionCap.rotation.z = Math.PI / 2;
    tensionCap.position.set(side * 1.78, 0.68, 3.52);
    e.turret.add(tensionCap);
  }

  // --------------------------------------------------------------------------
  // COMPLETELY EXPOSED MASSIVE GUN MOUNT ON FLAT y = 1.24 DECK:
  // 1. Heavy riveted steel A-frame / arched trunnion side pedestals (x = ±1.06)
  // 2. HUGE exposed semicircular toothed elevation gear arcs (r = 1.18) with
  //    brass teeth, meshing worm-gear housings & spoked elevation handwheels!
  // 3. Heavy external telescoping spring equilibrator / balancing struts!
  // --------------------------------------------------------------------------
  const pivotY = 2.62;
  const pivotZ = 0.55;

  // Heavy transverse front tie-beam uniting the left & right A-frame pedestals
  const frontTieBeam = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.24, 0.34), darkMat);
  frontTieBeam.position.set(0, 1.44, 1.48);
  frontTieBeam.castShadow = true;
  e.turret.add(frontTieBeam);

  // Heavy aft tie-bar beneath the loading clearance zone
  const aftTieBeam = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 0.24), darkMat);
  aftTieBeam.position.set(0, 1.32, -0.58);
  e.turret.add(aftTieBeam);

  for (const side of [-1, 1]) {
    // Riveted steel A-frame / arched trunnion pedestal (x = ±1.06, rising 1.24 -> 2.84)
    const aFrameProfile = [
      [-0.68, 1.24],
      [1.78, 1.24],
      [1.64, 1.46],
      [0.92, 2.68],
      [0.74, 2.86],
      [0.36, 2.86],
      [0.18, 2.68],
      [-0.56, 1.46],
    ];
    const aFrame = new THREE.Mesh(createSideExtrudeGeo(aFrameProfile, 0.22), darkMat);
    aFrame.position.set(side * 1.06, 0, 0);
    aFrame.castShadow = true;
    aFrame.receiveShadow = true;
    e.turret.add(aFrame);

    // Contrasting recessed riveted gusset web & diagonal stiffening flanges on A-frame outer face
    const webProfile = [
      [-0.36, 1.42],
      [1.42, 1.42],
      [0.76, 2.48],
      [0.34, 2.48],
    ];
    const webPlate = new THREE.Mesh(createSideExtrudeGeo(webProfile, 0.05), mainMat);
    webPlate.position.set(side * 1.16, 0, 0);
    e.turret.add(webPlate);

    // Heavy bolted base foot flange clamping the A-frame pedestal onto the flat deck
    const footFlange = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 2.54), steelMat);
    footFlange.position.set(side * 1.06, 1.28, 0.55);
    e.turret.add(footFlange);

    // Diagonal structural A-frame ribs framing the front & rear inclined legs
    addStrutBetween(
      e.turret,
      new THREE.Vector3(side * 1.18, 1.32, 1.66),
      new THREE.Vector3(side * 1.18, 2.66, 0.82),
      0.045,
      0.052,
      steelMat,
      8
    );
    addStrutBetween(
      e.turret,
      new THREE.Vector3(side * 1.18, 1.32, -0.56),
      new THREE.Vector3(side * 1.18, 2.66, 0.28),
      0.045,
      0.052,
      steelMat,
      8
    );

    // Giant bolted circular trunnion bearing cap & brass pivot pin at (side * 1.14, 2.62, 0.55)
    const trunCap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.28, 20), steelMat);
    trunCap.rotation.z = Math.PI / 2;
    trunCap.position.set(side * 1.12, pivotY, pivotZ);
    trunCap.castShadow = true;
    e.turret.add(trunCap);

    const trunPin = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.36, 16), brassMat);
    trunPin.rotation.z = Math.PI / 2;
    trunPin.position.set(side * 1.12, pivotY, pivotZ);
    e.turret.add(trunPin);

    // 6 circular bolt heads ringing the outer trunnion bearing cap
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 6), chromeMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(
        side * 1.26,
        pivotY + Math.sin(ba) * 0.23,
        pivotZ + Math.cos(ba) * 0.23
      );
      e.turret.add(bolt);
    }

    // ------------------------------------------------------------------------
    // HUGE FULLY EXPOSED SEMICIRCULAR TOOTHED ELEVATION GEAR ARC (r = 1.18)
    // Mounted cleanly on BOTH outer flanks (x = ±1.24) for dramatic side silhouette!
    // ------------------------------------------------------------------------
    const sectorGroup = new THREE.Group();
    sectorGroup.position.set(side * 1.24, pivotY, pivotZ);
    // Rotate -PI/2 around Y so local +X aligns with +Z and local +Y aligns with +Y!
    sectorGroup.rotation.y = -Math.PI / 2;
    e.turret.add(sectorGroup);

    const arcStart = -Math.PI * 0.92; // aft-below horizontal
    const arcSpan = Math.PI * 0.74; // sweeps across bottom quadrant toward front
    const gearR = 1.18;

    // Heavy dark steel structural inner sector rim
    const steelArc = new THREE.Mesh(
      new THREE.TorusGeometry(gearR - 0.065, 0.052, 8, 28, arcSpan),
      steelMat
    );
    steelArc.rotation.z = arcStart;
    steelArc.castShadow = true;
    sectorGroup.add(steelArc);

    // Gleaming brass toothed outer elevation gear track
    const brassArc = new THREE.Mesh(
      new THREE.TorusGeometry(gearR, 0.044, 8, 32, arcSpan),
      brassMat
    );
    brassArc.rotation.z = arcStart;
    brassArc.castShadow = true;
    sectorGroup.add(brassArc);

    // 24 crisp radial machined gear teeth along the outer circumference of the r = 1.18 arc!
    const toothCount = 24;
    for (let t = 0; t < toothCount; t++) {
      const a = arcStart + ((t + 0.5) / toothCount) * arcSpan;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.052, 0.095), brassMat);
      tooth.position.set(Math.cos(a) * (gearR + 0.048), Math.sin(a) * (gearR + 0.048), 0);
      tooth.rotation.z = a;
      sectorGroup.add(tooth);
    }

    // 3 heavy radial spoke arms bracing the sector gear arc up to the trunnion cradle
    for (const frac of [0.06, 0.5, 0.94]) {
      const a = arcStart + frac * arcSpan;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(gearR - 0.14, 0.095, 0.065), gunMetalMat);
      spoke.position.set(Math.cos(a) * (gearR * 0.48), Math.sin(a) * (gearR * 0.48), 0);
      spoke.rotation.z = a;
      spoke.castShadow = true;
      sectorGroup.add(spoke);
    }

    // Meshing cast-iron worm-gear drive housing + brass pinion at lower-aft tangent of arc
    const gearHousing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.38), gunMetalMat);
    gearHousing.position.set(side * 1.28, 1.54, -0.24);
    gearHousing.castShadow = true;
    e.turret.add(gearHousing);

    const housingBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.44), steelMat);
    housingBase.position.set(side * 1.28, 1.32, -0.24);
    e.turret.add(housingBase);

    const pinionGear = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 14), brassMat);
    pinionGear.rotation.z = Math.PI / 2;
    pinionGear.position.set(side * 1.24, 1.66, -0.14);
    e.turret.add(pinionGear);

    // Horizontal worm-gear drive shaft + PROMINENT SPOKED ELEVATION HANDWHEEL on flank!
    const wheelShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 10), chromeMat);
    wheelShaft.rotation.z = Math.PI / 2;
    wheelShaft.position.set(side * 1.38, 1.72, -0.44);
    e.turret.add(wheelShaft);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(side * 1.52, 1.72, -0.44);
    e.turret.add(wheelGroup);

    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 8, 20), steelMat);
    wheelRim.rotation.y = Math.PI / 2;
    wheelRim.castShadow = true;
    wheelGroup.add(wheelRim);

    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 10), brassMat);
    wheelHub.rotation.z = Math.PI / 2;
    wheelGroup.add(wheelHub);

    for (let sp = 0; sp < 4; sp++) {
      const spBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), steelMat);
      spBar.rotation.x = (sp * Math.PI) / 4;
      wheelGroup.add(spBar);
    }

    const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.14, 8), brassMat);
    crankKnob.rotation.z = Math.PI / 2;
    crankKnob.position.set(side * 0.08, 0.24, 0.2);
    wheelGroup.add(crankKnob);

    // ------------------------------------------------------------------------
    // HEAVY EXTERNAL TELESCOPING SPRING EQUILIBRATOR / BALANCING STRUT
    // Angled cleanly from open forward deck up to the forward gun cradle!
    // ------------------------------------------------------------------------
    const eqDeckPt = new THREE.Vector3(side * 1.18, 1.32, 1.84);
    const eqMidPt = new THREE.Vector3(side * 1.12, 2.38, 1.61);
    const eqTopPt = new THREE.Vector3(side * 1.06, 3.06, 1.46);

    // Deck clevis bracket
    const eqClevis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), steelMat);
    eqClevis.position.set(side * 1.18, 1.32, 1.84);
    e.turret.add(eqClevis);

    // Thick armored lower equilibrator spring cylinder
    addStrutBetween(e.turret, eqDeckPt, eqMidPt, 0.115, 0.125, gunMetalMat, 14);

    // Machined brass collar ring at telescoping junction
    const eqCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.09, 14), brassMat);
    eqCollar.position.copy(eqMidPt);
    const eqDir = new THREE.Vector3().subVectors(eqTopPt, eqDeckPt).normalize();
    eqCollar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), eqDir);
    e.turret.add(eqCollar);

    // Gleaming chrome telescoping upper balancing rod into forward cradle lug
    addStrutBetween(e.turret, eqMidPt, eqTopPt, 0.064, 0.064, chromeMat, 12);

    const eqTopLug = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), steelMat);
    eqTopLug.position.copy(eqTopPt);
    e.turret.add(eqTopLug);
  }

  // --------------------------------------------------------------------------
  // ELEVATED GUN PIVOT at (0, 2.62, 0.55), pitched steeply upward at
  // rotation.x = -0.82 (~47° iconic siege-mortar firing elevation!):
  // Massive exposed cast-steel cradle, TWIN GIGANTIC FLANKING HYDRAULIC RECOIL
  // & UPPER RECUPERATOR CYLINDERS (x = ±0.98), sliding-wedge breech block,
  // COLOSSAL HOLLOW 4.20 m 600 mm MORTAR BARREL in e.barrelGroup, and
  // e.muzzle attached directly to gunPivot dead-center at (0, 0, 3.16)!
  // --------------------------------------------------------------------------
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, pivotY, pivotZ);
  gunPivot.rotation.x = -0.82; // ~47° iconic steep siege-mortar firing elevation!
  e.turret.add(gunPivot);

  // Massive exposed cast-steel mortar cradle & slideway trough
  const cradleMain = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.5, 2.62), darkMat);
  cradleMain.position.set(0, -0.48, 0.22);
  cradleMain.castShadow = true;
  cradleMain.receiveShadow = true;
  gunPivot.add(cradleMain);

  // Heavy reinforcing structural ribs wrapping the cast-steel cradle
  for (const rz of [-0.82, -0.22, 0.38, 0.98, 1.44]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.58, 0.12), steelMat);
    rib.position.set(0, -0.46, rz);
    gunPivot.add(rib);
  }

  // Heavy cast trunnion hub bosses joining the cradle cleanly to the A-frame bearings
  for (const side of [-1, 1]) {
    const cradleBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.36, 16), steelMat);
    cradleBoss.rotation.z = Math.PI / 2;
    cradleBoss.position.set(side * 0.92, 0, 0);
    gunPivot.add(cradleBoss);
  }

  // TWIN GIGANTIC FLANKING HYDRAULIC RECOIL & UPPER RECUPERATOR CYLINDERS (x = ±0.98)!
  for (const side of [-1, 1]) {
    // Primary colossal lower hydro-pneumatic recoil buffer cylinder
    const mainCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 2.74, 20), gunMetalMat);
    mainCyl.rotation.x = Math.PI / 2;
    mainCyl.position.set(side * 0.98, -0.14, 0.34);
    mainCyl.castShadow = true;
    gunPivot.add(mainCyl);

    // Front & rear heavy bolted cylinder end-caps
    for (const cz of [-1.04, 1.72]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.13, 18), steelMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(side * 0.98, -0.14, cz);
      gunPivot.add(cap);
    }

    // Gleaming chrome hydraulic piston rod extending forward from recoil buffer to barrel yoke!
    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.72, 14), chromeMat);
    pistonRod.rotation.x = Math.PI / 2;
    pistonRod.position.set(side * 0.98, -0.14, 2.08);
    gunPivot.add(pistonRod);

    // Secondary upper counter-recoil recuperator cylinder nested cleanly above primary
    const upperCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.155, 2.38, 16), darkMat);
    upperCyl.rotation.x = Math.PI / 2;
    upperCyl.position.set(side * 0.94, 0.32, 0.18);
    upperCyl.castShadow = true;
    gunPivot.add(upperCyl);

    for (const cz of [-1.02, 1.38]) {
      const uCap = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.1, 14), steelMat);
      uCap.rotation.x = Math.PI / 2;
      uCap.position.set(side * 0.94, 0.32, cz);
      gunPivot.add(uCap);
    }

    const upperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.86, 10), chromeMat);
    upperRod.rotation.x = Math.PI / 2;
    upperRod.position.set(side * 0.94, 0.32, 1.82);
    gunPivot.add(upperRod);

    // Heavy cast mounting clamps binding the twin recoil cylinders to the mortar cradle
    for (const bz of [-0.68, 0.16, 1.0]) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, 0.16), steelMat);
      clamp.position.set(side * 0.94, 0.06, bz);
      gunPivot.add(clamp);
    }

    // Gleaming brass hydraulic pressure manifold line & pressure gauge
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.15, 8), brassMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 1.18, 0.14, 0.24);
    gunPivot.add(pipe);

    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 12), brassMat);
    gauge.rotation.z = Math.PI / 2;
    gauge.position.set(side * 1.21, 0.14, -0.56);
    gunPivot.add(gauge);
  }

  // Massive horizontal sliding-wedge breech block & brass operating lever facing -Z!
  const breechBlock = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.12, 0.38), steelMat);
  breechBlock.position.set(0, 0.02, -1.16);
  breechBlock.castShadow = true;
  gunPivot.add(breechBlock);

  const breechDoor = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.78, 0.12), gunMetalMat);
  breechDoor.position.set(0, 0.02, -1.38);
  gunPivot.add(breechDoor);

  const breechWedgeTrack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.22), darkMat);
  breechWedgeTrack.position.set(0, 0.02, -1.32);
  gunPivot.add(breechWedgeTrack);

  const breechLever = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.58, 8), brassMat);
  breechLever.rotation.z = Math.PI / 2;
  breechLever.position.set(0.84, 0.16, -1.26);
  gunPivot.add(breechLever);

  const leverBall = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), brassMat);
  leverBall.position.set(1.13, 0.16, -1.26);
  gunPivot.add(leverBall);

  // --------------------------------------------------------------------------
  // RECOILING BARREL ASSEMBLY ONLY (e.barrelGroup inside gunPivot at (0,0,0)!):
  // TRUE 4.20 m (breechZ = -1.10 to muzzleZ = +3.10) COLOSSAL HOLLOW 600 mm
  // SHORT-STUBBY MORTAR BARREL with gaping r = 0.50 open-ended rifled bore!
  // --------------------------------------------------------------------------
  const barrelGroup = new THREE.Group();
  gunPivot.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const boreR = 0.5; // Gaping 600 mm inner bore radius (1.00 unit diameter!)
  const breechZ = -1.1;
  const stepZ = 0.52;
  const collarStartZ = 2.52;
  const muzzleZ = 3.1; // Total barrel length = 4.20 units (exact 4.20 m Karl-Gerät 040!)

  // 1. Reinforced stepped breech ring jacket (open-ended, r = 0.74..0.76!)
  const breechJacket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.76, stepZ - breechZ, 32, 1, true),
    darkMat
  );
  breechJacket.rotation.x = Math.PI / 2;
  breechJacket.position.z = (breechZ + stepZ) * 0.5;
  breechJacket.castShadow = true;
  breechJacket.receiveShadow = true;
  barrelGroup.add(breechJacket);

  // Front bevel step ring of breech jacket
  const breechStepRing = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.74, 32), steelMat);
  breechStepRing.position.z = stepZ;
  barrelGroup.add(breechStepRing);

  // Rear breech jacket back ring
  const breechBackRing = new THREE.Mesh(new THREE.RingGeometry(boreR, 0.76, 32), steelMat);
  breechBackRing.rotation.y = Math.PI;
  breechBackRing.position.z = breechZ;
  barrelGroup.add(breechBackRing);

  // 2. Main colossal stubby 600 mm mortar barrel tube (open-ended, r = 0.68..0.72!)
  const mainBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, collarStartZ - stepZ, 32, 1, true),
    gunMetalMat
  );
  mainBarrel.rotation.x = Math.PI / 2;
  mainBarrel.position.z = (stepZ + collarStartZ) * 0.5;
  mainBarrel.castShadow = true;
  mainBarrel.receiveShadow = true;
  barrelGroup.add(mainBarrel);

  // Heavy cast barrel-to-recoil-piston yoke band & flanking recoil lugs at z = +2.24!
  for (const side of [-1, 1]) {
    const recoilLug = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.64, 0.34), steelMat);
    recoilLug.position.set(side * 0.86, 0.08, 2.24);
    recoilLug.castShadow = true;
    barrelGroup.add(recoilLug);
  }
  const barrelGuideBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.735, 0.735, 0.28, 32, 1, true),
    steelMat
  );
  barrelGuideBand.rotation.x = Math.PI / 2;
  barrelGuideBand.position.z = 2.24;
  barrelGroup.add(barrelGuideBand);

  // 3. Heavy muzzle reinforcing collar (open-ended, r = 0.745!)
  const muzzleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.745, 0.745, muzzleZ - collarStartZ, 32, 1, true),
    darkMat
  );
  muzzleCollar.rotation.x = Math.PI / 2;
  muzzleCollar.position.z = (collarStartZ + muzzleZ) * 0.5;
  muzzleCollar.castShadow = true;
  barrelGroup.add(muzzleCollar);

  // Rear step ring of muzzle reinforcing collar
  const muzzleCollarBack = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.745, 32), darkMat);
  muzzleCollarBack.rotation.y = Math.PI;
  muzzleCollarBack.position.z = collarStartZ;
  barrelGroup.add(muzzleCollarBack);

  // 4. Flat annular front muzzle face — TRUE GAPING HOLLOW 600 mm OPENING (r = 0.50)!
  const muzzleFace = new THREE.Mesh(new THREE.RingGeometry(boreR, 0.745, 32), gunMetalMat);
  muzzleFace.position.z = muzzleZ;
  barrelGroup.add(muzzleFace);

  // 5. Deep hollow BackSide dark inner bore cylinder wall (100% open, NEVER plugged!)
  const innerBoreLen = 3.92;
  const innerBoreWall = new THREE.Mesh(
    new THREE.CylinderGeometry(boreR, boreR, innerBoreLen, 32, 1, true),
    innerBoreWallMat
  );
  innerBoreWall.rotation.x = Math.PI / 2;
  innerBoreWall.position.z = muzzleZ - innerBoreLen * 0.5;
  barrelGroup.add(innerBoreWall);

  // Machined metallic inner rifling lip + 8 recessed inner rifling lands
  const riflingLip = new THREE.Mesh(new THREE.TorusGeometry(boreR + 0.004, 0.024, 8, 32), chromeMat);
  riflingLip.position.z = muzzleZ - 0.005;
  barrelGroup.add(riflingLip);

  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const land = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, innerBoreLen - 0.18), steelMat);
    land.position.set(
      Math.cos(a) * (boreR - 0.009),
      Math.sin(a) * (boreR - 0.009),
      muzzleZ - innerBoreLen * 0.5
    );
    land.rotation.z = a + Math.PI / 2;
    barrelGroup.add(land);
  }

  // 6. Deep dark breech cap recessed far down inside the hollow 600 mm bore
  const deepBreechCap = new THREE.Mesh(new THREE.CircleGeometry(boreR, 28), boreMat);
  deepBreechCap.position.z = muzzleZ - innerBoreLen + 0.04;
  barrelGroup.add(deepBreechCap);

  // e.muzzle attached directly to gunPivot (OUTSIDE e.barrelGroup!) dead-center at (0, 0, 3.16)!
  e.muzzle.position.set(0, 0, 3.16);
  gunPivot.add(e.muzzle);

  // --------------------------------------------------------------------------
  // REAR LOADING BAY (z = -2.35..-0.85) on the open flat deck (y = 1.24):
  // Low wheeled steel shell loading tray with rollers, rammer crank, gleaming
  // colossal 600 mm Betongranate shell, and low open tubular rear hoist gantry
  // positioned at z = -2.28 (far aft so it NEVER blocks the elevation gears!).
  // --------------------------------------------------------------------------
  // Deck steel loading-tray guide rails
  for (const rx of [-0.46, 0.46]) {
    const trayRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 1.54), steelMat);
    trayRail.position.set(rx, 1.26, -1.62);
    e.turret.add(trayRail);
  }

  const trayGroup = new THREE.Group();
  trayGroup.position.set(0, 1.36, -1.62);
  e.turret.add(trayGroup);

  // Welded steel loading tray frame + 4 flanged trolley wheels on guide rails
  const trayBed = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 1.48), darkMat);
  trayBed.castShadow = true;
  trayGroup.add(trayBed);

  for (const sx of [-0.46, 0.46]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 1.5), steelMat);
    wall.position.set(sx, 0.13, 0);
    trayGroup.add(wall);

    for (const wz of [-0.52, 0.52]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), gunMetalMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, -0.05, wz);
      trayGroup.add(wheel);
    }
  }

  // 5 gleaming transverse chrome steel bed rollers supporting the 2.2-ton shell
  for (let r = -2; r <= 2; r++) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.84, 10), chromeMat);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(0, 0.072, r * 0.29);
    trayGroup.add(roller);
  }

  // Mechanical rammer gearbox & spoked hand crank at aft end of tray
  const rammerBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.24), gunMetalMat);
  rammerBox.position.set(0, 0.16, -0.76);
  trayGroup.add(rammerBox);

  const rammerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 14), steelMat);
  rammerWheel.rotation.y = Math.PI / 2;
  rammerWheel.position.set(0.36, 0.2, -0.76);
  trayGroup.add(rammerWheel);

  // COLOSSAL 600 mm BRASS-AND-STEEL BETONGRANATE SIEGE SHELL ready to load!
  const shellGroup = new THREE.Group();
  shellGroup.position.set(0, 0.43, 0.04);
  shellGroup.rotation.x = -0.1; // angled gently toward the open breech
  trayGroup.add(shellGroup);

  const shellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.295, 0.16, 22), brassMat);
  shellBase.rotation.x = Math.PI / 2;
  shellBase.position.z = -0.62;
  shellGroup.add(shellBase);

  const shellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 24), shellSteelMat);
  shellBody.rotation.x = Math.PI / 2;
  shellBody.position.z = -0.09;
  shellBody.castShadow = true;
  shellGroup.add(shellBody);

  // Twin machined brass driving bands
  for (const bz of [-0.44, -0.27]) {
    const driveBand = new THREE.Mesh(new THREE.CylinderGeometry(0.354, 0.354, 0.062, 24), brassMat);
    driveBand.rotation.x = Math.PI / 2;
    driveBand.position.z = bz;
    shellGroup.add(driveBand);
  }

  // Yellow-ochre HE warhead identification band
  const heRing = new THREE.Mesh(new THREE.CylinderGeometry(0.346, 0.346, 0.14, 24), shellBandMat);
  heRing.rotation.x = Math.PI / 2;
  heRing.position.z = 0.24;
  shellGroup.add(heRing);

  // Ogival concrete-piercing nose cone + gleaming brass nose fuze pointing toward breech (+Z)
  const shellCone1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.28, 24), shellSteelMat);
  shellCone1.rotation.x = Math.PI / 2;
  shellCone1.position.z = 0.5;
  shellCone1.castShadow = true;
  shellGroup.add(shellCone1);

  const shellCone2 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 22), shellSteelMat);
  shellCone2.rotation.x = Math.PI / 2;
  shellCone2.position.z = 0.78;
  shellGroup.add(shellCone2);

  const shellFuze = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.13, 14), brassMat);
  shellFuze.rotation.x = Math.PI / 2;
  shellFuze.position.z = 0.96;
  shellGroup.add(shellFuze);

  // Low open tubular rear overhead hoist/gantry frame at z = -2.28 (clear of elevation gears!)
  for (const sx of [-1.06, 1.06]) {
    const hoistPost = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 1.72, 10), steelMat);
    hoistPost.position.set(sx, 2.1, -2.28);
    hoistPost.castShadow = true;
    e.turret.add(hoistPost);

    // Aft tubular brace tying gantry frame cleanly into the rear engine bulkhead
    addStrutBetween(
      e.turret,
      new THREE.Vector3(sx, 2.86, -2.28),
      new THREE.Vector3(sx, 1.96, -2.52),
      0.032,
      0.034,
      darkMat,
      8
    );
  }

  const hoistBeam = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.11, 0.13), steelMat);
  hoistBeam.position.set(0, 2.96, -2.28);
  hoistBeam.castShadow = true;
  e.turret.add(hoistBeam);

  const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.2), darkMat);
  trolley.position.set(0, 2.84, -2.28);
  e.turret.add(trolley);

  const hoistCable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 6), steelMat);
  hoistCable.position.set(0, 2.48, -2.28);
  e.turret.add(hoistCable);

  const hoistHook = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 6, 10, Math.PI * 1.3), brassMat);
  hoistHook.position.set(0, 2.14, -2.28);
  hoistHook.rotation.z = Math.PI * 0.75;
  e.turret.add(hoistHook);

  // --------------------------------------------------------------------------
  // REAR ENGINE & DRIVER COMPARTMENT (z = -4.00..-2.40, AT THE OPPOSITE END
  // AWAY FROM THE 600 mm MORTAR MUZZLE!):
  // Compact low-profile armored engine housing (y = 1.24..1.98), angled rear
  // engine hood, radiator louvers, circular cooling fan grilles, twin side
  // exhaust manifolds & upright tail pipes, driver vision slit/hatch, rear
  // Notek headlamps, rear tow shackles & crisp Balkenkreuz on engine sides!
  // --------------------------------------------------------------------------
  const engineProfile = [
    [-2.4, 1.24],
    [-2.4, 1.98],
    [-3.48, 1.98],
    [-3.88, 1.54], // Angled rear armored engine hood
    [-3.88, 1.24],
  ];
  const engineHousing = new THREE.Mesh(createSideExtrudeGeo(engineProfile, 2.54), mainMat);
  engineHousing.castShadow = true;
  engineHousing.receiveShadow = true;
  e.turret.add(engineHousing);

  // Low sloped engine roof bevel cap (y = 1.94..2.02)
  const engineRoofBevel = withBoxUVs(
    createLoftedArmorGeo(
      [[-1.24, -3.48], [1.24, -3.48], [1.24, -2.42], [-1.24, -2.42]],
      [[-1.12, -3.4], [1.12, -3.4], [1.12, -2.5], [-1.12, -2.5]],
      0.09
    )
  );
  const engineRoofCap = new THREE.Mesh(engineRoofBevel, deckMat);
  engineRoofCap.position.y = 1.94;
  engineRoofCap.castShadow = true;
  e.turret.add(engineRoofCap);

  // Armored radiator louvers on the angled rear engine hood (facing -Z)
  for (let i = 0; i < 4; i++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.055, 0.075), darkMat);
    louver.position.set(0.32, 1.6 + i * 0.09, -3.84 + i * 0.085);
    louver.rotation.x = 0.78;
    e.turret.add(louver);
  }

  // Engine deck cooling grilles & twin circular armored cooling fan domes on roof
  addEngineDeckGrilles(e.turret, 2.04, -3.14, 0.56, 0.72, 0.5, darkMat);
  for (const sx of [-0.56, 0.56]) {
    addCircularFanDome(e.turret, sx, 2.04, -2.7, 0.24, mainMat, darkMat, steelMat);
  }

  // Armored driver vision hood, recessed slit & circular driver hatch (rear-left corner)
  const driverHood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.22), darkMat);
  driverHood.position.set(-0.78, 1.78, -3.66);
  driverHood.rotation.x = 0.46;
  e.turret.add(driverHood);

  const driverSlit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 0.24), slitMat);
  driverSlit.position.set(-0.78, 1.77, -3.69);
  driverSlit.rotation.x = 0.46;
  e.turret.add(driverSlit);

  addCircularHatch(e.turret, -0.82, 2.04, -3.22, 0.22, mainMat, darkMat, steelMat);

  // Twin side exhaust manifolds, perforated heat shrouds & upright tail pipes + Balkenkreuz
  for (const side of [-1, 1]) {
    // Horizontal side exhaust manifold header running out of the engine block
    const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.72, 10), rustMat);
    manifold.rotation.x = Math.PI / 2;
    manifold.position.set(side * 1.34, 1.48, -3.18);
    e.turret.add(manifold);

    // Upright exhaust stack + armored heat shroud on engine compartment flanks
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.96, 10), rustMat);
    exPipe.position.set(side * 1.38, 1.84, -3.52);
    exPipe.castShadow = true;
    e.turret.add(exPipe);

    const exShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.145, 0.64, 10), darkMat);
    exShroud.position.set(side * 1.38, 1.78, -3.52);
    e.turret.add(exShroud);

    const exTip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.18, 8), rustMat);
    exTip.position.set(side * 1.41, 2.34, -3.52);
    exTip.rotation.z = -side * 0.44;
    e.turret.add(exTip);

    // Crisp Balkenkreuz markings on both engine bay side walls!
    addBalkenkreuz(
      e.turret,
      side * 1.28,
      1.62,
      -2.86,
      0.48,
      side > 0 ? 'right' : 'left'
    );

    // Twin Notek blackout headlamps mounted on rear engine corner brackets facing -Z
    const lampGroup = new THREE.Group();
    lampGroup.position.set(side * 1.14, 1.44, -3.86);
    lampGroup.rotation.y = Math.PI;
    e.turret.add(lampGroup);
    addNotekHeadlamp(lampGroup, 0, 0, 0, darkMat);

    // Rear hull access ladder rungs climbing from turntable onto engine deck
    for (let rung = 0; rung < 3; rung++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.05), steelMat);
      step.position.set(side * 1.1, 0.42 + rung * 0.28, -3.98);
      e.turret.add(step);
    }
  }

  // Heavy rear tow shackles on rear engine bulkhead
  addHeavyTowShackles(e.turret, 0.92, 0.84, -3.96, steelMat, -1, 1.22);

  // --------------------------------------------------------------------------
  // FIRE-CONTROL OBSERVATION PLATFORM, STEREOSCOPIC FIELD RANGEFINDER,
  // PLUSH ARTILLERY SPOTTER OWL (0.96), BADGER LOADER (0.74) & RADIO PENNANT!
  // --------------------------------------------------------------------------
  // Small fire-control observation platform beside rear-left side of gun mount (-1.46, 1.46, -1.24)
  const fcPlatform = new THREE.Group();
  fcPlatform.position.set(-1.46, 1.46, -1.24);
  e.turret.add(fcPlatform);

  const fcDeck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.075, 0.74), darkMat);
  fcDeck.castShadow = true;
  fcPlatform.add(fcDeck);

  // Steel support legs grounding observation platform cleanly onto flat y = 1.24 deck
  for (const [lx, lz] of [[-0.26, -0.28], [-0.26, 0.28], [0.26, -0.28], [0.26, 0.28]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.24, 6), steelMat);
    leg.position.set(lx, -0.14, lz);
    fcPlatform.add(leg);
  }

  // Waist-high protective safety stanchions & handrail framing outer/front edges
  for (const [px, pz] of [[-0.31, -0.33], [-0.31, 0.33], [0.31, 0.33], [0.31, -0.33]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.42, 6), steelMat);
    p.position.set(px, 0.22, pz);
    fcPlatform.add(p);
  }
  const leftRail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.68, 6), steelMat);
  leftRail.rotation.x = Math.PI / 2;
  leftRail.position.set(-0.31, 0.42, 0);
  fcPlatform.add(leftRail);

  const frontRail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 6), steelMat);
  frontRail.rotation.z = Math.PI / 2;
  frontRail.position.set(0, 0.42, 0.33);
  fcPlatform.add(frontRail);

  // Classic WWII German stereoscopic field rangefinder (Entfernungsmesser) director stand!
  const rfStand = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.48, 8), steelMat);
  rfStand.position.set(0, 0.26, 0.3);
  fcPlatform.add(rfStand);

  const rfHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.12), brassMat);
  rfHead.position.set(0, 0.52, 0.3);
  fcPlatform.add(rfHead);

  const rfBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 10), gunMetalMat);
  rfBar.rotation.z = Math.PI / 2;
  rfBar.position.set(0, 0.56, 0.3);
  fcPlatform.add(rfBar);

  for (const ex of [-0.36, 0.36]) {
    const endHood = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.11), darkMat);
    endHood.position.set(ex, 0.56, 0.32);
    fcPlatform.add(endHood);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 8), slitMat);
    lens.position.set(ex, 0.56, 0.378);
    fcPlatform.add(lens);
  }

  // Uniformed olive torso grounding the Spotter Owl cleanly onto the fire-control platform
  const owlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.34, 12), tunicMat);
  owlBody.position.set(0, 0.19, -0.02);
  owlBody.castShadow = true;
  fcPlatform.add(owlBody);

  // Plush Artillery Spotter Owl (scale = 0.96) directing fire over the stereoscopic rangefinder!
  addCritterCommander(e.turret, 'owl', 0.96, 1.86, -1.26, -1.46);

  // Badger loader (scale = 0.74) standing on a low steel loader step beside the shell loading tray!
  const loaderStep = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.52), darkMat);
  loaderStep.position.set(1.2, 1.32, -1.64);
  loaderStep.castShadow = true;
  e.turret.add(loaderStep);

  const loaderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.32, 10), tunicMat);
  loaderTorso.position.set(1.2, 1.56, -1.64);
  loaderTorso.castShadow = true;
  e.turret.add(loaderTorso);
  addCritterCommander(e.turret, 'badger', 0.74, 1.8, -1.64, 1.2);

  // Tall command radio whip antenna + red siege-artillery battery pennant atop rear-right engine deck
  addWhipAntenna(e.turret, 1.12, 2.02, -2.62, 2.45);
  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.32, 0.72),
    makeStyledMaterial(0xd93829, { roughness: 0.65 })
  );
  pennant.position.set(1.12, 4.18, -2.98);
  e.turret.add(pennant);
}
