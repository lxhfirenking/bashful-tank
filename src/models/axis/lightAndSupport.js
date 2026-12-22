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
 * Generates clean box-projected UVs on a flat-shaded non-indexed BufferGeometry
 * (such as createLoftedArmorGeo) so CanvasTexture WWII paint/camo maps wrap crisply.
 */
function withBoxUVs(geo, scale = 0.45) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uvs[i * 2] = x * scale;
      uvs[i * 2 + 1] = z * scale;
    } else if (nx >= ny && nx >= nz) {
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
 * 1. Sd.Kfz. 222 Scout — Faceted diamond-tapered 4x4 Panzergrau armored car
 *    with wire-mesh anti-grenade "birdcage" turret & elevated 2cm KwK 30!
 */
export function buildSdkfz222(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x5b6166, { camo: 'grey_weathered', roughness: 0.7, metalness: 0.24 })
  );
  const darkMat = e._track(
    createAxisPaintMaterial(0x41474d, { camo: 'grey_weathered', roughness: 0.76, metalness: 0.26 })
  );
  const tireMat = makeStyledMaterial(0x1f2022, { roughness: 0.92, metalness: 0.08 });
  const steelMat = makeStyledMaterial(0x363a3d, { roughness: 0.56, metalness: 0.48 });
  const darkSlitMat = makeStyledMaterial(0x141618, { roughness: 0.9 });
  const rustMat = makeStyledMaterial(0x6e442c, { roughness: 0.84, metalness: 0.28 });

  // Multi-faceted boat-shaped Sd.Kfz. 222 lower + upper sloped armored hull
  const hullBottom = [
    [-0.52, -1.42], [0.52, -1.42], [0.78, -0.55], [0.78, 0.55],
    [0.46, 1.48], [-0.46, 1.48], [-0.78, 0.55], [-0.78, -0.55],
  ];
  const hullMid = [
    [-0.44, -1.26], [0.44, -1.26], [0.84, -0.45], [0.84, 0.45],
    [0.4, 1.32], [-0.4, 1.32], [-0.84, 0.45], [-0.84, -0.45],
  ];
  const hullTop = [
    [-0.36, -0.95], [0.36, -0.95], [0.58, -0.35], [0.58, 0.35],
    [0.34, 0.92], [-0.34, 0.92], [-0.58, 0.35], [-0.58, -0.35],
  ];

  const lowerMesh = new THREE.Mesh(
    withBoxUVs(createLoftedArmorGeo(hullBottom, hullMid, 0.34)),
    darkMat
  );
  lowerMesh.position.y = 0.38;
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  e.root.add(lowerMesh);

  const upperMesh = new THREE.Mesh(
    withBoxUVs(createLoftedArmorGeo(hullMid, hullTop, 0.38)),
    mainMat
  );
  upperMesh.position.y = 0.72;
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  e.root.add(upperMesh);

  // Under-hull 4x4 chassis axles & differential pumpkins
  for (const az of [-0.84, 0.86]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.66, 8), steelMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.42, az);
    e.root.add(axle);

    const diff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), steelMat);
    diff.position.set(0, 0.42, az);
    e.root.add(diff);
  }
  const driveShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 6), steelMat);
  driveShaft.rotation.x = Math.PI / 2;
  driveShaft.position.set(0, 0.42, 0.01);
  e.root.add(driveShaft);

  // Front armored bumper bar & tow hooks + rear tow hook
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.12), steelMat);
  frontBumper.position.set(0, 0.5, 1.46);
  e.root.add(frontBumper);
  addTowHooks(e.root, 0.34, 0.52, 1.52, steelMat);
  addTowHooks(e.root, 0.3, 0.54, -1.44, steelMat);

  // Armored driver's front vision port with louver hood & dark slit
  const frontVisor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.16), darkMat);
  frontVisor.position.set(0, 0.94, 1.1);
  frontVisor.rotation.x = 0.68;
  e.root.add(frontVisor);

  const frontSlit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.18), darkSlitMat);
  frontSlit.position.set(0, 0.93, 1.12);
  frontSlit.rotation.x = 0.68;
  e.root.add(frontSlit);

  // Side armored vision ports with overhanging louver visors + rear side cooling louvers
  for (const side of [-1, 1]) {
    const sidePort = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.28), darkMat);
    sidePort.position.set(side * 0.69, 0.93, 0.42);
    sidePort.rotation.z = side * 0.58;
    e.root.add(sidePort);

    const sideSlit = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.04, 0.2), darkSlitMat);
    sideSlit.position.set(side * 0.705, 0.92, 0.42);
    sideSlit.rotation.z = side * 0.58;
    e.root.add(sideSlit);

    // Rear engine bay side louver slats
    for (let k = 0; k < 3; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.3), darkSlitMat);
      slat.position.set(side * 0.61, 0.84 + k * 0.065, -0.64);
      slat.rotation.y = side * 0.38;
      e.root.add(slat);
    }

    // Crisp Balkenkreuz emblems flush on both sloped upper hull sides
    const bk = addBalkenkreuz(
      e.root,
      side * 0.735,
      0.92,
      0.0,
      0.34,
      side > 0 ? 'right' : 'left'
    );
    bk.rotation.z = side * 0.6;
  }

  // Rear engine deck cooling louvers & sloped rear access hatch
  addEngineDeckGrilles(e.root, 1.095, -0.66, 0.19, 0.3, 0.42, darkMat);

  const rearLouvers = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.08), darkMat);
  rearLouvers.position.set(0, 0.88, -1.13);
  rearLouvers.rotation.x = -0.66;
  e.root.add(rearLouvers);

  // Tall 4x4 wheels with recessed rims, hub caps, lug bars, flared fenders & running boards
  for (const side of [-1, 1]) {
    const sx = side * 0.86;
    for (const sz of [-0.84, 0.86]) {
      const wGroup = new THREE.Group();
      wGroup.position.set(sx, 0.42, sz);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.265, 12), darkMat);
      rim.rotation.z = Math.PI / 2;
      wGroup.add(rim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.295, 10), steelMat);
      hub.rotation.z = Math.PI / 2;
      wGroup.add(hub);

      const lugBar = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.06, 0.34), steelMat);
      wGroup.add(lugBar);

      e.root.add(wGroup);
      e.wheels.push(wGroup);

      // Flared mudguard wheel arch + front/rear angled mudflaps
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.78), darkMat);
      arch.position.set(sx, 0.89, sz);
      arch.castShadow = true;
      e.root.add(arch);

      const flapF = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.24), darkMat);
      flapF.position.set(sx, 0.82, sz + 0.46);
      flapF.rotation.x = 0.62;
      e.root.add(flapF);

      const flapR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.24), darkMat);
      flapR.position.set(sx, 0.82, sz - 0.46);
      flapR.rotation.x = -0.62;
      e.root.add(flapR);
    }

    // Side running board linking front & rear wheel arches
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.96), darkMat);
    board.position.set(side * 0.84, 0.76, 0.01);
    e.root.add(board);

    // Front fender width-indicator marker stalks (classic German scout detail)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.34, 6), steelMat);
    pole.position.set(side * 0.96, 1.05, 1.24);
    e.root.add(pole);
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 6, 6),
      makeStyledMaterial(0xede8d6, { roughness: 0.5 })
    );
    tip.position.set(side * 0.96, 1.22, 1.24);
    e.root.add(tip);
  }

  // Notek blackout headlamp on front-left fender
  addNotekHeadlamp(e.root, -0.78, 1.01, 1.08, darkMat);

  // Fender tool rack on right side running board
  addFenderTools(e.root, 0.84, 0.89, 0.02, darkMat);

  // Side exhaust muffler with heat shield & tailpipe hugging rear-right hull flank
  const exGroup = new THREE.Group();
  exGroup.position.set(0.56, 0.96, -0.88);
  exGroup.rotation.y = -0.44;
  e.root.add(exGroup);

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.52, 10), rustMat);
  muffler.rotation.x = Math.PI / 2;
  exGroup.add(muffler);

  const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8), rustMat);
  exPipe.rotation.x = Math.PI / 2;
  exPipe.position.set(0, -0.02, -0.36);
  exGroup.add(exPipe);

  // Rear-left mounted spare wheel with rim & hub clear of rear wheel arch
  const spareGroup = new THREE.Group();
  spareGroup.position.set(-0.54, 0.94, -1.12);
  spareGroup.rotation.y = 0.44;
  spareGroup.rotation.z = -0.22;
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14), tireMat);
  spareTire.rotation.z = Math.PI / 2;
  spareTire.castShadow = true;
  spareGroup.add(spareTire);
  const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 10), darkMat);
  spareRim.rotation.z = Math.PI / 2;
  spareGroup.add(spareRim);
  const spareHub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.23, 8), steelMat);
  spareHub.rotation.z = Math.PI / 2;
  spareGroup.add(spareHub);
  e.root.add(spareGroup);

  // Whip radio antenna on rear-right deck
  addWhipAntenna(e.root, 0.44, 1.08, -0.78, 1.55);

  // Open-top faceted octagonal turret with detailed wire-mesh anti-grenade birdcage!
  e.turret.position.set(0, 1.08, 0.05);
  e.root.add(e.turret);

  const turretFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.06, 8), darkSlitMat);
  turretFloor.position.y = 0.03;
  e.turret.add(turretFloor);

  // 8 solid inward-sloped armor wall plates forming a true hollow open-top turret
  const tilt = Math.atan2(0.12, 0.52);
  const wallH = Math.hypot(0.12, 0.52);
  for (let k = 0; k < 8; k++) {
    const seg = new THREE.Group();
    seg.rotation.y = k * (Math.PI / 4);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.51, wallH, 0.065), k % 2 === 0 ? mainMat : darkMat);
    plate.position.set(0, 0.26, 0.56);
    plate.rotation.x = -tilt;
    plate.castShadow = true;
    plate.receiveShadow = true;
    seg.add(plate);
    e.turret.add(seg);
  }

  // Iconic twin-wing wire-mesh anti-grenade birdcage screens with criss-crossing steel bars
  for (const side of [-1, 1]) {
    const cage = new THREE.Group();
    cage.position.set(side * 0.34, 0.59, 0.0);
    cage.rotation.z = -side * 0.34;
    e.turret.add(cage);

    const frameW = 0.44;
    const frameL = 0.94;
    // Outer perimeter frame bars
    for (const fx of [-frameW / 2, frameW / 2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, frameL), steelMat);
      rail.position.x = fx;
      cage.add(rail);
    }
    for (const fz of [-frameL / 2, frameL / 2]) {
      const endBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, 0.032, 0.032), steelMat);
      endBar.position.z = fz;
      cage.add(endBar);
    }
    // Criss-crossing wire-mesh bars inside each birdcage wing
    for (let i = -1; i <= 1; i++) {
      const longWire = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, frameL - 0.04), steelMat);
      longWire.position.x = i * (frameW * 0.26);
      cage.add(longWire);
    }
    for (let j = -2; j <= 2; j++) {
      const crossWire = new THREE.Mesh(new THREE.BoxGeometry(frameW - 0.04, 0.015, 0.015), steelMat);
      crossWire.position.z = j * (frameL * 0.17);
      cage.add(crossWire);
    }
  }

  // Elevated 2cm KwK 30 autocannon with conical flash hider + coaxial MG34 (collinear in gunPivot)
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.33, 0.42);
  gunPivot.rotation.x = -0.11;
  e.turret.add(gunPivot);

  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.16), darkMat);
  mantlet.position.set(0.04, 0, 0.12);
  gunPivot.add(mantlet);

  const gunJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.48, 10), darkMat);
  gunJacket.rotation.x = Math.PI / 2;
  gunJacket.position.set(-0.02, 0.01, 0.38);
  gunPivot.add(gunJacket);

  const barrelGroup = new THREE.Group();
  gunPivot.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.062, 1.24, 10), steelMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(-0.02, 0.01, 1.02);
  gunBarrel.castShadow = true;
  barrelGroup.add(gunBarrel);

  // Flared conical 2cm KwK 30 flash hider + dark bore
  const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.042, 0.2, 10), steelMat);
  flashHider.rotation.x = Math.PI / 2;
  flashHider.position.set(-0.02, 0.01, 1.72);
  barrelGroup.add(flashHider);

  const gunBore = new THREE.Mesh(new THREE.CircleGeometry(0.046, 8), darkSlitMat);
  gunBore.position.set(-0.02, 0.01, 1.825);
  barrelGroup.add(gunBore);

  // Coaxial MG34 with cooling jacket
  const mgJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.62, 8), steelMat);
  mgJacket.rotation.x = Math.PI / 2;
  mgJacket.position.set(0.14, -0.01, 0.56);
  gunPivot.add(mgJacket);

  const mgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.46, 6), steelMat);
  mgBarrel.rotation.x = Math.PI / 2;
  mgBarrel.position.set(0.14, -0.01, 0.98);
  gunPivot.add(mgBarrel);

  e.muzzle.position.set(-0.02, 0.01, 1.86);
  gunPivot.add(e.muzzle);

  addCritterCommander(e.turret, 'squirrel', 0.96, 0.84, -0.05);
}

/**
 * 2. Panzer II Ausf. L "Luchs" — Compact sloped-glacis late-war recon tank
 *    with Dunkelgelb camo, interleaved Schachtellaufwerk wheels & 2cm KwK 38!
 */
export function buildPz2Luchs(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x9a8c66, { camo: 'late_tri', roughness: 0.7, metalness: 0.2 })
  );
  const darkMat = e._track(
    createAxisPaintMaterial(0x695f44, { camo: 'late_tri', roughness: 0.76, metalness: 0.24 })
  );
  const steelMat = makeStyledMaterial(0x3a3e3c, { roughness: 0.56, metalness: 0.46 });
  const darkSlitMat = makeStyledMaterial(0x161818, { roughness: 0.9 });
  const rustMat = makeStyledMaterial(0x6e432a, { roughness: 0.84, metalness: 0.26 });
  const tarpMat = makeStyledMaterial(0x7c7258, { roughness: 0.92, metalness: 0.04 });
  const leatherMat = makeStyledMaterial(0x3d281a, { roughness: 0.85 });

  // Compact sloped-glacis Luchs hull (Length ~2.85, Width ~2.18)
  const hullProfile = [
    [-1.36, 0.36],
    [1.22, 0.36],
    [1.42, 0.64],
    [1.1, 1.04],
    [-1.26, 1.04],
    [-1.42, 0.74],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.56), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Interleaved Schachtellaufwerk track run (KV-2 grade cleats, rims & hub bars)
  addDetailedTrackRun(e, {
    trackX: 0.95,
    trackW: 0.36,
    length: 2.76,
    trackTopY: 0.92,
    wheelCount: 5,
    wheelR: 0.32,
    interleaved: true,
    fenderColor: 0x695f44,
    wheelColor: 0x7c7254,
  });

  // Spare track links mounted cleanly across the sloped front glacis + steel retaining bar
  addSpareTrackRow(e.root, 0, 0.77, 1.35, 4, 0.89, 0, 0.84);
  const trackBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.05), steelMat);
  trackBar.position.set(0, 0.79, 1.4);
  e.root.add(trackBar);

  // Front & rear heavy cast tow hooks
  addTowHooks(e.root, 0.62, 0.56, 1.42, steelMat);
  addTowHooks(e.root, 0.62, 0.68, -1.44, steelMat);

  // Driver's armored visor hood & slit on front-left glacis + driver roof hatch
  const visorHood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), darkMat);
  visorHood.position.set(-0.28, 0.99, 1.14);
  e.root.add(visorHood);

  const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.24), darkSlitMat);
  visorSlit.position.set(-0.28, 0.985, 1.15);
  e.root.add(visorSlit);

  const driverHatch = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.3), darkMat);
  driverHatch.position.set(-0.34, 1.065, 0.86);
  e.root.add(driverHatch);

  // Notek blackout headlamp on front-left fender
  addNotekHeadlamp(e.root, -0.94, 1.1, 1.16, darkMat);

  // Fender toolboxes, shovel rack & rolled canvas tarp with leather straps
  addFenderTools(e.root, 0.94, 1.11, -0.14, darkMat);

  const leftBox = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.72), darkMat);
  leftBox.position.set(-0.94, 1.1, -0.26);
  leftBox.castShadow = true;
  e.root.add(leftBox);

  const tarp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 10), tarpMat);
  tarp.rotation.z = Math.PI / 2;
  tarp.position.set(0, 1.14, -1.16);
  tarp.castShadow = true;
  e.root.add(tarp);

  for (const sx of [-0.3, 0.3]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.018, 6, 12), leatherMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 1.14, -1.16);
    e.root.add(strap);
  }

  // Rear slatted engine deck grilles + twin rear exhaust pipes & muffler housings
  addEngineDeckGrilles(e.root, 1.05, -0.78, 0.38, 0.56, 0.58, darkMat);

  for (const sx of [-0.46, 0.46]) {
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.42, 10), rustMat);
    muffler.position.set(sx, 0.86, -1.46);
    e.root.add(muffler);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.24, 8), rustMat);
    pipe.rotation.x = -0.35;
    pipe.position.set(sx, 1.08, -1.49);
    e.root.add(pipe);
  }

  // Balkenkreuz on both hull sides
  for (const side of [-1, 1]) {
    addBalkenkreuz(e.root, side * 0.79, 0.82, 0.18, 0.3, side > 0 ? 'right' : 'left');
  }

  // Sleek low-profile sloped Luchs turret
  e.turret.position.set(0, 1.04, 0.14);
  e.root.add(e.turret);

  const tBot = [
    [-0.58, -0.78], [0.58, -0.78], [0.64, 0.2], [0.44, 0.72], [-0.44, 0.72], [-0.64, 0.2],
  ];
  const tTop = [
    [-0.46, -0.68], [0.46, -0.68], [0.5, 0.16], [0.36, 0.62], [-0.36, 0.62], [-0.5, 0.16],
  ];
  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, 0.54)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Turret side vision ports & Balkenkreuz decals flush on angled turret sides
  for (const side of [-1, 1]) {
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.22), darkMat);
    port.position.set(side * 0.55, 0.34, 0.16);
    port.rotation.z = side * 0.24;
    e.turret.add(port);

    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.14), darkSlitMat);
    slit.position.set(side * 0.56, 0.34, 0.16);
    slit.rotation.z = side * 0.24;
    e.turret.add(slit);

    const bk = addBalkenkreuz(
      e.turret,
      side * 0.575,
      0.27,
      -0.28,
      0.28,
      side > 0 ? 'right' : 'left'
    );
    bk.rotation.z = side * 0.24;
  }

  // Triple smoke grenade dischargers on both turret cheeks
  addSmokeDischargers(e.turret, 0.56, 0.34, 0.42, steelMat);

  // Commander cupola ring + hinged open hatch lid behind squirrel commander
  const hatchRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 12), darkMat);
  hatchRing.position.set(0, 0.57, -0.08);
  e.turret.add(hatchRing);

  const hatchLid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12), darkMat);
  hatchLid.position.set(0, 0.72, -0.4);
  hatchLid.rotation.x = -1.18;
  e.turret.add(hatchLid);

  // Detailed armored mantlet + 2cm KwK 38 with flash hider + coaxial MG34
  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.24), darkMat);
  mantlet.position.set(0, 0.28, 0.72);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const gunSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.42, 10), darkMat);
  gunSleeve.rotation.x = Math.PI / 2;
  gunSleeve.position.set(-0.06, 0.28, 0.94);
  e.turret.add(gunSleeve);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 1.48, 10), steelMat);
  gun.rotation.x = Math.PI / 2;
  gun.position.set(-0.06, 0.28, 1.56);
  gun.castShadow = true;
  barrelGroup.add(gun);

  const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.048, 0.22, 10), steelMat);
  flashHider.rotation.x = Math.PI / 2;
  flashHider.position.set(-0.06, 0.28, 2.34);
  barrelGroup.add(flashHider);

  const gunBore = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), darkSlitMat);
  gunBore.position.set(-0.06, 0.28, 2.455);
  barrelGroup.add(gunBore);

  // Coaxial MG34 right of main 2cm gun
  const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.56, 8), steelMat);
  coax.rotation.x = Math.PI / 2;
  coax.position.set(0.14, 0.28, 1.06);
  e.turret.add(coax);

  // Whip antenna mounted on rear-right turret roof
  addWhipAntenna(e.turret, 0.38, 0.52, -0.56, 1.38);

  e.muzzle.position.set(-0.06, 0.28, 2.48);
  e.turret.add(e.muzzle);

  addCritterCommander(e.turret, 'squirrel', 0.92, 0.8, -0.06);
}

/**
 * 3. 7.5cm PaK 40 AT Nest — Detailed spaced double-layered chevron shield,
 *    spoked bolted wheels, breech & recuperator, split trails with spades & hedgehog gunner!
 */
export function buildPak40Nest(e) {
  const bagMat = e._track(makeStyledMaterial(0x9e8c67, { roughness: 0.92 }));
  const bagAltMat = e._track(makeStyledMaterial(0x8c7b58, { roughness: 0.94 }));
  const bushMat = makeStyledMaterial(0x3a6434, { roughness: 0.88, flatShading: true });
  const gunMat = e._track(
    createAxisPaintMaterial(0x636b5c, { camo: 'grey_weathered', roughness: 0.64, metalness: 0.32 })
  );
  const darkGunMat = e._track(makeStyledMaterial(0x464d42, { roughness: 0.72, metalness: 0.36 }));
  const steelMat = makeStyledMaterial(0x3a3f3c, { roughness: 0.54, metalness: 0.5 });
  const tireMat = makeStyledMaterial(0x202123, { roughness: 0.9 });
  const woodMat = makeStyledMaterial(0x825935, { roughness: 0.88 });
  const woodDarkMat = makeStyledMaterial(0x5c3c22, { roughness: 0.92 });
  const brassMat = makeStyledMaterial(0xdcb148, { roughness: 0.34, metalness: 0.64 });
  const copperTipMat = makeStyledMaterial(0x404442, { roughness: 0.45, metalness: 0.55 });
  const canisterMat = makeStyledMaterial(0x4c5442, { roughness: 0.75, metalness: 0.25 });
  const spineMat = makeStyledMaterial(0x5c422c, { roughness: 0.92, flatShading: true });
  const faceMat = makeStyledMaterial(0xd9be98, { roughness: 0.9 });
  const beadBlack = makeStyledMaterial(0x16120f, { roughness: 0.2 });

  const earthMat = makeStyledMaterial(0x5a4a35, { roughness: 0.96 });
  const plankMat = makeStyledMaterial(0x7c5834, { roughness: 0.92 });

  // Packed-earth emplacement base pad + unmistakable OPEN REAR wooden duckboard entry ramp (-Z)
  // so players immediately read the PaK 40's ±90° FRONT firing arc vs its OPEN REAR blind spot!
  const pitBase = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.9, 0.08, 24), earthMat);
  pitBase.position.y = 0.04;
  pitBase.receiveShadow = true;
  e.root.add(pitBase);

  // Rear wooden duckboard loading planks extending cleanly out the OPEN REAR (-Z)
  for (let p = 0; p < 5; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.05, 0.24), p % 2 === 0 ? plankMat : woodDarkMat);
    plank.position.set(0, 0.09, -0.68 - p * 0.28);
    plank.receiveShadow = true;
    e.root.add(plank);
  }
  for (const sx of [-0.68, 0.68]) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.38), woodDarkMat);
    sleeper.position.set(sx, 0.075, -1.24);
    e.root.add(sleeper);
  }

  // Tall double-tiered FRONT 180° horseshoe sandbag breastwork (ONLY covers -90°..+90° front arc!)
  // Leaving the ENTIRE rear (-Z) wide open as a crystal-clear visual cue of its ±90° traverse limit!
  const frontBagCount = 7;
  for (let i = 0; i < frontBagCount; i++) {
    const t = i / (frontBagCount - 1);
    const theta = -Math.PI * 0.5 + t * Math.PI; // -90° (left flank) -> 0° (+Z front) -> +90° (right flank)
    const bx = Math.sin(theta) * 1.62;
    const bz = Math.cos(theta) * 1.62;

    const bag = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.25, 0.48, 5, 8),
      i % 2 === 0 ? bagMat : bagAltMat
    );
    bag.rotation.z = Math.PI / 2;
    bag.rotation.y = theta;
    bag.position.set(bx, 0.24, bz);
    bag.scale.set(1, 0.85, 1.05);
    bag.castShadow = true;
    bag.receiveShadow = true;
    e.root.add(bag);
  }
  // Second staggered sandbag course along the front arc + timber wing-posts marking the exact ±90° limits!
  const topBagCount = 6;
  for (let i = 0; i < topBagCount; i++) {
    const t = (i + 0.5) / topBagCount;
    const theta = -Math.PI * 0.5 + t * Math.PI;
    const bx = Math.sin(theta) * 1.64;
    const bz = Math.cos(theta) * 1.64;

    const topBag = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 0.42, 5, 8),
      i % 2 === 0 ? bagAltMat : bagMat
    );
    topBag.rotation.z = Math.PI / 2;
    topBag.rotation.y = theta;
    topBag.position.set(bx, 0.56, bz);
    topBag.scale.set(1, 0.85, 1.05);
    topBag.castShadow = true;
    e.root.add(topBag);
  }
  // Sturdy vertical timber revetment end-posts right at ±90° (x = ±1.62, z = 0) framing the open rear!
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.86, 8), woodDarkMat);
    post.position.set(side * 1.62, 0.44, -0.04);
    post.castShadow = true;
    e.root.add(post);
  }
  // Front-arc camouflage foliage tufts (ONLY on the armored front sandbag rim, never blocking rear cue!)
  for (const theta of [-1.15, -0.42, 0.42, 1.15]) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), bushMat);
    tuft.position.set(Math.sin(theta) * 1.76, 0.52, Math.cos(theta) * 1.76);
    tuft.castShadow = true;
    e.root.add(tuft);
  }

  // Open wooden ammo crate with hinged lid, iron clasps & brass 75mm cartridges at REAR-LEFT (-Z)
  const crateGroup = new THREE.Group();
  crateGroup.position.set(-1.12, 0.08, -1.28);
  crateGroup.rotation.y = 0.32;
  e.root.add(crateGroup);

  const crateBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.48), woodMat);
  crateBase.position.y = 0.16;
  crateBase.castShadow = true;
  crateGroup.add(crateBase);

  const crateInside = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.38), woodDarkMat);
  crateInside.position.y = 0.31;
  crateGroup.add(crateInside);

  // Iron reinforcement bands on crate corners
  for (const cx of [-0.36, 0.36]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.5), steelMat);
    band.position.set(cx, 0.16, 0);
    crateGroup.add(band);
  }

  // Hinged open wooden lid tilted back
  const crateLid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.46), woodMat);
  crateLid.position.set(0, 0.48, -0.34);
  crateLid.rotation.x = -1.1;
  crateGroup.add(crateLid);

  // 3 standing brass 75mm shells with tapered AP projectile tips
  for (const bx of [-0.18, 0, 0.18]) {
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.34, 8), brassMat);
    casing.position.set(bx, 0.45, 0.02);
    crateGroup.add(casing);

    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 8), copperTipMat);
    warhead.position.set(bx, 0.69, 0.02);
    crateGroup.add(warhead);
  }

  // Spare cylindrical steel/wicker shell transport canisters on the open rear-right duckboard
  for (let c = 0; c < 2; c++) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 10), canisterMat);
    tube.rotation.z = Math.PI / 2;
    tube.rotation.y = 0.18 - c * 0.25;
    tube.position.set(0.86, 0.16 + c * 0.14, -1.32 + c * 0.12);
    tube.castShadow = true;
    e.root.add(tube);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.08, 10), steelMat);
    cap.rotation.z = Math.PI / 2;
    cap.rotation.y = 0.18 - c * 0.25;
    cap.position.set(1.22, 0.16 + c * 0.14, -1.26 + c * 0.18);
    e.root.add(cap);
  }

  // Rotating AT gun carriage & barrel assembly
  e.turret.position.set(0, 0.52, 0);
  e.root.add(e.turret);

  // Transverse torsion-bar axle connecting the two wheels
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.56, 10), darkGunMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, -0.06, 0.28);
  e.turret.add(axle);

  // Carriage saddle / pintle pedestal
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.54), darkGunMat);
  saddle.position.set(0, 0.14, 0.28);
  saddle.castShadow = true;
  e.turret.add(saddle);

  // Wide tubular split trails with digging spades, tow rings, spoked bolted wheels & spaced chevron shield
  for (const side of [-1, 1]) {
    // Tubular split trail leg
    const trail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 1.92), gunMat);
    trail.position.set(side * 0.56, -0.24, -0.76);
    trail.rotation.y = side * 0.36;
    trail.rotation.x = 0.16;
    trail.castShadow = true;
    e.turret.add(trail);

    // Trail hinge gusset bracket at front carriage
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.28), darkGunMat);
    gusset.position.set(side * 0.24, -0.08, 0.08);
    e.turret.add(gusset);

    // Earth-anchoring digging spade & folding rear lunette tow ring
    const spade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.12), steelMat);
    spade.position.set(side * 0.92, -0.4, -1.64);
    spade.rotation.y = side * 0.36;
    spade.rotation.x = 0.22;
    spade.castShadow = true;
    e.turret.add(spade);

    const spadeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.05), steelMat);
    spadeBlade.position.set(side * 0.94, -0.48, -1.68);
    spadeBlade.rotation.y = side * 0.36;
    e.turret.add(spadeBlade);

    const towRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 12), steelMat);
    towRing.rotation.x = Math.PI / 2;
    towRing.position.set(side * 0.96, -0.34, -1.78);
    e.turret.add(towRing);

    // Detailed spoked PaK 40 wheel with bolted steel rim
    const wGroup = new THREE.Group();
    wGroup.position.set(side * 0.78, -0.06, 0.28);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.175, 14), gunMat);
    outerRim.rotation.z = Math.PI / 2;
    wGroup.add(outerRim);

    const innerDish = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), darkGunMat);
    innerDish.rotation.z = Math.PI / 2;
    wGroup.add(innerDish);

    // 6 radial wheel spokes / stamped ribs
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.62), steelMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      wGroup.add(spoke);
    }

    // Central hub cap + 6 rim lug bolts
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.22, 10), steelMat);
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);

    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), steelMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(0, Math.cos(ba) * 0.2, Math.sin(ba) * 0.2);
      wGroup.add(bolt);
    }
    e.turret.add(wGroup);

    // Double-layered SPACED chevron armor shield (iconic 4mm + air gap + 4mm PaK 40!)
    const wingGroup = new THREE.Group();
    wingGroup.position.set(side * 0.37, 0.45, 0.46);
    wingGroup.rotation.y = -side * 0.34;
    wingGroup.rotation.x = -0.26;
    e.turret.add(wingGroup);

    const outerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.94, 0.045), gunMat);
    outerPlate.position.z = 0.04;
    outerPlate.castShadow = true;
    wingGroup.add(outerPlate);

    const innerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.9, 0.04), darkGunMat);
    innerPlate.position.z = -0.045;
    wingGroup.add(innerPlate);

    // Spacer standoffs joining outer & inner spaced plates
    for (const [sx, sy] of [[-0.28, 0.34], [0.28, 0.34], [-0.28, -0.34], [0.28, -0.34]]) {
      const spacer = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 6), steelMat);
      spacer.rotation.x = Math.PI / 2;
      spacer.position.set(sx, sy, 0);
      wingGroup.add(spacer);
    }

    // Gunner's optic cutout frame & hinged flap on left wing
    if (side === -1) {
      const opticFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.12), steelMat);
      opticFrame.position.set(-0.08, 0.16, 0.01);
      wingGroup.add(opticFrame);
      const opticCutout = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.14), beadBlack);
      opticCutout.position.set(-0.08, 0.16, 0.01);
      wingGroup.add(opticCutout);
    }

    // Rear diagonal shield support brace tying shield back to carriage
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.68, 6), steelMat);
    brace.position.set(side * 0.42, 0.24, 0.22);
    brace.rotation.x = 0.72;
    e.turret.add(brace);
  }

  // Sliding center gun shield collar
  const centerShield = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.08), darkGunMat);
  centerShield.position.set(0, 0.48, 0.52);
  centerShield.rotation.x = -0.26;
  e.turret.add(centerShield);

  // Horizontal sliding breech block, recoil guard cage, under-barrel recuperator & handwheel
  const breech = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.68), steelMat);
  breech.position.set(0, 0.48, 0.18);
  breech.castShadow = true;
  e.turret.add(breech);

  const breechLever = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 6), steelMat);
  breechLever.rotation.z = Math.PI / 2;
  breechLever.position.set(0.22, 0.56, -0.08);
  e.turret.add(breechLever);

  // Recoil guard bars protecting gunner behind breech
  for (const gx of [-0.17, 0.17]) {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.48), darkGunMat);
    guard.position.set(gx, 0.44, -0.28);
    e.turret.add(guard);
  }

  // Armored recoil cradle + cylindrical hydraulic recuperator under barrel
  const recoilCradle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 1.02), gunMat);
  recoilCradle.position.set(0, 0.35, 0.94);
  e.turret.add(recoilCradle);

  const recuperatorCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.98, 10), steelMat);
  recuperatorCyl.rotation.x = Math.PI / 2;
  recuperatorCyl.position.set(0, 0.35, 1.04);
  e.turret.add(recuperatorCyl);

  // Gunner's spoked elevation handwheel & ZF3x8 telescopic optic on left side
  const handwheel = new THREE.Group();
  handwheel.position.set(-0.24, 0.34, 0.16);
  const hwRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 12), steelMat);
  hwRim.rotation.y = Math.PI / 2;
  handwheel.add(hwRim);
  const hwSpoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), steelMat);
  handwheel.add(hwSpoke1);
  const hwSpoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.22), steelMat);
  handwheel.add(hwSpoke2);
  e.turret.add(handwheel);

  const opticScope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.28, 8), steelMat);
  opticScope.rotation.x = Math.PI / 2;
  opticScope.position.set(-0.26, 0.62, 0.36);
  e.turret.add(opticScope);

  // Long slender tapering 7.5cm L/46 barrel + crisp double-baffle muzzle brake
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.112, 0.95, 12), steelMat);
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.set(0, 0.5, 0.92);
  barrelRear.castShadow = true;
  barrelGroup.add(barrelRear);

  const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 1.66, 12), steelMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0, 0.5, 2.16);
  barrelFront.castShadow = true;
  barrelGroup.add(barrelFront);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0.5, 3.04, 0.94, steelMat);
  e.muzzle.position.set(0, 0.5, 3.24);
  e.turret.add(e.muzzle);

  // Spiky hedgehog AT gunner preserved faithfully
  const spines = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), spineMat);
  spines.position.set(-0.28, 0.62, -0.26);
  spines.castShadow = true;
  e.turret.add(spines);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 8), faceMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(-0.28, 0.62, 0.12);
  e.turret.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), beadBlack);
  nose.position.set(-0.28, 0.62, 0.32);
  e.turret.add(nose);
}

/**
 * 4. Wespe 10.5cm SPG (Sd.Kfz. 124) — Modified Panzer II hull with Dunkelgelb late_tri camo,
 *    open-top sloped casemate, interior brass shell racks & 100% straight elevated 10.5cm leFH 18/2!
 */
export function buildWespe(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x948a62, { camo: 'late_tri', roughness: 0.72, metalness: 0.18 })
  );
  const darkMat = e._track(
    createAxisPaintMaterial(0x635c42, { camo: 'late_tri', roughness: 0.78, metalness: 0.22 })
  );
  const interiorMat = e._track(makeStyledMaterial(0x6c664f, { roughness: 0.84, metalness: 0.18 }));
  const steelMat = makeStyledMaterial(0x3a3e3a, { roughness: 0.55, metalness: 0.46 });
  const darkSlitMat = makeStyledMaterial(0x161817, { roughness: 0.9 });
  const rustMat = makeStyledMaterial(0x6e442b, { roughness: 0.84, metalness: 0.28 });
  const brassMat = makeStyledMaterial(0xdcb14a, { roughness: 0.34, metalness: 0.62 });
  const warheadMat = makeStyledMaterial(0x4a5244, { roughness: 0.55, metalness: 0.45 });

  // Sloped-front Panzer II-derived Wespe hull
  const hullProfile = [
    [-1.54, 0.36],
    [1.36, 0.36],
    [1.58, 0.66],
    [1.1, 1.06],
    [-1.48, 1.06],
    [-1.58, 0.74],
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.72), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Authentic Wespe forward driver's armored box & visor slit ahead of fighting compartment
  const driverCab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 0.54), darkMat);
  driverCab.position.set(0, 1.12, 0.96);
  driverCab.castShadow = true;
  e.root.add(driverCab);

  const driverSlit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.08), darkSlitMat);
  driverSlit.position.set(0, 1.14, 1.22);
  e.root.add(driverSlit);

  // Front tow hooks, spare track row across sloped nose & Notek headlamp
  addTowHooks(e.root, 0.66, 0.58, 1.54, steelMat);
  addTowHooks(e.root, 0.66, 0.7, -1.58, steelMat);
  addSpareTrackRow(e.root, 0, 0.78, 1.46, 4, 0.68, 0, 0.85);
  addNotekHeadlamp(e.root, -0.96, 1.09, 1.34, darkMat);

  // Fender tool rack on right fender
  addFenderTools(e.root, 1.02, 1.09, 0.72, darkMat);

  // Detailed Panzer II track run WITH 3 upper return rollers!
  addDetailedTrackRun(e, {
    trackX: 1.02,
    trackW: 0.36,
    length: 3.1,
    trackTopY: 0.92,
    wheelCount: 5,
    wheelR: 0.26,
    returnRollers: 3,
    fenderColor: 0x5c563f,
    wheelColor: 0x6b6349,
  });

  // Open-top sloped fighting compartment with top armor trim rails & interior floor
  const compFloor = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 1.82), interiorMat);
  compFloor.position.set(0, 1.08, -0.45);
  e.root.add(compFloor);

  for (const side of [-1, 1]) {
    // Sloped side armor wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 1.88), mainMat);
    wall.position.set(side * 0.92, 1.38, -0.45);
    wall.rotation.z = side * 0.18;
    wall.castShadow = true;
    wall.receiveShadow = true;
    e.root.add(wall);

    // Top armor trim rail running cleanly along top edge of each side wall
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 1.9), darkMat);
    topRail.position.set(side * 0.85, 1.77, -0.45);
    e.root.add(topRail);

    // Crisp Balkenkreuz mounted flush on sloped casemate side walls
    const bk = addBalkenkreuz(
      e.root,
      side * 1.005,
      1.395,
      -0.42,
      0.38,
      side > 0 ? 'right' : 'left'
    );
    bk.rotation.z = side * 0.18;

    // Interior ready-use 105mm brass shell rack on both sides
    const rackBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.92), darkMat);
    rackBox.position.set(side * 0.7, 1.2, -0.82);
    e.root.add(rackBox);

    for (const sz of [-1.14, -0.92, -0.7, -0.48]) {
      const brassShell = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.4, 8), brassMat);
      brassShell.position.set(side * 0.7, 1.34, sz);
      e.root.add(brassShell);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.066, 0.16, 8), warheadMat);
      tip.position.set(side * 0.7, 1.62, sz);
      e.root.add(tip);
    }
  }

  // Front sloped casemate wall with top trim rail
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 0.14), darkMat);
  frontWall.position.set(0, 1.38, 0.48);
  frontWall.rotation.x = -0.26;
  frontWall.castShadow = true;
  e.root.add(frontWall);

  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.055, 0.16), steelMat);
  frontTrim.position.set(0, 1.76, 0.38);
  e.root.add(frontTrim);

  // Rear lower fighting compartment bulkhead with top rail
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.58, 0.12), mainMat);
  rearWall.position.set(0, 1.3, -1.36);
  rearWall.rotation.x = 0.16;
  rearWall.castShadow = true;
  e.root.add(rearWall);

  const rearTrim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.055, 0.14), darkMat);
  rearTrim.position.set(0, 1.59, -1.32);
  e.root.add(rearTrim);

  // Interior FuG radio transceiver box on left forward interior wall + whip antenna
  const radioBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.36), steelMat);
  radioBox.position.set(-0.68, 1.36, 0.08);
  e.root.add(radioBox);

  const radioDial = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.1),
    makeStyledMaterial(0x9cb8a4, { roughness: 0.4 })
  );
  radioDial.rotation.y = Math.PI / 2;
  radioDial.position.set(-0.555, 1.4, 0.08);
  e.root.add(radioDial);

  addWhipAntenna(e.root, -0.86, 1.78, -0.18, 1.48);

  // Rear external trail stowage bin & cylindrical rusty exhaust muffler with tailpipe
  const rearBin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.32), darkMat);
  rearBin.position.set(0, 1.18, -1.56);
  rearBin.castShadow = true;
  e.root.add(rearBin);

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.16, 12), rustMat);
  muffler.rotation.z = Math.PI / 2;
  muffler.position.set(0, 0.82, -1.66);
  e.root.add(muffler);

  const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 8), rustMat);
  exPipe.rotation.x = Math.PI / 2;
  exPipe.position.set(0.62, 0.82, -1.72);
  e.root.add(exPipe);

  // Turret / gun traverse mount
  e.turret.position.set(0, 1.18, -0.15);
  e.root.add(e.turret);

  // Prominent sloped boxy Wespe gun shield framing the trunnion
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.66, 0.22), darkMat);
  shield.position.set(0, 0.46, 0.66);
  shield.rotation.x = -0.24;
  shield.castShadow = true;
  e.turret.add(shield);

  // Gun trunnion cradle pedestal inside compartment
  const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.56), darkMat);
  cradleBase.position.set(0, 0.22, 0.34);
  e.turret.add(cradleBase);

  // CRITICAL FIX: Mount 10.5cm leFH 18/2 barrel, under-barrel recoil recuperator box,
  // double-baffle muzzle brake, AND e.muzzle inside ONE single child gunPivot rotated
  // smoothly upward (rotation.x = -0.32) so the entire gun assembly is 100% collinear!
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.48, 0.44);
  gunPivot.rotation.x = -0.32;
  e.turret.add(gunPivot);

  // Breech block behind trunnion
  const breech = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.54), steelMat);
  breech.position.set(0, 0, -0.24);
  gunPivot.add(breech);

  // Under-barrel armored recoil recuperator box + twin hydraulic cylinders (collinear with barrel!)
  const recuperatorBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 1.38), darkMat);
  recuperatorBox.position.set(0, -0.21, 0.68);
  recuperatorBox.castShadow = true;
  gunPivot.add(recuperatorBox);

  for (const rx of [-0.075, 0.075]) {
    const recCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.46, 8), steelMat);
    recCyl.rotation.x = Math.PI / 2;
    recCyl.position.set(rx, -0.21, 0.72);
    gunPivot.add(recCyl);
  }

  // Stepped 10.5cm leFH 18/2 L/28 howitzer tube (straight along gunPivot +Z!)
  const barrelGroup = new THREE.Group();
  gunPivot.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const tubeRear = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.21, 0.92, 14), steelMat);
  tubeRear.rotation.x = Math.PI / 2;
  tubeRear.position.set(0, 0, 0.48);
  tubeRear.castShadow = true;
  barrelGroup.add(tubeRear);

  const tubeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, 1.46, 14), steelMat);
  tubeFront.rotation.x = Math.PI / 2;
  tubeFront.position.set(0, 0, 1.65);
  tubeFront.castShadow = true;
  barrelGroup.add(tubeFront);

  // Collinear double-baffle muzzle brake & firing muzzle point
  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0, 2.48, 1.06, steelMat);
  e.muzzle.position.set(0, 0, 2.72);
  gunPivot.add(e.muzzle);

  addCritterCommander(e.turret, 'owl', 0.96, 0.78, -0.58);
}

/**
 * 5. Opel Blitz 3t Cargo Truck — High-clearance WWII supply truck with slatted chrome radiator grille,
 *    twin blackout headlights, planked bed with canvas-arch hoops, dual rear wheels, glowing crate & boar driver!
 */
export function buildOpelSupply(e) {
  const cabMat = e._track(makeStyledMaterial(0x647052, { roughness: 0.74, metalness: 0.16 }));
  const cabDarkMat = e._track(makeStyledMaterial(0x47513b, { roughness: 0.78, metalness: 0.2 }));
  const woodMat = e._track(makeStyledMaterial(0x94683b, { roughness: 0.88 }));
  const woodDarkMat = e._track(makeStyledMaterial(0x6d4a28, { roughness: 0.92 }));
  const steelMat = makeStyledMaterial(0x363a35, { roughness: 0.6, metalness: 0.45 });
  const chromeMat = makeStyledMaterial(0xb4bcc0, { roughness: 0.28, metalness: 0.72 });
  const glassMat = makeStyledMaterial(0x9cc7d9, { roughness: 0.18, metalness: 0.24 });
  const crateGold = makeStyledMaterial(0xf5b942, { roughness: 0.48, emissive: 0x553500 });
  const tireMat = makeStyledMaterial(0x202122, { roughness: 0.92 });
  const rustMat = makeStyledMaterial(0x6e442b, { roughness: 0.84, metalness: 0.26 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff3b8 });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xd93829 });

  // Heavy steel ladder chassis rails, axles & rear differential
  for (const fx of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 3.92), steelMat);
    rail.position.set(fx, 0.52, 0.12);
    e.root.add(rail);
  }
  const frameCore = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 3.64), steelMat);
  frameCore.position.set(0, 0.52, 0.08);
  e.root.add(frameCore);

  for (const [az, ay] of [[1.65, 0.44], [-1.08, 0.46]]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.84, 8), steelMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, ay, az);
    e.root.add(axle);
  }
  const rearDiff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), steelMat);
  rearDiff.position.set(0, 0.46, -1.08);
  e.root.add(rearDiff);

  // Under-bed cylindrical fuel tank (right side) & exhaust muffler + pipe
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 12), cabDarkMat);
  fuelTank.rotation.x = Math.PI / 2;
  fuelTank.position.set(0.74, 0.56, 0.12);
  fuelTank.castShadow = true;
  e.root.add(fuelTank);

  for (const sz of [-0.08, 0.32]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.018, 6, 12), steelMat);
    strap.position.set(0.74, 0.56, sz);
    e.root.add(strap);
  }

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.68, 10), rustMat);
  muffler.rotation.x = Math.PI / 2;
  muffler.position.set(0.32, 0.42, -0.25);
  e.root.add(muffler);

  const exTailpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.25, 8), rustMat);
  exTailpipe.rotation.x = Math.PI / 2;
  exTailpipe.position.set(0.38, 0.4, -1.18);
  e.root.add(exTailpipe);

  // Side-mounted spare tire in steel cradle under left side of cargo bed
  const spareGroup = new THREE.Group();
  spareGroup.position.set(-0.78, 0.56, 0.16);
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14), tireMat);
  spareTire.rotation.z = Math.PI / 2;
  spareTire.castShadow = true;
  spareGroup.add(spareTire);
  const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 10), cabDarkMat);
  spareRim.rotation.z = Math.PI / 2;
  spareGroup.add(spareRim);
  e.root.add(spareGroup);

  // Planked wooden cargo bed with underside crossbeams, side stakes & open steel canvas-arch rib hoops!
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 2.48), woodMat);
  bed.position.set(0, 0.82, -0.68);
  bed.castShadow = true;
  bed.receiveShadow = true;
  e.root.add(bed);

  // Subtle dark plank seam lines across bed floor
  for (let px = -0.8; px <= 0.81; px += 0.32) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.015, 2.44), woodDarkMat);
    seam.position.set(px, 0.935, -0.68);
    e.root.add(seam);
  }

  // Planked wooden side rails + vertical side stakes
  for (const side of [-1, 1]) {
    const sx = side * 0.98;
    for (let p = 0; p < 3; p++) {
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.17, 2.44),
        p % 2 === 0 ? woodMat : woodDarkMat
      );
      plank.position.set(sx, 1.02 + p * 0.185, -0.68);
      plank.castShadow = true;
      e.root.add(plank);
    }

    // 4 vertical side stakes per side
    for (const sz of [-1.84, -1.06, -0.28, 0.48]) {
      const stake = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.08), steelMat);
      stake.position.set(sx + side * 0.02, 1.24, sz);
      e.root.add(stake);
    }

    // Rear mudflap & taillight beneath cargo bed
    const mudflap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.04), steelMat);
    mudflap.position.set(side * 0.82, 0.56, -1.78);
    e.root.add(mudflap);

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), tailLightMat);
    taillight.position.set(side * 0.78, 0.76, -1.93);
    e.root.add(taillight);
  }

  // Planked rear tailgate + iron tailgate hinge straps
  for (let p = 0; p < 3; p++) {
    const tPlank = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.17, 0.09),
      p % 2 === 0 ? woodMat : woodDarkMat
    );
    tPlank.position.set(0, 1.02 + p * 0.185, -1.9);
    e.root.add(tPlank);
  }
  for (const hx of [-0.72, 0, 0.72]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.11), steelMat);
    strap.position.set(hx, 1.2, -1.9);
    e.root.add(strap);
  }

  // Open steel canvas-arch rib hoops over cargo bed (leaves glowing gold loot crate completely visible!)
  const hoopZs = [-1.84, -1.06, -0.28, 0.48];
  for (const hz of hoopZs) {
    for (const side of [-1, 1]) {
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 6), steelMat);
      riser.position.set(side * 0.98, 1.62, hz);
      e.root.add(riser);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.025, 6, 18, Math.PI), steelMat);
    arch.scale.set(1, 0.46, 1);
    arch.position.set(0, 1.76, hz);
    e.root.add(arch);
  }
  // 3 slender longitudinal steel roof purlin rods tying the arch hoops together
  for (const [px, py] of [[0, 2.21], [-0.66, 2.09], [0.66, 2.09]]) {
    const purlin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.34, 6), steelMat);
    purlin.rotation.x = Math.PI / 2;
    purlin.position.set(px, py, -0.68);
    e.root.add(purlin);
  }

  // Glowing gold supply crate with dark iron reinforcing bands
  const lootCrate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.92, 1.3), crateGold);
  lootCrate.position.set(0, 1.39, -0.68);
  lootCrate.castShadow = true;
  e.root.add(lootCrate);

  for (const bx of [-0.46, 0.46]) {
    const cBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.33), steelMat);
    cBand.position.set(bx, 1.39, -0.68);
    e.root.add(cBand);
  }
  const cMidBand = new THREE.Mesh(new THREE.BoxGeometry(1.33, 0.08, 1.33), steelMat);
  cMidBand.position.set(0, 1.39, -0.68);
  e.root.add(cMidBand);

  // Classic Opel Blitz cab with roof overhang, door frames, side windows, mirrors & split windshield!
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.12, 0.98), cabMat);
  cab.position.set(0, 1.24, 1.02);
  cab.castShadow = true;
  cab.receiveShadow = true;
  e.root.add(cab);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 1.08), cabDarkMat);
  cabRoof.position.set(0, 1.82, 1.05);
  cabRoof.castShadow = true;
  e.root.add(cabRoof);

  // Open cab roof hatch ring beneath boar driver
  const cabHatchRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.07, 12), cabDarkMat);
  cabHatchRing.position.set(0, 1.86, 1.02);
  e.root.add(cabHatchRing);

  // Split windshield with perimeter frame & vertical central divider bar
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.09), steelMat);
  wsFrame.position.set(0, 1.46, 1.51);
  e.root.add(wsFrame);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 0.1), glassMat);
  windshield.position.set(0, 1.46, 1.515);
  e.root.add(windshield);

  const wsDivider = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.12), steelMat);
  wsDivider.position.set(0, 1.46, 1.52);
  e.root.add(wsDivider);

  // Cab doors, side windows, door handles, side mirrors, Balkenkreuz & running boards
  for (const side of [-1, 1]) {
    const sx = side * 0.84;

    // Raised door frame outline & side cab window glass
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.96, 0.74), cabDarkMat);
    doorFrame.position.set(sx, 1.22, 1.04);
    e.root.add(doorFrame);

    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.66), cabMat);
    doorPanel.position.set(sx + side * 0.005, 1.02, 1.04);
    e.root.add(doorPanel);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.62), glassMat);
    sideWin.position.set(sx + side * 0.008, 1.46, 1.04);
    e.root.add(sideWin);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.14), chromeMat);
    handle.position.set(sx + side * 0.03, 1.18, 0.8);
    e.root.add(handle);

    // Balkenkreuz on both cab doors
    addBalkenkreuz(e.root, sx + side * 0.04, 1.02, 1.06, 0.34, side > 0 ? 'right' : 'left');

    // Side wing mirrors on thin steel arms
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.028), steelMat);
    mirrorArm.position.set(side * 0.94, 1.52, 1.44);
    e.root.add(mirrorArm);

    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.12), steelMat);
    mirrorHead.position.set(side * 1.06, 1.52, 1.44);
    e.root.add(mirrorHead);

    // Side running board & flared front wheel fender
    const runBoard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.96), steelMat);
    runBoard.position.set(side * 0.92, 0.56, 0.98);
    e.root.add(runBoard);

    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.84), cabDarkMat);
    frontFender.position.set(side * 0.94, 0.94, 1.66);
    frontFender.castShadow = true;
    e.root.add(frontFender);

    const fenderFrontDrop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.42), cabDarkMat);
    fenderFrontDrop.position.set(side * 0.94, 0.8, 2.16);
    fenderFrontDrop.rotation.x = 0.72;
    e.root.add(fenderFrontDrop);

    const fenderRearDrop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.34), cabDarkMat);
    fenderRearDrop.position.set(side * 0.94, 0.76, 1.24);
    fenderRearDrop.rotation.x = -0.85;
    e.root.add(fenderRearDrop);
  }

  // Rounded classic Opel Blitz engine hood arching cleanly upward with chrome center seam & louver vents
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.62, 0.95, 14, 1, false, Math.PI * 0.5, Math.PI),
    cabMat
  );
  hood.rotation.x = Math.PI / 2;
  hood.scale.set(1.0, 1.0, 0.48);
  hood.position.set(0, 0.98, 1.88);
  hood.castShadow = true;
  e.root.add(hood);

  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.95), cabMat);
  hoodBase.position.set(0, 0.82, 1.88);
  hoodBase.castShadow = true;
  e.root.add(hoodBase);

  const hoodSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.94), chromeMat);
  hoodSeam.position.set(0, 1.265, 1.88);
  hoodSeam.rotation.x = 0.03;
  e.root.add(hoodSeam);

  for (const side of [-1, 1]) {
    for (let v = 0; v < 4; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.03), steelMat);
      vent.position.set(side * 0.6, 0.94, 1.62 + v * 0.14);
      e.root.add(vent);
    }
  }

  // Slatted vertical chrome/steel radiator grille bars + recessed dark radiator backing
  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62, 0.08), cabDarkMat);
  grilleFrame.position.set(0, 0.96, 2.36);
  e.root.add(grilleFrame);

  const grilleCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.52, 0.09),
    makeStyledMaterial(0x1b1d1b, { roughness: 0.9 })
  );
  grilleCore.position.set(0, 0.96, 2.37);
  e.root.add(grilleCore);

  for (let gx = -0.36; gx <= 0.37; gx += 0.12) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.52, 0.11), chromeMat);
    slat.position.set(gx, 0.96, 2.38);
    e.root.add(slat);
  }
  // Diagonal Opel Blitz chrome emblem bar across grille
  const blitzBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.125), chromeMat);
  blitzBar.position.set(0, 1.04, 2.385);
  blitzBar.rotation.z = -0.22;
  e.root.add(blitzBar);

  // Twin round headlights with curved blackout hoods
  for (const side of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.16, 6), steelMat);
    stalk.position.set(side * 0.72, 0.9, 2.18);
    e.root.add(stalk);

    const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.18, 12), cabDarkMat);
    lampBody.rotation.x = Math.PI / 2;
    lampBody.position.set(side * 0.72, 1.0, 2.2);
    e.root.add(lampBody);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 12), lampGlowMat);
    lens.position.set(side * 0.72, 1.0, 2.295);
    e.root.add(lens);

    const hoodCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      cabDarkMat
    );
    hoodCap.position.set(side * 0.72, 1.01, 2.24);
    e.root.add(hoodCap);
  }

  // Heavy front bumper + front tow hooks
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.18), steelMat);
  bumper.position.set(0, 0.54, 2.48);
  bumper.castShadow = true;
  e.root.add(bumper);
  addTowHooks(e.root, 0.56, 0.54, 2.58, steelMat);

  // Detailed front wheels & dual rear cargo wheels with hub rims (spinning via e.wheels!)
  for (const side of [-1, 1]) {
    // Front wheel
    const wfGroup = new THREE.Group();
    wfGroup.position.set(side * 0.94, 0.44, 1.65);
    const wfTire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 16), tireMat);
    wfTire.rotation.z = Math.PI / 2;
    wfTire.castShadow = true;
    wfGroup.add(wfTire);

    const wfRim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.305, 12), cabDarkMat);
    wfRim.rotation.z = Math.PI / 2;
    wfGroup.add(wfRim);

    const wfHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.34, 10), steelMat);
    wfHub.rotation.z = Math.PI / 2;
    wfGroup.add(wfHub);

    const wfBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.36), steelMat);
    wfGroup.add(wfBar);

    e.root.add(wfGroup);
    e.wheels.push(wfGroup);

    // Dual rear cargo wheels (paired inner + outer tires with recessed steel dish & hub rim!)
    const wrGroup = new THREE.Group();
    wrGroup.position.set(side * 0.88, 0.46, -1.08);
    for (const off of [-0.13, 0.13]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.21, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.x = off;
      tire.castShadow = true;
      wrGroup.add(tire);
    }
    const wrRim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.49, 12), cabDarkMat);
    wrRim.rotation.z = Math.PI / 2;
    wrGroup.add(wrRim);

    const wrHub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.54, 10), steelMat);
    wrHub.rotation.z = Math.PI / 2;
    wrGroup.add(wrHub);

    const wrBar = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.065, 0.4), steelMat);
    wrGroup.add(wrBar);

    e.root.add(wrGroup);
    e.wheels.push(wrGroup);
  }

  addCritterCommander(e.root, 'boar', 0.82, 1.98, 1.02);
  e.turret.position.set(0, 1.2, 0);
  e.root.add(e.turret);
  e.muzzle.position.set(0, 0, 1.5);
  e.turret.add(e.muzzle);
}
