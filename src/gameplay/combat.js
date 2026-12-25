import * as THREE from 'three';
import { makeStyledMaterial } from '../engine/scene.js';

/**
 * Handles ballistic shells (152mm player HE + enemy rounds + arcing Owl mortars),
 * explosive splash damage, vibrant cartoon-realism particles, and glowing field pickups!
 */
export class CombatSystem {
  constructor(scene, sfx) {
    this.scene = scene;
    this.sfx = sfx;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.projectiles = [];
    this.particles = [];
    this.pickups = [];
    this.dangerRings = [];

    // Shared geometries & materials for crisp 60 FPS WWII tank shells & particles
    this.particleGeo = new THREE.DodecahedronGeometry(0.32, 0);
    this.ringGeo = new THREE.RingGeometry(0.75, 1.0, 24);
    this._initShellAssets();
  }

  _initShellAssets() {
    this.shellAssets = {
      steelDark: makeStyledMaterial(0x2d3236, { roughness: 0.42, metalness: 0.65 }),
      heOlive: makeStyledMaterial(0x4a5738, { roughness: 0.48, metalness: 0.48 }),
      brass: makeStyledMaterial(0xe3b84b, { roughness: 0.3, metalness: 0.72 }),
      copper: makeStyledMaterial(0xc86d3b, { roughness: 0.38, metalness: 0.65 }),
      mortarBody: makeStyledMaterial(0x52574c, { roughness: 0.52, metalness: 0.45 }),
      tracerGold: new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.92 }),
      tracerSuper: new THREE.MeshBasicMaterial({ color: 0xff8c24, transparent: true, opacity: 0.95 }),
      tracerRed: new THREE.MeshBasicMaterial({ color: 0xff453a, transparent: true, opacity: 0.92 }),
      tracerAmber: new THREE.MeshBasicMaterial({ color: 0xffcc55, transparent: true, opacity: 0.9 }),
      tracerAlly: new THREE.MeshBasicMaterial({ color: 0x7ef79c, transparent: true, opacity: 0.94 }),
      tracerCore: new THREE.MeshBasicMaterial({ color: 0xfffce0 }),
    };
  }

  /**
   * Builds a recognizable 3D WWII projectile oriented along local +Z
   * (so lookAt(pos + vel) naturally pitches it along its ballistic arc!).
   */
  _createShellMesh(kind) {
    const a = this.shellAssets;
    const g = new THREE.Group();

    if (kind === 'he152' || kind === 'super_he') {
      const s = kind === 'super_he' ? 1.32 : 1.08;
      // Chunky Soviet 152mm OF-530 HE shell body
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16 * s, 0.17 * s, 0.68 * s, 12),
        kind === 'super_he' ? a.brass : a.heOlive
      );
      body.rotation.x = Math.PI / 2;
      g.add(body);

      // Tapered ogive nose cone
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.16 * s, 0.38 * s, 12),
        kind === 'super_he' ? a.copper : a.steelDark
      );
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.53 * s;
      g.add(nose);

      // Shiny brass nose fuze tip
      const fuze = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.14 * s, 8), a.brass);
      fuze.rotation.x = Math.PI / 2;
      fuze.position.z = 0.74 * s;
      g.add(fuze);

      // Twin copper driving bands around the shell waist
      for (const bz of [-0.14, 0.06]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.178 * s, 0.178 * s, 0.07 * s, 12), a.copper);
        band.rotation.x = Math.PI / 2;
        band.position.z = bz * s;
        g.add(band);
      }

      // Glowing hot tracer flame tail!
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.16 * s, 1.05 * s, 10),
        kind === 'super_he' ? a.tracerSuper : a.tracerGold
      );
      flame.rotation.x = -Math.PI / 2;
      flame.position.z = -0.84 * s;
      g.add(flame);

      const core = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.58 * s, 8), a.tracerCore);
      core.rotation.x = -Math.PI / 2;
      core.position.z = -0.6 * s;
      g.add(core);
      return g;
    }

    if (kind === 'rocket380') {
      // Colossal Sturmtiger 380mm RW 61 rocket projectile!
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 1.12, 14), a.steelDark);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), a.copper);
      nose.scale.set(1, 1, 1.25);
      nose.position.z = 0.56;
      g.add(nose);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.22, 14), a.brass);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.z = -0.62;
      g.add(nozzle);

      // Roaring rocket motor exhaust cone
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.85, 12), a.tracerSuper);
      plume.rotation.x = -Math.PI / 2;
      plume.position.z = -1.62;
      g.add(plume);

      const core = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.0, 10), a.tracerCore);
      core.rotation.x = -Math.PI / 2;
      core.position.z = -1.2;
      g.add(core);
      return g;
    }

    if (kind === 'nebel_rocket') {
      // Iconic WWII 15 cm Wurfgranate 41 Nebelwerfer rocket with roaring flame plume & venturi nozzle!
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.145, 1.08, 12), a.heOlive);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      // Yellow-ochre HE warhead identification band near forward motor collar
      const heBand = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.14, 12), a.brass);
      heBand.rotation.x = Math.PI / 2;
      heBand.position.z = 0.24;
      g.add(heBand);

      // Pointed ballistic warhead nose cone + brass percussion fuze tip
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 12), a.steelDark);
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.74;
      g.add(nose);

      const fuze = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 8), a.brass);
      fuze.rotation.x = Math.PI / 2;
      fuze.position.z = 0.99;
      g.add(fuze);

      // Rear flared steel spin-stabilized venturi rocket nozzle collar
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.18, 12), a.steelDark);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.z = -0.61;
      g.add(nozzle);

      // Long roaring bright orange-gold rocket motor exhaust plume + white-hot core!
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.75, 10), a.tracerSuper);
      plume.rotation.x = -Math.PI / 2;
      plume.position.z = -1.55;
      g.add(plume);

      const core = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.95, 8), a.tracerCore);
      core.rotation.x = -Math.PI / 2;
      core.position.z = -1.16;
      g.add(core);
      return g;
    }

    if (kind === 'mortar') {
      // Authentic WWII finned 105mm mortar bomb!
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), a.mortarBody);
      body.scale.set(1, 1, 1.85);
      g.add(body);

      const fuze = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), a.brass);
      fuze.rotation.x = Math.PI / 2;
      fuze.position.z = 0.38;
      g.add(fuze);

      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.42, 8), a.steelDark);
      boom.rotation.x = Math.PI / 2;
      boom.position.z = -0.44;
      g.add(boom);

      // 4 tail stabilizer fins
      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.22), a.steelDark);
        fin.position.z = -0.58;
        fin.rotation.z = (f * Math.PI) / 2;
        g.add(fin);
      }

      const glow = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 8), a.tracerRed);
      glow.rotation.x = -Math.PI / 2;
      glow.position.z = -0.88;
      g.add(glow);
      return g;
    }

    if (kind === 'heavy' || kind === 'at') {
      // Sleek elongated WWII German AP / HVAP shell with bright crimson-orange tracer tail!
      const s = kind === 'heavy' ? 1.05 : 0.92;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.12 * s, 0.62 * s, 10), a.steelDark);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.36 * s, 10), a.copper);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.48 * s;
      g.add(tip);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.126 * s, 0.126 * s, 0.06 * s, 10), a.brass);
      band.rotation.x = Math.PI / 2;
      band.position.z = -0.14 * s;
      g.add(band);

      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.11 * s, 1.15 * s, 8),
        kind === 'at' ? a.tracerRed : a.tracerSuper
      );
      tail.rotation.x = -Math.PI / 2;
      tail.position.z = -0.85 * s;
      g.add(tail);

      const core = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.6 * s, 8), a.tracerCore);
      core.rotation.x = -Math.PI / 2;
      core.position.z = -0.58 * s;
      g.add(core);
      return g;
    }

    if (kind === 'ally45') {
      // Soviet 45mm 20-K AP tracer round (crisp emerald-gold Soviet wingman tracer!)
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.44, 10), a.steelDark);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 10), a.brass);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.34;
      g.add(tip);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.95, 8), a.tracerAlly);
      tail.rotation.x = -Math.PI / 2;
      tail.position.z = -0.68;
      g.add(tail);

      const core = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.48, 8), a.tracerCore);
      core.rotation.x = -Math.PI / 2;
      core.position.z = -0.44;
      g.add(core);
      return g;
    }

    // Small-caliber 20mm autocannon tracer dart
    const dart = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 8), a.brass);
    dart.rotation.x = Math.PI / 2;
    dart.position.z = 0.12;
    g.add(dart);

    const streak = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.85, 8), a.tracerAmber);
    streak.rotation.x = -Math.PI / 2;
    streak.position.z = -0.45;
    g.add(streak);
    return g;
  }

  clear() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.projectiles = [];
    this.particles = [];
    this.pickups = [];
    this.dangerRings = [];
  }

  /**
   * Fires the KV-2's iconic 152mm High-Explosive howitzer shell!
   * When targetDist is provided (e.g. mouse aim reticle), computes a crisp
   * ballistic arc that lands right on target while still detonating on direct hits.
   */
  firePlayerShell(origin, dir, { damage, splashRadius, isSuperHE, targetDist = null }) {
    const kind = isSuperHE ? 'super_he' : 'he152';
    const mesh = this._createShellMesh(kind);
    mesh.position.copy(origin);
    this.group.add(mesh);

    const speed = isSuperHE ? 42 : 38;
    const gravity = 14.5;
    let vy = 2.6;
    let maxLife = 1.65;

    if (targetDist !== null) {
      const clampedDist = Math.max(5, Math.min(46, targetDist));
      const flightTime = clampedDist / speed;
      // Solve y(t) = origin.y + vy*t - 0.5*g*t^2 = 0.2
      vy = (0.2 - origin.y + 0.5 * gravity * flightTime * flightTime) / flightTime;
      maxLife = flightTime + 0.12;
    }

    const vel = new THREE.Vector3(dir.x * speed, vy, dir.z * speed);
    mesh.lookAt(origin.x + vel.x, origin.y + vel.y, origin.z + vel.z);

    this.projectiles.push({
      owner: 'player',
      kind,
      originPos: origin.clone(),
      mesh,
      pos: origin.clone(),
      vel,
      gravity,
      damage,
      splashRadius,
      life: maxLife,
      smokeTimer: 0,
    });

    // Big muzzle flash + smoke ring burst!
    this.spawnMuzzleFlash(origin, dir, isSuperHE ? 1.5 : 1.15);
    this.sfx.playCannonBoom(isSuperHE);
  }

  /**
   * Fires an allied Soviet BT-7 45mm 20-K AP round at an Axis enemy!
   */
  fireAllyShell(origin, targetPos, { damage = 28, speed = 31 } = {}) {
    const dir = new THREE.Vector3(targetPos.x - origin.x, 0, targetPos.z - origin.z);
    if (dir.lengthSq() < 0.001) return;
    dir.normalize();

    const mesh = this._createShellMesh('ally45');
    const vel = new THREE.Vector3(dir.x * speed, 0, dir.z * speed);
    mesh.position.copy(origin);
    mesh.lookAt(origin.x + vel.x, origin.y + vel.y, origin.z + vel.z);
    this.group.add(mesh);

    this.projectiles.push({
      owner: 'ally',
      kind: 'ally45',
      originPos: origin.clone(),
      mesh,
      pos: origin.clone(),
      vel,
      gravity: 0,
      damage,
      splashRadius: 1.4,
      life: 1.45,
      smokeTimer: 0,
    });
    this.spawnMuzzleFlash(origin, dir, 0.56);
    this.sfx.playAllyShot?.();
  }

  /**
   * Fires enemy projectile (direct AP/autocannon shell, finned mortar bomb, or Sturmtiger 380mm rocket).
   */
  fireEnemyShot(
    origin,
    targetPos,
    { kind = 'light', caliber = 'small', caliberLabel = '20mm', damage = 12, speed = 24, splash = 0 }
  ) {
    const dir = new THREE.Vector3(targetPos.x - origin.x, 0, targetPos.z - origin.z);
    const dist = Math.max(0.1, dir.length());
    dir.normalize();

    if (kind === 'mortar' || kind === 'rocket380' || kind === 'nebel_rocket') {
      const isRocket = kind === 'rocket380';
      const isNebel = kind === 'nebel_rocket';
      const grav = isRocket ? 16 : isNebel ? 18 : 22;
      const flightTime = Math.max(
        isRocket ? 1.45 : isNebel ? 1.15 : 1.05,
        Math.min(isRocket ? 2.25 : 1.9, dist / (isRocket ? 17 : isNebel ? 19 : 20))
      );
      // Solve y(t) = origin.y + vy*t - 0.5*g*t^2 = 0.2 so high muzzles still land dead-center on the warning ring
      const vy = (0.2 - origin.y + 0.5 * grav * flightTime * flightTime) / flightTime;
      const vx = (targetPos.x - origin.x) / flightTime;
      const vz = (targetPos.z - origin.z) / flightTime;

      const mesh = this._createShellMesh(kind);
      mesh.position.copy(origin);
      mesh.lookAt(origin.x + vx, origin.y + vy, origin.z + vz);
      this.group.add(mesh);

      // Telegraph landing spot with pulsing red warning ring!
      const ringMat = new THREE.MeshBasicMaterial({
        color: isRocket ? 0xff2a1a : isNebel ? 0xff5a24 : 0xff3b30,
        transparent: true,
        opacity: isRocket ? 0.72 : 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(targetPos.x, 0.08, targetPos.z);
      ring.scale.set(splash, splash, 1);
      this.group.add(ring);

      this.projectiles.push({
        owner: 'enemy',
        kind,
        caliber: 'top',
        caliberLabel,
        originPos: origin.clone(),
        mesh,
        ring,
        pos: origin.clone(),
        vel: new THREE.Vector3(vx, vy, vz),
        gravity: grav,
        damage,
        splashRadius: splash,
        life: flightTime + 0.3,
        smokeTimer: 0,
      });
      this.spawnMuzzleFlash(origin, dir, isRocket ? 1.45 : isNebel ? 1.1 : 0.85);
      this.sfx.playEnemyShot(isRocket ? 'heavy' : 'mortar');
      return;
    }

    const mesh = this._createShellMesh(kind);
    const flightT = Math.max(0.35, dist / speed);
    const directVy = origin.y > 1.8 ? Math.max(-1.6, (1.5 - origin.y) / flightT) : 0;
    const vel = new THREE.Vector3(dir.x * speed, directVy, dir.z * speed);
    mesh.position.copy(origin);
    mesh.lookAt(origin.x + vel.x, origin.y + vel.y, origin.z + vel.z);
    this.group.add(mesh);

    this.projectiles.push({
      owner: 'enemy',
      kind,
      caliber,
      caliberLabel,
      originPos: origin.clone(),
      mesh,
      pos: origin.clone(),
      vel,
      gravity: 0,
      damage,
      splashRadius: splash,
      life: 2.4,
      smokeTimer: 0,
    });
    this.spawnMuzzleFlash(origin, dir, kind === 'heavy' ? 1.05 : kind === 'at' ? 0.72 : 0.42);
    this.sfx.playEnemyShot(kind === 'heavy' ? 'heavy' : 'light');
  }

  spawnMuzzleFlash(pos, dir, scale = 1) {
    for (let i = 0; i < 12; i++) {
      const isFire = i < 6;
      this._spawnParticle({
        pos: pos.clone().addScaledVector(dir, 0.25),
        vel: new THREE.Vector3(
          dir.x * (5 + Math.random() * 7) + (Math.random() - 0.5) * 4,
          1.2 + Math.random() * 2.5,
          dir.z * (5 + Math.random() * 7) + (Math.random() - 0.5) * 4
        ),
        color: isFire ? (Math.random() > 0.4 ? 0xffb838 : 0xfff3a8) : 0x9aa092,
        scale: (isFire ? 0.85 : 0.75) * scale,
        life: isFire ? 0.22 : 0.52,
        grow: isFire ? 1.8 : 2.2,
        gravity: isFire ? 0 : -1.5,
      });
    }
  }

  spawnExplosion(pos, scale = 1.0, isSuper = false) {
    const count = Math.round(18 * scale);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (2.5 + Math.random() * 8.5) * scale;
      const isCore = i < count * 0.48;
      this._spawnParticle({
        pos: new THREE.Vector3(pos.x, pos.y + 0.35, pos.z),
        vel: new THREE.Vector3(
          Math.cos(angle) * spd,
          2.5 + Math.random() * 6.5 * scale,
          Math.sin(angle) * spd
        ),
        color: isCore
          ? isSuper
            ? 0xffcf40
            : Math.random() > 0.4
              ? 0xff7722
              : 0xffe066
          : Math.random() > 0.35
            ? 0x45423d
            : 0x7c766e,
        scale: (isCore ? 1.1 : 1.25) * scale,
        life: (isCore ? 0.34 : 0.78) + Math.random() * 0.25,
        grow: isCore ? 1.5 : 2.1,
        gravity: isCore ? 2 : -1.8,
      });
    }
    this.sfx.playExplosion(scale);
  }

  spawnWoodDebris(x, z, colorHex) {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5;
      this._spawnParticle({
        pos: new THREE.Vector3(x, 0.9 + Math.random() * 1.4, z),
        vel: new THREE.Vector3(Math.cos(a) * spd, 3.2 + Math.random() * 4.5, Math.sin(a) * spd),
        color: i % 3 === 0 ? 0x7c5432 : colorHex,
        scale: 0.55 + Math.random() * 0.4,
        life: 0.6 + Math.random() * 0.35,
        grow: 0.2,
        gravity: 12,
      });
    }
  }

  spawnStoneDebris(x, z, colorHex, shattered = false) {
    const count = shattered ? 18 : 8;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (shattered ? 3.5 : 2.0) + Math.random() * (shattered ? 6.5 : 3.5);
      this._spawnParticle({
        pos: new THREE.Vector3(x, 0.7 + Math.random() * 1.1, z),
        vel: new THREE.Vector3(Math.cos(a) * spd, 3.2 + Math.random() * 5.2, Math.sin(a) * spd),
        color: i % 3 === 0 ? 0x9aa09a : colorHex,
        scale: (shattered ? 0.65 : 0.42) + Math.random() * 0.38,
        life: 0.55 + Math.random() * 0.35,
        grow: 0.1,
        gravity: 15,
      });
    }
  }

  spawnExhaustPuff(pos) {
    this._spawnParticle({
      pos,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.4 + Math.random() * 0.8, (Math.random() - 0.5) * 0.8),
      color: 0x5c6057,
      scale: 0.42,
      life: 0.55,
      grow: 2.1,
      gravity: -0.6,
    });
  }

  /**
   * Bright silver-gold sparks spraying off thick KV-2 armor on ricochet!
   */
  spawnRicochetSparks(pos, awayDir) {
    for (let i = 0; i < 12; i++) {
      const spread = 5.5;
      this._spawnParticle({
        pos: new THREE.Vector3(pos.x, Math.max(1.1, pos.y), pos.z),
        vel: new THREE.Vector3(
          awayDir.x * (6 + Math.random() * 8) + (Math.random() - 0.5) * spread,
          3.2 + Math.random() * 5.2,
          awayDir.z * (6 + Math.random() * 8) + (Math.random() - 0.5) * spread
        ),
        color: i % 2 === 0 ? 0xffffff : 0xffe478,
        scale: 0.3 + Math.random() * 0.22,
        life: 0.26 + Math.random() * 0.16,
        grow: -0.5,
        gravity: 14,
      });
    }
  }

  /**
   * Metallic crunch sparks when the 52-ton KV-2 rams a critter vehicle!
   */
  spawnRamSparks(pos) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 7;
      this._spawnParticle({
        pos: new THREE.Vector3(pos.x, 0.9, pos.z),
        vel: new THREE.Vector3(Math.cos(a) * spd, 3 + Math.random() * 4.5, Math.sin(a) * spd),
        color: i < 8 ? 0xffcf56 : 0x8b8e85,
        scale: 0.4 + Math.random() * 0.25,
        life: 0.34 + Math.random() * 0.18,
        grow: 0.2,
        gravity: 13,
      });
    }
  }

  _spawnParticle({ pos, vel, color, scale, life, grow, gravity }) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(this.particleGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(scale);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    this.group.add(mesh);

    this.particles.push({
      mesh,
      vel,
      life,
      maxLife: life,
      startScale: scale,
      grow,
      gravity,
    });
  }

  /**
   * Drops a glowing bobbing field pickup crate!
   * Set `persistent = true` for pre-placed tactical supply caches (e.g. Stage 4 Central Crossroads).
   */
  spawnPickup(x, z, type = null, persistent = false) {
    // Weighted random: 33% Honey-Berry Health Box, balanced with Super-HE, Acorn Shield & Espresso
    let chosen = type;
    if (!chosen) {
      const r = Math.random();
      if (r < 0.33) chosen = 'repair';
      else if (r < 0.58) chosen = 'super_he';
      else if (r < 0.81) chosen = 'shield';
      else chosen = 'espresso';
    }
    const palette = {
      repair: { box: 0x5ec962, glow: 0xa9f5a9, label: '+35 HP Honey-Berry Kit!' },
      super_he: { box: 0xf5842c, glow: 0xffd166, label: 'SUPER-HE 152mm ×3!' },
      espresso: { box: 0x62b6cb, glow: 0xbef2ff, label: 'ESPRESSO LOADER (10s)!' },
      shield: { box: 0xd4a24c, glow: 0xffe89e, label: 'ACORN ARMOR SHIELD!' },
    }[chosen];

    const g = new THREE.Group();
    g.position.set(x, 0.85, z);

    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      makeStyledMaterial(palette.box, { roughness: 0.5, emissive: palette.box, emissiveIntensity: 0.25 })
    );
    crate.castShadow = true;
    g.add(crate);

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.26, 1.24),
      makeStyledMaterial(0xfbf5e6, { roughness: 0.4 })
    );
    g.add(band);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.32, 20),
      new THREE.MeshBasicMaterial({
        color: palette.glow,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.78;
    g.add(ring);

    this.group.add(g);
    this.pickups.push({
      mesh: g,
      crate,
      type: chosen,
      label: palette.label,
      x,
      z,
      age: 0,
      life: 28,
      persistent,
    });
  }

  update(dt, world, playerPos, playerRadius, enemies, callbacks, allies = []) {
    // 1. Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      // Dynamically orient every shell nose along its live ballistic velocity vector!
      if (p.vel.lengthSq() > 0.01) {
        p.mesh.lookAt(p.pos.x + p.vel.x, p.pos.y + p.vel.y, p.pos.z + p.vel.z);
      }

      // Smoke trail for 152mm, mortar, Nebelwerfer 15cm rockets & Sturmtiger 380mm rockets
      if (p.owner === 'player' || p.kind === 'mortar' || p.kind === 'rocket380' || p.kind === 'nebel_rocket') {
        p.smokeTimer -= dt;
        if (p.smokeTimer <= 0) {
          p.smokeTimer = p.kind === 'nebel_rocket' ? 0.018 : p.kind === 'rocket380' ? 0.022 : 0.032;
          this._spawnParticle({
            pos: p.pos.clone(),
            vel: new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.55, (Math.random() - 0.5) * 0.7),
            color:
              p.kind === 'nebel_rocket'
                ? 0xe8ece8
                : p.kind === 'super_he' || p.kind === 'rocket380'
                  ? 0xffcb66
                  : 0xcfcfc4,
            scale: p.kind === 'rocket380' ? 0.72 : p.kind === 'nebel_rocket' ? 0.48 : p.kind === 'super_he' ? 0.52 : 0.36,
            life: p.kind === 'nebel_rocket' ? 0.62 : p.kind === 'rocket380' ? 0.48 : 0.32,
            grow: p.kind === 'nebel_rocket' ? 2.1 : 1.7,
            gravity: -0.5,
          });
        }
      }

      if (p.ring) {
        const pulse = 0.85 + Math.sin(p.life * 22) * 0.15;
        p.ring.material.opacity = 0.45 + pulse * 0.3;
      }

      let detonated = false;

      // Ground impact
      if (p.pos.y <= 0.2 || p.life <= 0) {
        detonated = true;
      }

      // Intact boulder hit (non-arcing shells)
      if (!detonated && p.kind !== 'mortar' && p.kind !== 'rocket380' && p.kind !== 'nebel_rocket') {
        for (const rock of world.rocks) {
          if (!rock.alive) continue;
          const dx = p.pos.x - rock.x;
          const dz = p.pos.z - rock.z;
          if (dx * dx + dz * dz < (rock.radius + 0.3) * (rock.radius + 0.3)) {
            detonated = true;
            break;
          }
        }
      }

      // Player or Allied BT-7 shell hitting enemies or outposts directly
      if (!detonated && (p.owner === 'player' || p.owner === 'ally')) {
        for (const e of enemies) {
          if (!e.alive) continue;
          const dx = p.pos.x - e.pos.x;
          const dz = p.pos.z - e.pos.z;
          const hitPad = p.owner === 'ally' ? 0.35 : 0.55;
          if (dx * dx + dz * dz < (e.radius + hitPad) * (e.radius + hitPad)) {
            detonated = true;
            break;
          }
        }
        if (!detonated) {
          for (const op of world.outposts) {
            if (!op.alive) continue;
            const dx = p.pos.x - op.x;
            const dz = p.pos.z - op.z;
            if (dx * dx + dz * dz < (op.radius + 0.45) * (op.radius + 0.45)) {
              detonated = true;
              break;
            }
          }
        }
      }

      // Enemy shell hitting player or allied BT-7s
      if (!detonated && p.owner === 'enemy' && p.kind !== 'mortar' && p.kind !== 'rocket380' && p.kind !== 'nebel_rocket') {
        const dx = p.pos.x - playerPos.x;
        const dz = p.pos.z - playerPos.z;
        if (dx * dx + dz * dz < (playerRadius + 0.35) * (playerRadius + 0.35)) {
          detonated = true;
        } else if (allies && allies.length > 0) {
          for (const ally of allies) {
            if (!ally.alive) continue;
            const adx = p.pos.x - ally.pos.x;
            const adz = p.pos.z - ally.pos.z;
            if (adx * adx + adz * adz < (ally.radius + 0.35) * (ally.radius + 0.35)) {
              detonated = true;
              break;
            }
          }
        }
      }

      if (detonated) {
        this._detonateProjectile(p, world, playerPos, playerRadius, enemies, callbacks, allies);
        this.group.remove(p.mesh);
        p.mesh.traverse((child) => {
          if (child.isMesh && child.geometry) child.geometry.dispose();
        });
        if (p.ring) {
          this.group.remove(p.ring);
          p.ring.material.dispose();
        }
        this.projectiles.splice(i, 1);
      }
    }

    // 2. Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.group.remove(pt.mesh);
        pt.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      pt.vel.y -= pt.gravity * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      if (pt.mesh.position.y < 0.08) {
        pt.mesh.position.y = 0.08;
        pt.vel.multiplyScalar(0.55);
      }
      const prog = 1 - pt.life / pt.maxLife;
      const sc = pt.startScale * (1 + prog * pt.grow);
      pt.mesh.scale.setScalar(sc);
      pt.mesh.rotation.x += dt * 3;
      pt.mesh.rotation.y += dt * 2;
      pt.mesh.material.opacity = Math.max(0, 1 - prog);
    }

    // 3. Update Pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;
      if (!pk.persistent) pk.life -= dt;
      pk.crate.rotation.y += dt * 2.2;
      pk.crate.position.y = Math.sin(pk.age * 4) * 0.22;

      const dx = playerPos.x - pk.x;
      const dz = playerPos.z - pk.z;
      const dist = Math.hypot(dx, dz);

      // Gentle magnet pull when close
      if (dist < 5.5 && dist > 0.1) {
        const pull = dt * 7.5;
        pk.x += (dx / dist) * pull;
        pk.z += (dz / dist) * pull;
        pk.mesh.position.set(pk.x, 0.85, pk.z);
      }

      if (dist < playerRadius + 1.35) {
        callbacks.onPickup(pk);
        this.sfx.playPickup();
        this.group.remove(pk.mesh);
        this.pickups.splice(i, 1);
        continue;
      }

      if (pk.life <= 0) {
        this.group.remove(pk.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  _detonateProjectile(p, world, playerPos, playerRadius, enemies, callbacks, allies = []) {
    const impact = new THREE.Vector3(p.pos.x, 0.25, p.pos.z);

    if (p.owner === 'ally') {
      let bounced = false;
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.pos.x - impact.x, e.pos.z - impact.z);
        if (d <= e.radius + p.splashRadius) {
          const res = callbacks.onDamageEnemy(e, p.damage, {
            sourceKind: 'ally45',
            impactPos: impact,
            originPos: p.originPos || impact,
          });
          if (res && res.bounced) {
            bounced = true;
            const away = new THREE.Vector3(
              (p.originPos ? p.originPos.x : impact.x) - e.pos.x,
              0,
              (p.originPos ? p.originPos.z : impact.z) - e.pos.z
            ).normalize();
            this.spawnRicochetSparks(impact, away);
          }
          break;
        }
      }
      if (!bounced) {
        this.spawnExplosion(impact, 0.52, false);
        for (const op of world.outposts) {
          if (!op.alive) continue;
          const d = Math.hypot(op.x - impact.x, op.z - impact.z);
          if (d <= op.radius + p.splashRadius) {
            callbacks.onDamageOutpost(op, p.damage);
            break;
          }
        }
      }
      return;
    }

    if (p.owner === 'player') {
      const isSuper = p.kind === 'super_he';
      this.spawnExplosion(impact, isSuper ? 1.55 : 1.18, isSuper);
      world.addCrater(impact.x, impact.z, p.splashRadius * 0.56);
      world.crushEnvironmentAt(impact.x, impact.z, p.splashRadius * 0.82, (tx, tz, c, isMetal) => {
        if (isMetal) this.spawnRamSparks(new THREE.Vector3(tx, 0.7, tz));
        this.spawnWoodDebris(tx, tz, c);
      });
      callbacks.onPlayerExplosion(impact, isSuper ? 0.95 : 0.62);

      let killsThisBlast = 0;
      let hitAnything = false;

      // Splash damage to enemies: preserves exact KV-2 HE distance falloff + directional armor on armored vehicles!
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.pos.x - impact.x, e.pos.z - impact.z);
        const effDist = Math.max(0, d - e.radius);
        if (effDist <= p.splashRadius) {
          const falloff = effDist < 1.2 ? 1.0 : Math.max(0.45, 1 - (effDist / p.splashRadius) * 0.55);
          const splashMult = e.fragileToSplash ? 1.35 : 1.0;
          const baseDealt = p.damage * falloff * splashMult;
          hitAnything = true;
          const res = callbacks.onDamageEnemy(e, baseDealt, {
            sourceKind: 'he152',
            impactPos: impact,
            originPos: p.originPos || playerPos,
            isSuperHE: isSuper,
          });
          if (res && res.zone === 'front' && (res.tier === 'heavy' || res.tier === 'super')) {
            const away = new THREE.Vector3(impact.x - e.pos.x, 0, impact.z - e.pos.z);
            if (away.lengthSq() > 0.001) away.normalize();
            else away.set(0, 0, 1);
            this.spawnRicochetSparks(impact, away);
          } else if (res && res.zone === 'rear' && res.tier !== 'none') {
            this.spawnRamSparks(e.pos);
          }
          if (res === true || (res && res.killed)) killsThisBlast++;
        }
      }

      // Splash damage to destructible boulders (2 standard 152mm hits or 1 Super-HE shatters!)
      for (const rock of world.rocks) {
        if (!rock.alive) continue;
        const d = Math.hypot(rock.x - impact.x, rock.z - impact.z);
        if (d <= p.splashRadius * 0.85 + rock.radius) {
          const rockDmg = isSuper ? Math.round(p.damage * 1.35) : p.damage;
          world.damageRock(rock, rockDmg, (rx, rz, col, shattered) => {
            this.spawnStoneDebris(rx, rz, col, shattered);
          });
        }
      }

      // Splash damage to outposts
      for (const op of world.outposts) {
        if (!op.alive) continue;
        const d = Math.hypot(op.x - impact.x, op.z - impact.z);
        if (d <= p.splashRadius + op.radius) {
          hitAnything = true;
          callbacks.onDamageOutpost(op, p.damage);
        }
      }

      if (killsThisBlast >= 2) {
        callbacks.onMultiKill(killsThisBlast);
      } else if (hitAnything) {
        callbacks.onPlayerHit();
      }
    } else {
      // Enemy shot detonation -> check directional KV-2 armor & rock cover damage!
      const isRocket = p.kind === 'rocket380';
      const isArcing = p.kind === 'mortar' || isRocket || p.kind === 'nebel_rocket';

      // Enemy heavy shells & Sturmtiger 380mm rockets also chip/shatter boulders!
      if (p.kind === 'heavy' || isArcing) {
        const rockHitR = isRocket ? p.splashRadius * 0.85 : isArcing ? 2.4 : 1.1;
        const rockDmg = isRocket ? 140 : p.kind === 'mortar' ? 65 : 42;
        for (const rock of world.rocks) {
          if (!rock.alive) continue;
          const rd = Math.hypot(rock.x - impact.x, rock.z - impact.z);
          if (rd <= rockHitR + rock.radius) {
            world.damageRock(rock, rockDmg, (rx, rz, col, shattered) => {
              this.spawnStoneDebris(rx, rz, col, shattered);
            });
          }
        }
      }

      if (isRocket) {
        world.crushEnvironmentAt(impact.x, impact.z, p.splashRadius * 0.85, (tx, tz, c) =>
          this.spawnWoodDebris(tx, tz, c)
        );
      }

      const d = Math.hypot(playerPos.x - impact.x, playerPos.z - impact.z);
      const hitRad = p.splashRadius > 0 ? p.splashRadius + playerRadius * 0.55 : playerRadius + 0.55;
      let bounced = false;

      if (d <= hitRad) {
        const res = callbacks.onDamagePlayer({
          damage: p.damage,
          caliber: p.caliber || 'small',
          caliberLabel: p.caliberLabel || '20mm',
          originPos: p.originPos || impact,
          impactPos: impact,
          isMortar: isArcing,
        });
        bounced = !!(res && res.bounced);
      }

      // Also apply enemy damage to allied wingmen (routed by armorClass for future medium/heavy allies!)
      if (allies && allies.length > 0) {
        for (const ally of allies) {
          if (!ally.alive) continue;
          const ad = Math.hypot(ally.pos.x - impact.x, ally.pos.z - impact.z);
          const allyHitRad = p.splashRadius > 0 ? p.splashRadius + ally.radius * 0.55 : ally.radius + 0.5;
          if (ad <= allyHitRad) {
            const allyHitInfo = {
              damage: p.damage,
              caliber: p.caliber || 'small',
              caliberLabel: p.caliberLabel || '20mm',
              originPos: p.originPos || impact,
              impactPos: impact,
              isMortar: isArcing,
            };
            if ((!ally.armorClass || ally.armorClass === 'light') && callbacks.onLightArmorAlly) {
              callbacks.onLightArmorAlly(ally, allyHitInfo);
            } else if (callbacks.onDamageAlly) {
              callbacks.onDamageAlly(ally, allyHitInfo);
            }
          }
        }
      }

      if (bounced) {
        const away = new THREE.Vector3(
          (p.originPos ? p.originPos.x : impact.x) - playerPos.x,
          0,
          (p.originPos ? p.originPos.z : impact.z) - playerPos.z
        ).normalize();
        this.spawnRicochetSparks(impact, away);
      } else {
        const scale = isRocket ? 1.85 : p.kind === 'mortar' ? 0.95 : p.kind === 'heavy' ? 0.72 : 0.42;
        this.spawnExplosion(impact, scale, isRocket);
        if (isArcing) {
          world.addCrater(impact.x, impact.z, isRocket ? 3.5 : 1.9);
        }
      }
    }
  }
}
