import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';
import { createSideExtrudeGeo, createLoftedArmorGeo } from '../axis/shared.js';
import { addSovietRedStar, buildPlushSovietRabbit } from './shared.js';

// ============================================================================
// 2. SOVIET BT-7 MODEL 1937 LIGHT CAVALRY TANK
//    (TRUE NARROW/TALL 1.07:1 H:W PROPORTIONS, CONTINUOUS SCULPTED CHRISTIE
//     BOAT-NOSE GLACIS, CONICAL TURRET, KHABAROVSK REAR DECK & SIDE TOOLBOXES)
// ============================================================================

/**
 * Builds a high-poly watertight, outward-lit sculpted BufferGeometry for the
 * BT-7's continuous curved front glacis, steep driver's visor box, angled
 * flanking hull cheeks, and smooth circular-arc Christie boat-nose prow
 * (z = +0.76 -> +1.73).
 *
 * Geometry guarantees:
 * - Zero step/shelf between glacis and rounded nose (exact C1 tangent transition
 *   into a 12-segment circular prow arc of radius R = 0.14 centered at (1.59, 0.44)).
 * - Seamless flush weld to main hull rectangle (x = ±0.44, y = 0.30..1.10) at z = +0.76.
 * - Flanking hull cheeks taper smoothly inward from ±0.44 to ±0.22 with crisp
 *   welded armor crease edges against the smooth-shaded central glacis/prow sheet.
 */
function createBt7FrontNoseGeo() {
  const zc = 1.59;
  const yc = 0.44;
  const R = 0.14; // Bottom of arc = yc - R = 0.30 (tangent to flat belly!)

  // Exact upper tangent angle from visor base (z0 = 0.98, y0 = 0.88) to nose circle:
  const z0 = 0.98;
  const y0 = 0.88;
  const dzc = zc - z0;
  const dyc = y0 - yc;
  const dist = Math.hypot(dzc, dyc);
  const glacisSlopeAngle = Math.atan2(dyc, dzc) - Math.asin(R / dist); // ~25.07° below +Z
  const tangentAlpha = Math.PI / 2 - glacisSlopeAngle; // ~64.93° above +Z
  const glacisSlope = Math.tan(glacisSlopeAngle);

  // Longitudinal stations: { z, yTop, yBot, wTop, wBot }
  const stations = [
    { z: 0.76, yTop: 1.1, yBot: 0.3, wTop: 0.44, wBot: 0.44 }, // 0: Flush weld to main hull
    { z: 0.94, yTop: 1.1, yBot: 0.3, wTop: 0.34, wBot: 0.43 }, // 1: Front of roof / top of visor
    { z: 0.98, yTop: 0.88, yBot: 0.3, wTop: 0.31, wBot: 0.42 }, // 2: Base of visor / top of glacis
  ];

  // Unbroken sloped glacis stations from z = 0.98 up to z = 1.59 (6 slices)
  const glacisSlices = 6;
  for (let i = 1; i <= glacisSlices; i++) {
    const t = i / glacisSlices;
    const z = z0 + t * (zc - z0);
    const yTop = y0 - (z - z0) * glacisSlope;
    const wTop = 0.31 - 0.09 * t; // Tapers smoothly from ±0.31 -> ±0.22
    const wBot = 0.42 - 0.2 * Math.pow(t, 1.08); // Stays full near 1st road wheel, narrows to ±0.22
    stations.push({ z, yTop, yBot: 0.3, wTop, wBot });
  }

  // Smooth high-poly circular-arc Christie nose prow (12 angular slices: 90° -> 0°)
  const arcSlices = 12;
  for (let i = 1; i <= arcSlices; i++) {
    const alpha = (Math.PI / 2) * (1 - i / arcSlices);
    const z = zc + R * Math.cos(alpha);
    const yBot = yc - R * Math.sin(alpha);
    const yTop =
      alpha > tangentAlpha ? y0 - (z - z0) * glacisSlope : yc + R * Math.sin(alpha);
    stations.push({ z, yTop, yBot, wTop: 0.22, wBot: 0.22 });
  }

  // Snap exact front apex to prevent floating-point drift
  const last = stations[stations.length - 1];
  last.z = zc + R;
  last.yTop = yc;
  last.yBot = yc;

  const positions = [];
  const indices = [];

  const pushVert = (x, y, z) => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    return idx;
  };

  // Helper: adds a shared-vertex ribbon along an array of { w, y, z } centerline points.
  // Outward winding: (L0, L1, R1), (L0, R1, R0).
  const addCenterRibbon = (pts) => {
    const leftIds = [];
    const rightIds = [];
    for (const p of pts) {
      leftIds.push(pushVert(-p.w, p.y, p.z));
      rightIds.push(pushVert(p.w, p.y, p.z));
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const l0 = leftIds[i];
      const r0 = rightIds[i];
      const l1 = leftIds[i + 1];
      const r1 = rightIds[i + 1];
      indices.push(l0, l1, r1, l0, r1, r0);
    }
  };

  // 1) Roof transition strip (flat +Y face, crisp crease at visor top)
  addCenterRibbon([
    { w: stations[0].wTop, y: stations[0].yTop, z: stations[0].z },
    { w: stations[1].wTop, y: stations[1].yTop, z: stations[1].z },
  ]);

  // 2) Steep driver's front visor armor plate (crisp welded crease at top & bottom)
  addCenterRibbon([
    { w: stations[1].wTop, y: stations[1].yTop, z: stations[1].z },
    { w: stations[2].wTop, y: stations[2].yTop, z: stations[2].z },
  ]);

  // 3) ONE continuous smooth-shaded ribbon from top of glacis (station 2) down the
  //    unbroken slope, around the circular nose apex, and seamlessly back into the belly!
  const glacisAndNoseLoop = [];
  for (let i = 2; i < stations.length; i++) {
    glacisAndNoseLoop.push({ w: stations[i].wTop, y: stations[i].yTop, z: stations[i].z });
  }
  for (let i = stations.length - 2; i >= 0; i--) {
    glacisAndNoseLoop.push({ w: stations[i].wBot, y: stations[i].yBot, z: stations[i].z });
  }
  addCenterRibbon(glacisAndNoseLoop);

  // 4) Left (-X) & Right (+X) tapered flanking hull cheeks (split cleanly at station 2
  //    so upper driver-box side walls keep crisp welded armor lines against lower bow cheeks!)
  const addCheekSegment = (side, startIdx, endIdx) => {
    const topIds = [];
    const botIds = [];
    for (let i = startIdx; i <= endIdx; i++) {
      const st = stations[i];
      const tId = pushVert(side * st.wTop, st.yTop, st.z);
      topIds.push(tId);
      if (i === stations.length - 1) {
        botIds.push(tId); // Exact apex pinch on nose centerline
      } else {
        botIds.push(pushVert(side * st.wBot, st.yBot, st.z));
      }
    }
    const count = endIdx - startIdx;
    for (let k = 0; k < count; k++) {
      const t0 = topIds[k];
      const b0 = botIds[k];
      const t1 = topIds[k + 1];
      const b1 = botIds[k + 1];
      if (t1 === b1) {
        if (side > 0) indices.push(t0, t1, b0);
        else indices.push(t0, b0, t1);
      } else {
        if (side > 0) indices.push(t0, t1, b1, t0, b1, b0);
        else indices.push(t0, b1, t1, t0, b0, b1);
      }
    }
  };

  for (const side of [-1, 1]) {
    addCheekSegment(side, 0, 2); // Upper driver-compartment inward-angled cheek
    addCheekSegment(side, 2, stations.length - 1); // Lower tapered glacis & nose prow cheek
  }

  // 5) Watertight rear closure cap at z = 0.76 (facing -Z)
  const s0 = stations[0];
  const rTL = pushVert(-s0.wTop, s0.yTop, s0.z);
  const rTR = pushVert(s0.wTop, s0.yTop, s0.z);
  const rBR = pushVert(s0.wBot, s0.yBot, s0.z);
  const rBL = pushVert(-s0.wBot, s0.yBot, s0.z);
  indices.push(rTL, rTR, rBR, rTL, rBR, rBL);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a high-cut smoothly arched front mudguard sheet-metal profile (extruded across width).
 */
function createArchedFrontMudguardGeo(width) {
  const steps = 10;
  const thick = 0.042;
  const topPts = [];
  const botPts = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = 1.18 + t * 0.61; // z = +1.18 -> +1.79
    const y = 0.86 - 0.19 * Math.pow(t, 1.72); // Smooth downward arch stopping high over track
    topPts.push([z, y + thick * 0.5]);
    botPts.push([z, y - thick * 0.5]);
  }
  const profile = [...topPts, ...botPts.reverse()];
  return createSideExtrudeGeo(profile, width);
}

/**
 * Builds a solid curved inner mudguard cheek/splash plate connecting the inner edge
 * of each arched front mudguard down to the tapered lower hull cheek.
 */
function createInnerMudguardCheekGeo(side) {
  const steps = 8;
  const thick = 0.026;
  const positions = [];
  const indices = [];

  const pushVert = (x, y, z) => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    return idx;
  };

  // Sample along the arched mudguard inner edge (z = 1.18 -> 1.72)
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = 1.18 + t * 0.54;
    const tArch = (z - 1.18) / 0.61;
    const yTop = 0.855 - 0.19 * Math.pow(tArch, 1.72);
    const yBot = 0.54 - 0.04 * t; // Meets lower cheek neatly above front idler tube!
    const xTop = side * 0.435;
    const xBot = side * (0.39 - 0.04 * t);
    const dx = side * thick;

    // 4-corner solid cross-section at station i
    rings.push({
      oT: pushVert(xTop + dx * 0.35, yTop, z),
      iT: pushVert(xTop - dx * 0.65, yTop, z),
      iB: pushVert(xBot - dx * 0.65, yBot, z),
      oB: pushVert(xBot + dx * 0.35, yBot, z),
    });
  }

  const pushQuad = (a, b, c, d) => {
    if (side > 0) indices.push(a, b, c, a, c, d);
    else indices.push(a, c, b, a, d, c);
  };

  for (let i = 0; i < steps; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    // Outer face (+side), Inner face (-side), Top, Bottom
    pushQuad(r0.oT, r1.oT, r1.oB, r0.oB);
    pushQuad(r0.iB, r1.iB, r1.iT, r0.iT);
    pushQuad(r0.iT, r1.iT, r1.oT, r0.oT);
    pushQuad(r0.oB, r1.oB, r1.iB, r0.iB);
  }
  // Front & rear end caps
  const rf = rings[steps];
  const rb = rings[0];
  pushQuad(rf.oT, rf.iT, rf.iB, rf.oB);
  pushQuad(rb.iT, rb.oT, rb.oB, rb.iB);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/**
 * Builds an arched curved rear radiator cooling grate shell (z = -0.80 -> -1.25)
 * matching the BT-7 Model 1937 rear engine grille silhouette.
 */
function createBt7ArchedGrilleGeo(width, zStart, zEnd, yBase, archHeight, segs = 12) {
  const halfW = width * 0.5;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = zStart + (zEnd - zStart) * t;
    // Asymmetric arch: rises smoothly from front bay lip, crests around t=0.45, curves down to rear plate
    const arch = Math.sin(Math.PI * Math.pow(t, 0.88));
    const y = yBase + archHeight * arch;

    positions.push(-halfW, y, z);
    uvs.push(0, t);
    positions.push(halfW, y, z);
    uvs.push(1, t);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Outward (+Y / -Z) winding (z goes negative as i increases, so (a, c, d), (a, d, b) faces +Y!)
    indices.push(a, c, d, a, d, b);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a thin arched olive-green armor rib strip hugging the BT-7 rear mesh grille.
 */
function createBt7GrilleArchRibGeo(width, zStart, zEnd, yBase, archHeight, thick = 0.018, segs = 12) {
  const topPts = [];
  const botPts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = zStart + (zEnd - zStart) * t;
    const arch = Math.sin(Math.PI * Math.pow(t, 0.88));
    const y = yBase + archHeight * arch;
    topPts.push([z, y + thick]);
    botPts.push([z, y - 0.008]);
  }
  return createSideExtrudeGeo([...topPts, ...botPts.reverse()], width);
}

export function buildBt7Model() {
  const root = new THREE.Group();
  const hullPivot = new THREE.Group();
  root.add(hullPivot);

  const bodyMat = makeStyledMaterial(0x4d5d38, { roughness: 0.72, metalness: 0.18 });
  const darkOliveMat = makeStyledMaterial(0x3a472b, { roughness: 0.78, metalness: 0.22 });
  const steelMat = makeStyledMaterial(0x363b39, { roughness: 0.55, metalness: 0.48 });
  const rubberMat = makeStyledMaterial(0x1f2122, { roughness: 0.88, metalness: 0.08 });
  const meshMat = makeStyledMaterial(0x1d211b, { roughness: 0.92, metalness: 0.25 });
  const slitMat = makeStyledMaterial(0x121415, { roughness: 0.94 });
  const lensMat = makeStyledMaterial(0xf5e8b8, { roughness: 0.22, metalness: 0.35, emissive: 0x332b10 });

  // 1. NARROW CENTRAL HULL TUB (Width = 0.88, x = ±0.44, roof y = 1.10, high belly y = 0.30!)
  //    Meets the sculpted front glacis/nose seamlessly at z = +0.76, with authentic
  //    45° sloped bolted Khabarovsk rear engine-access armor plate at z = -1.70.
  const mainHullProfile = [
    [-1.7, 0.32], // Lower rear transom base
    [0.76, 0.3], // High flat Christie belly clearance (y = 0.30 visible between tracks!)
    [0.76, 1.1], // Flush seam to sculpted continuous front nose
    [-1.24, 1.1], // Flat main hull roof deck straight back to rear engine bulkhead
    [-1.7, 0.68], // Authentic Khabarovsk 45° sloped bolted rear engine-access armor plate
  ];
  const mainHull = new THREE.Mesh(createSideExtrudeGeo(mainHullProfile, 0.88), bodyMat);
  mainHull.castShadow = true;
  mainHull.receiveShadow = true;
  hullPivot.add(mainHull);

  // HIGH-POLY SCULPTED CONTINUOUS FRONT GLACIS, VISOR BOX & ROUNDED CHRISTIE BOAT-NOSE
  const frontNose = new THREE.Mesh(createBt7FrontNoseGeo(), bodyMat);
  frontNose.castShadow = true;
  frontNose.receiveShadow = true;
  hullPivot.add(frontNose);

  // Hinged rectangular driver's visor hatch + viewing slit + top lift loop on steep visor plate
  const driverHatch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.185, 0.032), darkOliveMat);
  driverHatch.position.set(0, 0.99, 0.962);
  driverHatch.rotation.x = -0.18;
  hullPivot.add(driverHatch);

  const driverSlit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.042), slitMat);
  driverSlit.position.set(0, 1.0, 0.968);
  driverSlit.rotation.x = -0.18;
  hullPivot.add(driverSlit);

  const visorHandle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 12, Math.PI), steelMat);
  visorHandle.position.set(0, 1.075, 0.958);
  visorHandle.rotation.x = Math.PI;
  hullPivot.add(visorHandle);

  // Subtle welded vertical plate seam strips flanking the driver's front armor plate
  for (const side of [-1, 1]) {
    const frontSeam = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.21, 0.018), darkOliveMat);
    frontSeam.position.set(side * 0.175, 0.99, 0.965);
    frontSeam.rotation.x = -0.18;
    hullPivot.add(frontSeam);
  }

  // Twin heavy horizontal tubular front idler/suspension crank housings projecting cleanly
  // outward from both sides of the curved lower Christie nose prow into the front idlers!
  for (const side of [-1, 1]) {
    const crankTube = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 0.3, 14), bodyMat);
    crankTube.rotation.z = Math.PI / 2;
    crankTube.position.set(side * 0.34, 0.44, 1.46);
    crankTube.castShadow = true;
    crankTube.receiveShadow = true;
    hullPivot.add(crankTube);

    const innerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.038, 12), darkOliveMat);
    innerCollar.rotation.z = Math.PI / 2;
    innerCollar.position.set(side * 0.24, 0.44, 1.46);
    hullPivot.add(innerCollar);

    const crankBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.065, 10), darkOliveMat);
    crankBoss.rotation.x = Math.PI / 2;
    crankBoss.position.set(side * 0.36, 0.44, 1.52);
    hullPivot.add(crankBoss);

    // Forged steel front recovery tow hooks mounted neatly on the lower sloped glacis
    const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.014, 6, 12, Math.PI * 1.35), steelMat);
    towHook.position.set(side * 0.175, 0.645, 1.5);
    towHook.rotation.y = side * 0.3;
    towHook.rotation.z = side * 0.52;
    hullPivot.add(towHook);

    // Small upper glacis tie-down loops (matching museum dead-front reference!)
    const tieLoop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 10, Math.PI), darkOliveMat);
    tieLoop.position.set(side * 0.095, 0.725, 1.32);
    tieLoop.rotation.x = 0.44;
    hullPivot.add(tieLoop);
  }

  // Single circular Soviet headlight mounted low beside the inner-front right mudguard (+X = viewer's left!)
  const lampMount = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.028, 0.04), darkOliveMat);
  lampMount.position.set(0.305, 0.68, 1.36);
  hullPivot.add(lampMount);

  const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.095, 14), darkOliveMat);
  lampBody.rotation.x = Math.PI / 2;
  lampBody.position.set(0.345, 0.71, 1.38);
  lampBody.castShadow = true;
  hullPivot.add(lampBody);

  const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), lensMat);
  lampLens.position.set(0.345, 0.71, 1.43);
  hullPivot.add(lampLens);

  // Riveted vertical hull side armor seam strips (scaled to ±0.44 hull above y = 0.86 fenders)
  for (const side of [-1, 1]) {
    for (const sz of [-0.95, -0.32, 0.34]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.23, 0.052), darkOliveMat);
      strip.position.set(side * 0.445, 0.98, sz);
      hullPivot.add(strip);
    }
  }

  // 2. STYLIZED BT-7 MODEL 1937 ENGINE DECK, ARCHED RADIATOR GRATE & TWIN EXHAUST PIPES
  //    Clean cartoon-realism surfaces matching the KV-2 and Axis roster (no noisy micro-mesh texture)
  const grateMat = makeStyledMaterial(0x20261d, { roughness: 0.9, metalness: 0.22 });
  grateMat.side = THREE.DoubleSide;
  const exhaustPipeMat = makeStyledMaterial(0x414d32, { roughness: 0.66, metalness: 0.34 });
  const sootBoreMat = makeStyledMaterial(0x281710, { roughness: 0.96, metalness: 0.12 });
  const tailLightMat = makeStyledMaterial(0x8e1f1c, { roughness: 0.3, metalness: 0.25, emissive: 0x220605 });

  //    a) Circular recessed cooling-fan intake + domed hub behind turret bustle (z = -0.48)
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 8, 20), darkOliveMat);
  fanRing.rotation.x = Math.PI / 2;
  fanRing.position.set(0, 1.114, -0.48);
  hullPivot.add(fanRing);

  const fanMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 18), meshMat);
  fanMesh.position.set(0, 1.109, -0.48);
  hullPivot.add(fanMesh);

  const fanHub = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 8), darkOliveMat);
  fanHub.scale.set(1, 0.44, 1);
  fanHub.position.set(0, 1.124, -0.48);
  hullPivot.add(fanHub);

  //    b) Left & right stepped side-facing radiator intake plenums flanking the fan deck
  for (const side of [-1, 1]) {
    const louverBox = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.062, 0.48), bodyMat);
    louverBox.position.set(side * 0.352, 1.131, -0.53);
    louverBox.castShadow = true;
    louverBox.receiveShadow = true;
    hullPivot.add(louverBox);

    const sideMesh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.044, 0.42), meshMat);
    sideMesh.position.set(side * 0.422, 1.13, -0.53);
    hullPivot.add(sideMesh);
  }

  //    c) Clean Stylized Arched Rear Cooling Grate (z = -0.80..-1.25) with 3 Chunky Arch Ribs
  const grilleRecess = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.44), meshMat);
  grilleRecess.position.set(0, 1.106, -1.025);
  hullPivot.add(grilleRecess);

  const archedGrille = new THREE.Mesh(
    createBt7ArchedGrilleGeo(0.64, -0.8, -1.25, 1.108, 0.088, 10),
    grateMat
  );
  archedGrille.receiveShadow = true;
  hullPivot.add(archedGrille);

  // Front & rear armored frame rails bordering the arched cooling grille
  const grilleFrontRail = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.028, 0.036), darkOliveMat);
  grilleFrontRail.position.set(0, 1.116, -0.8);
  hullPivot.add(grilleFrontRail);

  const grilleRearRail = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.028, 0.036), darkOliveMat);
  grilleRearRail.position.set(0, 1.112, -1.245);
  hullPivot.add(grilleRearRail);

  // Three clean olive-green arch divider ribs (center + outer bay frames) matching KV-2 visual simplicity
  const archRibGeo = createBt7GrilleArchRibGeo(0.036, -0.8, -1.25, 1.108, 0.088, 0.018, 10);
  for (const rx of [-0.275, 0, 0.275]) {
    const rib = new THREE.Mesh(archRibGeo, bodyMat);
    rib.position.x = rx;
    rib.castShadow = true;
    hullPivot.add(rib);
  }

  //    d) Two Compact Rounded-Top Outer Rear Corner Housings flanking the arched grille (x = ±0.375)
  for (const side of [-1, 1]) {
    const cornerBase = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.062, 0.45), bodyMat);
    cornerBase.position.set(side * 0.375, 1.132, -1.025);
    cornerBase.castShadow = true;
    cornerBase.receiveShadow = true;
    hullPivot.add(cornerBase);

    const cornerArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0575, 0.0575, 0.45, 14, 1, false, 0, Math.PI),
      bodyMat
    );
    cornerArch.rotation.x = Math.PI / 2;
    cornerArch.rotation.z = Math.PI / 2;
    cornerArch.position.set(side * 0.375, 1.163, -1.025);
    cornerArch.castShadow = true;
    hullPivot.add(cornerArch);

    const cornerCapRear = new THREE.Mesh(new THREE.CircleGeometry(0.057, 14, 0, Math.PI), darkOliveMat);
    cornerCapRear.rotation.y = Math.PI;
    cornerCapRear.position.set(side * 0.375, 1.163, -1.251);
    hullPivot.add(cornerCapRear);

    const cornerCapFront = new THREE.Mesh(new THREE.CircleGeometry(0.057, 14, 0, Math.PI), darkOliveMat);
    cornerCapFront.position.set(side * 0.375, 1.163, -0.799);
    hullPivot.add(cornerCapFront);
  }

  // Iconic Soviet rear convoy taillight mounted on the rear face of the left corner housing (Togliatti "112")
  const rearLightRim = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.022, 12), steelMat);
  rearLightRim.rotation.x = Math.PI / 2;
  rearLightRim.position.set(-0.375, 1.148, -1.26);
  hullPivot.add(rearLightRim);

  const rearLightLens = new THREE.Mesh(new THREE.CircleGeometry(0.024, 12), tailLightMat);
  rearLightLens.rotation.y = Math.PI;
  rearLightLens.position.set(-0.375, 1.148, -1.272);
  hullPivot.add(rearLightLens);

  //    e) TWO ICONIC STRAIGHT TWIN CYLINDRICAL EXHAUST PIPES (Togliatti "112" & Net-Maquettes "781")
  //       Projecting cleanly rearward & slightly upward (~3.5°) from the arched mesh bays over the sloped rear plate!
  for (const side of [-1, 1]) {
    const pipeGroup = new THREE.Group();
    pipeGroup.position.set(side * 0.195, 1.152, -1.04);
    pipeGroup.rotation.x = 0.055; // Slight authentic upward cant toward the open rear tip!
    hullPivot.add(pipeGroup);

    // Main thick cylindrical exhaust tailpipe (length 0.62 -> ends at z ≈ -1.66, aligned with rear hull lip)
    const pipeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.045, 0.62, 16), exhaustPipeMat);
    pipeTube.rotation.x = Math.PI / 2;
    pipeTube.position.set(0, 0, -0.31);
    pipeTube.castShadow = true;
    pipeTube.receiveShadow = true;
    pipeGroup.add(pipeTube);

    // Reinforced flange collar where pipe exits the rear cooling grille bulkhead
    const exitCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.05, 14), darkOliveMat);
    exitCollar.rotation.x = Math.PI / 2;
    exitCollar.position.set(0, 0, -0.2);
    pipeGroup.add(exitCollar);

    // Rolled lip rim & deep burnt-rust/soot hollow bore at open rear mouth
    const pipeRim = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.008, 8, 16), steelMat);
    pipeRim.position.set(0, 0, -0.62);
    pipeGroup.add(pipeRim);

    const pipeBore = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), sootBoreMat);
    pipeBore.rotation.y = Math.PI;
    pipeBore.position.set(0, 0, -0.621);
    pipeGroup.add(pipeBore);
  }

  //    f) Crisp bolted seam lip along the 45° sloped rear engine-access armor plate & lower transom
  const rearLip = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.035, 0.045), darkOliveMat);
  rearLip.position.set(0, 0.68, -1.705);
  hullPivot.add(rearLip);
  for (let bx = -0.36; bx <= 0.36; bx += 0.12) {
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.05), steelMat);
    bolt.position.set(bx, 0.7, -1.71);
    hullPivot.add(bolt);
  }

  // 3. NARROW CHRISTIE SUSPENSION (trackX = 0.56, trackW = 0.21 -> spans x = ±0.455..±0.665!)
  //    + HIGH-CUT CURVED ARCHED FRONT MUDGUARDS + INNER CHEEK PLATES + SLEEK SIDE TOOLBOXES!
  const wheels = [];
  const trackX = 0.56;
  const trackW = 0.21;
  const archedMudguardGeo = createArchedFrontMudguardGeo(0.27);

  for (const side of [-1, 1]) {
    const sx = side * trackX;
    const roadWheelZ = [-0.94, -0.26, 0.42, 1.08];
    for (const wz of roadWheelZ) {
      const wGroup = new THREE.Group();
      wGroup.position.set(sx, 0.34, wz);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, trackW * 0.82, 20), rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wGroup.add(tire);

      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, trackW * 0.88, 18), bodyMat);
      dish.rotation.z = Math.PI / 2;
      wGroup.add(dish);

      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), darkOliveMat);
      hub.scale.set(0.65, 1, 1);
      hub.position.x = side * (trackW * 0.45);
      wGroup.add(hub);

      hullPivot.add(wGroup);
      wheels.push(wGroup);
    }

    // Front idler wheel (aligned with tubular front suspension crank housing!)
    const idler = new THREE.Group();
    idler.position.set(sx, 0.48, 1.54);
    const idlerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, trackW * 0.8, 16), darkOliveMat);
    idlerRim.rotation.z = Math.PI / 2;
    idler.add(idlerRim);
    const idlerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, trackW * 0.92, 10), steelMat);
    idlerHub.rotation.z = Math.PI / 2;
    idler.add(idlerHub);
    hullPivot.add(idler);
    wheels.push(idler);

    // High rear drive sprocket
    const sprocket = new THREE.Group();
    sprocket.position.set(sx, 0.58, -1.52);
    const sprRim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, trackW * 0.84, 16), steelMat);
    sprRim.rotation.z = Math.PI / 2;
    sprocket.add(sprRim);
    const sprFace = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, trackW * 0.9, 12), darkOliveMat);
    sprFace.rotation.z = Math.PI / 2;
    sprocket.add(sprFace);
    hullPivot.add(sprocket);
    wheels.push(sprocket);

    // Track belt runs + rounded front idler wrap + crisp exposed front track grouser cleats
    const trackBot = new THREE.Mesh(new THREE.BoxGeometry(trackW, 0.055, 2.1), rubberMat);
    trackBot.position.set(sx, 0.028, 0.07);
    hullPivot.add(trackBot);

    const trackTop = new THREE.Mesh(new THREE.BoxGeometry(trackW, 0.055, 3.08), rubberMat);
    trackTop.position.set(sx, 0.75, 0.01);
    trackTop.rotation.x = 0.038;
    hullPivot.add(trackTop);

    const trackFront = new THREE.Mesh(new THREE.BoxGeometry(trackW, 0.055, 0.68), rubberMat);
    trackFront.position.set(sx, 0.195, 1.39);
    trackFront.rotation.x = -0.52;
    hullPivot.add(trackFront);

    // Curved front track nose wrapping tightly around front idler (exposed under high-cut mudguard!)
    const trackNoseWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, trackW, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.98),
      rubberMat
    );
    trackNoseWrap.rotation.z = Math.PI / 2;
    trackNoseWrap.position.set(sx, 0.48, 1.54);
    hullPivot.add(trackNoseWrap);

    // Chunky horizontal BT-7 track shoes/grousers across the exposed front track arc & lower run
    for (let g = 0; g < 5; g++) {
      const a = -0.65 + g * 0.34;
      const grouser = new THREE.Mesh(new THREE.BoxGeometry(trackW + 0.014, 0.028, 0.036), steelMat);
      grouser.position.set(sx, 0.48 + Math.sin(a) * 0.212, 1.54 + Math.cos(a) * 0.212);
      grouser.rotation.x = -a;
      hullPivot.add(grouser);
    }
    for (let g = 0; g < 3; g++) {
      const f = (g + 1) / 4;
      const grouser = new THREE.Mesh(new THREE.BoxGeometry(trackW + 0.014, 0.024, 0.038), steelMat);
      grouser.position.set(sx, 0.05 + f * 0.29, 1.14 + f * 0.5);
      grouser.rotation.x = -0.52;
      hullPivot.add(grouser);
    }

    const trackRear = new THREE.Mesh(new THREE.BoxGeometry(trackW, 0.055, 0.86), rubberMat);
    trackRear.position.set(sx, 0.245, -1.34);
    trackRear.rotation.x = 0.52;
    hullPivot.add(trackRear);

    // Main narrow side fenders (width 0.27 centered at x = ±0.57 -> outer edge ±0.705 -> total W = 1.41!)
    const sideFender = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.044, 2.7), bodyMat);
    sideFender.position.set(side * 0.57, 0.86, -0.17);
    sideFender.castShadow = true;
    sideFender.receiveShadow = true;
    hullPivot.add(sideFender);

    // High-cut curved arched front mudguard sweeping cleanly over the exposed front track
    const frontMudguard = new THREE.Mesh(archedMudguardGeo, bodyMat);
    frontMudguard.position.set(side * 0.57, 0, 0);
    frontMudguard.castShadow = true;
    frontMudguard.receiveShadow = true;
    hullPivot.add(frontMudguard);

    // Inner front mudguard cheek/splash plate connecting mudguard down to tapered hull cheek
    const innerCheek = new THREE.Mesh(createInnerMudguardCheekGeo(side), darkOliveMat);
    innerCheek.castShadow = true;
    innerCheek.receiveShadow = true;
    hullPivot.add(innerCheek);

    // Narrow sleek Khabarovsk side fender stowage toolboxes (width 0.16 at x = ±0.58) + hinged lid & latches
    const toolBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.135, 1.04), darkOliveMat);
    toolBox.position.set(side * 0.58, 0.95, -0.08);
    toolBox.castShadow = true;
    toolBox.receiveShadow = true;
    hullPivot.add(toolBox);

    const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.026, 1.06), bodyMat);
    boxLid.position.set(side * 0.58, 1.028, -0.08);
    hullPivot.add(boxLid);

    for (const lz of [-0.4, -0.08, 0.24]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.038, 0.03), steelMat);
      latch.position.set(side * 0.67, 1.018, lz);
      hullPivot.add(latch);
    }

    // Secondary compact rear fender jack/stowage box on right, pioneer tool bar on left
    if (side > 0) {
      const jackBox = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.38), darkOliveMat);
      jackBox.position.set(0.58, 0.93, -0.94);
      jackBox.castShadow = true;
      hullPivot.add(jackBox);
    } else {
      const toolBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 6), steelMat);
      toolBar.rotation.x = Math.PI / 2;
      toolBar.position.set(-0.58, 0.905, -0.96);
      hullPivot.add(toolBar);
    }

    const rearMudguard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.042, 0.38), darkOliveMat);
    rearMudguard.position.set(side * 0.57, 0.78, -1.66);
    rearMudguard.rotation.x = -0.45;
    hullPivot.add(rearMudguard);
  }

  // 4. SLEEK MODEL 1937 CONICAL TURRET (SCALED TO NARROW ±0.44 HULL; H:W = 1.51 : 1.41 = 1.07:1!)
  //    Height = 0.41, length ≈ 1.03 (~1 : 2.5 height-to-length ratio), clear gap before rear fan dome!
  const turret = new THREE.Group();
  turret.position.set(0, 1.1, 0.36);
  hullPivot.add(turret);

  const coneTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.38, 0.41, 24), bodyMat);
  coneTurret.position.set(0, 0.205, 0.04);
  coneTurret.castShadow = true;
  coneTurret.receiveShadow = true;
  turret.add(coneTurret);

  // Sleek low-profile sloped rear bustle overhang (bustle bottom ±0.30 / top ±0.25)
  const bustleBot = [
    [-0.3, -0.54],
    [0.3, -0.54],
    [0.35, 0.0],
    [-0.35, 0.0],
  ];
  const bustleTop = [
    [-0.25, -0.47],
    [0.25, -0.47],
    [0.29, 0.0],
    [-0.29, 0.0],
  ];
  const bustle = new THREE.Mesh(createLoftedArmorGeo(bustleBot, bustleTop, 0.4), bodyMat);
  bustle.position.y = 0.01;
  bustle.castShadow = true;
  bustle.receiveShadow = true;
  turret.add(bustle);

  const bustleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.4, 16), bodyMat);
  bustleCap.scale.set(1, 1, 0.34);
  bustleCap.position.set(0, 0.21, -0.51);
  turret.add(bustleCap);

  // Authentic Khabarovsk Rear Turret Bustle DT Machine Gun in Spherical Ball Mount
  const rearBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), darkOliveMat);
  rearBall.position.set(0, 0.22, -0.59);
  turret.add(rearBall);
  const rearMg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.25, 8), steelMat);
  rearMg.rotation.x = Math.PI / 2;
  rearMg.position.set(0, 0.22, -0.71);
  turret.add(rearMg);

  // Soviet Red Stars on both sides of the conical turret + vision slits & pistol ports
  for (const side of [-1, 1]) {
    const star = addSovietRedStar(turret, side * 0.355, 0.22, 0.11, 0.18, side > 0 ? 'right' : 'left');
    star.rotation.z = side * 0.17;

    const sideSlit = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.1), slitMat);
    sideSlit.position.set(side * 0.335, 0.27, -0.1);
    turret.add(sideSlit);

    const pistolPort = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.036, 10), slitMat);
    pistolPort.rotation.z = Math.PI / 2;
    pistolPort.position.set(side * 0.345, 0.17, -0.1);
    turret.add(pistolPort);
  }

  // Twin front roof PT-1 periscope domes + rear ventilator + open commander hatch
  const periscopeL = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.068, 12), darkOliveMat);
  periscopeL.position.set(-0.145, 0.442, 0.14);
  turret.add(periscopeL);

  const periscopeR = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.062, 12), darkOliveMat);
  periscopeR.position.set(0.145, 0.438, 0.14);
  turret.add(periscopeR);

  const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.048, 12), darkOliveMat);
  ventCap.position.set(0, 0.434, -0.35);
  turret.add(ventCap);

  const hatchRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 8, 18), darkOliveMat);
  hatchRim.rotation.x = Math.PI / 2;
  hatchRim.position.set(0.02, 0.42, -0.05);
  turret.add(hatchRim);

  const openLid = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.028, 16), darkOliveMat);
  openLid.position.set(0.02, 0.515, -0.22);
  openLid.rotation.x = 1.18;
  turret.add(openLid);

  // 5. Bulbous Cast Front Gun Mantlet (width 0.38) + Stepped 45mm 20-K L/46 Cannon
  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.22), darkOliveMat);
  mantlet.position.set(0, 0.22, 0.39);
  mantlet.castShadow = true;
  turret.add(mantlet);

  const mantletCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.37, 16), darkOliveMat);
  mantletCyl.rotation.z = Math.PI / 2;
  mantletCyl.position.set(0, 0.22, 0.48);
  turret.add(mantletCyl);

  const coaxPort = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.1, 8), steelMat);
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(-0.115, 0.23, 0.56);
  turret.add(coaxPort);

  const sightPort = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8), slitMat);
  sightPort.rotation.x = Math.PI / 2;
  sightPort.position.set(0.115, 0.23, 0.58);
  turret.add(sightPort);

  const barrelGroup = new THREE.Group();
  turret.add(barrelGroup);

  const breechStep = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.066, 0.3, 12), darkOliveMat);
  breechStep.rotation.x = Math.PI / 2;
  breechStep.position.set(0, 0.22, 0.65);
  breechStep.castShadow = true;
  barrelGroup.add(breechStep);

  // Historic 45mm 20-K L/46 exposed length ≈ 1.63 m (0.985 u = 28.7% of 5.66 m hull, muzzle stops just past front nose!)
  const mainTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.73, 12), bodyMat);
  mainTube.rotation.x = Math.PI / 2;
  mainTube.position.set(0, 0.22, 1.165);
  mainTube.castShadow = true;
  barrelGroup.add(mainTube);

  const muzzleLip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.039, 0.045, 12), steelMat);
  muzzleLip.rotation.x = Math.PI / 2;
  muzzleLip.position.set(0, 0.22, 1.55);
  barrelGroup.add(muzzleLip);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.22, 1.6);
  turret.add(muzzle);

  // 6. Adorable Plush Soviet Rabbit Commander popping out of the narrow conical BT-7 hatch!
  const rabbitHead = buildPlushSovietRabbit();
  rabbitHead.position.set(0.02, 0.64, -0.04);
  rabbitHead.scale.setScalar(0.72);
  turret.add(rabbitHead);

  return {
    root,
    hullPivot,
    turret,
    barrelGroup,
    muzzle,
    wheels,
    rabbitHead,
  };
}
