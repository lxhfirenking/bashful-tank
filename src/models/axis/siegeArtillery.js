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
  const sponsonMat = e._track(
    createAxisPaintMaterial(0x525b63, { camo: 'grey_weathered', roughness: 0.68, metalness: 0.3 })
  );
  const steelMat = makeStyledMaterial(0x2e3338, { roughness: 0.5, metalness: 0.56 });
  const gunMetalMat = makeStyledMaterial(0x373c42, { roughness: 0.46, metalness: 0.62 });
  const chromeMat = makeStyledMaterial(0x8e98a2, { roughness: 0.26, metalness: 0.8 });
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
  // turntable apron (r = 3.85, height = 0.18) with bolted steel rail track ring,
  // radial expansion seams & low perimeter blast bollards!
  // --------------------------------------------------------------------------
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.02, 0.18, 36), concreteMat);
  apron.position.y = 0.09;
  apron.receiveShadow = true;
  e.root.add(apron);

  const innerDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.44, 0.016, 36), concreteDarkMat);
  innerDeck.position.y = 0.178;
  innerDeck.receiveShadow = true;
  e.root.add(innerDeck);

  // Outer & inner bolted steel circular rail track rings
  for (const [rRing, tubeR] of [[3.48, 0.044], [2.62, 0.03]]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(rRing, tubeR, 8, 48), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.184;
    rail.receiveShadow = true;
    e.root.add(rail);
  }

  // 24 bolted steel rail tie-plates around the outer traverse rail
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.14), steelMat);
    plate.position.set(Math.cos(a) * 3.48, 0.186, Math.sin(a) * 3.48);
    plate.rotation.y = -a;
    e.root.add(plate);
  }

  // 12 radial expansion seams across the reinforced-concrete apron
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.012, 0.032), steelMat);
    seam.position.set(Math.cos(a) * 1.9, 0.182, Math.sin(a) * 1.9);
    seam.rotation.y = -a;
    e.root.add(seam);
  }

  // 12 low perimeter concrete/steel blast bollards around outer edge (r = 3.82, clear of 360° spin!)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const bx = Math.cos(a) * 3.82;
    const bz = Math.sin(a) * 3.82;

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
  // ROTATING 124-TON KARL-GERÄT VEHICLE (e.turret):
  // Entire open-top tracked siege mortar rotates smoothly 360° on the turntable!
  // --------------------------------------------------------------------------
  // Turntable top is y = 0.18; addDetailedTrackRun belt bottom is local y = 0.04,
  // so e.turret at y = 0.14 presses the wide steel tracks dead-flush onto y = 0.18!
  e.turret.position.set(0, 0.14, 0);
  e.root.add(e.turret);

  // Iconic 11-wheel torsion-bar suspension lowered to ground firing position!
  // Proxy adapter mounts addDetailedTrackRun directly onto e.turret so tracks spin with hull!
  const turretTrackAdapter = {
    root: e.turret,
    wheels: e.wheels,
    _track: (mat) => e._track(mat),
  };
  addDetailedTrackRun(turretTrackAdapter, {
    trackX: 1.38,
    trackW: 0.56,
    length: 6.22,
    trackTopY: 1.02,
    wheelCount: 11,
    wheelR: 0.22,
    returnRollers: 6,
    interleaved: false,
    fenderColor: 0x3f464d,
    wheelColor: 0x555f68,
  });

  // Lowered heavy recoil-absorbing belly hull plate resting close to the turntable floor
  const bellyHull = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.34, 5.76), darkMat);
  bellyHull.position.set(0, 0.34, 0.04);
  bellyHull.castShadow = true;
  bellyHull.receiveShadow = true;
  e.turret.add(bellyHull);

  // Recessed open-top central mortar well floor + steel recoil guide rails
  const troughFloor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 4.78), steelMat);
  troughFloor.position.set(0, 0.56, -0.62);
  troughFloor.receiveShadow = true;
  e.turret.add(troughFloor);

  for (const rx of [-0.66, 0.66]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 4.46), gunMetalMat);
    rail.position.set(rx, 0.67, -0.62);
    e.turret.add(rail);
  }

  // --------------------------------------------------------------------------
  // FRONT ARMORED DRIVER / ENGINE CAB (z = +1.76..+3.16, sloped nose & louvers)
  // --------------------------------------------------------------------------
  const cabProfile = [
    [1.76, 0.44],
    [2.86, 0.44],
    [3.18, 0.94], // Iconic sloped lower/upper nose
    [2.94, 1.86], // Sloped armored cab front
    [1.76, 1.94], // Flat engine/driver roof deck
  ];
  const frontCab = new THREE.Mesh(createSideExtrudeGeo(cabProfile, 2.74), mainMat);
  frontCab.castShadow = true;
  frontCab.receiveShadow = true;
  e.turret.add(frontCab);

  // Sloped upper cab bevel armor shroud
  const cabTopBevel = withBoxUVs(
    createLoftedArmorGeo(
      [[-1.34, 1.78], [1.34, 1.78], [1.34, 2.94], [-1.34, 2.94]],
      [[-1.18, 1.84], [1.18, 1.84], [1.18, 2.8], [-1.18, 2.8]],
      0.16
    )
  );
  const cabRoofCap = new THREE.Mesh(cabTopBevel, sponsonMat);
  cabRoofCap.position.y = 1.84;
  cabRoofCap.castShadow = true;
  e.turret.add(cabRoofCap);

  // Front armored louvers on nose plate + radiator cooling grilles & circular fans on cab roof
  for (let i = 0; i < 4; i++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.065, 0.08), darkMat);
    louver.position.set(0.28, 1.24 + i * 0.13, 3.07 - i * 0.032);
    louver.rotation.x = -0.24;
    e.turret.add(louver);
  }
  addEngineDeckGrilles(e.turret, 2.01, 2.34, 0.56, 0.72, 0.62, darkMat);
  for (const sx of [-0.56, 0.56]) {
    addCircularFanDome(e.turret, sx, 2.01, 2.0, 0.25, mainMat, darkMat, steelMat);
  }

  // Armored driver's vision hood + recessed dark slit & driver circular hatch (front-left cab)
  const driverHood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.22), darkMat);
  driverHood.position.set(-0.74, 1.66, 2.98);
  driverHood.rotation.x = -0.24;
  e.turret.add(driverHood);

  const driverSlit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 0.24), slitMat);
  driverSlit.position.set(-0.74, 1.64, 3.0);
  driverSlit.rotation.x = -0.24;
  e.turret.add(driverSlit);

  addCircularHatch(e.turret, -0.74, 2.01, 2.54, 0.25, mainMat, darkMat, steelMat);

  // Twin Notek blackout headlamps, heavy front & rear tow shackles, spare track row
  for (const sx of [-1.08, 1.08]) {
    addNotekHeadlamp(e.turret, sx, 1.38, 3.08, darkMat);
  }
  addHeavyTowShackles(e.turret, 0.96, 0.86, 3.16, steelMat, 1, 1.2);
  addHeavyTowShackles(e.turret, 0.96, 0.86, -3.02, steelMat, -1, 1.2);
  addSpareTrackRow(e.turret, 0, 0.78, 3.1, 6, 1.12, 0, 1.05);

  // Twin armored vertical exhaust stacks with heat shrouds on front cab flanks
  for (const side of [-1, 1]) {
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.04, 10), rustMat);
    exPipe.position.set(side * 1.42, 1.48, 2.28);
    exPipe.castShadow = true;
    e.turret.add(exPipe);

    const exShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.165, 0.72, 10), darkMat);
    exShroud.position.set(side * 1.42, 1.42, 2.28);
    e.turret.add(exShroud);

    const exTip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.2, 8), rustMat);
    exTip.position.set(side * 1.44, 2.02, 2.28);
    exTip.rotation.z = -side * 0.42;
    e.turret.add(exTip);
  }

  // --------------------------------------------------------------------------
  // TALL NARROW SIDE ARMORED HULL SPONSONS, STOWAGE LOCKERS, BALKENKREUZ &
  // FOLDING STEEL SIDE CREW CATWALKS WITH DELICATE SAFETY STANCHIONS/HANDRAILS
  // --------------------------------------------------------------------------
  for (const side of [-1, 1]) {
    const sx = side * 1.14;

    // Main tall side armored sponson wall flanking the open mortar trough (z = -2.98..+1.78)
    const sponson = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.4, 4.78), sponsonMat);
    sponson.position.set(sx, 1.24, -0.6);
    sponson.castShadow = true;
    sponson.receiveShadow = true;
    e.turret.add(sponson);

    // Armored top cap trim strip & vertical bolted armor plate seams
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.075, 4.82), darkMat);
    topCap.position.set(sx, 1.96, -0.6);
    e.turret.add(topCap);

    for (const sz of [-2.4, -1.2, 0.0, 1.2]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.32, 0.08), steelMat);
      seam.position.set(sx + side * 0.285, 1.24, sz);
      e.turret.add(seam);
    }

    // Bolted steel stowage lockers on outer sponson walls
    for (const lz of [0.92, -1.78]) {
      const locker = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.88), darkMat);
      locker.position.set(sx + side * 0.34, 1.56, lz);
      locker.castShadow = true;
      e.turret.add(locker);

      const lockerLid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.9), steelMat);
      lockerLid.position.set(sx + side * 0.34, 1.79, lz);
      e.turret.add(lockerLid);
    }

    // Crisp large Balkenkreuz markings on both tall hull sponson sides
    addBalkenkreuz(
      e.turret,
      sx + side * 0.295,
      1.52,
      -0.38,
      0.64,
      side > 0 ? 'right' : 'left'
    );

    // FOLDING STEEL SIDE CREW CATWALK DECK (outside tracks, y = 1.18, z = -2.78..+1.82)
    const catX = side * 1.68;
    const catY = 1.16;
    const catLen = 4.62;
    const catZ = -0.48;

    const catDeck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, catLen), darkMat);
    catDeck.position.set(catX, catY, catZ);
    catDeck.castShadow = true;
    catDeck.receiveShadow = true;
    e.turret.add(catDeck);

    // Raised tread ribs across the catwalk grating
    for (let r = -10; r <= 10; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.04), steelMat);
      rib.position.set(catX, catY + 0.032, catZ + r * 0.21);
      e.turret.add(rib);
    }

    // Diagonal triangular steel support brackets underneath catwalk
    for (let b = 0; b < 6; b++) {
      const bz = -2.55 + b * 0.82;
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.055), steelMat);
      brace.position.set(side * 1.58, catY - 0.14, bz);
      brace.rotation.z = side * 0.62;
      e.turret.add(brace);
    }

    // Delicate vertical safety stanchions & twin horizontal steel handrails along catwalk edge
    const railX = side * 1.86;
    const stanchionCount = 8;
    for (let p = 0; p < stanchionCount; p++) {
      const pz = -2.72 + (p / (stanchionCount - 1)) * 4.48;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.78, 6), steelMat);
      post.position.set(railX, catY + 0.4, pz);
      e.turret.add(post);
    }
    for (const ry of [catY + 0.42, catY + 0.78]) {
      const hRail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 4.52, 8), steelMat);
      hRail.rotation.x = Math.PI / 2;
      hRail.position.set(railX, ry, catZ);
      e.turret.add(hRail);

      // Front & rear return rail bars closing the catwalk safety railing
      for (const ez of [-2.72, 1.76]) {
        const endRail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6), steelMat);
        endRail.rotation.z = Math.PI / 2;
        endRail.position.set(side * 1.65, ry, ez);
        e.turret.add(endRail);
      }
    }

    // Rear hull access ladder rungs climbing from turntable onto catwalk
    for (let rung = 0; rung < 3; rung++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.05), steelMat);
      step.position.set(side * 1.12, 0.42 + rung * 0.28, -3.02);
      e.turret.add(step);
    }
  }

  // Rear hull transom bulkhead closing the back of the mortar well
  const rearTransom = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.92, 0.24), darkMat);
  rearTransom.position.set(0, 0.88, -2.96);
  rearTransom.castShadow = true;
  e.turret.add(rearTransom);

  // --------------------------------------------------------------------------
  // REAR AMMUNITION LOADING TRAY, HOIST FRAME & COLOSSAL 600 mm SIEGE SHELL!
  // --------------------------------------------------------------------------
  const trayGroup = new THREE.Group();
  trayGroup.position.set(0, 1.18, -2.28);
  e.turret.add(trayGroup);

  // Welded steel loading tray frame with raised side guide walls
  const trayBed = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 1.38), darkMat);
  trayBed.castShadow = true;
  trayGroup.add(trayBed);

  for (const sx of [-0.42, 0.42]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 1.42), steelMat);
    wall.position.set(sx, 0.14, 0);
    trayGroup.add(wall);
  }

  // 5 transverse steel bed rollers supporting the 2.2-ton mortar shell
  for (let r = -2; r <= 2; r++) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.74, 10), chromeMat);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(0, 0.075, r * 0.27);
    trayGroup.add(roller);
  }

  // Mechanical rammer gearbox & spoked hand crank at aft end of tray
  const rammerBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.3, 0.28), gunMetalMat);
  rammerBox.position.set(0, 0.16, -0.74);
  trayGroup.add(rammerBox);

  const rammerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 14), steelMat);
  rammerWheel.rotation.y = Math.PI / 2;
  rammerWheel.position.set(0.34, 0.2, -0.74);
  trayGroup.add(rammerWheel);

  // Twin rear overhead ammunition-hoist gantry posts, cross-girder & chain pulley block
  for (const sx of [-0.94, 0.94]) {
    const hoistPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.38, 0.14), steelMat);
    hoistPost.position.set(sx, 1.32, -0.46);
    hoistPost.castShadow = true;
    trayGroup.add(hoistPost);

    const hoistBrace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.66), darkMat);
    hoistBrace.position.set(sx, 0.92, -0.18);
    hoistBrace.rotation.x = 0.72;
    trayGroup.add(hoistBrace);
  }

  const hoistBeam = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.14, 0.18), steelMat);
  hoistBeam.position.set(0, 1.98, -0.46);
  hoistBeam.castShadow = true;
  trayGroup.add(hoistBeam);

  const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.24), darkMat);
  trolley.position.set(0, 1.84, -0.46);
  trayGroup.add(trolley);

  const hoistCable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6), steelMat);
  hoistCable.position.set(0, 1.34, -0.46);
  trayGroup.add(hoistCable);

  const hoistHook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 6, 10, Math.PI * 1.3), brassMat);
  hoistHook.position.set(0, 0.86, -0.46);
  hoistHook.rotation.z = Math.PI * 0.75;
  trayGroup.add(hoistHook);

  // COLOSSAL BRASS-AND-STEEL 600 mm SIEGE MORTAR SHELL resting on the loading cradle!
  const shellGroup = new THREE.Group();
  shellGroup.position.set(0, 0.38, 0.02);
  shellGroup.rotation.x = -0.12; // angled gently toward the breech
  trayGroup.add(shellGroup);

  // Brass rear propellant base ring
  const shellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.24, 0.14, 20), brassMat);
  shellBase.rotation.x = Math.PI / 2;
  shellBase.position.z = -0.52;
  shellGroup.add(shellBase);

  // Heavy cylindrical 600 mm steel Betongranate body
  const shellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.78, 22), shellSteelMat);
  shellBody.rotation.x = Math.PI / 2;
  shellBody.position.z = -0.06;
  shellBody.castShadow = true;
  shellGroup.add(shellBody);

  // Twin gleaming machined brass copper driving bands
  for (const bz of [-0.36, -0.22]) {
    const driveBand = new THREE.Mesh(new THREE.CylinderGeometry(0.288, 0.288, 0.055, 22), brassMat);
    driveBand.rotation.x = Math.PI / 2;
    driveBand.position.z = bz;
    shellGroup.add(driveBand);
  }

  // Painted yellow-ochre HE warhead identification band
  const heRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 22), shellBandMat);
  heRing.rotation.x = Math.PI / 2;
  heRing.position.z = 0.22;
  shellGroup.add(heRing);

  // Ogival concrete-piercing nose cone + gleaming brass nose fuze tip
  const shellCone1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.275, 0.24, 22), shellSteelMat);
  shellCone1.rotation.x = Math.PI / 2;
  shellCone1.position.z = 0.45;
  shellCone1.castShadow = true;
  shellGroup.add(shellCone1);

  const shellCone2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 20), shellSteelMat);
  shellCone2.rotation.x = Math.PI / 2;
  shellCone2.position.z = 0.69;
  shellGroup.add(shellCone2);

  const shellFuze = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.11, 14), brassMat);
  shellFuze.rotation.x = Math.PI / 2;
  shellFuze.position.z = 0.84;
  shellGroup.add(shellFuze);

  // --------------------------------------------------------------------------
  // HEAVY PIVOTING MORTAR TRUNNION CHEEKS (rising cleanly from central well)
  // --------------------------------------------------------------------------
  const pivotY = 1.85;
  const pivotZ = -0.15;

  for (const side of [-1, 1]) {
    const cheekProfile = [
      [-1.08, 0.62],
      [0.82, 0.62],
      [0.44, 1.98],
      [-0.68, 1.98],
    ];
    const cheek = new THREE.Mesh(createSideExtrudeGeo(cheekProfile, 0.22), darkMat);
    cheek.position.set(side * 0.84, 0, pivotZ);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    e.turret.add(cheek);

    // Giant bolted circular trunnion bearing cap
    const trunCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.28, 18), steelMat);
    trunCap.rotation.z = Math.PI / 2;
    trunCap.position.set(side * 0.86, pivotY, pivotZ);
    e.turret.add(trunCap);

    const trunPin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.34, 14), brassMat);
    trunPin.rotation.z = Math.PI / 2;
    trunPin.position.set(side * 0.86, pivotY, pivotZ);
    e.turret.add(trunPin);

    // Massive semicircular brass-and-steel elevation toothed gear arc
    const elevGear = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.055, 8, 22, Math.PI * 0.56),
      brassMat
    );
    elevGear.rotation.y = Math.PI / 2;
    elevGear.rotation.z = -Math.PI * 0.82;
    elevGear.position.set(side * 0.68, pivotY, pivotZ);
    e.turret.add(elevGear);
  }

  // --------------------------------------------------------------------------
  // ELEVATED GUN PIVOT (pitched steeply upward ~38°, rotation.x = -0.66):
  // Massive cast mortar cradle, TWIN GIGANTIC FLANKING HYDRAULIC RECOIL
  // CYLINDERS, sliding breech block, COLOSSAL HOLLOW 600 mm MORTAR BARREL in
  // e.barrelGroup, and e.muzzle dead-center at the gaping 600 mm mouth!
  // --------------------------------------------------------------------------
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, pivotY, pivotZ);
  gunPivot.rotation.x = -0.66; // ~38° iconic steep siege-mortar firing elevation!
  e.turret.add(gunPivot);

  // Massive stationary cast-steel mortar cradle & slideway trough
  const cradleMain = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.08), darkMat);
  cradleMain.position.set(0, -0.46, 0.02);
  cradleMain.castShadow = true;
  cradleMain.receiveShadow = true;
  gunPivot.add(cradleMain);

  // Heavy reinforcing structural ribs along the mortar cradle sides
  for (const rz of [-0.72, -0.18, 0.36, 0.88]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.64, 0.12), steelMat);
    rib.position.set(0, -0.44, rz);
    gunPivot.add(rib);
  }

  // TWIN GIGANTIC FLANKING HYDRAULIC RECOIL & COUNTER-RECOIL RECUPERATOR CYLINDERS!
  for (const side of [-1, 1]) {
    // Primary colossal lower hydro-pneumatic recoil buffer cylinder
    const mainCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 2.28, 18), gunMetalMat);
    mainCyl.rotation.x = Math.PI / 2;
    mainCyl.position.set(side * 0.84, -0.12, 0.14);
    mainCyl.castShadow = true;
    gunPivot.add(mainCyl);

    // Front & rear heavy bolted cylinder end-caps
    for (const cz of [-1.0, 1.28]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.12, 16), steelMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(side * 0.84, -0.12, cz);
      gunPivot.add(cap);
    }

    // Secondary upper counter-recoil recuperator cylinder nested cleanly above primary
    const upperCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 1.98, 16), darkMat);
    upperCyl.rotation.x = Math.PI / 2;
    upperCyl.position.set(side * 0.78, 0.25, 0.04);
    upperCyl.castShadow = true;
    gunPivot.add(upperCyl);

    // Gleaming chrome hydraulic piston rod extending forward from recoil buffer
    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.56, 12), chromeMat);
    pistonRod.rotation.x = Math.PI / 2;
    pistonRod.position.set(side * 0.84, -0.12, 1.48);
    gunPivot.add(pistonRod);

    // Heavy cast mounting bands binding the twin recoil cylinders to the cradle
    for (const bz of [-0.62, 0.08, 0.78]) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.16), steelMat);
      clamp.position.set(side * 0.82, 0.04, bz);
      gunPivot.add(clamp);
    }

    // Armored hydraulic pressure manifold line
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.65, 8), brassMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.98, 0.14, 0.08);
    gunPivot.add(pipe);
  }

  // Massive heavy sliding breech block & operating mechanism at aft of cradle
  const breechBlock = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.18, 0.54), steelMat);
  breechBlock.position.set(0, -0.02, -1.06);
  breechBlock.castShadow = true;
  gunPivot.add(breechBlock);

  const breechDoor = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.12), gunMetalMat);
  breechDoor.position.set(0, 0.0, -1.35);
  gunPivot.add(breechDoor);

  const breechLever = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.54, 8), brassMat);
  breechLever.rotation.z = Math.PI / 2;
  breechLever.position.set(0.76, 0.16, -1.2);
  gunPivot.add(breechLever);

  // --------------------------------------------------------------------------
  // RECOILING BARREL ASSEMBLY ONLY (e.barrelGroup inside gunPivot at (0,0,0)!):
  // UNMISTAKABLE COLOSSAL HOLLOW 600 mm SHORT STUBBY MORTAR BARREL!
  // --------------------------------------------------------------------------
  const barrelGroup = new THREE.Group();
  gunPivot.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const boreR = 0.45; // Gaping 600 mm inner bore radius!
  const breechZ = -0.82;
  const stepZ = 0.36;
  const collarStartZ = 2.02;
  const muzzleZ = 2.44; // Total barrel length ~3.26m!

  // 1. Reinforced stepped breech ring jacket (open-ended!)
  const breechJacket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.67, stepZ - breechZ, 28, 1, true),
    darkMat
  );
  breechJacket.rotation.x = Math.PI / 2;
  breechJacket.position.z = (breechZ + stepZ) * 0.5;
  breechJacket.castShadow = true;
  breechJacket.receiveShadow = true;
  barrelGroup.add(breechJacket);

  // Front bevel step ring of breech jacket
  const breechStepRing = new THREE.Mesh(new THREE.RingGeometry(0.57, 0.64, 28), steelMat);
  breechStepRing.position.z = stepZ;
  barrelGroup.add(breechStepRing);

  // Rear breech jacket back ring
  const breechBackRing = new THREE.Mesh(new THREE.RingGeometry(boreR, 0.67, 28), steelMat);
  breechBackRing.rotation.y = Math.PI;
  breechBackRing.position.z = breechZ;
  barrelGroup.add(breechBackRing);

  // 2. Main colossal stubby 600 mm mortar barrel tube (open-ended!)
  const mainBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.61, collarStartZ - stepZ, 28, 1, true),
    gunMetalMat
  );
  mainBarrel.rotation.x = Math.PI / 2;
  mainBarrel.position.z = (stepZ + collarStartZ) * 0.5;
  mainBarrel.castShadow = true;
  mainBarrel.receiveShadow = true;
  barrelGroup.add(mainBarrel);

  // Barrel-to-recoil-piston heavy cast yoke lugs flanking the barrel!
  for (const side of [-1, 1]) {
    const recoilLug = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.34), steelMat);
    recoilLug.position.set(side * 0.72, -0.1, 1.56);
    recoilLug.castShadow = true;
    barrelGroup.add(recoilLug);
  }
  const barrelGuideBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.22, 28, 1, true),
    steelMat
  );
  barrelGuideBand.rotation.x = Math.PI / 2;
  barrelGuideBand.position.z = 1.56;
  barrelGroup.add(barrelGuideBand);

  // 3. Heavy muzzle reinforcing collar (open-ended!)
  const muzzleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.635, 0.635, muzzleZ - collarStartZ, 28, 1, true),
    darkMat
  );
  muzzleCollar.rotation.x = Math.PI / 2;
  muzzleCollar.position.z = (collarStartZ + muzzleZ) * 0.5;
  muzzleCollar.castShadow = true;
  barrelGroup.add(muzzleCollar);

  // Rear step ring of muzzle reinforcing collar
  const muzzleCollarBack = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.635, 28), darkMat);
  muzzleCollarBack.rotation.y = Math.PI;
  muzzleCollarBack.position.z = collarStartZ;
  barrelGroup.add(muzzleCollarBack);

  // 4. Flat annular front muzzle face — TRUE GAPING HOLLOW 600 mm OPENING (r = 0.45)!
  const muzzleFace = new THREE.Mesh(new THREE.RingGeometry(boreR, 0.635, 28), gunMetalMat);
  muzzleFace.position.z = muzzleZ;
  barrelGroup.add(muzzleFace);

  // 5. Deep hollow BackSide dark inner bore cylinder wall (100% open like Sturmtiger!)
  const innerBoreLen = 2.98;
  const innerBoreWall = new THREE.Mesh(
    new THREE.CylinderGeometry(boreR, boreR, innerBoreLen, 28, 1, true),
    innerBoreWallMat
  );
  innerBoreWall.rotation.x = Math.PI / 2;
  innerBoreWall.position.z = muzzleZ - innerBoreLen * 0.5;
  barrelGroup.add(innerBoreWall);

  // Subtle metallic inner rifling rim right at the hollow opening + recessed rifling ribs
  const riflingLip = new THREE.Mesh(new THREE.TorusGeometry(boreR + 0.004, 0.022, 8, 28), chromeMat);
  riflingLip.position.z = muzzleZ - 0.004;
  barrelGroup.add(riflingLip);

  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const land = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, innerBoreLen - 0.16), steelMat);
    land.position.set(Math.cos(a) * (boreR - 0.008), Math.sin(a) * (boreR - 0.008), muzzleZ - innerBoreLen * 0.5);
    land.rotation.z = a + Math.PI / 2;
    barrelGroup.add(land);
  }

  // 6. Deep dark breech cap recessed far down inside the hollow 600 mm bore
  const deepBreechCap = new THREE.Mesh(new THREE.CircleGeometry(boreR, 24), boreMat);
  deepBreechCap.position.z = muzzleZ - innerBoreLen + 0.02;
  barrelGroup.add(deepBreechCap);

  // e.muzzle OUTSIDE e.barrelGroup, dead-center at the gaping 600 mm muzzle mouth!
  e.muzzle.position.set(0, 0, muzzleZ + 0.06);
  gunPivot.add(e.muzzle);

  // --------------------------------------------------------------------------
  // ELEVATED FIRE-CONTROL PLATFORM, STEREOSCOPIC FIELD RANGEFINDER DIRECTOR,
  // RADIO WHIP ANTENNA + PLUSH ARTILLERY SPOTTER OWL & LOADER CREW!
  // --------------------------------------------------------------------------
  // Elevated fire-control platform mounted atop front-left hull sponson at (-0.92, 1.98, 1.35)
  const fcPlatform = new THREE.Group();
  fcPlatform.position.set(-0.92, 1.98, 1.35);
  e.turret.add(fcPlatform);

  const fcDeck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.82), darkMat);
  fcDeck.castShadow = true;
  fcPlatform.add(fcDeck);

  // Waist-high protective safety stanchions & handrail framing the fire-control platform
  for (const [px, pz] of [[-0.35, -0.36], [-0.35, 0.36], [0.35, 0.36], [0.35, -0.36]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.44, 6), steelMat);
    p.position.set(px, 0.24, pz);
    fcPlatform.add(p);
  }
  const leftRail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.74, 6), steelMat);
  leftRail.rotation.x = Math.PI / 2;
  leftRail.position.set(-0.35, 0.45, 0);
  fcPlatform.add(leftRail);

  const frontRail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), steelMat);
  frontRail.rotation.z = Math.PI / 2;
  frontRail.position.set(0, 0.45, 0.36);
  fcPlatform.add(frontRail);

  // Classic WWII German stereoscopic field rangefinder (Entfernungsmesser) director stand!
  const rfStand = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 0.48, 8), steelMat);
  rfStand.position.set(0, 0.26, 0.32);
  fcPlatform.add(rfStand);

  const rfHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.12), brassMat);
  rfHead.position.set(0, 0.52, 0.32);
  fcPlatform.add(rfHead);

  const rfBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 10), gunMetalMat);
  rfBar.rotation.z = Math.PI / 2;
  rfBar.position.set(0, 0.56, 0.32);
  fcPlatform.add(rfBar);

  for (const ex of [-0.36, 0.36]) {
    const endHood = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.11), darkMat);
    endHood.position.set(ex, 0.56, 0.34);
    fcPlatform.add(endHood);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 8), slitMat);
    lens.position.set(ex, 0.56, 0.398);
    fcPlatform.add(lens);
  }

  // Uniformed olive torso grounding the Spotter Owl cleanly onto the fire-control deck
  const owlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.34, 12), tunicMat);
  owlBody.position.set(0, 0.19, 0);
  owlBody.castShadow = true;
  fcPlatform.add(owlBody);

  // Plush Artillery Spotter Owl standing proudly on the elevated fire-control platform!
  addCritterCommander(e.turret, 'owl', 0.96, 2.38, 1.35, -0.92);

  // Second artillery loader critter (Badger) tending the rear-right shell hoist deck!
  const loaderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.32, 10), tunicMat);
  loaderTorso.position.set(1.14, 2.12, -1.78);
  loaderTorso.castShadow = true;
  e.turret.add(loaderTorso);
  addCritterCommander(e.turret, 'badger', 0.74, 2.36, -1.78, 1.14);

  // Tall command radio whip antenna + red siege-artillery battery pennant on front-right deck
  addWhipAntenna(e.turret, 1.24, 1.98, 1.48, 2.2);
  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.3, 0.68),
    makeStyledMaterial(0xd93829, { roughness: 0.65 })
  );
  pennant.position.set(1.24, 3.92, 1.14);
  e.turret.add(pennant);
}
