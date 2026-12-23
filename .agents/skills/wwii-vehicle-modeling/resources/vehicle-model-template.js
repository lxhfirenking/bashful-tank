import * as THREE from 'three';
import { makeStyledMaterial } from '../../engine/scene.js';
import {
  createSideExtrudeGeo,
  createLoftedArmorGeo,
  addDetailedTrackRun,
  addBalkenkreuz,
  addTowHooks,
  addNotekHeadlamp,
  addFenderTools,
  addEngineDeckGrilles,
} from './shared.js';

/**
 * Starter Template for a Historically Proportioned WWII Vehicle in Bashful KV-2.
 *
 * Conventions:
 * - Scale: 1 game unit = 1.65 m (anchored to KV-2 hull 6.79 m = 4.10 u).
 * - Forward direction: +Z. Rear: -Z. Up: +Y. Left: -X. Right: +X.
 * - Never pass `map` or `side` to `makeStyledMaterial()` — use `new THREE.MeshStandardMaterial`
 *   if a texture map is needed, or set `mat.side = THREE.DoubleSide` explicitly.
 * - Keep engine grates & vents in clean solid matte dark `meshMat` + chunky armor ribs
 *   (no high-frequency tiled wire-mesh CanvasTextures on small tanks).
 */

export const SAMPLE_VEHICLE_RECOIL = {
  massTons: 25.0,
  caliberMm: 75,
  barrelKick: 0.32, // Keep safely shorter than mantlet/recoil-sleeve embed depth
  barrelReturn: 1.75,
  hullKickVel: 1.1,
  suspK: 34,
  suspDamp: 6.0,
  hitFlinch: 0.9,
};

export function buildSampleVehicle(entity = null) {
  const root = entity ? entity.root : new THREE.Group();
  const hullPivot = new THREE.Group();
  root.add(hullPivot);

  // Register non-emissive painted materials for hit-impact flash (do NOT track glowing lenses!)
  const trackMat = (mat) => (entity && entity._track ? entity._track(mat) : mat);

  const bodyMat = trackMat(makeStyledMaterial(0x4d5d38, { roughness: 0.72, metalness: 0.18 }));
  const darkMat = trackMat(makeStyledMaterial(0x3a472b, { roughness: 0.78, metalness: 0.22 }));
  const steelMat = makeStyledMaterial(0x363b39, { roughness: 0.55, metalness: 0.48 });
  const boreMat = makeStyledMaterial(0x111211, { roughness: 0.96 });

  // 1. HULL TUB (Replace profile points [z, y] & width from Stage 2 spec sheet!)
  const hullProfileZY = [
    [-1.8, 0.3], // Rear belly
    [1.45, 0.3], // Front belly
    [1.82, 0.62], // Lower front glacis
    [1.35, 1.08], // Upper front glacis
    [-1.45, 1.08], // Main roof deck
    [-1.8, 0.72], // Sloped rear plate
  ];
  const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfileZY, 1.18), bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  hullPivot.add(hull);

  // 2. TRACKS & RUNNING GEAR (Ensure inner track sits flush to hull tub with zero gap!)
  if (entity) {
    addDetailedTrackRun(entity, {
      trackX: 0.74,
      trackW: 0.3,
      length: 3.6,
      trackTopY: 0.84,
      wheelCount: 6,
      wheelR: 0.24,
      returnRollers: 3,
      fenderColor: 0x3a472b,
    });
  }

  // 3. CLEAN STYLIZED ENGINE DECK GRATES + HULL DETAILS (KV-2 Detail Parity)
  addEngineDeckGrilles(hullPivot, 1.09, -1.15, 0.32, 0.46, 0.52, darkMat);
  addTowHooks(hullPivot, 0.38, 0.64, 1.78, steelMat);
  addNotekHeadlamp(hullPivot, 0.42, 1.04, 1.48, darkMat);
  addFenderTools(hullPivot, -0.74, 0.98, -0.25, darkMat);

  // 4. TURRET / CASEMATE (Verify top-down planform & rear gap ahead of engine grates!)
  const turret = new THREE.Group();
  turret.position.set(0, 1.08, 0.22);
  hullPivot.add(turret);

  // Bottom & Top polygon vertices [x, z] ordered: back-left -> back-right -> front-right -> front-left
  const turretBotXZ = [
    [-0.46, -0.58],
    [0.46, -0.58],
    [0.48, 0.44],
    [-0.48, 0.44],
  ];
  const turretTopXZ = [
    [-0.36, -0.5],
    [0.36, -0.5],
    [0.38, 0.36],
    [-0.38, 0.36],
  ];
  const turretBody = new THREE.Mesh(createLoftedArmorGeo(turretBotXZ, turretTopXZ, 0.48), bodyMat);
  turretBody.castShadow = true;
  turretBody.receiveShadow = true;
  turret.add(turretBody);

  // 5. MANTLET + EXPOSED BARREL (Subtract ~0.45 m recessed length from total L-caliber!)
  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.22), darkMat);
  mantlet.position.set(0, 0.24, 0.44);
  mantlet.castShadow = true;
  turret.add(mantlet);

  const barrelGroup = new THREE.Group();
  turret.add(barrelGroup);

  // Exposed barrel protruding forward along +Z (replace exact lengths from Stage 2!)
  const barrelLen = 1.25;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, barrelLen, 12), bodyMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.24, 0.48 + barrelLen * 0.5);
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  // Mandatory dark recessed hollow gun bore (never leave muzzle tip plugged!)
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), boreMat);
  bore.position.set(0, 0.24, 0.48 + barrelLen + 0.004);
  barrelGroup.add(bore);

  // Exact muzzle world anchor for projectiles & 3D muzzle flash particles
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.24, 0.48 + barrelLen + 0.04);
  turret.add(muzzle);

  if (entity) {
    entity.hullTilt = hullPivot;
    entity.turret = turret;
    entity.barrelGroup = barrelGroup;
    entity.muzzle = muzzle;
  }

  return { root, hullPivot, turret, barrelGroup, muzzle };
}
