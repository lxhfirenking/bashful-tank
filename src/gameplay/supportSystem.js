import * as THREE from 'three';
import { buildBt7Model, buildIl2ShturmovikModel, createKatyushaRocketMesh } from '../models/allies.js';

// ============================================================================
// FOXHOLE HQ — OFF-MAP SUPPORT & REINFORCEMENT SYSTEM
//   Tier 1 [1] (35 pts, 12s CD): 2× Soviet BT-7 Light Tank Escorts (max 4 active)
//   Tier 2 [2] (65 pts, 10s CD): Il-2M3 "Shturmovik" Linear Strafing Run (26 × 6.5, 1.2s fly-in)
//   Tier 3 [3] (100 pts, 15s CD): BM-13 "Katyusha" 20-Rocket Barrage (R = 11.5, 1.6s flight)
//   Meter: 0–200 (0–100 Primary + 101–200 Golden Overcharge), reset to 0 each stage!
//   Zero Friendly Fire on KV-2 and Allied BT-7s.
// ============================================================================

export const SUPPORT_CONFIG = {
  maxPoints: 200,
  primaryCap: 100,
  maxActiveBt7: 4,
  costs: { bt7: 35, il2: 65, katyusha: 100 },
  cooldowns: { bt7: 12, il2: 10, katyusha: 15 },
  il2: {
    length: 26,
    width: 6.5,
    flyInDelay: 1.2,
    speed: 44,
    altitude: 10.8,
    burstCount: 10,
    burstDamage: 65,
    burstSplash: 3.8,
  },
  katyusha: {
    radius: 11.5,
    flightDelay: 1.6,
    rocketCount: 20,
    staggerSec: 0.085,
    rocketDamage: 55,
    rocketSplash: 4.6,
  },
};

const LIGHT_POINT_TYPES = new Set(['sdkfz222', 'pz2_luchs', 'mg42_nest', 'pak40', 'nebelwerfer', 'opel_supply']);
const MEDIUM_POINT_TYPES = new Set([
  'pz3_j',
  'pz3_n',
  'pz4_f1',
  'pz4_h',
  'stug3_g',
  'stuh42',
  'jpz4_70',
  'wespe',
  'wirbelwind',
  'hummel',
  'flak88',
]);
const HEAVY_POINT_TYPES = new Set(['panther_g', 'tiger1_e', 'ferdinand', 'pantherturm', 'e50']);
const SUPER_POINT_TYPES = new Set(['jagdtiger', 'e75', 'jpe100', 'karl_gerat']);

export function getEnemyKillSupportPoints(enemyType, isBoss = false) {
  if (isBoss) return 0; // Boss grants continuous damage points (+1 per 18 HP dealt)
  if (SUPER_POINT_TYPES.has(enemyType)) return 22;
  if (HEAVY_POINT_TYPES.has(enemyType)) return 15;
  if (MEDIUM_POINT_TYPES.has(enemyType)) return 10;
  if (LIGHT_POINT_TYPES.has(enemyType)) return 6;
  return 10;
}

// ============================================================================
// CANDIDATE A IL-2 STRIP + LOCKED RED WARNING CORRIDOR & KATYUSHA CIRCLE PAINTERS
// ============================================================================

function drawCandidateAIl2(ctx, w, h, timeSec, isAnchored, isLockedRed = false) {
  ctx.clearRect(0, 0, w, h);
  const padX = w * 0.04;
  const padY = h * 0.1;
  const bw = w - padX * 2;
  const bh = h - padY * 2;
  const cy = h * 0.5;
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * (isLockedRed ? 12 : 6.5));
  const scroll = (timeSec * (isLockedRed ? 2.1 : 1.35)) % 1;

  if (isLockedRed) {
    ctx.fillStyle = `rgba(225, 36, 24, ${(0.28 + pulse * 0.16).toFixed(2)})`;
    ctx.fillRect(padX, padY, bw, bh);

    ctx.strokeStyle = `rgba(255, 78, 56, ${(0.88 + pulse * 0.12).toFixed(2)})`;
    ctx.lineWidth = Math.max(5, h * 0.048);
    ctx.strokeRect(padX, padY, bw, bh);

    for (let i = 0; i < 4; i++) {
      const frac = i / 4 + scroll * 0.25;
      const cx = padX + bw * (0.14 + frac * 0.74);
      const alpha = Math.sin(frac * Math.PI) * 0.92;
      ctx.strokeStyle = `rgba(255, 210, 195, ${alpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(4.5, h * 0.048);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - bw * 0.045, cy - bh * 0.26);
      ctx.lineTo(cx + bw * 0.035, cy);
      ctx.lineTo(cx - bw * 0.045, cy + bh * 0.26);
      ctx.stroke();
    }
    return;
  }

  // Candidate A: Red Army Tactical Blueprint aiming strip
  const grad = ctx.createLinearGradient(padX, 0, padX + bw, 0);
  grad.addColorStop(0, isAnchored ? 'rgba(255, 110, 45, 0.38)' : 'rgba(240, 82, 42, 0.26)');
  grad.addColorStop(0.75, 'rgba(255, 178, 56, 0.3)');
  grad.addColorStop(1, 'rgba(255, 224, 110, 0.44)');
  ctx.fillStyle = grad;
  ctx.fillRect(padX, padY, bw, bh);

  ctx.save();
  ctx.strokeStyle = isAnchored ? '#ffe07d' : '#ff7b42';
  ctx.lineWidth = Math.max(3.5, h * 0.036);
  ctx.setLineDash([bw * 0.055, bw * 0.03]);
  ctx.lineDashOffset = -timeSec * 36;
  ctx.strokeRect(padX, padY, bw, bh);
  ctx.restore();

  // Start Anchor bullseye
  const ax = padX + bw * 0.08;
  ctx.strokeStyle = '#fff5cf';
  ctx.lineWidth = Math.max(2.5, h * 0.025);
  ctx.beginPath();
  ctx.arc(ax, cy, bh * (0.2 + pulse * 0.04), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ff5730';
  ctx.beginPath();
  ctx.arc(ax, cy, bh * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Animated scrolling directional chevrons
  for (let i = 0; i < 4; i++) {
    const frac = i / 4 + scroll * 0.25;
    const cx = padX + bw * (0.18 + frac * 0.72);
    const alpha = Math.sin(frac * Math.PI) * 0.95;
    ctx.strokeStyle = `rgba(255, 236, 150, ${alpha.toFixed(2)})`;
    ctx.lineWidth = Math.max(4, h * 0.044);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - bw * 0.045, cy - bh * 0.26);
    ctx.lineTo(cx + bw * 0.035, cy);
    ctx.lineTo(cx - bw * 0.045, cy + bh * 0.26);
    ctx.stroke();
  }

  // Exit arrowhead
  const tipX = padX + bw * 0.96;
  ctx.fillStyle = '#ffe588';
  ctx.beginPath();
  ctx.moveTo(tipX, cy);
  ctx.lineTo(tipX - bw * 0.075, cy - bh * 0.28);
  ctx.lineTo(tipX - bw * 0.055, cy);
  ctx.lineTo(tipX - bw * 0.075, cy + bh * 0.28);
  ctx.closePath();
  ctx.fill();
}

function drawKatyushaCircle(ctx, size, timeSec, isLockedRed = false) {
  ctx.clearRect(0, 0, size, size);
  const c = size * 0.5;
  const r = size * 0.48;
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * (isLockedRed ? 11 : 5.5));

  if (isLockedRed) {
    const grad = ctx.createRadialGradient(c, c, r * 0.05, c, c, r);
    grad.addColorStop(0, `rgba(255, 45, 30, ${(0.34 + pulse * 0.14).toFixed(2)})`);
    grad.addColorStop(0.82, `rgba(215, 28, 20, ${(0.22 + pulse * 0.1).toFixed(2)})`);
    grad.addColorStop(1, `rgba(255, 76, 52, ${(0.55 + pulse * 0.18).toFixed(2)})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 68, 48, ${(0.9 + pulse * 0.1).toFixed(2)})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(c, c, r - 4, 0, Math.PI * 2);
    ctx.stroke();

    const innerFrac = (timeSec * 0.9) % 1;
    ctx.strokeStyle = `rgba(255, 215, 190, ${((1 - innerFrac) * 0.8).toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c, c, r * innerFrac, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  // Aiming preview circle (R = 11.5)
  const grad = ctx.createRadialGradient(c, c, r * 0.1, c, c, r);
  grad.addColorStop(0, 'rgba(255, 118, 44, 0.3)');
  grad.addColorStop(0.8, 'rgba(235, 58, 36, 0.22)');
  grad.addColorStop(1, 'rgba(255, 198, 74, 0.36)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(timeSec * 0.45);
  ctx.strokeStyle = '#ffdf78';
  ctx.lineWidth = 6;
  ctx.setLineDash([20, 13]);
  ctx.beginPath();
  ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 86, 48, 0.9)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(c, c, r * (0.48 + pulse * 0.06), 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 244, 200, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c - r * 0.72, c);
  ctx.lineTo(c - r * 0.18, c);
  ctx.moveTo(c + r * 0.18, c);
  ctx.lineTo(c + r * 0.72, c);
  ctx.moveTo(c, c - r * 0.72);
  ctx.lineTo(c, c - r * 0.18);
  ctx.moveTo(c, c + r * 0.18);
  ctx.lineTo(c, c + r * 0.72);
  ctx.stroke();
}

// ============================================================================
// ALLIED BT-7 ESCORT ENTITY (85 HP, 6.6 speed, 45mm 20-K L/46 gun)
// ============================================================================

function createAllyNameTag(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(18, 42, 22, 0.86)';
  ctx.strokeStyle = 'rgba(128, 238, 152, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(10, 10, 236, 44, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c8ffcf';
  ctx.font = '900 24px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 0.7, 1);
  sprite.position.set(0, 3.05, 0);
  sprite.renderOrder = 10;
  return sprite;
}

export const LIGHT_ALLY_CALIBER_MULT = {
  small: 1.0, // 20mm / MG 42 (~9-10 hits -> BT-7 still bullies scout cars & MG nests)
  medium: 1.8, // 50mm / 75mm PaK 40 & Pz. III/IV (~3 hits to knock out a BT-7)
  heavy: 2.6, // 88mm Tiger I/II, FlaK 88, 128mm+ (1-2 hits!)
  top: 1.6, // Mortars & rockets (2-3 hits)
};

export const BT7_RECOIL_PROFILE = {
  massTons: 13.8,
  caliberMm: 45,
  barrelKick: 0.24, // Crisp 45 mm 20-K sliding barrel recoil stroke
  barrelReturn: 1.95, // Snappy hydraulic recuperator return
  hullKickVel: 1.05, // Lively 13.8-ton Christie coil-spring directional hull kick
  suspK: 42,
  suspDamp: 6.4,
  hitFlinch: 1.15, // Weight-scaled light-tank impact jolt
};

export class AlliedBt7Entity {
  constructor(x, z, yaw, orbitSlot = 0, { hideLabels = false } = {}) {
    this.alive = true;
    this.armorClass = 'light';
    this.hp = 70;
    this.maxHp = 70;
    this.speed = 6.6;
    this.radius = 1.55;
    this.damage = 22;
    this.fireRate = 2.25;
    this.shotSpeed = 31;
    this.range = 28;
    this.isCasemate = false;
    this.recoilProfile = BT7_RECOIL_PROFILE;

    this.pos = new THREE.Vector3(x, 0, z);
    this.yaw = yaw;
    this.turretYaw = 0;
    this.fireCooldown = 0.6 + Math.random() * 0.5;
    this.lockedEnemy = null;
    this.barrelRecoil = 0;
    this.pitchAngle = 0;
    this.pitchVel = 0;
    this.rollAngle = 0;
    this.rollVel = 0;
    this.hitFlash = 0;
    this.rabbitDuck = 0;
    this.rabbitFireTimer = 0;
    this.animClock = orbitSlot * 0.8;
    this.exhaustTimer = 0.25;
    this.enteredField = false;

    // Orbit slot determines flank offset around the KV-2 so multiple BT-7s fan out naturally
    this.orbitAngle = orbitSlot * 1.65 + (Math.random() - 0.5) * 0.4;
    this.orbitDir = orbitSlot % 2 === 0 ? 1 : -1;
    this.orbitRadius = 11.5 + (orbitSlot % 2) * 3.2;

    const built = buildBt7Model();
    this.root = built.root;
    this.hullPivot = built.hullPivot;
    this.turret = built.turret;
    this.barrelGroup = built.barrelGroup;
    this.muzzle = built.muzzle;
    this.wheels = built.wheels;
    this.rabbitHead = built.rabbitHead;
    this.rabbitBaseY = this.rabbitHead ? this.rabbitHead.position.y : 0.64;

    // Collect non-emissive hull/turret materials for armor impact flash (preserves headlight & taillight!)
    const matSet = new Set();
    this.hullPivot.traverse((child) => {
      if (child.isMesh && child.material && child.material.emissive && child.material.emissive.getHex() === 0) {
        matSet.add(child.material);
      }
    });
    this.flashMats = Array.from(matSet);

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;

    if (!hideLabels) {
      // Friendly green floating mini HP bar (kept perfectly horizontal beneath "★ BT-7"!)
      this.hpBarGroup = new THREE.Group();
      this.hpBarGroup.position.set(0, 2.52, 0);
      this.root.add(this.hpBarGroup);

      const hpBg = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x102014, side: THREE.DoubleSide })
      );
      hpBg.rotation.x = -0.58;
      this.hpBarGroup.add(hpBg);

      this.hpFill = new THREE.Mesh(
        new THREE.PlaneGeometry(1.82, 0.16),
        new THREE.MeshBasicMaterial({ color: 0x5be37d, side: THREE.DoubleSide })
      );
      this.hpFill.rotation.x = -0.58;
      this.hpFill.position.z = 0.015;
      this.hpBarGroup.add(this.hpFill);

      this.nameTag = createAllyNameTag('★ BT-7');
      this.root.add(this.nameTag);
    }
  }

  /**
   * Triggers physical sliding 45mm barrel recoil and directional Christie-suspension hull kick!
   */
  triggerFireRecoil() {
    const p = this.recoilProfile;
    this.barrelRecoil = p.barrelKick;
    const fireYaw = this.turretYaw;
    const kick = p.hullKickVel;
    this.pitchVel += -kick * Math.cos(fireYaw);
    this.rollVel += kick * 0.86 * Math.sin(fireYaw);
    this.rabbitFireTimer = 0.55;
  }

  /**
   * Advances 2-axis Christie suspension spring-damper, hydraulic barrel return,
   * armor hit-flash, and Cavalry Rabbit head sway matching Bashful Fox's speed & feel.
   */
  updateVisuals(dt) {
    this.animClock += dt;
    const p = this.recoilProfile;
    this.pitchVel += (-this.pitchAngle * p.suspK - this.pitchVel * p.suspDamp) * dt;
    this.pitchAngle += this.pitchVel * dt;
    this.rollVel += (-this.rollAngle * p.suspK - this.rollVel * p.suspDamp) * dt;
    this.rollAngle += this.rollVel * dt;

    this.pitchAngle = Math.max(-0.24, Math.min(0.24, this.pitchAngle));
    this.rollAngle = Math.max(-0.22, Math.min(0.22, this.rollAngle));

    if (this.hullPivot) {
      this.hullPivot.rotation.x = this.pitchAngle;
      this.hullPivot.rotation.z = this.rollAngle;
    }

    if (this.barrelRecoil > 0) {
      this.barrelRecoil = Math.max(0, this.barrelRecoil - dt * p.barrelReturn);
    }
    if (this.barrelGroup) {
      this.barrelGroup.position.z = -this.barrelRecoil;
    }

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      const v = this.hitFlash / 0.22;
      for (const m of this.flashMats) {
        m.emissive.setRGB(v * 0.9, v * 0.32, v * 0.12);
      }
    } else if (this.flashMats.length && this.flashMats[0].emissive.r > 0.001) {
      for (const m of this.flashMats) {
        m.emissive.setRGB(0, 0, 0);
      }
    }

    if (this.rabbitDuck > 0) {
      this.rabbitDuck = Math.max(0, this.rabbitDuck - dt);
    }
    if (this.rabbitFireTimer > 0) {
      this.rabbitFireTimer = Math.max(0, this.rabbitFireTimer - dt);
    }
    if (this.rabbitHead) {
      // Match Bashful Fox on KV-2: gentle 1.6 rad/s rhythm, ±0.14 rad sway, smooth exp(-14*dt) lerp!
      let targetY = this.rabbitBaseY;
      let targetPitch = 0.05;
      const targetYaw = Math.sin(this.animClock * 1.6) * 0.14;

      if (this.rabbitDuck > 0) {
        targetY = this.rabbitBaseY - 0.18;
        targetPitch = 0.26;
      } else if (this.rabbitFireTimer > 0) {
        targetY = this.rabbitBaseY - 0.04;
        targetPitch = -0.16;
      }

      const fLerp = 1 - Math.exp(-14 * dt);
      this.rabbitHead.position.y += (targetY - this.rabbitHead.position.y) * fLerp;
      this.rabbitHead.rotation.x += (targetPitch - this.rabbitHead.rotation.x) * fLerp;
      this.rabbitHead.rotation.y += (targetYaw - this.rabbitHead.rotation.y) * fLerp;
    }
  }

  takeDamage(amount) {
    if (!this.alive) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.22;
    this.rabbitDuck = 0.65;

    // Weight-scaled 13.8-ton light-tank suspension impact flinch!
    const flinch = this.recoilProfile.hitFlinch * Math.min(1.5, Math.max(0.5, amount / 32));
    this.pitchVel += (Math.random() - 0.5) * 1.75 * flinch;
    this.rollVel += (Math.random() - 0.5) * 1.95 * flinch;

    if (this.hpFill) {
      const ratio = Math.max(0.001, this.hp / this.maxHp);
      this.hpFill.scale.x = ratio;
      this.hpFill.position.x = -(1 - ratio) * 0.91;
      if (this.hp / this.maxHp < 0.35) {
        this.hpFill.material.color.setHex(0xffb84d);
      }
    }
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  update(dt, playerPos, world, enemies, combat, camera) {
    if (!this.alive) return;

    // Keep floating HP bar perfectly horizontal in world camera space!
    if (this.hpBarGroup) {
      this.hpBarGroup.rotation.y = -this.yaw;
    }

    // Advance 2-axis Christie suspension spring-damper, barrel return, hit flash & rabbit animation
    this.updateVisuals(dt);

    // Check if inside playable map bounds yet (drive cleanly in from nearest border!)
    const half = world.stage.mapHalfSize - 2.5;
    if (!this.enteredField) {
      if (Math.abs(this.pos.x) < half && Math.abs(this.pos.z) < half) {
        this.enteredField = true;
      }
    }

    // 1. Escort movement around KV-2 (sprint toward KV-2 if far, then circle/flank within ~9..22u!)
    this.orbitAngle += dt * 0.38 * this.orbitDir;
    const desiredX = playerPos.x + Math.cos(this.orbitAngle) * this.orbitRadius;
    const desiredZ = playerPos.z + Math.sin(this.orbitAngle) * this.orbitRadius;

    const toPlayerDist = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    const goalX = !this.enteredField || toPlayerDist > 22 ? playerPos.x : desiredX;
    const goalZ = !this.enteredField || toPlayerDist > 22 ? playerPos.z : desiredZ;

    let gx = goalX - this.pos.x;
    let gz = goalZ - this.pos.z;
    let gDist = Math.hypot(gx, gz);

    // If on Stage 2 creek and separated across the creek from goal, steer toward nearest bridge!
    if (world.stage.hasCreek) {
      const cz = world.stage.creekZ;
      const mySide = this.pos.z < cz;
      const goalSide = goalZ < cz;
      if (mySide !== goalSide && Math.abs(this.pos.z - cz) > 2.5) {
        let bestBx = world.stage.bridgesX[0];
        let bestBd = Infinity;
        for (const bx of world.stage.bridgesX) {
          const bd = Math.abs(this.pos.x - bx);
          if (bd < bestBd) {
            bestBd = bd;
            bestBx = bx;
          }
        }
        if (Math.abs(this.pos.x - bestBx) > 4.0) {
          gx = bestBx - this.pos.x;
          gz = cz + (mySide ? -4.5 : 4.5) - this.pos.z;
          gDist = Math.hypot(gx, gz);
        }
      }
    }

    let moveSpd = 0;
    if (gDist > 1.8) {
      const desiredYaw = Math.atan2(gx, gz);
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnRate = 2.6;
      this.yaw += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

      const urgency = !this.enteredField || toPlayerDist > 20 ? 1.0 : toPlayerDist > 14 ? 0.86 : 0.72;
      moveSpd = Math.abs(diff) > 1.0 ? this.speed * 0.42 : this.speed * urgency;
      this.pos.x += Math.sin(this.yaw) * moveSpd * dt;
      this.pos.z += Math.cos(this.yaw) * moveSpd * dt;

      if (this.enteredField) {
        world.resolveTankCollisions(this.pos, this.radius);
      }
      world.crushEnvironmentAt(this.pos.x, this.pos.z, this.radius + 0.25, (tx, tz, c) =>
        combat.spawnWoodDebris(tx, tz, c)
      );
      for (const w of this.wheels) {
        w.rotation.x += moveSpd * dt * 1.9;
      }
    }

    // Subtle exhaust puff
    this.exhaustTimer -= dt;
    if (this.exhaustTimer <= 0 && moveSpd > 1.2) {
      this.exhaustTimer = 0.28;
      combat.spawnExhaustPuff(
        new THREE.Vector3(this.pos.x - Math.sin(this.yaw) * 1.55, 1.18, this.pos.z - Math.cos(this.yaw) * 1.55)
      );
    }

    // 2. Target Acquisition & Turret Tracking (with hysteresis so orbiting BT-7s don't flip-flop targets)
    if (this.lockedEnemy && !this.lockedEnemy.alive) {
      this.lockedEnemy = null;
    }
    let bestEnemy = null;
    let bestScore = Infinity;
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z);
      if (d > this.range + 4) continue;
      const dPlayer = Math.hypot(e.pos.x - playerPos.x, e.pos.z - playerPos.z);
      const stickyBonus = e === this.lockedEnemy ? -4.0 : 0;
      const priority = d + dPlayer * 0.25 + stickyBonus;
      if (priority < bestScore) {
        bestScore = priority;
        bestEnemy = e;
      }
    }
    this.lockedEnemy = bestEnemy;

    let turretAligned = false;
    if (bestEnemy) {
      const targetWorldYaw = Math.atan2(bestEnemy.pos.x - this.pos.x, bestEnemy.pos.z - this.pos.z);
      let desiredLocal = targetWorldYaw - this.yaw;
      while (desiredLocal > Math.PI) desiredLocal -= Math.PI * 2;
      while (desiredLocal < -Math.PI) desiredLocal += Math.PI * 2;
      let tDiff = desiredLocal - this.turretYaw;
      while (tDiff > Math.PI) tDiff -= Math.PI * 2;
      while (tDiff < -Math.PI) tDiff += Math.PI * 2;
      const turRate = 3.4;
      const step = Math.max(-turRate * dt, Math.min(turRate * dt, tDiff));
      this.turretYaw += step;
      turretAligned = Math.abs(tDiff - step) < 0.22;
    } else {
      // Gently align turret forward when no enemy in sight
      let tDiff = -this.turretYaw;
      while (tDiff > Math.PI) tDiff -= Math.PI * 2;
      while (tDiff < -Math.PI) tDiff += Math.PI * 2;
      this.turretYaw += Math.max(-2.0 * dt, Math.min(2.0 * dt, tDiff));
    }

    this.turret.rotation.y = this.turretYaw;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;

    // 3. Fire 45mm 20-K L/46 Cannon!
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (bestEnemy && turretAligned && this.fireCooldown <= 0) {
      const d = Math.hypot(bestEnemy.pos.x - this.pos.x, bestEnemy.pos.z - this.pos.z);
      if (d <= this.range) {
        this.fireCooldown = this.fireRate * (0.92 + Math.random() * 0.16);
        this.triggerFireRecoil();
        this.root.updateMatrixWorld(true);
        const origin = new THREE.Vector3();
        this.muzzle.getWorldPosition(origin);
        combat.fireAllyShell(origin, bestEnemy.pos, {
          damage: this.damage,
          speed: this.shotSpeed,
        });
      }
    }
  }
}

// ============================================================================
// MAIN FOXHOLE HQ SUPPORT SYSTEM CONTROLLER
// ============================================================================

export class SupportSystem {
  constructor(scene, combat, sfx) {
    this.scene = scene;
    this.combat = combat;
    this.sfx = sfx;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.points = 0;
    this.cooldowns = { bt7: 0, il2: 0, katyusha: 0 };
    this.targetingMode = 'none'; // 'none' | 'il2_start' | 'il2_dir' | 'katyusha'
    this.il2Anchor = new THREE.Vector3();
    this.il2DirAngle = 0;
    this.cursorGround = new THREE.Vector3();

    this.allies = [];
    this.activeIl2Runs = [];
    this.activeBarrages = [];
    this.activeTracers = [];
    this.activeRockets = [];
    this.clock = 0;

    this._initAimingOverlays();
  }

  _initAimingOverlays() {
    // 1. Candidate A Il-2 Aiming Strip (26 × 6.5) anchored at Start Point!
    this.il2Canvas = document.createElement('canvas');
    this.il2Canvas.width = 512;
    this.il2Canvas.height = 144;
    this.il2Ctx = this.il2Canvas.getContext('2d');
    this.il2Tex = new THREE.CanvasTexture(this.il2Canvas);
    this.il2Tex.colorSpace = THREE.SRGBColorSpace;

    const il2Plane = new THREE.Mesh(
      new THREE.PlaneGeometry(SUPPORT_CONFIG.il2.length, SUPPORT_CONFIG.il2.width),
      new THREE.MeshBasicMaterial({
        map: this.il2Tex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    il2Plane.rotation.x = -Math.PI / 2;
    // Offset so pivot is at the Start Anchor (+X is forward along strip -> mapped via rotation.y!)
    il2Plane.position.x = SUPPORT_CONFIG.il2.length * 0.5;
    this.il2AimGroup = new THREE.Group();
    this.il2AimGroup.position.y = 0.14;
    this.il2AimGroup.add(il2Plane);
    this.il2AimGroup.visible = false;
    this.group.add(this.il2AimGroup);

    // 2. Accurate Katyusha R = 11.5 Aiming Circle
    this.katCanvas = document.createElement('canvas');
    this.katCanvas.width = 512;
    this.katCanvas.height = 512;
    this.katCtx = this.katCanvas.getContext('2d');
    this.katTex = new THREE.CanvasTexture(this.katCanvas);
    this.katTex.colorSpace = THREE.SRGBColorSpace;

    const katDiam = SUPPORT_CONFIG.katyusha.radius * 2;
    this.katAimMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(katDiam, katDiam),
      new THREE.MeshBasicMaterial({
        map: this.katTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.katAimMesh.rotation.x = -Math.PI / 2;
    this.katAimMesh.position.y = 0.14;
    this.katAimMesh.visible = false;
    this.group.add(this.katAimMesh);
  }

  _createLockedRedIl2Mesh(anchor, angle) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 144;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(SUPPORT_CONFIG.il2.length, SUPPORT_CONFIG.il2.width),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.x = SUPPORT_CONFIG.il2.length * 0.5;
    const grp = new THREE.Group();
    grp.position.set(anchor.x, 0.12, anchor.z);
    grp.rotation.y = angle;
    grp.add(plane);
    this.group.add(grp);
    return { group: grp, mesh: plane, ctx, tex };
  }

  _createLockedRedKatyushaMesh(center) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const diam = SUPPORT_CONFIG.katyusha.radius * 2;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(diam, diam),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(center.x, 0.12, center.z);
    this.group.add(mesh);
    return { mesh, ctx, tex };
  }

  resetForStage() {
    this.points = 0;
    this.cooldowns.bt7 = 0;
    this.cooldowns.il2 = 0;
    this.cooldowns.katyusha = 0;
    this.cancelTargeting();

    for (const a of this.allies) {
      this.group.remove(a.root);
    }
    this.allies = [];

    for (const r of this.activeIl2Runs) {
      this.group.remove(r.plane.root);
      this.group.remove(r.shadow);
      if (r.lockedZone) {
        this.group.remove(r.lockedZone.group);
        r.lockedZone.tex.dispose();
        r.lockedZone.mesh.material.dispose();
        r.lockedZone.mesh.geometry.dispose();
      }
    }
    this.activeIl2Runs = [];

    for (const b of this.activeBarrages) {
      if (b.lockedZone) {
        this.group.remove(b.lockedZone.mesh);
        b.lockedZone.tex.dispose();
        b.lockedZone.mesh.material.dispose();
        b.lockedZone.mesh.geometry.dispose();
      }
    }
    this.activeBarrages = [];

    for (const tr of this.activeTracers) {
      this.group.remove(tr.mesh);
      tr.mesh.geometry.dispose();
      tr.mesh.material.dispose();
    }
    this.activeTracers = [];

    for (const rk of this.activeRockets) {
      this.group.remove(rk.mesh);
    }
    this.activeRockets = [];
  }

  isTargeting() {
    return this.targetingMode !== 'none';
  }

  addPoints(amount, notifyReady = true) {
    if (amount <= 0) return;
    const prev = this.points;
    this.points = Math.min(SUPPORT_CONFIG.maxPoints, this.points + amount);
    if (notifyReady) {
      const thresholds = [SUPPORT_CONFIG.costs.bt7, SUPPORT_CONFIG.costs.il2, SUPPORT_CONFIG.costs.katyusha];
      for (const th of thresholds) {
        if (prev < th && this.points >= th) {
          this.sfx.playRadioReady?.();
          break;
        }
      }
    }
  }

  addBossDamagePoints(actualDamage) {
    if (actualDamage > 0) {
      this.addPoints(actualDamage / 18, true);
    }
  }

  addPlayerDamagedPoints(actualDamage) {
    if (actualDamage > 0) {
      this.addPoints(actualDamage / 4, true);
    }
  }

  canAfford(tier) {
    const cost = SUPPORT_CONFIG.costs[tier];
    if (this.points < cost || this.cooldowns[tier] > 0) return false;
    if (tier === 'bt7' && this.allies.length >= SUPPORT_CONFIG.maxActiveBt7) return false;
    return true;
  }

  /**
   * Handles pressing hotkey [1]/[2]/[3] or clicking a Foxhole HQ icon.
   * Returns `{ ok, action, message }` for HUD banners.
   */
  triggerSlot(slot, playerPos, world, initialGroundPos = null) {
    if (slot === 1) {
      this.cancelTargeting();
      if (this.allies.length >= SUPPORT_CONFIG.maxActiveBt7) {
        return { ok: false, message: 'Max 4 active BT-7 escorts already on the field!' };
      }
      if (this.cooldowns.bt7 > 0) {
        return { ok: false, message: `BT-7 Escorts reloading radio (${Math.ceil(this.cooldowns.bt7)}s)...` };
      }
      if (this.points < SUPPORT_CONFIG.costs.bt7) {
        return { ok: false, message: `Need ${SUPPORT_CONFIG.costs.bt7} HQ pts to call 2× BT-7!` };
      }
      this.points -= SUPPORT_CONFIG.costs.bt7;
      this.cooldowns.bt7 = SUPPORT_CONFIG.cooldowns.bt7;
      const spawned = this._spawnBt7Pair(playerPos, world);
      this.sfx.playRadioConfirm?.();
      return {
        ok: true,
        action: 'bt7',
        message: `★ FOXHOLE HQ: ${spawned}× Soviet BT-7 Cavalry Escorts rolling in from nearest border!`,
      };
    }

    if (slot === 2) {
      if (this.targetingMode === 'il2_start' || this.targetingMode === 'il2_dir') {
        this.cancelTargeting();
        return { ok: true, action: 'cancel', message: 'Il-2 targeting cancelled.' };
      }
      if (this.cooldowns.il2 > 0) {
        return { ok: false, message: `Il-2 Shturmovik rearming (${Math.ceil(this.cooldowns.il2)}s)...` };
      }
      if (this.points < SUPPORT_CONFIG.costs.il2) {
        return { ok: false, message: `Need ${SUPPORT_CONFIG.costs.il2} HQ pts for Il-2 Strafing Run!` };
      }
      this.targetingMode = 'il2_start';
      if (initialGroundPos) {
        this.cursorGround.copy(initialGroundPos);
      } else {
        this.cursorGround.copy(playerPos);
      }
      this.il2DirAngle = 0;
      this.il2AimGroup.visible = true;
      this.katAimMesh.visible = false;
      this.sfx.playRadioConfirm?.();
      return {
        ok: true,
        action: 'target_il2',
        message: '✈️ IL-2 STRAFE: Click ground to anchor START POINT · Right-Click / Esc to Cancel',
      };
    }

    if (slot === 3) {
      if (this.targetingMode === 'katyusha') {
        this.cancelTargeting();
        return { ok: true, action: 'cancel', message: 'Katyusha targeting cancelled.' };
      }
      if (this.cooldowns.katyusha > 0) {
        return { ok: false, message: `BM-13 Katyusha battery reloading (${Math.ceil(this.cooldowns.katyusha)}s)...` };
      }
      if (this.points < SUPPORT_CONFIG.costs.katyusha) {
        return { ok: false, message: `Need ${SUPPORT_CONFIG.costs.katyusha} HQ pts for Katyusha Barrage!` };
      }
      this.targetingMode = 'katyusha';
      if (initialGroundPos) {
        this.cursorGround.copy(initialGroundPos);
      } else {
        this.cursorGround.copy(playerPos);
      }
      this.il2AimGroup.visible = false;
      this.katAimMesh.visible = true;
      this.sfx.playRadioConfirm?.();
      return {
        ok: true,
        action: 'target_katyusha',
        message: '🚀 KATYUSHA BARRAGE: Click ground target zone (R = 11.5) · Right-Click / Esc to Cancel',
      };
    }
    return { ok: false };
  }

  cancelTargeting() {
    const wasTargeting = this.targetingMode !== 'none';
    this.targetingMode = 'none';
    this.il2AimGroup.visible = false;
    this.katAimMesh.visible = false;
    return wasTargeting;
  }

  updateTargetingCursor(groundPt) {
    if (!groundPt || this.targetingMode === 'none') return;
    this.cursorGround.copy(groundPt);
    if (this.targetingMode === 'il2_dir') {
      const dx = groundPt.x - this.il2Anchor.x;
      const dz = groundPt.z - this.il2Anchor.z;
      if (dx * dx + dz * dz > 0.25) {
        // Group local +X maps to world (cos(ry), 0, -sin(ry)) -> ry = atan2(-dz, dx)
        this.il2DirAngle = Math.atan2(-dz, dx);
      }
    }
  }

  /**
   * Handles Left-Click while targeting on PC (or tap confirmation on touch).
   */
  handleTargetingClick(groundPt) {
    if (!groundPt || this.targetingMode === 'none') return null;
    this.cursorGround.copy(groundPt);

    if (this.targetingMode === 'il2_start') {
      this.il2Anchor.copy(groundPt);
      this.targetingMode = 'il2_dir';
      return {
        launched: false,
        message: '✈️ IL-2 START ANCHORED! Move mouse to aim strafe direction, Left-Click to LAUNCH (RMB Cancel)',
      };
    }

    if (this.targetingMode === 'il2_dir') {
      const dx = groundPt.x - this.il2Anchor.x;
      const dz = groundPt.z - this.il2Anchor.z;
      if (dx * dx + dz * dz > 0.25) {
        this.il2DirAngle = Math.atan2(-dz, dx);
      }
      if (this.points < SUPPORT_CONFIG.costs.il2 || this.cooldowns.il2 > 0) {
        this.cancelTargeting();
        return null;
      }
      this.points -= SUPPORT_CONFIG.costs.il2;
      this.cooldowns.il2 = SUPPORT_CONFIG.cooldowns.il2;
      const anchor = this.il2Anchor.clone();
      const angle = this.il2DirAngle;
      this.cancelTargeting();
      this._launchIl2Run(anchor, angle);
      return {
        launched: true,
        type: 'il2',
        message: '✈️ IL-2 SHTURMOVIK INBOUND — Strafing run in 1.2s!',
      };
    }

    if (this.targetingMode === 'katyusha') {
      if (this.points < SUPPORT_CONFIG.costs.katyusha || this.cooldowns.katyusha > 0) {
        this.cancelTargeting();
        return null;
      }
      this.points -= SUPPORT_CONFIG.costs.katyusha;
      this.cooldowns.katyusha = SUPPORT_CONFIG.cooldowns.katyusha;
      const center = groundPt.clone();
      this.cancelTargeting();
      this._launchKatyushaBarrage(center);
      return {
        launched: true,
        type: 'katyusha',
        message: '🚀 BM-13 KATYUSHA SALVO FIRED — 20 Rockets impacting in 1.6s!',
      };
    }
    return null;
  }

  /**
   * Direct touch drag-and-release helper for mobile Il-2 targeting.
   */
  handleTouchIl2DragStart(groundPt) {
    if (this.targetingMode !== 'il2_start' || !groundPt) return false;
    this.il2Anchor.copy(groundPt);
    this.cursorGround.copy(groundPt);
    this.targetingMode = 'il2_dir';
    return true;
  }

  handleTouchIl2DragEnd(groundPt) {
    if (this.targetingMode !== 'il2_dir') return null;
    if (groundPt) {
      const dx = groundPt.x - this.il2Anchor.x;
      const dz = groundPt.z - this.il2Anchor.z;
      // Only confirm if dragged >= 2.2 units; otherwise stay in il2_dir so a 2nd tap sets direction!
      if (dx * dx + dz * dz < 2.2 * 2.2) {
        return {
          launched: false,
          message: '✈️ Start anchored! Tap where the Il-2 should strafe toward.',
        };
      }
    }
    return this.handleTargetingClick(groundPt || this.cursorGround);
  }

  // ==========================================================================
  // TIER 1: SPAWN 2× SOVIET BT-7 FROM NEAREST MAP EDGE TO KV-2
  // ==========================================================================

  _spawnBt7Pair(playerPos, world) {
    const slotsAvailable = Math.max(0, SUPPORT_CONFIG.maxActiveBt7 - this.allies.length);
    const count = Math.min(2, slotsAvailable);
    if (count <= 0) return 0;

    const half = world.stage.mapHalfSize;
    const dWest = Math.abs(playerPos.x - -half);
    const dEast = Math.abs(half - playerPos.x);
    const dNorth = Math.abs(playerPos.z - -half);
    const dSouth = Math.abs(half - playerPos.z);

    let edge = 'south';
    let minD = dSouth;
    if (dNorth < minD) {
      minD = dNorth;
      edge = 'north';
    }
    if (dWest < minD) {
      minD = dWest;
      edge = 'west';
    }
    if (dEast < minD) {
      minD = dEast;
      edge = 'east';
    }

    const clampCoord = (v) => Math.max(-(half - 10), Math.min(half - 10, v));
    // Avoid spawning inside Stage 2 creek band!
    const safeZ = (z) => {
      let c = clampCoord(z);
      if (world.stage.hasCreek && Math.abs(c - world.stage.creekZ) < 8) {
        c = playerPos.z >= world.stage.creekZ ? world.stage.creekZ + 9.5 : world.stage.creekZ - 9.5;
      }
      return c;
    };

    for (let i = 0; i < count; i++) {
      const lateral = (i === 0 ? -1 : 1) * 3.0;
      const stagger = 3.2 + i * 2.4;
      let sx = 0;
      let sz = 0;
      let yaw = 0;

      if (edge === 'south') {
        sx = clampCoord(playerPos.x + lateral);
        sz = half + stagger;
        yaw = Math.PI; // Facing -Z (north)
      } else if (edge === 'north') {
        sx = clampCoord(playerPos.x + lateral);
        sz = -(half + stagger);
        yaw = 0; // Facing +Z (south)
      } else if (edge === 'west') {
        sx = -(half + stagger);
        sz = safeZ(playerPos.z + lateral);
        yaw = Math.PI / 2; // Facing +X (east)
      } else {
        sx = half + stagger;
        sz = safeZ(playerPos.z + lateral);
        yaw = -Math.PI / 2; // Facing -X (west)
      }

      const bt7 = new AlliedBt7Entity(sx, sz, yaw, this.allies.length);
      this.group.add(bt7.root);
      this.allies.push(bt7);
    }
    return count;
  }

  // ==========================================================================
  // TIER 2: IL-2M3 SHTURMOVIK STRAFING RUN (1.2s FLY-IN + LOCKED RED CORRIDOR)
  // ==========================================================================

  _launchIl2Run(anchor, angle) {
    const cfg = SUPPORT_CONFIG.il2;
    const dirX = Math.cos(angle);
    const dirZ = -Math.sin(angle);
    const plane = buildIl2ShturmovikModel();

    // Start back far enough that plane arrives at Start Anchor at t = flyInDelay (1.2s)
    const startDistBack = cfg.flyInDelay * cfg.speed;
    const startX = anchor.x - dirX * startDistBack;
    const startZ = anchor.z - dirZ * startDistBack;

    plane.root.position.set(startX, cfg.altitude, startZ);
    plane.root.rotation.y = Math.atan2(dirX, dirZ);
    this.group.add(plane.root);

    // Crisp dark ground shadow racing underneath the Il-2!
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 20),
      new THREE.MeshBasicMaterial({ color: 0x0a1008, transparent: true, opacity: 0.34, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1.2, 0.9, 1);
    shadow.position.set(startX, 0.09, startZ);
    this.group.add(shadow);

    const lockedZone = this._createLockedRedIl2Mesh(anchor, angle);
    this.sfx.playIl2Flyby?.();

    this.activeIl2Runs.push({
      plane,
      shadow,
      lockedZone,
      anchor: anchor.clone(),
      angle,
      dirX,
      dirZ,
      startX,
      startZ,
      elapsed: 0,
      firedBursts: 0,
      flakTimer: 0,
      flakShotIdx: 0,
      totalDur: cfg.flyInDelay + (cfg.length + 64) / cfg.speed,
    });
  }

  // ==========================================================================
  // TIER 3: BM-13 KATYUSHA 20-ROCKET BARRAGE (1.6s DELAY + LOCKED RED CIRCLE)
  // ==========================================================================

  _launchKatyushaBarrage(center) {
    const cfg = SUPPORT_CONFIG.katyusha;
    const lockedZone = this._createLockedRedKatyushaMesh(center);
    this.sfx.playKatyushaSalvo?.();

    // Generate 20 evenly stratified golden-angle impact points tightly inside R = 11.5!
    const impacts = [];
    const golden = 2.39996323;
    const rotOffset = Math.random() * Math.PI * 2;
    for (let i = 0; i < cfg.rocketCount; i++) {
      const frac = (i + 0.5) / cfg.rocketCount;
      const r = Math.sqrt(frac) * (cfg.radius - 1.15);
      const theta = rotOffset + i * golden + (Math.random() - 0.5) * 0.28;
      impacts.push({
        tx: center.x + Math.cos(theta) * r,
        tz: center.z + Math.sin(theta) * r,
        launchDelay: i * cfg.staggerSec,
        launched: false,
      });
    }

    this.activeBarrages.push({
      center: center.clone(),
      lockedZone,
      impacts,
      remainingImpacts: cfg.rocketCount,
      elapsed: 0,
      doneFade: 0,
    });
  }

  _spawnKatyushaRocket(tx, tz, barrageRef) {
    const mesh = createKatyushaRocketMesh();
    mesh.scale.setScalar(1.38);
    // Launch from off-map south-west battery so rockets visibly arc into the battlefield!
    const sx = tx - 38 + (Math.random() - 0.5) * 8;
    const sz = tz + 34 + (Math.random() - 0.5) * 8;
    const sy = 5.5;
    const duration = SUPPORT_CONFIG.katyusha.flightDelay;
    const gravity = 28;
    const vx = (tx - sx) / duration;
    const vz = (tz - sz) / duration;
    const vy = (0.25 - sy + 0.5 * gravity * duration * duration) / duration;

    mesh.position.set(sx, sy, sz);
    mesh.lookAt(sx + vx, sy + vy, sz + vz);
    this.group.add(mesh);

    this.activeRockets.push({
      mesh,
      pos: new THREE.Vector3(sx, sy, sz),
      vel: new THREE.Vector3(vx, vy, vz),
      gravity,
      tx,
      tz,
      life: duration,
      smokeTimer: 0,
      barrageRef,
    });
  }

  _spawnTracerBeam(fromPos, toPos, color = 0xffd86b, radiusScale = 1.0, lifeSec = 0.14) {
    const dir = new THREE.Vector3().subVectors(toPos, fromPos);
    const len = Math.max(0.5, dir.length());
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065 * radiusScale, 0.11 * radiusScale, len, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
    );
    mesh.position.copy(fromPos).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    this.group.add(mesh);
    this.activeTracers.push({ mesh, life: lifeSec, maxLife: lifeSec });
  }

  /**
   * Dramatic visual AA Flak 38 defense fired skyward from P. 1000 "Ratte"'s rear AA mounts
   * whenever an Il-2M3 Shturmovik streaks within flak range!
   */
  _spawnRatteFlakBurst(ratte, planePos, shotIdx) {
    const side = shotIdx % 2 === 0 ? -1 : 1;
    const sinY = Math.sin(ratte.yaw);
    const cosY = Math.cos(ratte.yaw);
    // Ratte rear AA gun deck mounts (local X = ±2.45, Z = -2.8, Y = 3.25)
    const lx = side * 2.45;
    const lz = -2.8;
    const origin = new THREE.Vector3(
      ratte.pos.x + lx * cosY + lz * sinY,
      3.25,
      ratte.pos.z - lx * sinY + lz * cosY
    );

    // Aim flak airbursts just ahead/beside the streaking Il-2 so they frame the aircraft dramatically
    const burstPos = new THREE.Vector3(
      planePos.x + (Math.random() - 0.5) * 6.5,
      Math.max(5.5, planePos.y + (Math.random() - 0.45) * 3.0),
      planePos.z + (Math.random() - 0.5) * 6.5
    );

    // Bright German 20mm Flak tracer streak (green-gold) up into the sky
    this._spawnTracerBeam(origin, burstPos, shotIdx % 2 === 0 ? 0x9bff6e : 0xffb24a, 0.95, 0.16);

    // Classic WWII dark black flak cloud + orange shrapnel flash in mid-air!
    this.combat._spawnParticle({
      pos: burstPos.clone(),
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.45, (Math.random() - 0.5) * 0.8),
      color: 0xff8c2b,
      scale: 0.72,
      life: 0.22,
      grow: 2.2,
      gravity: 0,
    });
    for (let k = 0; k < 2; k++) {
      this.combat._spawnParticle({
        pos: burstPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.7)),
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.35 + Math.random() * 0.4, (Math.random() - 0.5) * 1.1),
        color: 0x242628,
        scale: 0.95 + Math.random() * 0.45,
        life: 0.95 + Math.random() * 0.35,
        grow: 2.4,
        gravity: -0.15,
      });
    }

    if (shotIdx % 2 === 0) {
      this.sfx.playEnemyShot?.('light');
    }
  }

  /**
   * Applies friendly-fire-free support blast damage to Axis enemies, outposts, boulders & trees.
   */
  _applySupportBlast(impactPos, damage, splashRadius, world, enemies, callbacks, isKatyusha = false) {
    this.combat.spawnExplosion(impactPos, isKatyusha ? 1.15 : 0.95, isKatyusha);
    world.addCrater(impactPos.x, impactPos.z, splashRadius * (isKatyusha ? 0.45 : 0.35));
    world.crushEnvironmentAt(impactPos.x, impactPos.z, splashRadius * 0.85, (tx, tz, c, isMetal) => {
      if (isMetal) this.combat.spawnRamSparks(new THREE.Vector3(tx, 0.7, tz));
      this.combat.spawnWoodDebris(tx, tz, c);
    });

    // Damage rocks / Dragon's Teeth inside blast
    for (const rock of world.rocks) {
      if (!rock.alive) continue;
      const rd = Math.hypot(rock.x - impactPos.x, rock.z - impactPos.z);
      if (rd <= splashRadius * 0.85 + rock.radius) {
        world.damageRock(rock, Math.round(damage * 0.95), (rx, rz, col, shattered) => {
          this.combat.spawnStoneDebris(rx, rz, col, shattered);
        });
      }
    }

    // Damage Axis enemies (ZERO friendly fire on KV-2 or BT-7s!)
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.pos.x - impactPos.x, e.pos.z - impactPos.z);
      const effDist = Math.max(0, d - e.radius);
      if (effDist <= splashRadius) {
        const falloff = effDist < 1.3 ? 1.0 : Math.max(0.5, 1 - (effDist / splashRadius) * 0.5);
        const splashMult = e.fragileToSplash ? 1.35 : 1.0;
        const dealt = Math.round(damage * falloff * splashMult);
        callbacks.onDamageEnemy(e, dealt, { sourceKind: 'top', impactPos });
      }
    }

    // Damage Axis outposts
    for (const op of world.outposts) {
      if (!op.alive) continue;
      const d = Math.hypot(op.x - impactPos.x, op.z - impactPos.z);
      if (d <= splashRadius + op.radius) {
        callbacks.onDamageOutpost(op, Math.round(damage * 0.88));
      }
    }
  }

  // ==========================================================================
  // PER-FRAME UPDATE
  // ==========================================================================

  update(dt, world, playerPos, playerRadius, enemies, camera, callbacks) {
    this.clock += dt;

    // 1. Tick cooldowns
    for (const k of ['bt7', 'il2', 'katyusha']) {
      if (this.cooldowns[k] > 0) {
        this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
      }
    }

    // 2. Animate active aiming indicator overlays
    if (this.targetingMode === 'il2_start' || this.targetingMode === 'il2_dir') {
      const anchored = this.targetingMode === 'il2_dir';
      drawCandidateAIl2(this.il2Ctx, this.il2Canvas.width, this.il2Canvas.height, this.clock, anchored, false);
      this.il2Tex.needsUpdate = true;
      const pos = anchored ? this.il2Anchor : this.cursorGround;
      this.il2AimGroup.position.set(pos.x, 0.14, pos.z);
      this.il2AimGroup.rotation.y = this.il2DirAngle;
      this.il2AimGroup.visible = true;
    } else if (this.targetingMode === 'katyusha') {
      drawKatyushaCircle(this.katCtx, this.katCanvas.width, this.clock, false);
      this.katTex.needsUpdate = true;
      this.katAimMesh.position.set(this.cursorGround.x, 0.14, this.cursorGround.z);
      this.katAimMesh.visible = true;
    }

    // 3. Update Allied BT-7 Escorts & Separation
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const a = this.allies[i];
      if (!a.alive) {
        this.group.remove(a.root);
        this.allies.splice(i, 1);
        continue;
      }
      a.update(dt, playerPos, world, enemies, this.combat, camera);

      // Soft separation from KV-2 so BT-7s never block or clip player tank
      const dx = a.pos.x - playerPos.x;
      const dz = a.pos.z - playerPos.z;
      const minD = a.radius + playerRadius + 0.35;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = minD - d;
        a.pos.x += (dx / d) * push;
        a.pos.z += (dz / d) * push;
        a.root.position.copy(a.pos);
      }

      // Soft separation from enemies
      for (const e of enemies) {
        if (!e.alive) continue;
        const ex = a.pos.x - e.pos.x;
        const ez = a.pos.z - e.pos.z;
        const eMin = a.radius + e.radius;
        const ed2 = ex * ex + ez * ez;
        if (ed2 < eMin * eMin && ed2 > 0.0001) {
          const ed = Math.sqrt(ed2);
          const push = (eMin - ed) * 0.65;
          a.pos.x += (ex / ed) * push;
          a.pos.z += (ez / ed) * push;
          a.root.position.copy(a.pos);
        }
      }
    }

    // Ally-to-ally separation
    for (let i = 0; i < this.allies.length; i++) {
      for (let j = i + 1; j < this.allies.length; j++) {
        const a = this.allies[i];
        const b = this.allies[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const minD = a.radius + b.radius + 0.4;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (minD - d) * 0.5;
          a.pos.x -= (dx / d) * push;
          a.pos.z -= (dz / d) * push;
          b.pos.x += (dx / d) * push;
          b.pos.z += (dz / d) * push;
          a.root.position.copy(a.pos);
          b.root.position.copy(b.pos);
        }
      }
    }

    // 4. Update Active Il-2M3 Strafing Runs
    const il2Cfg = SUPPORT_CONFIG.il2;
    const activeRatte = enemies.find((e) => e.alive && e.type === 'boss_ratte');
    for (let i = this.activeIl2Runs.length - 1; i >= 0; i--) {
      const r = this.activeIl2Runs[i];
      r.elapsed += dt;

      const travel = r.elapsed * il2Cfg.speed;
      const px = r.startX + r.dirX * travel;
      const pz = r.startZ + r.dirZ * travel;
      // Slight gentle dive over corridor, then climb away!
      const overStrip = r.elapsed >= il2Cfg.flyInDelay && r.firedBursts < il2Cfg.burstCount;
      const climb = Math.max(0, r.elapsed - (il2Cfg.flyInDelay + il2Cfg.length / il2Cfg.speed)) * 4.5;
      const py = il2Cfg.altitude + climb;

      r.plane.root.position.set(px, py, pz);
      r.plane.root.rotation.x = climb > 0 ? -0.14 : overStrip ? 0.06 : 0;
      if (r.plane.propGroup) r.plane.propGroup.rotation.z += dt * 42;
      r.shadow.position.set(px + 2.2, 0.09, pz + 2.2);

      // P. 1000 Ratte Active AA Flak Defense spectacle whenever Il-2 streaks within 44u!
      if (activeRatte) {
        const distToRatte = Math.hypot(px - activeRatte.pos.x, pz - activeRatte.pos.z);
        if (distToRatte <= 44) {
          r.flakTimer -= dt;
          if (r.flakTimer <= 0) {
            r.flakTimer = 0.15;
            this._spawnRatteFlakBurst(activeRatte, r.plane.root.position, r.flakShotIdx++);
          }
        }
      }

      // Update locked crimson-red warning corridor until final burst completes
      if (r.lockedZone) {
        if (r.firedBursts < il2Cfg.burstCount) {
          drawCandidateAIl2(r.lockedZone.ctx, 512, 144, this.clock, true, true);
          r.lockedZone.tex.needsUpdate = true;
        } else {
          r.lockedZone.mesh.material.opacity = Math.max(0, r.lockedZone.mesh.material.opacity - dt * 2.5);
          if (r.lockedZone.mesh.material.opacity <= 0.01) {
            this.group.remove(r.lockedZone.group);
            r.lockedZone.tex.dispose();
            r.lockedZone.mesh.material.dispose();
            r.lockedZone.mesh.geometry.dispose();
            r.lockedZone = null;
          }
        }
      }

      // Trigger 10 rapid bursts spaced evenly along the 26-unit corridor!
      const stripTime = il2Cfg.length / il2Cfg.speed;
      const burstInterval = stripTime / il2Cfg.burstCount;
      while (r.firedBursts < il2Cfg.burstCount && r.elapsed >= il2Cfg.flyInDelay + r.firedBursts * burstInterval) {
        const frac = (r.firedBursts + 0.5) / il2Cfg.burstCount;
        const along = frac * il2Cfg.length;
        const jitterLat = (Math.random() - 0.5) * 1.9;
        const perpX = -r.dirZ;
        const perpZ = r.dirX;
        const bx = r.anchor.x + r.dirX * along + perpX * jitterLat;
        const bz = r.anchor.z + r.dirZ * along + perpZ * jitterLat;
        const impact = new THREE.Vector3(bx, 0.25, bz);

        // Wing cannon flashes + glowing tracer beams from plane down to impact!
        for (const side of [-1, 1]) {
          const wingPos = new THREE.Vector3(
            px + perpX * side * 1.65 + r.dirX * 1.2,
            py - 0.35,
            pz + perpZ * side * 1.65 + r.dirZ * 1.2
          );
          this._spawnTracerBeam(wingPos, impact);
        }
        if (r.plane.muzzleFlashes) {
          for (const mf of r.plane.muzzleFlashes) mf.visible = true;
        }
        this.sfx.playIl2CannonBurst?.();
        this._applySupportBlast(impact, il2Cfg.burstDamage, il2Cfg.burstSplash, world, enemies, callbacks, false);
        callbacks.onSupportShake?.(0.32, 0.14);
        r.firedBursts++;
      }

      if (!overStrip && r.plane.muzzleFlashes) {
        for (const mf of r.plane.muzzleFlashes) mf.visible = false;
      }

      if (r.elapsed >= r.totalDur) {
        this.group.remove(r.plane.root);
        this.group.remove(r.shadow);
        if (r.lockedZone) {
          this.group.remove(r.lockedZone.group);
          r.lockedZone.tex.dispose();
          r.lockedZone.mesh.material.dispose();
          r.lockedZone.mesh.geometry.dispose();
        }
        this.activeIl2Runs.splice(i, 1);
      }
    }

    // 5. Update Active Katyusha Barrages & 20 Staggered M-13 Rockets
    const katCfg = SUPPORT_CONFIG.katyusha;
    for (let i = this.activeBarrages.length - 1; i >= 0; i--) {
      const b = this.activeBarrages[i];
      b.elapsed += dt;

      for (const imp of b.impacts) {
        if (!imp.launched && b.elapsed >= imp.launchDelay) {
          imp.launched = true;
          this._spawnKatyushaRocket(imp.tx, imp.tz, b);
        }
      }

      if (b.lockedZone) {
        if (b.remainingImpacts > 0) {
          drawKatyushaCircle(b.lockedZone.ctx, 512, this.clock, true);
          b.lockedZone.tex.needsUpdate = true;
        } else {
          b.doneFade += dt * 2.4;
          b.lockedZone.mesh.material.opacity = Math.max(0, 1 - b.doneFade);
          if (b.doneFade >= 1) {
            this.group.remove(b.lockedZone.mesh);
            b.lockedZone.tex.dispose();
            b.lockedZone.mesh.material.dispose();
            b.lockedZone.mesh.geometry.dispose();
            b.lockedZone = null;
            this.activeBarrages.splice(i, 1);
          }
        }
      } else if (b.remainingImpacts <= 0) {
        this.activeBarrages.splice(i, 1);
      }
    }

    for (let i = this.activeRockets.length - 1; i >= 0; i--) {
      const rk = this.activeRockets[i];
      rk.life -= dt;
      rk.vel.y -= rk.gravity * dt;
      rk.pos.addScaledVector(rk.vel, dt);
      rk.mesh.position.copy(rk.pos);
      if (rk.vel.lengthSq() > 0.01) {
        rk.mesh.lookAt(rk.pos.x + rk.vel.x, rk.pos.y + rk.vel.y, rk.pos.z + rk.vel.z);
      }

      rk.smokeTimer -= dt;
      if (rk.smokeTimer <= 0) {
        rk.smokeTimer = 0.025;
        this.combat._spawnParticle({
          pos: rk.pos.clone(),
          vel: new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.7, (Math.random() - 0.5) * 1.1),
          color: Math.random() > 0.3 ? 0xeaece6 : 0xffaa44,
          scale: 0.44,
          life: 0.46,
          grow: 2.0,
          gravity: -0.5,
        });
      }

      if (rk.life <= 0 || rk.pos.y <= 0.25) {
        const impact = new THREE.Vector3(rk.tx, 0.25, rk.tz);
        this._applySupportBlast(impact, katCfg.rocketDamage, katCfg.rocketSplash, world, enemies, callbacks, true);
        callbacks.onSupportShake?.(0.38, 0.16);
        if (rk.barrageRef) rk.barrageRef.remainingImpacts = Math.max(0, rk.barrageRef.remainingImpacts - 1);
        this.group.remove(rk.mesh);
        this.activeRockets.splice(i, 1);
      }
    }

    // 6. Update Il-2 Tracer Beams
    for (let i = this.activeTracers.length - 1; i >= 0; i--) {
      const tr = this.activeTracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.group.remove(tr.mesh);
        tr.mesh.geometry.dispose();
        tr.mesh.material.dispose();
        this.activeTracers.splice(i, 1);
      } else {
        tr.mesh.material.opacity = (tr.life / tr.maxLife) * 0.92;
      }
    }
  }

  getHudState() {
    return {
      points: Math.floor(this.points),
      rawPoints: this.points,
      maxPoints: SUPPORT_CONFIG.maxPoints,
      primaryCap: SUPPORT_CONFIG.primaryCap,
      overcharged: this.points > SUPPORT_CONFIG.primaryCap,
      cooldowns: { ...this.cooldowns },
      maxCooldowns: SUPPORT_CONFIG.cooldowns,
      costs: SUPPORT_CONFIG.costs,
      targetingMode: this.targetingMode,
      activeBt7: this.allies.length,
      maxBt7: SUPPORT_CONFIG.maxActiveBt7,
      canUse: {
        bt7: this.canAfford('bt7'),
        il2: this.canAfford('il2'),
        katyusha: this.canAfford('katyusha'),
      },
    };
  }
}
