import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';
import { createSideExtrudeGeo } from '../axis/shared.js';
import { addSovietRedStar } from './shared.js';

let _il2UpperWingTex = null;

/**
 * Dedicated 1024Ã—256 WWII Soviet VVS upper-wing skin texture:
 * Authentic sweeping AMT-4 green / AMT-6 dark-green camo bands, riveted wing panel & flap lines,
 * plus crisp white-bordered Soviet Red Stars baked directly onto BOTH outer wings (zero z-fighting!).
 */
function getIl2UpperWingTexture() {
  if (_il2UpperWingTex) return _il2UpperWingTex;
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Base coat: VVS AMT-4 Soviet Forest Olive Green
  ctx.fillStyle = '#475e31';
  ctx.fillRect(0, 0, w, h);

  // Broad sweeping diagonal Soviet AMT-6 charcoal-black-green disruptive camo bands
  ctx.fillStyle = '#252d22';
  const drawBand = (x0, x1) => {
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x1, 0);
    ctx.bezierCurveTo(x1 + 55, h * 0.35, x1 - 45, h * 0.65, x1 + 25, h);
    ctx.lineTo(x0 + 25, h);
    ctx.bezierCurveTo(x0 - 45, h * 0.65, x0 + 55, h * 0.35, x0, 0);
    ctx.closePath();
    ctx.fill();
  };
  drawBand(40, 175);
  drawBand(285, 435);
  drawBand(585, 735);
  drawBand(845, 975);

  // Riveted wing rib & control-surface panel lines
  ctx.strokeStyle = 'rgba(14, 18, 12, 0.32)';
  ctx.lineWidth = 2;
  for (let x = 64; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  // Aileron & flap hinge line near trailing edge
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.lineTo(w, h * 0.72);
  ctx.stroke();

  // Crisp white-bordered Soviet Red Stars painted directly onto BOTH outer wings (x = Â±3.05, z = +0.26)
  const drawWingStar = (cx, cy, rOut) => {
    const trace = (rO, rI) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? rO : rI;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    trace(rOut, rOut * 0.4);
    ctx.fillStyle = '#a61c18';
    ctx.fill();
    trace(rOut * 0.93, rOut * 0.37);
    ctx.fillStyle = '#f5f1e4';
    ctx.fill();
    trace(rOut * 0.78, rOut * 0.31);
    ctx.fillStyle = '#d62621';
    ctx.fill();
  };

  drawWingStar(w * 0.165, h * 0.56, 56);
  drawWingStar(w * 0.835, h * 0.56, 56);

  _il2UpperWingTex = new THREE.CanvasTexture(canvas);
  _il2UpperWingTex.colorSpace = THREE.SRGBColorSpace;
  return _il2UpperWingTex;
}

let _il2VvsCamoTex = null;

/**
 * Authentic WWII Soviet VVS (NKAP 1941â€“1943) aircraft upper camouflage:
 * Broad, flowing diagonal/sweeping bands of Soviet AMT-4 Forest Olive Green
 * and AMT-6 Charcoal Green-Black with crisp riveted aluminum panel lines.
 * (Pure Soviet VVS scheme â€” NO German blotchy spots!)
 */
function getIl2VvsCamoTexture() {
  if (_il2VvsCamoTex) return _il2VvsCamoTex;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base coat: VVS AMT-4 Soviet Tractor/Forest Olive Green
  ctx.fillStyle = '#475e31';
  ctx.fillRect(0, 0, size, size);

  // Broad sweeping diagonal Soviet AMT-6 charcoal-black-green disruptive bands
  ctx.fillStyle = '#252d22';
  const drawBand = (yStart, yEnd, waveAmp, phase) => {
    ctx.beginPath();
    ctx.moveTo(0, yStart);
    for (let x = 0; x <= size; x += 32) {
      const y = yStart + Math.sin((x / size) * Math.PI * 2 + phase) * waveAmp + (x / size) * 60;
      ctx.lineTo(x, y);
    }
    for (let x = size; x >= 0; x -= 32) {
      const y = yEnd + Math.sin((x / size) * Math.PI * 2 + phase + 0.6) * waveAmp + (x / size) * 60;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawBand(-40, 88, 22, 0.3);
  drawBand(195, 310, 26, 2.2);
  drawBand(420, 540, 20, 4.1);

  // Subtle lighter AMT-4 sun-faded olive sheen along panel centers
  ctx.fillStyle = 'rgba(104, 132, 68, 0.16)';
  ctx.fillRect(0, 110, size, 70);
  ctx.fillRect(0, 330, size, 65);

  // Crisp riveted aircraft skin panel lines
  ctx.strokeStyle = 'rgba(14, 18, 12, 0.28)';
  ctx.lineWidth = 1.6;
  for (let p = 64; p < size; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  _il2VvsCamoTex = new THREE.CanvasTexture(canvas);
  _il2VvsCamoTex.colorSpace = THREE.SRGBColorSpace;
  _il2VvsCamoTex.wrapS = THREE.RepeatWrapping;
  _il2VvsCamoTex.wrapT = THREE.RepeatWrapping;
  return _il2VvsCamoTex;
}

// ============================================================================
// 3. SOVIET ILYUSHIN IL-2M3 "SHTURMOVIK" (TRUE TOP/BOTTOM VVS SPLIT, SEAMLESS
//    3-VIEW WING PLANFORM, SLEEK CANOPY & TRUE 1:1 SCALE VS KV-2: 8.85 Ã— 7.05)
// ============================================================================

/**
 * Helper: splits any non-indexed BufferGeometry cleanly by world-space Y into
 * Group 0 (upper VVS camo, y >= splitY) and Group 1 (lower AMT-7 sky-blue, y < splitY),
 * assigning clean top-down planar UVs so Soviet VVS camo wraps seamlessly!
 */
function buildTopBottomSplitMesh(geo, upperMat, lowerMat, splitY = -0.04, uvScale = 0.22, uvMapper = null) {
  const nonIdx = geo.index ? geo.toNonIndexed() : geo.clone();
  nonIdx.computeVertexNormals();
  const pos = nonIdx.attributes.position;
  const triCount = pos.count / 3;

  const upperVerts = [];
  const lowerVerts = [];
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const cy = (pos.getY(i0) + pos.getY(i0 + 1) + pos.getY(i0 + 2)) / 3;
    const target = cy >= splitY ? upperVerts : lowerVerts;
    for (let k = 0; k < 3; k++) {
      target.push(pos.getX(i0 + k), pos.getY(i0 + k), pos.getZ(i0 + k));
    }
  }

  const combined = new Float32Array(upperVerts.length + lowerVerts.length);
  combined.set(upperVerts, 0);
  combined.set(lowerVerts, upperVerts.length);

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.BufferAttribute(combined, 3));
  outGeo.computeVertexNormals();

  // Clean planar XZ UVs (or custom exact 0..1 wing UVs) so VVS camo & wing Red Stars align seamlessly!
  const outPos = outGeo.attributes.position;
  const uvs = new Float32Array(outPos.count * 2);
  for (let i = 0; i < outPos.count; i++) {
    if (uvMapper) {
      const [u, v] = uvMapper(outPos.getX(i), outPos.getZ(i));
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    } else {
      uvs[i * 2] = outPos.getX(i) * uvScale + 0.5;
      uvs[i * 2 + 1] = outPos.getZ(i) * uvScale + 0.5;
    }
  }
  outGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const upperCount = upperVerts.length / 3;
  const lowerCount = lowerVerts.length / 3;
  outGeo.clearGroups();
  outGeo.addGroup(0, upperCount, 0);
  outGeo.addGroup(upperCount, lowerCount, 1);

  const mesh = new THREE.Mesh(outGeo, [upperMat, lowerMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildIl2ShturmovikModel() {
  const root = new THREE.Group();
  const airframe = new THREE.Group();
  root.add(airframe);

  // Authentic Soviet VVS AMT-4/AMT-6 upper camo + AMT-7 sky-blue underside
  const camoUpperMat = new THREE.MeshStandardMaterial({
    map: getIl2VvsCamoTexture(),
    roughness: 0.68,
    metalness: 0.18,
  });
  const oliveMat = makeStyledMaterial(0x455a2f, { roughness: 0.7, metalness: 0.16 });
  const skyBlueMat = makeStyledMaterial(0x7caac6, { roughness: 0.62, metalness: 0.12 });
  const darkMetalMat = makeStyledMaterial(0x282c2e, { roughness: 0.45, metalness: 0.62 });
  const canopyGlassMat = makeStyledMaterial(0x88bfd6, {
    roughness: 0.14,
    metalness: 0.45,
    transparent: true,
    opacity: 0.84,
  });
  const propYellowMat = makeStyledMaterial(0xf2c94c, { roughness: 0.4, metalness: 0.25 });
  const rubberMat = makeStyledMaterial(0x1b1d1e, { roughness: 0.9 });

  // 1. TRUE 1:1 SCALE FUSELAGE (Length 7.05 units = 11.65m at 1.65 m/unit vs KV-2!)
  //    Nose tip z = +3.30, Tail tip z = -3.75; strictly split TOP = VVS Camo, BOTTOM = AMT-7 Sky Blue!
  const fuseProfile = [
    [0.01, -3.74],
    [0.13, -3.52],
    [0.22, -2.68],
    [0.34, -1.52],
    [0.45, -0.35],
    [0.51, 0.72],
    [0.48, 1.78],
    [0.37, 2.5],
    [0.24, 2.86],
    [0.01, 2.92],
  ];
  const lathePts = fuseProfile.map(([r, z]) => new THREE.Vector2(r, z));
  const rawFuseGeo = new THREE.LatheGeometry(lathePts, 28);
  rawFuseGeo.rotateX(Math.PI / 2); // Axis along +Z!
  rawFuseGeo.scale(0.84, 1.04, 1.0);
  // Mathematically guaranteed TOP (y >= -0.05) = Soviet VVS Camo, BOTTOM (y < -0.05) = AMT-7 Sky Blue!
  const fuselage = buildTopBottomSplitMesh(rawFuseGeo, camoUpperMat, skyBlueMat, -0.05, 0.2);
  airframe.add(fuselage);

  // Under-chin armored radiator scoop slung strictly on the underside (AMT-7 Sky Blue!)
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 1.18), skyBlueMat);
  radiator.position.set(0, -0.52, 1.32);
  radiator.castShadow = true;
  airframe.add(radiator);
  const radMouth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.08), darkMetalMat);
  radMouth.position.set(0, -0.53, 1.9);
  airframe.add(radMouth);
  const radSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.026, 0.1), skyBlueMat);
  radSplitter.position.set(0, -0.53, 1.91);
  airframe.add(radSplitter);

  // Dorsal carburettor intake scoop on upper nose cowling
  const dorsalScoop = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.095, 0.54), oliveMat);
  dorsalScoop.position.set(0, 0.49, 1.66);
  airframe.add(dorsalScoop);

  // 6 short Mikulin AM-38 exhaust stubs along each upper cowling flank
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.14, 6), darkMetalMat);
      stub.rotation.z = side * 1.18;
      stub.rotation.x = -0.35;
      stub.position.set(side * 0.4, 0.17, 1.24 + i * 0.2);
      airframe.add(stub);
    }
  }

  // 2. Pointed Nose Spinner + Spinning 3-Blade Paddle Propeller (3.60m -> diameter 2.18 units!)
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.255, 0.62, 18), oliveMat);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.set(0, 0.01, 3.12);
  spinner.castShadow = true;
  airframe.add(spinner);

  const propHub = new THREE.Group();
  propHub.position.set(0, 0.01, 3.0);
  airframe.add(propHub);

  for (let b = 0; b < 3; b++) {
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.z = (b * Math.PI * 2) / 3;

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.028), darkMetalMat);
    blade.position.y = 0.54;
    blade.rotation.y = 0.25;
    bladeWrap.add(blade);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.03), propYellowMat);
    tip.position.y = 1.02;
    tip.rotation.y = 0.25;
    bladeWrap.add(tip);

    propHub.add(bladeWrap);
  }

  const propDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.08, 24),
    new THREE.MeshBasicMaterial({
      color: 0x222628,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  propDisc.position.z = 0.02;
  propHub.add(propDisc);

  const propTipRing = new THREE.Mesh(
    new THREE.RingGeometry(0.99, 1.08, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf4cc48,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  propTipRing.position.z = 0.025;
  propHub.add(propTipRing);

  // 3. SEAMLESS TRUE IL-2M3 "ARROW-WING" PLANFORM -- STRUCTURED 3D AIRFOIL MESH (8.85 x 7.05)
  //    - Built via strictly mirror-symmetric spanwise airfoil cross-section stations from -halfSpan to +halfSpan
  //    - Zero ExtrudeGeometry / earcut triangulation artifacts across the trailing-edge sweep break!
  //    - Straight center chord out to x = +/-1.56 (LE z = +1.34, TE z = -0.56)
  //    - Outer LE sweeps sharply BACKWARD (~15 deg) from (+/-1.56, +1.34) to (+/-3.98, +0.52)
  //    - Outer TE sweeps gently BACKWARD (~2.5 deg) from (+/-1.56, -0.56) to (+/-3.98, -0.66)
  //    - C1-continuous high-res elliptical rounded wingtips out to +/-4.425 + smooth 4.7 deg upward outer dihedral!
  const halfSpan = 4.425;
  const centerHalf = 1.56;
  const tipStart = 3.98;
  const tipLen = halfSpan - tipStart;
  const chordSteps = 12;
  const tipSteps = 10;

  // Strictly symmetric positive half-span stations, mirrored across x = 0
  const posStations = [0, 0.52, 1.04, centerHalf, 2.165, 2.77, 3.375, tipStart];
  for (let j = 1; j <= tipSteps; j++) {
    const theta = (j / tipSteps) * (Math.PI / 2);
    posStations.push(tipStart + tipLen * Math.sin(theta));
  }
  const stations = [];
  for (let i = posStations.length - 1; i >= 1; i--) stations.push(-posStations[i]);
  for (let i = 0; i < posStations.length; i++) stations.push(posStations[i]);

  // C1-continuous elliptical tip constants matching outer LE & TE slopes exactly at |x| = tipStart
  const slopeLe = (0.52 - 1.34) / (tipStart - centerHalf);
  const slopeTe = (-0.66 - -0.56) / (tipStart - centerHalf);
  const zMid0 = (0.52 + -0.66) * 0.5;
  const halfChord0 = (0.52 - -0.66) * 0.5;
  const tipSweepA = 0.5 * (slopeLe + slopeTe) * tipLen;
  const tipTaperB = 0.5 * (slopeLe - slopeTe) * tipLen;
  const rootThickness = 0.205;
  const baseTipThickness = rootThickness * (1 - 0.42 * (tipStart / halfSpan));

  const getStationParams = (absX) => {
    const dihedralY = absX > centerHalf ? (absX - centerHalf) * 0.082 : 0;
    if (absX <= centerHalf) {
      return {
        zLe: 1.34,
        zTe: -0.56,
        thickness: rootThickness * (1 - 0.42 * (absX / halfSpan)),
        dihedralY,
      };
    }
    if (absX <= tipStart) {
      const t = (absX - centerHalf) / (tipStart - centerHalf);
      return {
        zLe: 1.34 + (0.52 - 1.34) * t,
        zTe: -0.56 + (-0.66 - -0.56) * t,
        thickness: rootThickness * (1 - 0.42 * (absX / halfSpan)),
        dihedralY,
      };
    }
    const u = Math.min(1, (absX - tipStart) / tipLen);
    const c = Math.sqrt(Math.max(0, 1 - u * u));
    const zMid = zMid0 + tipSweepA * u;
    const halfChord = (halfChord0 + tipTaperB * u) * c;
    return {
      zLe: zMid + halfChord,
      zTe: zMid - halfChord,
      thickness: baseTipThickness * c,
      dihedralY,
    };
  };

  // Cosine-clustered chord samples [0..1] for smooth rounded LE and crisp TE
  const chordFracs = [];
  const airfoilYt = [];
  const airfoilYc = [];
  for (let k = 0; k <= chordSteps; k++) {
    const s = 0.5 * (1 - Math.cos((Math.PI * k) / chordSteps));
    chordFracs.push(s);
    // Modified NACA 4-digit thickness half-profile (closes cleanly to 0 at s = 1)
    const yt =
      5 *
      (0.2969 * Math.sqrt(s) -
        0.126 * s -
        0.3516 * s * s +
        0.2843 * s * s * s -
        0.1036 * s * s * s * s);
    airfoilYt.push(k === 0 || k === chordSteps ? 0 : yt);
    // Gentle Clark-YH style upper camber with flatter underside
    airfoilYc.push(0.16 * 4 * s * (1 - s));
  }

  const positions = [];
  const uvs = [];
  const pushVertex = (x, y, z) => {
    positions.push(x, y, z);
    uvs.push((x + halfSpan) / (halfSpan * 2), (z + 0.66) / 2.0);
  };

  // Vertex 0: Left wingtip apex (-halfSpan)
  const tipApex = getStationParams(halfSpan);
  const leftTipIdx = 0;
  pushVertex(-halfSpan, tipApex.dihedralY, tipApex.zLe);

  // Interior span stations (index 1 .. stations.length - 2)
  // Per station layout: [LE (shared), upper 1..N, lower 1..N] -> 1 + 2*N vertices
  const interiorCount = stations.length - 2;
  const stride = 1 + 2 * chordSteps;
  const upperVert = (sIdx, k) => 1 + sIdx * stride + (k === 0 ? 0 : k);
  const lowerVert = (sIdx, k) => 1 + sIdx * stride + (k === 0 ? 0 : chordSteps + k);

  for (let sIdx = 0; sIdx < interiorCount; sIdx++) {
    const x = stations[sIdx + 1];
    const { zLe, zTe, thickness, dihedralY } = getStationParams(Math.abs(x));
    const chord = zLe - zTe;

    // Shared Leading Edge vertex (k = 0) for seamless rounded LE shading
    pushVertex(x, dihedralY, zLe);

    // Upper surface vertices (k = 1 .. chordSteps)
    for (let k = 1; k <= chordSteps; k++) {
      const z = zLe - chord * chordFracs[k];
      const y = dihedralY + thickness * (airfoilYc[k] + airfoilYt[k]);
      pushVertex(x, y, z);
    }

    // Lower surface vertices (k = 1 .. chordSteps; separate TE vertex keeps trailing edge crisp)
    for (let k = 1; k <= chordSteps; k++) {
      const z = zLe - chord * chordFracs[k];
      const y = dihedralY + thickness * (airfoilYc[k] - airfoilYt[k]);
      pushVertex(x, y, z);
    }
  }

  // Last vertex: Right wingtip apex (+halfSpan)
  const rightTipIdx = 1 + interiorCount * stride;
  pushVertex(halfSpan, tipApex.dihedralY, tipApex.zLe);

  const upperIndices = [];
  const lowerIndices = [];

  // Left elliptical tip fan (leftTipIdx -> first interior station)
  for (let k = 0; k < chordSteps; k++) {
    upperIndices.push(leftTipIdx, upperVert(0, k), upperVert(0, k + 1));
    lowerIndices.push(leftTipIdx, lowerVert(0, k + 1), lowerVert(0, k));
  }

  // Main wing & tip quads with strictly mirror-symmetric diagonal orientation across x = 0
  for (let sIdx = 0; sIdx < interiorCount - 1; sIdx++) {
    const xMid = 0.5 * (stations[sIdx + 1] + stations[sIdx + 2]);
    const isLeft = xMid < 0;
    for (let k = 0; k < chordSteps; k++) {
      const u00 = upperVert(sIdx, k);
      const u10 = upperVert(sIdx + 1, k);
      const u11 = upperVert(sIdx + 1, k + 1);
      const u01 = upperVert(sIdx, k + 1);
      if (isLeft) {
        upperIndices.push(u00, u10, u01, u10, u11, u01);
      } else {
        upperIndices.push(u00, u10, u11, u00, u11, u01);
      }

      const l00 = lowerVert(sIdx, k);
      const l10 = lowerVert(sIdx + 1, k);
      const l11 = lowerVert(sIdx + 1, k + 1);
      const l01 = lowerVert(sIdx, k + 1);
      if (isLeft) {
        lowerIndices.push(l00, l01, l10, l10, l01, l11);
      } else {
        lowerIndices.push(l00, l11, l10, l00, l01, l11);
      }
    }
  }

  // Right elliptical tip fan (last interior station -> rightTipIdx)
  const lastInterior = interiorCount - 1;
  for (let k = 0; k < chordSteps; k++) {
    upperIndices.push(upperVert(lastInterior, k), rightTipIdx, upperVert(lastInterior, k + 1));
    lowerIndices.push(lowerVert(lastInterior, k), lowerVert(lastInterior, k + 1), rightTipIdx);
  }

  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  wingGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  wingGeo.setIndex(upperIndices.concat(lowerIndices));
  wingGeo.clearGroups();
  wingGeo.addGroup(0, upperIndices.length, 0);
  wingGeo.addGroup(upperIndices.length, lowerIndices.length, 1);
  wingGeo.computeVertexNormals();

  const wingUpperMat = new THREE.MeshStandardMaterial({
    map: getIl2UpperWingTexture(),
    roughness: 0.68,
    metalness: 0.18,
  });
  const wingMesh = new THREE.Mesh(wingGeo, [wingUpperMat, skyBlueMat]);
  wingMesh.castShadow = true;
  wingMesh.receiveShadow = true;
  wingMesh.position.y = -0.17;
  airframe.add(wingMesh);

  // Underwing Gear Pods + Twin 23mm VYa-23 Cannons + 4Ã— RS-82 Rockets!
  for (const side of [-1, 1]) {

    // Signature Il-2 Teardrop Underwing Landing Gear Nacelle (sky-blue underside fairing!)
    const podGroup = new THREE.Group();
    podGroup.position.set(side * centerHalf, -0.32, 0.72);
    const podBody = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), skyBlueMat);
    podBody.scale.set(0.9, 0.92, 3.65);
    podBody.castShadow = true;
    podGroup.add(podBody);

    // Semi-retracted tire peeking slightly out underneath
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.11, 14), rubberMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, -0.15, 0.12);
    podGroup.add(wheel);
    airframe.add(podGroup);

    // Twin 23mm VYa-23 wing cannon barrel protruding cleanly outboard of gear pod
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 0.96, 8), darkMetalMat);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(side * 2.15, -0.13, 1.38);
    cannon.castShadow = true;
    airframe.add(cannon);

    // 2 Underwing RS-82 Rockets on launch rails per wing
    for (const rx of [2.56, 3.0]) {
      const rY = -0.22 + (rx - centerHalf) * 0.082;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, 0.64), darkMetalMat);
      rail.position.set(side * rx, rY, 0.36);
      airframe.add(rail);
      const rkt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.58, 8), oliveMat);
      rkt.rotation.x = Math.PI / 2;
      rkt.position.set(side * rx, rY - 0.055, 0.4);
      airframe.add(rkt);
    }
  }

  // 4. SLEEK, ACCURATELY SCALED ARMORED IL-2M3 CANOPY (Matches 3-view & takeoff photo!)
  //    Much slimmer (width 0.35) & lower (peak y = 0.72 vs old 0.88) blending cleanly into rear turtledeck!
  const canopyProfile = [
    [-0.92, 0.36],
    [0.92, 0.36],
    [0.54, 0.71], // Sleek sloped armored windscreen
    [-0.14, 0.72], // Low-profile pilot cockpit roof
    [-0.58, 0.62], // Stepped rear gunner compartment
    [-1.12, 0.38], // Smooth fairing into dorsal spine
  ];
  const canopyGlass = new THREE.Mesh(createSideExtrudeGeo(canopyProfile, 0.35), canopyGlassMat);
  airframe.add(canopyGlass);

  // Trim armored canopy frame bows
  for (const [fz, fh] of [[0.52, 0.34], [0.16, 0.36], [-0.16, 0.36], [-0.54, 0.27]]) {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.38, fh, 0.042), oliveMat);
    arch.position.set(0, 0.36 + fh * 0.5, fz);
    airframe.add(arch);
  }
  const canopySpine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.72), oliveMat);
  canopySpine.position.set(0, 0.722, 0.18);
  airframe.add(canopySpine);

  // Rearward-pointing 12.7mm UBT dorsal gunner machine gun
  const rearMg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.64, 8), darkMetalMat);
  rearMg.rotation.x = Math.PI / 2 + 0.12;
  rearMg.position.set(0, 0.56, -1.04);
  airframe.add(rearMg);

  // Slim radio mast behind canopy
  const radioMast = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.07), darkMetalMat);
  radioMast.position.set(0, 0.84, -0.22);
  radioMast.rotation.x = -0.18;
  airframe.add(radioMast);

  // 5. TAIL ASSEMBLY â€” Swept Horizontal Stabilizers (VVS Top / Sky-Blue Bottom) + Tall Rounded Fin!
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.52);
  tailShape.lineTo(1.44, -0.02);
  tailShape.quadraticCurveTo(1.62, -0.24, 1.36, -0.44);
  tailShape.lineTo(-1.36, -0.44);
  tailShape.quadraticCurveTo(-1.62, -0.24, -1.44, -0.02);
  tailShape.closePath();

  const rawHStabGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.08, bevelEnabled: false });
  rawHStabGeo.rotateX(Math.PI / 2);
  rawHStabGeo.translate(0, 0.04, 0);
  const hStab = buildTopBottomSplitMesh(rawHStabGeo, camoUpperMat, skyBlueMat, 0.0, 0.22);
  hStab.position.set(0, 0.14, -3.14);
  airframe.add(hStab);

  // Tall rounded Il-2 vertical fin & rudder
  const vFinProfile = [
    [-3.72, 0.14],
    [-2.34, 0.16],
    [-3.1, 1.38],
    [-3.42, 1.48],
    [-3.68, 1.3],
    [-3.75, 0.42],
  ];
  const vFin = new THREE.Mesh(createSideExtrudeGeo(vFinProfile, 0.088), camoUpperMat);
  vFin.castShadow = true;
  airframe.add(vFin);

  // Crisp Red Stars on BOTH sides of vertical tail fin & rear fuselage
  for (const side of [-1, 1]) {
    addSovietRedStar(airframe, side * 0.056, 0.78, -3.34, 0.58, side > 0 ? 'right' : 'left');
    addSovietRedStar(airframe, side * 0.24, 0.08, -1.96, 0.48, side > 0 ? 'right' : 'left');
  }

  // Fixed tailwheel underneath rear fuselage
  const tailStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 6), darkMetalMat);
  tailStrut.position.set(0, -0.24, -3.4);
  airframe.add(tailStrut);
  const tailWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10), rubberMat);
  tailWheel.rotation.z = Math.PI / 2;
  tailWheel.position.set(0, -0.34, -3.42);
  airframe.add(tailWheel);

  // Twin muzzle-flash cones on the 23mm wing cannons
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffdf70, transparent: true, opacity: 0.92 });
  const muzzleFlashes = [];
  for (const side of [-1, 1]) {
    const flash = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 8), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(side * 2.15, -0.13, 2.34);
    flash.visible = false;
    airframe.add(flash);
    muzzleFlashes.push(flash);
  }

  return {
    root,
    airframe,
    propHub,
    muzzleFlashes,
  };
}
