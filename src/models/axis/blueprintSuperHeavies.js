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
// INTERNAL KV-2-GRADE DETAILING HELPERS FOR GERMAN BLUEPRINT SUPER-HEAVIES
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
 * Computes the midpoint and outward unit normal of a lofted armor quad face
 * (matching createLoftedArmorGeo winding: back-left -> back-right -> front-right -> front-left).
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
 * Armored roof ventilator mushroom dome.
 */
function addRoofVentilator(parent, x, y, z, radius, mat) {
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 1.04, 0.07, 12),
    mat
  );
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

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius * 0.92, 0.06, 16),
    bodyMat
  );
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

/**
 * Armored driver visor block with brow flap and recessed dark vision slit.
 */
function addDriverVisor(parent, pos, slopeTiltX, bodyMat, darkMat, scale = 1) {
  const slitMat = makeStyledMaterial(0x141618, { roughness: 0.35, metalness: 0.5 });
  const vGroup = new THREE.Group();
  vGroup.position.set(pos[0], pos[1], pos[2]);
  vGroup.rotation.x = -slopeTiltX;
  vGroup.scale.setScalar(scale);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.19, 0.13), bodyMat);
  vGroup.add(frame);

  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.16), darkMat);
  flap.position.set(0, 0.065, 0.02);
  vGroup.add(flap);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.048, 0.145), slitMat);
  slit.position.set(0, -0.01, 0.015);
  vGroup.add(slit);

  parent.add(vGroup);
  return vGroup;
}

/**
 * Late-war German commander cupola with top rim lip and 7 armored periscope blocks.
 */
function addCommanderCupola(parent, x, y, z, radius, height, darkMat, steelMat) {
  const cupola = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.05, height, 14),
    darkMat
  );
  cupola.position.set(x, y + height * 0.5, z);
  parent.add(cupola);

  const lip = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.08, radius * 1.08, 0.048, 14),
    steelMat
  );
  lip.position.set(x, y + height, z);
  parent.add(lip);

  for (let p = 0; p < 7; p++) {
    const a = (p / 7) * Math.PI * 2;
    const peri = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.085), steelMat);
    peri.position.set(
      x + Math.cos(a) * (radius * 0.96),
      y + height * 0.72,
      z + Math.sin(a) * (radius * 0.96)
    );
    peri.rotation.y = -a;
    parent.add(peri);
  }
}

/**
 * Iconic German stereoscopic rangefinder ear pods protruding symmetrically from
 * both upper turret sides (E 75, E 100, and naval-scaled on P. 1000 Ratte).
 */
function addRangefinderEarPods(parent, sideX, y, z, bodyMat, darkMat, steelMat, scale = 1) {
  const lensMat = makeStyledMaterial(0x151b22, { roughness: 0.18, metalness: 0.75 });
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(side * sideX, y, z);
    g.scale.setScalar(scale);

    // Armored horizontal tubular rangefinder housing
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.34, 14), darkMat);
    tube.rotation.z = Math.PI / 2;
    g.add(tube);

    // Outer armored end cap with bolt boss
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      bodyMat
    );
    cap.rotation.z = -side * (Math.PI / 2);
    cap.position.x = side * 0.16;
    g.add(cap);

    // Forward-facing armored optic hood + dark optical glass lens
    const opticHood = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.14, 12), steelMat);
    opticHood.rotation.x = Math.PI / 2;
    opticHood.position.set(side * 0.11, 0.0, 0.11);
    g.add(opticHood);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), lensMat);
    lens.position.set(side * 0.11, 0.0, 0.185);
    g.add(lens);

    // Rear calibration flange bolt
    const rearBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.05, 8), steelMat);
    rearBolt.rotation.x = Math.PI / 2;
    rearBolt.position.set(side * 0.08, 0, -0.14);
    g.add(rearBolt);

    parent.add(g);
  }
}

/**
 * Signature Adler/Henschel E 100 deep angled heavy side-skirt track aprons:
 * - Angled upper armored shoulder sloping cleanly from hull deck over wide tracks
 * - Deep multi-panel vertical armored skirt plates with bolted hinge brackets & panel seams
 * - Recessed mud-clearance cutouts along the lower edge
 * - Sloped armored front & rear mudguard shields
 * - Bold Balkenkreuz emblems on both outer aprons
 */
function addE100SideSkirts(
  parent,
  {
    hullEdgeX,
    skirtX,
    topY,
    kneeY,
    bottomY,
    length,
    panelCount = 7,
    bodyMat,
    darkMat,
    steelMat,
    boreMat,
    balkenkreuzZ = 0.45,
    balkenkreuzSize = 0.56,
  }
) {
  const halfL = length * 0.5;
  const shoulderDx = skirtX - hullEdgeX + 0.04;
  const shoulderDy = topY - kneeY;
  const shoulderW = Math.hypot(shoulderDx, shoulderDy);
  const shoulderTilt = Math.atan2(shoulderDy, shoulderDx);
  const vertH = kneeY - bottomY;
  const vertMidY = (kneeY + bottomY) * 0.5;
  const panelGap = 0.035;
  const panelLen = (length - panelGap * (panelCount - 1)) / panelCount;

  for (const side of [-1, 1]) {
    // Angled upper armored shoulder bridging hull deck down to skirt outer knee
    const shoulder = new THREE.Mesh(
      new THREE.BoxGeometry(shoulderW, 0.095, length + 0.04),
      bodyMat
    );
    shoulder.position.set(
      side * (hullEdgeX + shoulderDx * 0.5 - 0.02),
      (topY + kneeY) * 0.5,
      0
    );
    shoulder.rotation.z = -side * shoulderTilt;
    shoulder.castShadow = true;
    shoulder.receiveShadow = true;
    parent.add(shoulder);

    // Armored top weld / hinge rail along the outer knee crease
    const kneeRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, length + 0.08), darkMat);
    kneeRail.position.set(side * skirtX, kneeY, 0);
    parent.add(kneeRail);

    // Multi-panel deep vertical heavy armored side-skirt plates
    for (let p = 0; p < panelCount; p++) {
      const pz = -halfL + p * (panelLen + panelGap) + panelLen * 0.5;

      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, vertH, panelLen),
        darkMat
      );
      panel.position.set(side * skirtX, vertMidY, pz);
      panel.castShadow = true;
      panel.receiveShadow = true;
      parent.add(panel);

      // Painted armor face insert for crisp late-war camo cohesion
      const panelFace = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, vertH * 0.84, panelLen * 0.9),
        bodyMat
      );
      panelFace.position.set(side * (skirtX + 0.046), vertMidY + 0.02, pz);
      parent.add(panelFace);

      // Upper hinge knuckle brackets & panel bolts
      for (const hzOff of [-panelLen * 0.28, panelLen * 0.28]) {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 0.09), steelMat);
        hinge.position.set(side * (skirtX + 0.035), kneeY - 0.03, pz + hzOff);
        parent.add(hinge);
      }

      // Recessed mud-clearance cutout along lower edge of each skirt panel
      const cutout = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.17, panelLen * 0.52),
        boreMat
      );
      cutout.position.set(side * (skirtX + 0.045), bottomY + 0.085, pz);
      parent.add(cutout);

      const cutoutRim = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.04, panelLen * 0.58),
        steelMat
      );
      cutoutRim.position.set(side * (skirtX + 0.052), bottomY + 0.18, pz);
      parent.add(cutoutRim);

      // Vertical bolted seam strip between adjacent panels
      if (p < panelCount - 1) {
        const seamZ = pz + panelLen * 0.5 + panelGap * 0.5;
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, vertH * 0.94, 0.065), steelMat);
        seam.position.set(side * (skirtX + 0.042), vertMidY, seamZ);
        parent.add(seam);
      }
    }

    // Sloped armored front mudguard shield wrapping forward over front track sprocket/idler
    const frontShield = new THREE.Mesh(
      new THREE.BoxGeometry(shoulderDx + 0.08, 0.1, 0.58),
      darkMat
    );
    frontShield.position.set(side * (hullEdgeX + shoulderDx * 0.5), kneeY - 0.02, halfL + 0.22);
    frontShield.rotation.x = 0.62;
    frontShield.castShadow = true;
    parent.add(frontShield);

    const frontSideCheek = new THREE.Mesh(new THREE.BoxGeometry(0.09, vertH * 0.62, 0.42), darkMat);
    frontSideCheek.position.set(side * skirtX, kneeY - vertH * 0.34, halfL + 0.16);
    frontSideCheek.rotation.x = 0.45;
    parent.add(frontSideCheek);

    // Sloped armored rear mudguard shield
    const rearShield = new THREE.Mesh(
      new THREE.BoxGeometry(shoulderDx + 0.08, 0.09, 0.48),
      darkMat
    );
    rearShield.position.set(side * (hullEdgeX + shoulderDx * 0.5), kneeY, -halfL - 0.18);
    rearShield.rotation.x = -0.52;
    parent.add(rearShield);

    // Bold Balkenkreuz emblem mounted cleanly on outer skirt apron
    addBalkenkreuz(
      parent,
      side * (skirtX + 0.075),
      vertMidY + 0.05,
      balkenkreuzZ,
      balkenkreuzSize,
      side > 0 ? 'right' : 'left'
    );
  }
}

/**
 * Ratte's signature TRIPLE PARALLEL TRACK BELTS per side (6 total belts across width!)
 * with ribbed tread cleats, spinning drive sprockets, idlers, and heavy road wheels.
 */
function addRatteTripleTrackRuns(
  entity,
  { beltOffsetsX, trackW, length, trackTopY, wheelCount, wheelR, wheelColor = 0x45505c }
) {
  const trackMat = makeStyledMaterial(0x1f2124, { roughness: 0.92, metalness: 0.28 });
  const cleatMat = makeStyledMaterial(0x323539, { roughness: 0.88, metalness: 0.38 });
  const steelMat = makeStyledMaterial(0x363d45, { roughness: 0.54, metalness: 0.5 });
  const rimMat = makeStyledMaterial(wheelColor, { roughness: 0.64, metalness: 0.34 });

  const halfL = length * 0.5;
  const trackProfile = [
    [-halfL * 0.89, 0.04],
    [halfL * 0.89, 0.04],
    [halfL, trackTopY * 0.6],
    [halfL * 0.91, trackTopY],
    [-halfL * 0.91, trackTopY],
    [-halfL, trackTopY * 0.6],
  ];
  const trackGeo = createSideExtrudeGeo(trackProfile, trackW);

  for (const side of [-1, 1]) {
    for (let b = 0; b < beltOffsetsX.length; b++) {
      const sx = side * beltOffsetsX[b];
      const isOuter = b === beltOffsetsX.length - 1;

      const belt = new THREE.Mesh(trackGeo, trackMat);
      belt.position.x = sx;
      belt.castShadow = true;
      belt.receiveShadow = true;
      entity.root.add(belt);

      // Ribbed tread cleats along front/rear angled slopes and bottom-visible edges
      for (const [cz, cy, rx] of [
        [halfL * 0.955, trackTopY * 0.34, -0.78],
        [halfL * 0.982, trackTopY * 0.52, -0.95],
        [halfL * 0.955, trackTopY * 0.8, 0.88],
        [-halfL * 0.955, trackTopY * 0.34, 0.78],
        [-halfL * 0.982, trackTopY * 0.52, 0.95],
        [-halfL * 0.955, trackTopY * 0.8, -0.88],
      ]) {
        const cleat = new THREE.Mesh(new THREE.BoxGeometry(trackW + 0.03, 0.055, 0.14), cleatMat);
        cleat.position.set(sx, cy, cz);
        cleat.rotation.x = rx;
        entity.root.add(cleat);
      }

      // Top cleats along the track run
      const cleatStep = 0.56;
      for (let cz = -halfL * 0.84; cz <= halfL * 0.84; cz += cleatStep) {
        const cleat = new THREE.Mesh(new THREE.BoxGeometry(trackW + 0.02, 0.045, 0.13), cleatMat);
        cleat.position.set(sx, trackTopY + 0.02, cz);
        entity.root.add(cleat);
      }

      // Heavy front & rear drive/idler sprockets on all 3 parallel belts (spinning!)
      for (const [ez, r] of [
        [halfL * 0.89, wheelR * 1.02],
        [-halfL * 0.89, wheelR * 1.1],
      ]) {
        const spGroup = new THREE.Group();
        spGroup.position.set(sx, trackTopY * 0.6, ez);
        const sp = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, trackW + 0.05, 12),
          steelMat
        );
        sp.rotation.z = Math.PI / 2;
        spGroup.add(sp);
        if (isOuter) {
          const hub = new THREE.Mesh(
            new THREE.CylinderGeometry(r * 0.52, r * 0.52, trackW + 0.09, 10),
            rimMat
          );
          hub.rotation.z = Math.PI / 2;
          spGroup.add(hub);
        }
        entity.root.add(spGroup);
        entity.wheels.push(spGroup);
      }

      // Heavy road wheels along outer belt (full detail) and inner/middle belts (bogie wheels)
      const count = isOuter ? wheelCount : Math.ceil(wheelCount * 0.6);
      for (let w = 0; w < count; w++) {
        const t = count > 1 ? w / (count - 1) - 0.5 : 0;
        const wz = t * (length * 0.74);

        const wGroup = new THREE.Group();
        wGroup.position.set(sx, wheelR + 0.05, wz);

        const tire = new THREE.Mesh(
          new THREE.CylinderGeometry(wheelR, wheelR, trackW + 0.02, 12),
          trackMat
        );
        tire.rotation.z = Math.PI / 2;
        wGroup.add(tire);

        if (isOuter) {
          const rim = new THREE.Mesh(
            new THREE.CylinderGeometry(wheelR * 0.72, wheelR * 0.72, trackW + 0.065, 12),
            rimMat
          );
          rim.rotation.z = Math.PI / 2;
          wGroup.add(rim);

          const hubBar = new THREE.Mesh(
            new THREE.BoxGeometry(trackW + 0.09, wheelR * 0.28, wheelR * 0.9),
            steelMat
          );
          wGroup.add(hubBar);
        }

        entity.root.add(wGroup);
        entity.wheels.push(wGroup);
      }
    }

    // Heavy armored cross-axle beams tying all 3 parallel track runs together beneath the sponson
    for (const az of [-halfL * 0.65, 0, halfL * 0.65]) {
      const axle = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.18), steelMat);
      axle.position.set(side * 1.4, 0.56, az);
      entity.root.add(axle);
    }
  }
}

// ============================================================================
// 1. E 75 "STANDARDPANZER" (12.8cm KwK 44 L/55 Heavy Tank)
// ============================================================================

export function buildE75(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x747c7e, { camo: 'winter_wash', roughness: 0.68, metalness: 0.24 })
  );
  const darkMat = e._track(makeStyledMaterial(0x4c5458, { roughness: 0.74, metalness: 0.28 }));
  const steelMat = makeStyledMaterial(0x353b3f, { roughness: 0.52, metalness: 0.5 });
  const boreMat = makeStyledMaterial(0x111111, { roughness: 0.95 });

  // Beefier, cleaner Tiger II successor blueprint hull (Length ~5.12, Width ~2.32 hull)
  const hullProfile = [
    [-2.42, 0.44],
    [2.02, 0.44],
    [2.58, 0.98], // Sharp 50° E 75 nose wedge
    [1.5, 1.58], // Steep thick 50° upper glacis
    [-2.26, 1.58], // Clean long rear engine deck
    [-2.54, 0.96], // Sloped rear transom
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.32), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Clean inward-angled upper hull sponson side bevels
  const sBot = [[-1.38, -2.26], [1.38, -2.26], [1.38, 1.5], [-1.38, 1.5]];
  const sTop = [[-1.16, -2.22], [1.16, -2.22], [1.16, 1.46], [-1.16, 1.46]];
  const bevelMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(sBot, sTop, 0.34)), mainMat);
  bevelMesh.position.y = 1.24;
  bevelMesh.castShadow = true;
  e.root.add(bevelMesh);

  // Crisp Balkenkreuz on angled upper hull sponson flanks
  const hullRightFrame = quadFaceFrame(sBot[1], sBot[2], sTop[1], sTop[2], 1.24, 0.34, 0.56, 0.5);
  placeEmblemOnFace(e.root, hullRightFrame, 0.34, 0.018);

  const hullLeftFrame = quadFaceFrame(sBot[3], sBot[0], sTop[3], sTop[0], 1.24, 0.34, 0.44, 0.5);
  placeEmblemOnFace(e.root, hullLeftFrame, 0.34, 0.018);

  // Heavy front & rear cast tow clevises + tow shackles
  addHeavyTowShackles(e.root, 0.88, 0.88, 2.52, steelMat, 1, 1.08);
  addHeavyTowShackles(e.root, 0.86, 0.98, -2.48, steelMat, -1, 1.08);

  // Armored driver visor, driver/radio periscope hoods & Notek blackout lamp on steep 50° glacis
  // Glacis slope: atan2(0.60, 1.08) = 0.507 rad
  addDriverVisor(e.root, [-0.58, 1.31, 2.02], 0.507, mainMat, darkMat, 1.04);
  addNotekHeadlamp(e.root, -0.96, 1.36, 2.12, darkMat);

  // Clean late-war armored bow MG port plug on glacis right
  const mgPlugRing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12), darkMat);
  mgPlugRing.rotation.x = Math.PI / 2 - 0.507;
  mgPlugRing.position.set(0.6, 1.25, 2.12);
  e.root.add(mgPlugRing);

  const mgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.36, 8), steelMat);
  mgBarrel.rotation.x = Math.PI / 2;
  mgBarrel.position.set(0.6, 1.25, 2.3);
  e.root.add(mgBarrel);

  // Front crew deck periscopes & low-profile hatches ahead of turret ring
  for (const sx of [-0.62, 0.62]) {
    addPeriscopeHood(e.root, sx, 1.58, 1.34, 0, mainMat, darkMat, 0.92);
  }

  // Clean rear engine deck: twin circular armored fan domes + 4 slatted cooling louvers
  for (const sx of [-0.6, 0.6]) {
    addCircularFanDome(e.root, sx, 1.59, -1.78, 0.34, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.59, -1.26, 0.62, 0.78, 0.34, darkMat);
  addEngineDeckGrilles(e.root, 1.59, -2.08, 0.58, 0.7, 0.24, darkMat);

  // Twin vertical armored rear exhausts with flame-damper shrouds
  for (const s of [-0.66, 0.66]) {
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.88, 10), steelMat);
    exPipe.position.set(s, 1.12, -2.52);
    e.root.add(exPipe);

    const exShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.175, 0.62, 10), darkMat);
    exShroud.position.set(s, 1.02, -2.52);
    e.root.add(exShroud);
  }

  // Interleaved 8-wheel E 75 track run with REAR DRIVE SPROCKET
  addDetailedTrackRun(e, {
    trackX: 1.42,
    trackW: 0.56,
    length: 5.04,
    trackTopY: 1.24,
    wheelCount: 8,
    wheelR: 0.4,
    interleaved: true,
    rearDrive: true,
    fenderColor: 0x4c5458,
    wheelColor: 0x5d666a,
  });

  // EVOLVED E 75 ANGLED HENSCHEL-STYLE TURRET (thicker sloped cheeks, wider strong front)
  e.turret.position.set(0, 1.58, 0.14);
  e.root.add(e.turret);

  const tBot = [
    [-0.86, -1.74], [0.86, -1.74], // Heavy counterbalanced rear bustle
    [1.14, -0.14], // Broad thick-armored waist cheeks
    [0.82, 1.28], [-0.82, 1.28], // Thick angled E 75 front plate
    [-1.14, -0.14],
  ];
  const tTop = [
    [-0.66, -1.6], [0.66, -1.6],
    [0.86, -0.12],
    [0.66, 1.12], [-0.66, 1.12],
    [-0.86, -0.12],
  ];
  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, 1.0)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // ICONIC TWIN STEREOSCOPIC RANGEFINDER EAR PODS on both upper turret sides
  addRangefinderEarPods(e.turret, 0.94, 0.74, 0.36, mainMat, darkMat, steelMat, 1.06);

  // Spare track link racks hung neatly along both angled rear turret cheeks
  const rightRearCheek = quadFaceFrame(tBot[1], tBot[2], tTop[1], tTop[2], 0, 1.0, 0.52, 0.52);
  placeSpareTrackOnFace(e.turret, rightRearCheek, 4, 0.96, steelMat, 0.042);

  const leftRearCheek = quadFaceFrame(tBot[5], tBot[0], tTop[5], tTop[0], 0, 1.0, 0.48, 0.52);
  placeSpareTrackOnFace(e.turret, leftRearCheek, 4, 0.96, steelMat, 0.042);

  // Crisp Balkenkreuz on both angled forward turret cheeks (positioned cleanly below/forward of ear pods)
  const rightFwdCheek = quadFaceFrame(tBot[2], tBot[3], tTop[2], tTop[3], 0, 1.0, 0.58, 0.42);
  placeEmblemOnFace(e.turret, rightFwdCheek, 0.44, 0.02);

  const leftFwdCheek = quadFaceFrame(tBot[4], tBot[5], tTop[4], tTop[5], 0, 1.0, 0.42, 0.42);
  placeEmblemOnFace(e.turret, leftFwdCheek, 0.44, 0.02);

  // Commander cupola with periscope ring, roof ventilator, loader hatch & lifting hooks
  addCommanderCupola(e.turret, -0.36, 1.0, -0.34, 0.39, 0.24, darkMat, steelMat);
  addRoofVentilator(e.turret, 0.06, 1.0, 0.5, 0.2, darkMat);
  addCircularHatch(e.turret, 0.35, 1.02, -0.22, 0.26, mainMat, darkMat, steelMat, 'y');

  for (const [lx, lz] of [[-0.48, 0.86], [0.48, 0.86], [0.0, -1.32]]) {
    addLiftingHook(e.turret, lx, 1.0, lz, steelMat, Math.PI / 2, 1.05);
  }

  // Rear circular turret escape / ammo-loading hatch on rear bustle plate
  const escapeHatch = addCircularHatch(
    e.turret,
    0,
    0.48,
    -1.7,
    0.35,
    mainMat,
    darkMat,
    steelMat,
    '-z'
  );
  escapeHatch.rotation.x = -Math.PI / 2 + 0.14;

  // Whip antenna mounted on rear-right turret bustle corner
  addWhipAntenna(e.turret, 0.54, 1.02, -1.38, 1.85);

  // Cast conical Saukopf mantlet with bolted flange, coaxial MG port & gunner sight
  const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 0.84, 18), darkMat);
  mantlet.rotation.x = Math.PI / 2;
  mantlet.position.set(0, 0.5, 1.58);
  mantlet.castShadow = true;
  e.turret.add(mantlet);

  const mantletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.15, 16), steelMat);
  mantletBase.rotation.x = Math.PI / 2;
  mantletBase.position.set(0, 0.5, 1.24);
  e.turret.add(mantletBase);

  const coaxPort = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.28, 8), steelMat);
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(0.36, 0.5, 1.5);
  e.turret.add(coaxPort);

  const sightAperture = new THREE.Mesh(
    new THREE.CircleGeometry(0.058, 10),
    makeStyledMaterial(0x131618, { roughness: 0.2, metalness: 0.7 })
  );
  sightAperture.position.set(-0.36, 0.54, 1.38);
  e.turret.add(sightAperture);

  // HEAVY 12.8cm KwK 44 L/55 BARREL (clean smooth taper, thick dark bore & clean muzzle collar, no mid-barrel band)
  const breechCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.72, 16), darkMat);
  breechCollar.rotation.x = Math.PI / 2;
  breechCollar.position.set(0, 0.5, 2.08);
  breechCollar.castShadow = true;
  e.turret.add(breechCollar);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.245, 3.98, 16), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.5, 3.92);
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  const muzzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.18, 0.16, 16), steelMat);
  muzzleCollar.rotation.x = Math.PI / 2;
  muzzleCollar.position.set(0, 0.5, 5.86);
  barrelGroup.add(muzzleCollar);

  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.132, 14), boreMat);
  bore.position.set(0, 0.5, 5.945);
  barrelGroup.add(bore);

  e.muzzle.position.set(0, 0.5, 5.98);
  e.turret.add(e.muzzle);

  // Badger commander peeking from the commander cupola
  addCritterCommander(e.turret, 'badger', 1.18, 1.42, -0.34, -0.36);
}

// ============================================================================
// 2. JAGDPANZER E 100 (17cm PaK 46 — Stage 5 Elite Guardian, Casemate TD)
// ============================================================================

export function buildJagdpanzerE100(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x887553, { camo: 'autumn_ambush', roughness: 0.7, metalness: 0.22 })
  );
  const darkMat = e._track(makeStyledMaterial(0x574a34, { roughness: 0.75, metalness: 0.26 }));
  const steelMat = makeStyledMaterial(0x363a3b, { roughness: 0.52, metalness: 0.5 });
  const boreMat = makeStyledMaterial(0x111111, { roughness: 0.95 });

  // Colossal E 100 chassis (Length ~5.72, Width ~2.68 hull)
  const hullProfile = [
    [-2.74, 0.44],
    [2.24, 0.44],
    [2.88, 1.04], // Massive sloped E 100 nose
    [1.76, 1.68], // Steep heavy upper glacis
    [-2.62, 1.68], // Long hull top deck
    [-2.84, 1.02], // Sloped rear plate
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.68), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Heavy front & rear cast tow shackles
  addHeavyTowShackles(e.root, 1.0, 0.94, 2.82, steelMat, 1, 1.2);
  addHeavyTowShackles(e.root, 0.98, 1.02, -2.78, steelMat, -1, 1.2);

  // Glacis driver visor, periscope hood & Notek headlamp (slope atan2(0.64, 1.12) = 0.519 rad)
  addDriverVisor(e.root, [-0.66, 1.38, 2.34], 0.519, mainMat, darkMat, 1.12);
  addPeriscopeHood(e.root, 0.66, 1.68, 1.62, 0, mainMat, darkMat, 1.08);
  addNotekHeadlamp(e.root, -1.04, 1.48, 2.36, darkMat);

  // Folded heavy 17cm gun travel lock resting on the forward hull deck/glacis shoulder
  const lockBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.2), darkMat);
  lockBase.position.set(0, 1.54, 2.02);
  lockBase.rotation.x = 0.519;
  e.root.add(lockBase);
  for (const sx of [-0.2, 0.2]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 0.56), steelMat);
    arm.position.set(sx, 1.42, 2.26);
    arm.rotation.x = 0.519;
    e.root.add(arm);
  }
  const lockYoke = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.042, 6, 12, Math.PI),
    steelMat
  );
  lockYoke.position.set(0, 1.3, 2.5);
  lockYoke.rotation.x = Math.PI + 0.519;
  e.root.add(lockYoke);

  // FRONT-MID ENGINE DECK AHEAD OF THE REAR CASEMATE:
  // Twin circular armored radiator fan domes + slatted radiator grilles ahead of the casemate!
  for (const sx of [-0.66, 0.66]) {
    addCircularFanDome(e.root, sx, 1.69, 0.72, 0.36, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.69, 1.32, 0.68, 0.88, 0.48, darkMat);

  // Armored rear lower exhaust ports on hull transom
  for (const s of [-0.74, 0.74]) {
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.82, 10), steelMat);
    exPipe.position.set(s, 1.16, -2.84);
    e.root.add(exPipe);

    const exShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.56, 10), darkMat);
    exShroud.position.set(s, 1.06, -2.84);
    e.root.add(exShroud);
  }

  // Heavy 9-wheel interleaved E 100 track run
  addDetailedTrackRun(e, {
    trackX: 1.5,
    trackW: 0.56,
    length: 5.52,
    trackTopY: 1.3,
    wheelCount: 9,
    wheelR: 0.41,
    interleaved: true,
    fenderColor: 0x574a34,
    wheelColor: 0x6b5d44,
  });

  // ICONIC DEEP ANGLED E 100 MULTI-PANEL ARMORED SIDE TRACK SKIRTS + Balkenkreuz
  addE100SideSkirts(e.root, {
    hullEdgeX: 1.33,
    skirtX: 1.97,
    topY: 1.68,
    kneeY: 1.38,
    bottomY: 0.68,
    length: 5.44,
    panelCount: 7,
    bodyMat: mainMat,
    darkMat,
    steelMat,
    boreMat,
    balkenkreuzZ: 0.85,
    balkenkreuzSize: 0.54,
  });

  // ENORMOUS REAR-MOUNTED SLOPED BOXY CASEMATE SUPERSTRUCTURE
  const cBot = [
    [-1.34, -2.56], [1.34, -2.56],
    [1.36, 0.24], [-1.36, 0.24],
  ];
  const cTop = [
    [-1.08, -2.38], [1.08, -2.38],
    [1.12, -0.34], [-1.12, -0.34],
  ];
  const casemate = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(cBot, cTop, 1.28)), mainMat);
  casemate.position.y = 1.66;
  casemate.castShadow = true;
  casemate.receiveShadow = true;
  e.root.add(casemate);

  // Spare track links hung neatly along both sloping casemate side walls + bold Balkenkreuz
  const rightTrackFrame = quadFaceFrame(cBot[1], cBot[2], cTop[1], cTop[2], 1.66, 1.28, 0.34, 0.54);
  placeSpareTrackOnFace(e.root, rightTrackFrame, 5, 1.06, steelMat, 0.045);

  const rightCrossFrame = quadFaceFrame(cBot[1], cBot[2], cTop[1], cTop[2], 1.66, 1.28, 0.78, 0.52);
  placeEmblemOnFace(e.root, rightCrossFrame, 0.56, 0.022);

  const leftTrackFrame = quadFaceFrame(cBot[3], cBot[0], cTop[3], cTop[0], 1.66, 1.28, 0.66, 0.54);
  placeSpareTrackOnFace(e.root, leftTrackFrame, 5, 1.06, steelMat, 0.045);

  const leftCrossFrame = quadFaceFrame(cBot[3], cBot[0], cTop[3], cTop[0], 1.66, 1.28, 0.22, 0.52);
  placeEmblemOnFace(e.root, leftCrossFrame, 0.56, 0.022);

  // Twin rear casemate ammo-loading doors on sloped casemate rear plate (slope atan2(0.18, 1.28) = 0.14 rad)
  const rearDoorGroup = new THREE.Group();
  rearDoorGroup.position.set(0, 2.28, -2.47);
  rearDoorGroup.rotation.x = 0.14;
  e.root.add(rearDoorGroup);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.94, 0.09), darkMat);
  rearDoorGroup.add(doorFrame);

  for (const s of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.69, 0.84, 0.1), mainMat);
    door.position.set(s * 0.37, 0, -0.018);
    rearDoorGroup.add(door);

    for (const hy of [-0.28, 0.28]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 8), steelMat);
      hinge.position.set(s * 0.74, hy, -0.045);
      rearDoorGroup.add(hinge);
    }
    const grab = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.06), steelMat);
    grab.position.set(s * 0.11, 0, -0.075);
    rearDoorGroup.add(grab);
  }

  // Casemate roof details: commander cupola with periscope ring, roof ventilator, loader hatch, 4 lifting hooks, whip antenna
  addCommanderCupola(e.root, -0.36, 2.94, -1.42, 0.42, 0.26, darkMat, steelMat);
  addRoofVentilator(e.root, 0.12, 2.94, -0.78, 0.24, darkMat);
  addCircularHatch(e.root, 0.44, 2.96, -1.46, 0.3, mainMat, darkMat, steelMat, 'y');
  addPeriscopeHood(e.root, -0.68, 2.94, -0.72, 0, mainMat, darkMat, 1.12);

  for (const [hx, hz] of [[-0.94, -0.52], [0.94, -0.52], [-0.9, -2.18], [0.9, -2.18]]) {
    addLiftingHook(e.root, hx, 2.94, hz, steelMat, Math.PI / 4, 1.15);
  }

  addWhipAntenna(e.root, -0.94, 2.96, -2.2, 1.95);

  // Massive bolted front gun mantlet collar + armored shield flange + gunner optic port
  const mantletShield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.96, 0.32), darkMat);
  mantletShield.position.set(0, 2.26, 0.02);
  mantletShield.rotation.x = -0.42;
  mantletShield.castShadow = true;
  e.root.add(mantletShield);

  const mantletCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 0.66, 18), darkMat);
  mantletCollar.rotation.x = Math.PI / 2;
  mantletCollar.position.set(0, 2.26, 0.36);
  mantletCollar.castShadow = true;
  e.root.add(mantletCollar);

  const boltRing = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.74, 0.16, 18), steelMat);
  boltRing.rotation.x = Math.PI / 2;
  boltRing.position.set(0, 2.26, 0.12);
  e.root.add(boltRing);

  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2 + Math.PI / 8;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 6), steelMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 0.62, 2.26 + Math.sin(a) * 0.62, 0.18);
    e.root.add(bolt);
  }

  const gunnerOptic = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.2), darkMat);
  gunnerOptic.position.set(-0.76, 2.48, -0.06);
  gunnerOptic.rotation.x = -0.42;
  e.root.add(gunnerOptic);

  // Casemate fixed gun mount contract
  e.turret.position.set(0, 2.26, 0);
  e.root.add(e.turret);

  // MIND-BLOWINGLY THICK 17 cm PaK 46 CANNON + heavy recoil jacket + colossal double-baffle muzzle brake (scale 1.45!)
  const recoilJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.39, 1.38, 18), darkMat);
  recoilJacket.rotation.x = Math.PI / 2;
  recoilJacket.position.set(0, 0, 1.06);
  recoilJacket.castShadow = true;
  e.turret.add(recoilJacket);

  const jacketCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 16), steelMat);
  jacketCollar.rotation.x = Math.PI / 2;
  jacketCollar.position.set(0, 0, 1.72);
  e.turret.add(jacketCollar);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrel17cm = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.295, 3.85, 18), steelMat);
  barrel17cm.rotation.x = Math.PI / 2;
  barrel17cm.position.set(0, 0, 3.6);
  barrel17cm.castShadow = true;
  barrelGroup.add(barrel17cm);

  addDoubleBaffleMuzzleBrake(barrelGroup, 0, 0, 5.66, 1.45, steelMat);

  e.muzzle.position.set(0, 0, 5.96);
  e.turret.add(e.muzzle);

  // Badger commander standing proudly in casemate cupola
  addCritterCommander(e.root, 'badger', 1.24, 3.4, -1.42, -0.36);
}

// ============================================================================
// 3. STAGE 4 BOSS: E 100 (15cm KwK 44 L/38 — Oberst Badger's E 100)
// ============================================================================

export function buildE100Boss(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x9a895d, { camo: 'late_tri', roughness: 0.68, metalness: 0.24 })
  );
  const darkMat = e._track(makeStyledMaterial(0x63573b, { roughness: 0.74, metalness: 0.28 }));
  const steelMat = makeStyledMaterial(0x363b3d, { roughness: 0.52, metalness: 0.5 });
  const boreMat = makeStyledMaterial(0x111111, { roughness: 0.95 });

  // Authentic Adler/Henschel E 100 super-heavy hull (Length ~5.76, Width ~2.72 hull)
  const hullProfile = [
    [-2.78, 0.44],
    [2.26, 0.44],
    [2.9, 1.04], // Steep lower/upper Haustenbeck E 100 nose
    [1.76, 1.7], // Steep 60° glacis
    [-2.64, 1.7], // Broad flat deck for massive super-heavy turret
    [-2.86, 1.02], // Sloped rear transom
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.72), mainMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  e.root.add(hull);

  // Heavy front & rear cast tow shackles
  addHeavyTowShackles(e.root, 1.02, 0.94, 2.84, steelMat, 1, 1.22);
  addHeavyTowShackles(e.root, 1.0, 1.04, -2.8, steelMat, -1, 1.22);

  // Driver periscope hood, armored glacis visor, crew hatches & Notek headlamp
  // Glacis slope: atan2(0.66, 1.14) = 0.525 rad
  addDriverVisor(e.root, [-0.66, 1.4, 2.34], 0.525, mainMat, darkMat, 1.12);
  addPeriscopeHood(e.root, -0.66, 1.7, 1.62, 0, mainMat, darkMat, 1.1);
  addPeriscopeHood(e.root, 0.66, 1.7, 1.62, 0, mainMat, darkMat, 1.1);
  addNotekHeadlamp(e.root, -1.06, 1.5, 2.38, darkMat);

  // Low-profile rear engine deck: twin circular armored fan domes + 4 slatted louvers
  for (const sx of [-0.64, 0.64]) {
    addCircularFanDome(e.root, sx, 1.71, -2.14, 0.34, mainMat, darkMat, steelMat);
  }
  addEngineDeckGrilles(e.root, 1.71, -1.56, 0.68, 0.84, 0.34, darkMat);
  addEngineDeckGrilles(e.root, 1.71, -2.44, 0.64, 0.78, 0.24, darkMat);

  // Twin armored rear exhausts with flame shrouds
  for (const s of [-0.74, 0.74]) {
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.92, 10), steelMat);
    exPipe.position.set(s, 1.18, -2.86);
    e.root.add(exPipe);

    const exShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.64, 10), darkMat);
    exShroud.position.set(s, 1.08, -2.86);
    e.root.add(exShroud);
  }

  // Heavy 9-wheel interleaved E 100 tracks
  addDetailedTrackRun(e, {
    trackX: 1.54,
    trackW: 0.58,
    length: 5.56,
    trackTopY: 1.32,
    wheelCount: 9,
    wheelR: 0.41,
    interleaved: true,
    fenderColor: 0x63573b,
    wheelColor: 0x76694a,
  });

  // SIGNATURE E 100 DEEP ANGLED HEAVY SIDE-SKIRT TRACK APRONS + front mudguards + Balkenkreuz
  addE100SideSkirts(e.root, {
    hullEdgeX: 1.35,
    skirtX: 2.02,
    topY: 1.7,
    kneeY: 1.4,
    bottomY: 0.68,
    length: 5.48,
    panelCount: 7,
    bodyMat: mainMat,
    darkMat,
    steelMat,
    boreMat,
    balkenkreuzZ: 0.55,
    balkenkreuzSize: 0.58,
  });

  // ICONIC MASSIVE SLAB-SIDED ANGLED E 100 / KRUPP SUPER-HEAVY TURRET
  // (Distinct polygonal angled front & slab cheeks — NOT the rounded Maus turret!)
  e.turret.position.set(0, 1.7, 0.08);
  e.root.add(e.turret);

  const tBot = [
    [-1.12, -2.02], [1.12, -2.02], // Massive counterbalanced rear bustle
    [1.38, 0.08], // Broad muscular slab cheeks
    [1.16, 1.52], [-1.16, 1.52], // Wide flat steeply angled front armor slab
    [-1.38, 0.08],
  ];
  const tTop = [
    [-0.86, -1.86], [0.86, -1.86],
    [1.06, 0.05],
    [0.94, 1.24], [-0.94, 1.24],
    [-1.06, 0.05],
  ];
  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, 1.24)), mainMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Heavy welded edge armor corner strips along the polygonal front slab turret corners
  for (const side of [-1, 1]) {
    const pStart = new THREE.Vector3(side * 1.16, 0, 1.52);
    const pEnd = new THREE.Vector3(side * 0.94, 1.24, 1.24);
    const edgeLen = pStart.distanceTo(pEnd);
    const dir = new THREE.Vector3().subVectors(pEnd, pStart).normalize();
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.11, edgeLen, 0.11), darkMat);
    strip.position.copy(pStart.clone().lerp(pEnd, 0.5));
    strip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    e.turret.add(strip);
  }

  // Stereoscopic rangefinder ear pods on both upper turret sides
  addRangefinderEarPods(e.turret, 1.14, 0.88, 0.44, mainMat, darkMat, steelMat, 1.18);

  // Bold Balkenkreuz on both sloped E 100 turret side cheeks
  const tRightFrame = quadFaceFrame(tBot[1], tBot[2], tTop[1], tTop[2], 0, 1.24, 0.56, 0.5);
  placeEmblemOnFace(e.turret, tRightFrame, 0.62, 0.022);

  const tLeftFrame = quadFaceFrame(tBot[5], tBot[0], tTop[5], tTop[0], 0, 1.24, 0.44, 0.5);
  placeEmblemOnFace(e.turret, tLeftFrame, 0.62, 0.022);

  // Commander cupola with periscope ring, roof ventilator, loader hatch & 4 heavy lifting hooks
  addCommanderCupola(e.turret, -0.42, 1.24, -0.36, 0.43, 0.26, darkMat, steelMat);
  addRoofVentilator(e.turret, 0.04, 1.24, 0.58, 0.23, darkMat);
  addCircularHatch(e.turret, 0.44, 1.26, -0.26, 0.31, mainMat, darkMat, steelMat, 'y');
  addPeriscopeHood(e.turret, -0.52, 1.24, 0.62, 0, mainMat, darkMat, 1.1);
  addPeriscopeHood(e.turret, 0.52, 1.24, 0.62, 0, mainMat, darkMat, 1.1);

  for (const [lx, lz] of [[-0.82, 0.98], [0.82, 0.98], [-0.74, -1.62], [0.74, -1.62]]) {
    addLiftingHook(e.turret, lx, 1.24, lz, steelMat, Math.PI / 4, 1.18);
  }

  // Rear circular turret escape / ammo hatch on overhanging rear bustle plate
  const rearHatch = addCircularHatch(
    e.turret,
    0,
    0.6,
    -1.97,
    0.38,
    mainMat,
    darkMat,
    steelMat,
    '-z'
  );
  rearHatch.rotation.x = -Math.PI / 2 + 0.13;

  // Command radio mast with crimson pennant on rear turret bustle
  const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 8), darkMat);
  mastBase.position.set(0.62, 1.28, -1.56);
  e.turret.add(mastBase);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 2.05, 6), steelMat);
  mast.position.set(0.62, 2.25, -1.56);
  e.turret.add(mast);

  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.38, 0.86),
    makeStyledMaterial(0xd93829, { roughness: 0.65 })
  );
  pennant.position.set(0.62, 3.06, -1.96);
  e.turret.add(pennant);

  // Massive bolted rectangular/trapezoidal gun mantlet on sloped front slab
  const mantletPlate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.84, 0.36), darkMat);
  mantletPlate.position.set(0, 0.62, 1.44);
  mantletPlate.rotation.x = -0.22;
  mantletPlate.castShadow = true;
  e.turret.add(mantletPlate);

  // Heavy hex flange bolts framing the bolted gun mantlet
  for (const bx of [-0.66, -0.22, 0.22, 0.66]) {
    for (const by of [0.3, 0.94]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 6), steelMat);
      bolt.rotation.x = Math.PI / 2 - 0.22;
      bolt.position.set(bx, by, 1.6);
      e.turret.add(bolt);
    }
  }

  // Coaxial MG port & gunner optic port in mantlet
  const coaxPort = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.3, 8), steelMat);
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(0.48, 0.62, 1.72);
  e.turret.add(coaxPort);

  const opticPort = new THREE.Mesh(
    new THREE.CircleGeometry(0.068, 10),
    makeStyledMaterial(0x13171b, { roughness: 0.2, metalness: 0.75 })
  );
  opticPort.position.set(-0.5, 0.66, 1.635);
  e.turret.add(opticPort);

  // THICK BRUTAL 15 cm KwK 44 L/38 BARREL (heavy howitzer tube, dark open bore & muzzle collar — distinct from Maus!)
  const gunSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.39, 1.04, 18), darkMat);
  gunSleeve.rotation.x = Math.PI / 2;
  gunSleeve.position.set(0, 0.62, 1.94);
  gunSleeve.castShadow = true;
  e.turret.add(gunSleeve);

  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  const barrel15cm = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.28, 3.16, 18), steelMat);
  barrel15cm.rotation.x = Math.PI / 2;
  barrel15cm.position.set(0, 0.62, 3.6);
  barrel15cm.castShadow = true;
  barrelGroup.add(barrel15cm);

  const muzzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.27, 0.24, 18), steelMat);
  muzzleCollar.rotation.x = Math.PI / 2;
  muzzleCollar.position.set(0, 0.62, 5.14);
  barrelGroup.add(muzzleCollar);

  const bore15cm = new THREE.Mesh(new THREE.CircleGeometry(0.195, 16), boreMat);
  bore15cm.position.set(0, 0.62, 5.265);
  barrelGroup.add(bore15cm);

  e.muzzle.position.set(0, 0.62, 5.3);
  e.turret.add(e.muzzle);

  // Oberst / General Badger commander peeking proudly atop the commander cupola
  addCritterCommander(e.turret, 'general_badger', 1.3, 1.72, -0.36, -0.42);
}

// ============================================================================
// 4. STAGE 5 GRAND FINALE BOSS: LANDKREUZER P. 1000 "RATTE"
//    (Feldmarschall Bear's 1,000-Ton Land Battleship — Twin 280mm SK C/34!)
// ============================================================================

export function buildRatteBoss(e) {
  const mainMat = e._track(
    createAxisPaintMaterial(0x525e6b, { camo: 'grey_weathered', roughness: 0.64, metalness: 0.32 })
  );
  const turretMat = e._track(
    createAxisPaintMaterial(0x414c58, { camo: 'grey_weathered', roughness: 0.66, metalness: 0.36 })
  );
  const darkMat = e._track(makeStyledMaterial(0x343e48, { roughness: 0.72, metalness: 0.36 }));
  const steelMat = makeStyledMaterial(0x262d34, { roughness: 0.5, metalness: 0.54 });
  const boreMat = makeStyledMaterial(0x101113, { roughness: 0.95 });
  const glassMat = makeStyledMaterial(0x151c24, { roughness: 0.18, metalness: 0.78 });

  // Expose twin 280mm salvo muzzle offset for main combat system
  e.twinMuzzleOffset = 0.58;

  // --- LOWER HULL BELLY (fits cleanly between inner triple-track runs at x = ±0.77) ---
  const lowerBellyProfile = [
    [-3.48, 0.48],
    [3.42, 0.48],
    [3.78, 1.18],
    [3.78, 1.54],
    [-3.74, 1.54],
    [-3.74, 1.12],
  ];
  const lowerBelly = new THREE.Mesh(createSideExtrudeGeo(lowerBellyProfile, 1.52), darkMat);
  lowerBelly.castShadow = true;
  lowerBelly.receiveShadow = true;
  e.root.add(lowerBelly);

  // --- MULTI-TIERED SLOPED LAND-BATTLESHIP UPPER HULL (Length ~7.80, Width ~4.35 overall) ---
  const upperHullProfile = [
    [-3.84, 1.44],
    [3.94, 1.44], // Dramatic battleship prow beak
    [2.94, 2.24], // Steep sloped armored naval prow bow
    [-3.44, 2.24], // Enormous battleship weather deck
    [-3.86, 1.62], // Angled heavy stern transom
  ];
  const upperHull = new THREE.Mesh(createSideExtrudeGeo(upperHullProfile, 3.84), mainMat);
  upperHull.castShadow = true;
  upperHull.receiveShadow = true;
  e.root.add(upperHull);

  // --- TIER 2: RAISED ARMORED CENTRAL CITADEL / BARBETTE DECK ---
  const citBot = [
    [-1.46, -1.78], [1.46, -1.78],
    [1.46, 2.48], [-1.46, 2.48],
  ];
  const citTop = [
    [-1.32, -1.68], [1.32, -1.68],
    [1.32, 2.34], [-1.32, 2.34],
  ];
  const citadel = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(citBot, citTop, 0.28)), darkMat);
  citadel.position.y = 2.24;
  citadel.castShadow = true;
  citadel.receiveShadow = true;
  e.root.add(citadel);

  // --- SIGNATURE TRIPLE PARALLEL TRACK BELTS PER SIDE (6 wide tracks total!) ---
  addRatteTripleTrackRuns(e, {
    beltOffsetsX: [0.96, 1.4, 1.84],
    trackW: 0.34,
    length: 7.22,
    trackTopY: 1.42,
    wheelCount: 10,
    wheelR: 0.36,
    wheelColor: 0x45505c,
  });

  // --- TOWERING ARMORED NAVAL-STYLE HULL SPONSONS WITH CUTOUTS, SEAMS, PORTHOLES & BALKENKREUZ ---
  for (const side of [-1, 1]) {
    const sx = side * 2.09; // Outer face at ±2.18 -> total width ~4.36!

    // Main armored lower/mid sponson wall enclosing outer triple-track run
    const sponson = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.42, 7.46), darkMat);
    sponson.position.set(sx, 1.37, 0.02);
    sponson.castShadow = true;
    sponson.receiveShadow = true;
    e.root.add(sponson);

    // Painted upper armor casemate belt along sponson flank
    const armorBelt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 7.28), mainMat);
    armorBelt.position.set(side * 2.13, 1.72, 0.02);
    e.root.add(armorBelt);

    // Sloped upper naval gunwale shoulder connecting sponson cleanly to main deck edge (x = ±1.92, y = 2.24)
    const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 7.32), steelMat);
    gunwale.position.set(side * 2.04, 2.14, 0.02);
    gunwale.rotation.z = -side * 0.62;
    e.root.add(gunwale);

    // 7 recessed mud-clearance cutouts along the lower sponson skirt edge
    for (let m = 0; m < 7; m++) {
      const mz = -2.96 + m * 0.98;
      const cutout = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.46), boreMat);
      cutout.position.set(side * 2.17, 0.8, mz);
      e.root.add(cutout);

      const cutoutLip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.52), steelMat);
      cutoutLip.position.set(side * 2.18, 0.96, mz);
      e.root.add(cutoutLip);
    }

    // Vertical bolted naval armor plate seams dividing the colossal flank
    for (const bz of [-3.2, -2.1, -1.0, 0.1, 1.2, 2.3, 3.3]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.36, 0.1), steelMat);
      seam.position.set(side * 2.18, 1.37, bz);
      e.root.add(seam);

      for (let b = 0; b < 4; b++) {
        const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.055), mainMat);
        bolt.position.set(side * 2.2, 0.82 + b * 0.36, bz);
        e.root.add(bolt);
      }
    }

    // Armored naval side vision slits & circular brass/steel portholes along upper hull casemate
    for (const pz of [-2.58, -1.55, 1.72, 2.74]) {
      const portRing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.06, 12), steelMat);
      portRing.rotation.z = Math.PI / 2;
      portRing.position.set(side * 2.19, 1.84, pz);
      e.root.add(portRing);

      const portGlass = new THREE.Mesh(new THREE.CircleGeometry(0.075, 10), glassMat);
      portGlass.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      portGlass.position.set(side * 2.225, 1.84, pz);
      e.root.add(portGlass);
    }

    // Armored horizontal forward-flank vision slit
    const slitFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.56), steelMat);
    slitFrame.position.set(side * 2.19, 1.84, 3.16);
    e.root.add(slitFrame);
    const slitDark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.44), boreMat);
    slitDark.position.set(side * 2.21, 1.84, 3.16);
    e.root.add(slitDark);

    // Bold large Balkenkreuz on colossal battleship hull flank
    addBalkenkreuz(e.root, side * 2.21, 1.56, 0.65, 0.82, side > 0 ? 'right' : 'left');
  }

  // --- PROW BOW DETAILS: heavy naval tow bollards, anchor shackles, forward hatches & bridge slits ---
  addHeavyTowShackles(e.root, 1.24, 1.38, 3.86, steelMat, 1, 1.42);
  addHeavyTowShackles(e.root, 1.22, 1.44, -3.82, steelMat, -1, 1.38);

  // Twin heavy naval mooring bollards on prow deck shoulders + front anchor hawsepipes
  for (const sx of [-1.42, 1.42]) {
    const bollardBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.56), steelMat);
    bollardBase.position.set(sx, 2.28, 2.74);
    e.root.add(bollardBase);
    for (const bz of [2.6, 2.88]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.24, 10), steelMat);
      post.position.set(sx, 2.4, bz);
      e.root.add(post);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.05, 10), darkMat);
      cap.position.set(sx, 2.52, bz);
      e.root.add(cap);
    }
    addNotekHeadlamp(e.root, sx * 0.92, 1.98, 3.38, darkMat);
  }

  // Forward armored prow bridge vision slits + twin forward deck access hatches
  // Prow glacis slope: from (z=3.94, y=1.44) to (z=2.94, y=2.24) -> atan2(0.80, 1.00) = 0.675 rad
  addDriverVisor(e.root, [-0.68, 1.92, 3.36], 0.675, mainMat, darkMat, 1.24);
  addDriverVisor(e.root, [0.68, 1.92, 3.36], 0.675, mainMat, darkMat, 1.24);

  for (const sx of [-0.74, 0.74]) {
    addCircularHatch(e.root, sx, 2.25, 2.66, 0.28, mainMat, darkMat, steelMat, 'y');
  }

  // --- REAR ENGINE DECK: massive louvered radiator vents & twin huge armored naval exhaust funnels ---
  addEngineDeckGrilles(e.root, 2.25, -2.02, 1.18, 1.02, 0.88, darkMat);
  addEngineDeckGrilles(e.root, 2.25, -3.26, 0.78, 0.96, 0.52, darkMat);

  // Twin huge armored rear exhaust funnels (angled naval exhaust stacks with heat shrouds & dark exhaust bores)
  for (const sx of [-1.26, 1.26]) {
    const funnelBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.66), darkMat);
    funnelBase.position.set(sx, 1.96, -3.56);
    funnelBase.castShadow = true;
    e.root.add(funnelBase);

    const funnelStack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.18, 14), steelMat);
    funnelStack.position.set(sx, 2.52, -3.62);
    funnelStack.rotation.x = -0.24;
    funnelStack.castShadow = true;
    e.root.add(funnelStack);

    const funnelCowling = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.3, 0.62, 14),
      darkMat
    );
    funnelCowling.position.set(sx, 2.38, -3.59);
    funnelCowling.rotation.x = -0.24;
    e.root.add(funnelCowling);

    const funnelBore = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12), boreMat);
    funnelBore.rotation.x = -Math.PI / 2 - 0.24;
    funnelBore.position.set(sx, 3.1, -3.76);
    e.root.add(funnelBore);
  }

  // --- SECONDARY ARMAMENT #1: MINIATURE REAR-FACING MAUS-STYLE 128mm TURRET ON REAR DECK ---
  const rearMausTurret = new THREE.Group();
  rearMausTurret.position.set(0, 2.24, -2.66);
  rearMausTurret.rotation.y = Math.PI; // Faces cleanly aft (-Z) over the stern!
  e.root.add(rearMausTurret);

  const rmBot = [
    [-0.56, -0.78], [0.56, -0.78],
    [0.66, 0.14],
    [0.56, 0.66], [-0.56, 0.66],
    [-0.66, 0.14],
  ];
  const rmTop = [
    [-0.44, -0.7], [0.44, -0.7],
    [0.52, 0.12],
    [0.46, 0.56], [-0.46, 0.56],
    [-0.52, 0.12],
  ];
  const rmBody = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(rmBot, rmTop, 0.64)), turretMat);
  rmBody.castShadow = true;
  rearMausTurret.add(rmBody);

  // Iconic curved cylindrical Maus mantlet on the secondary rear turret
  const rmMantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 1.04, 16), mainMat);
  rmMantlet.rotation.z = Math.PI / 2;
  rmMantlet.position.set(0, 0.32, 0.65);
  rearMausTurret.add(rmMantlet);

  // Secondary 128mm cannon barrel pointing aft
  const rmCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.34, 12), darkMat);
  rmCollar.rotation.x = Math.PI / 2;
  rmCollar.position.set(0, 0.34, 0.96);
  rearMausTurret.add(rmCollar);

  const rearBarrelGroup = new THREE.Group();
  rearMausTurret.add(rearBarrelGroup);
  e.rearBarrelGroup = rearBarrelGroup;

  const rmBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.128, 1.92, 12), steelMat);
  rmBarrel.rotation.x = Math.PI / 2;
  rmBarrel.position.set(0, 0.34, 1.88);
  rmBarrel.castShadow = true;
  rearBarrelGroup.add(rmBarrel);

  const rmBore = new THREE.Mesh(new THREE.CircleGeometry(0.072, 10), boreMat);
  rmBore.position.set(0, 0.34, 2.845);
  rearBarrelGroup.add(rmBore);

  // Expose real rear 128mm turret & muzzle for Ratte's rear artillery barrage!
  e.rearTurret = rearMausTurret;
  e.rearTurretYaw = Math.PI;
  e.rearMuzzle = new THREE.Object3D();
  e.rearMuzzle.position.set(0, 0.34, 2.88);
  rearMausTurret.add(e.rearMuzzle);

  addCircularHatch(rearMausTurret, 0, 0.65, -0.14, 0.22, mainMat, darkMat, steelMat, 'y');

  // --- SECONDARY ARMAMENT #2: TWIN SIDE 20mm FLAK AA TURRETS ON REAR-LEFT & REAR-RIGHT CORNERS ---
  e.flakMuzzles = [];
  e.flakBarrelGroups = [];
  const flakCos = Math.cos(0.52);
  const flakSin = Math.sin(0.52);
  for (const side of [-1, 1]) {
    const flak = new THREE.Group();
    flak.position.set(side * 1.56, 2.24, -2.76);
    flak.rotation.y = side * 0.55 + Math.PI; // Splayed outward-aft naval AA coverage
    e.root.add(flak);

    const barbette = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.34, 12), darkMat);
    barbette.position.y = 0.17;
    flak.add(barbette);

    const gunShield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.08), mainMat);
    gunShield.position.set(0, 0.48, 0.14);
    gunShield.rotation.x = -0.24;
    flak.add(gunShield);

    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.36), steelMat);
    cradle.position.set(0, 0.48, 0.06);
    cradle.rotation.x = -0.52;
    flak.add(cradle);

    // Pitched AA barrel carrier so flakBarrels.position.z slides cleanly along the elevated barrel axis
    const aaPitch = new THREE.Group();
    aaPitch.rotation.x = -0.52;
    flak.add(aaPitch);

    const flakBarrels = new THREE.Group();
    aaPitch.add(flakBarrels);
    e.flakBarrelGroups.push(flakBarrels);

    // Twin elevated 20mm Flak AA barrels with conical flash suppressors
    for (const bx of [-0.09, 0.09]) {
      const aaBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 1.05, 8), steelMat);
      aaBarrel.rotation.x = Math.PI / 2;
      aaBarrel.position.set(bx, 0.72 * flakCos - 0.48 * flakSin, 0.72 * flakSin + 0.48 * flakCos);
      flakBarrels.add(aaBarrel);

      const flashCone = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.12, 8), darkMat);
      flashCone.rotation.x = Math.PI / 2;
      flashCone.position.set(bx, 0.98 * flakCos - 0.94 * flakSin, 0.98 * flakSin + 0.94 * flakCos);
      flakBarrels.add(flashCone);
    }

    const flakMuzzle = new THREE.Object3D();
    flakMuzzle.position.set(0, 1.02, 1.02);
    flak.add(flakMuzzle);
    e.flakMuzzles.push(flakMuzzle);

    // Side ammo drum boxes
    for (const ax of [-0.22, 0.22]) {
      const drum = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.18), darkMat);
      drum.position.set(ax, 0.46, 0.02);
      flak.add(drum);
    }
  }

  // --- COLOSSAL MAIN BATTLESHIP TURRET (Gneisenau 28cm SK C/34 style, mounted forward-center!) ---
  e.turret.position.set(0, 2.5, 0.86);
  e.root.add(e.turret);

  const tBot = [
    [-1.34, -1.98], [1.34, -1.98], // Overhanging armored battleship turret rear
    [1.64, -0.06], // Wide sloped naval armored waist
    [1.46, 1.54], [-1.46, 1.54], // Massive broad twin-280mm naval turret face
    [-1.64, -0.06],
  ];
  const tTop = [
    [-1.08, -1.82], [1.08, -1.82],
    [1.3, -0.06],
    [1.18, 1.12], [-1.18, 1.12], // Swept heavily angled naval turret face
    [-1.3, -0.06],
  ];
  const tMesh = new THREE.Mesh(withBoxUVs(createLoftedArmorGeo(tBot, tTop, 1.42)), turretMat);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  e.turret.add(tMesh);

  // Heavy naval welded front corner reinforcement ribs on the swept turret face
  for (const side of [-1, 1]) {
    const pStart = new THREE.Vector3(side * 1.46, 0, 1.54);
    const pEnd = new THREE.Vector3(side * 1.18, 1.42, 1.12);
    const edgeLen = pStart.distanceTo(pEnd);
    const dir = new THREE.Vector3().subVectors(pEnd, pStart).normalize();
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, edgeLen, 0.12), darkMat);
    rib.position.copy(pStart.clone().lerp(pEnd, 0.5));
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    e.turret.add(rib);
  }

  // Bold Balkenkreuz on both sloped battleship turret flanks
  const tRightFrame = quadFaceFrame(tBot[1], tBot[2], tTop[1], tTop[2], 0, 1.42, 0.56, 0.5);
  placeEmblemOnFace(e.turret, tRightFrame, 0.72, 0.025);

  const tLeftFrame = quadFaceFrame(tBot[5], tBot[0], tTop[5], tTop[0], 0, 1.42, 0.44, 0.5);
  placeEmblemOnFace(e.turret, tLeftFrame, 0.72, 0.025);

  // TWIN PROTRUDING NAVAL RANGEFINDER EAR HOODS on turret sides (wide battleship optics!)
  addRangefinderEarPods(e.turret, 1.56, 0.88, -0.22, mainMat, darkMat, steelMat, 1.55);

  // TWIN 280mm SK C/34 NAVAL CANNONS mounted side-by-side (x = ±0.58) with armored blast-bag mantlets
  const barrelGroup = new THREE.Group();
  e.turret.add(barrelGroup);
  e.barrelGroup = barrelGroup;

  for (const sx of [-0.58, 0.58]) {
    // Armored recessed naval gun port hood
    const portHood = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.44), darkMat);
    portHood.position.set(sx, 0.68, 1.38);
    portHood.rotation.x = -0.28;
    portHood.castShadow = true;
    e.turret.add(portHood);

    // Ribbed armored canvas/steel naval blast-bag mantlet
    const blastBag = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.52, 16), steelMat);
    blastBag.rotation.x = Math.PI / 2;
    blastBag.position.set(sx, 0.68, 1.66);
    blastBag.castShadow = true;
    e.turret.add(blastBag);

    // Heavy reinforced naval breech sleeve
    const breechJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.335, 1.34, 18), darkMat);
    breechJacket.rotation.x = Math.PI / 2;
    breechJacket.position.set(sx, 0.68, 2.32);
    breechJacket.castShadow = true;
    e.turret.add(breechJacket);

    // Long massive tapering 280mm naval gun barrel
    const navalBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.268, 4.18, 18), steelMat);
    navalBarrel.rotation.x = Math.PI / 2;
    navalBarrel.position.set(sx, 0.68, 4.58);
    navalBarrel.castShadow = true;
    barrelGroup.add(navalBarrel);

    // Clean naval muzzle ring lip + deep dark 280mm open bore
    const muzzleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.208, 0.18, 18), steelMat);
    muzzleRing.rotation.x = Math.PI / 2;
    muzzleRing.position.set(sx, 0.68, 6.62);
    barrelGroup.add(muzzleRing);

    const navalBore = new THREE.Mesh(new THREE.CircleGeometry(0.155, 16), boreMat);
    navalBore.position.set(sx, 0.68, 6.715);
    barrelGroup.add(navalBore);
  }

  // Central turret armored rangefinder/director slits & heavy roof hardware
  addRoofVentilator(e.turret, 0.0, 1.42, 0.64, 0.26, darkMat);
  addPeriscopeHood(e.turret, -0.72, 1.42, 0.68, 0, mainMat, darkMat, 1.25);
  addPeriscopeHood(e.turret, 0.72, 1.42, 0.68, 0, mainMat, darkMat, 1.25);
  addCircularHatch(e.turret, 0.66, 1.44, -0.34, 0.32, mainMat, darkMat, steelMat, 'y');
  addCircularHatch(e.turret, -0.66, 1.44, -0.34, 0.32, mainMat, darkMat, steelMat, 'y');

  for (const [lx, lz] of [[-1.02, 0.88], [1.02, 0.88], [-0.94, -1.58], [0.94, -1.58]]) {
    addLiftingHook(e.turret, lx, 1.42, lz, steelMat, Math.PI / 4, 1.32);
  }

  // Rear turret armored ammo-hoist / escape hatch
  const rearEscape = addCircularHatch(
    e.turret,
    0,
    0.7,
    -1.93,
    0.44,
    mainMat,
    darkMat,
    steelMat,
    '-z'
  );
  rearEscape.rotation.x = -Math.PI / 2 + 0.11;

  // --- TOWERING COMMAND RANGEFINDER / RADAR MAST ON ROOF ---
  const directorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.42, 14), darkMat);
  directorBase.position.set(0.0, 1.62, -1.22);
  e.turret.add(directorBase);

  // Naval stereoscopic director crossbar atop conning pedestal
  const directorBar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.28, 10), steelMat);
  directorBar.rotation.z = Math.PI / 2;
  directorBar.position.set(0.0, 1.88, -1.22);
  e.turret.add(directorBar);

  // Tall naval radar mast + Seetakt-style armored radar mattress array + crimson Feldmarschall pennant
  const radarPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 1.52, 8), steelMat);
  radarPost.position.set(0.0, 2.54, -1.22);
  radarPost.castShadow = true;
  e.turret.add(radarPost);

  const radarFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.06), steelMat);
  radarFrame.position.set(0.0, 2.74, -1.16);
  e.turret.add(radarFrame);

  for (let rx = -2; rx <= 2; rx++) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.58, 0.09), darkMat);
    vBar.position.set(rx * 0.25, 2.74, -1.14);
    e.turret.add(vBar);
  }
  for (let ry = -1; ry <= 1; ry++) {
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.035, 0.09), darkMat);
    hBar.position.set(0.0, 2.74 + ry * 0.19, -1.14);
    e.turret.add(hBar);
  }

  // Mast crossyard & crimson Feldmarschall command pennant
  const crossYard = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), steelMat);
  crossYard.rotation.z = Math.PI / 2;
  crossYard.position.set(0.0, 3.16, -1.22);
  e.turret.add(crossYard);

  const commandPennant = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.42, 0.98),
    makeStyledMaterial(0xd93829, { roughness: 0.62 })
  );
  commandPennant.position.set(0.0, 3.12, -1.72);
  e.turret.add(commandPennant);

  // Twin tall radio whip antennas on rear turret roof corners
  addWhipAntenna(e.turret, -0.94, 1.44, -1.64, 2.35);
  addWhipAntenna(e.turret, 0.94, 1.44, -1.64, 2.35);

  // Raised naval command cupola ring for Feldmarschall Bear (sized for normal-scale commander!)
  addCommanderCupola(e.turret, 0.0, 1.42, -0.26, 0.4, 0.24, darkMat, steelMat);

  // Muzzle centered neatly between the twin 280mm naval gun muzzles + exact left/right barrel muzzles!
  e.muzzle.position.set(0, 0.68, 6.76);
  e.turret.add(e.muzzle);

  e.twinMuzzles = [-0.58, 0.58].map((sx) => {
    const m = new THREE.Object3D();
    m.position.set(sx, 0.68, 6.76);
    e.turret.add(m);
    return m;
  });

  // Feldmarschall Bear at normal critter scale (0.96 * 1.42 = 1.36, matching Maus!) so the 1000t hull looks truly colossal!
  addCritterCommander(e.turret, 'marshal_bear', 0.96, 1.88, -0.26, 0);

  // Emphasize the colossal 1,000-ton Landkreuzer P. 1000 "Ratte" footprint
  // proportionally over the Maus & E 100 (both in 1:1 preview and in-game!)
  const ratteScale = new THREE.Group();
  ratteScale.scale.setScalar(1.42);
  while (e.root.children.length > 0) {
    ratteScale.add(e.root.children[0]);
  }
  e.root.add(ratteScale);
}
