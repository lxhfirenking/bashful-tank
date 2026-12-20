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

    // Shared geometries for smooth 60 FPS
    this.shellGeo = new THREE.SphereGeometry(0.28, 10, 8);
    this.smallBulletGeo = new THREE.SphereGeometry(0.18, 8, 8);
    this.particleGeo = new THREE.DodecahedronGeometry(0.32, 0);
    this.ringGeo = new THREE.RingGeometry(0.75, 1.0, 24);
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
    const mat = new THREE.MeshBasicMaterial({
      color: isSuperHE ? 0xffae2b : 0xffe680,
    });
    const mesh = new THREE.Mesh(this.shellGeo, mat);
    mesh.scale.set(isSuperHE ? 1.45 : 1.15, isSuperHE ? 1.45 : 1.15, isSuperHE ? 2.1 : 1.75);
    mesh.position.copy(origin);
    mesh.lookAt(origin.x + dir.x, origin.y, origin.z + dir.z);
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

    this.projectiles.push({
      owner: 'player',
      kind: isSuperHE ? 'super_he' : 'he152',
      mesh,
      pos: origin.clone(),
      vel: new THREE.Vector3(dir.x * speed, vy, dir.z * speed),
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
   * Fires enemy projectile (direct shot or arcing Owl mortar with red ground ring).
   */
  fireEnemyShot(
    origin,
    targetPos,
    { kind = 'light', caliber = 'small', caliberLabel = '20mm', damage = 12, speed = 24, splash = 0 }
  ) {
    const dir = new THREE.Vector3(targetPos.x - origin.x, 0, targetPos.z - origin.z);
    const dist = Math.max(0.1, dir.length());
    dir.normalize();

    if (kind === 'mortar' || kind === 'rocket380') {
      const isRocket = kind === 'rocket380';
      const grav = isRocket ? 16 : 22;
      const flightTime = Math.max(isRocket ? 1.45 : 1.05, Math.min(isRocket ? 2.25 : 1.85, dist / (isRocket ? 17 : 20)));
      const vy = 0.5 * grav * flightTime;
      const vx = (targetPos.x - origin.x) / flightTime;
      const vz = (targetPos.z - origin.z) / flightTime;

      const mesh = new THREE.Mesh(
        this.shellGeo,
        new THREE.MeshBasicMaterial({ color: isRocket ? 0xffaa2b : 0xff5a3d })
      );
      if (isRocket) {
        mesh.scale.set(1.9, 1.9, 2.6);
      }
      mesh.position.copy(origin);
      this.group.add(mesh);

      // Telegraph landing spot with pulsing red warning ring!
      const ringMat = new THREE.MeshBasicMaterial({
        color: isRocket ? 0xff2a1a : 0xff3b30,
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
      this.sfx.playEnemyShot(isRocket ? 'heavy' : 'mortar');
      return;
    }

    const color = kind === 'heavy' ? 0xff7b3b : kind === 'at' ? 0xff3b5c : 0xffd166;
    const mesh = new THREE.Mesh(
      kind === 'heavy' ? this.shellGeo : this.smallBulletGeo,
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.copy(origin);
    this.group.add(mesh);

    this.projectiles.push({
      owner: 'enemy',
      kind,
      caliber,
      caliberLabel,
      originPos: origin.clone(),
      mesh,
      pos: origin.clone(),
      vel: new THREE.Vector3(dir.x * speed, 0, dir.z * speed),
      gravity: 0,
      damage,
      splashRadius: splash,
      life: 2.4,
      smokeTimer: 0,
    });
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
   */
  spawnPickup(x, z, type = null) {
    const types = ['repair', 'super_he', 'espresso', 'shield'];
    const chosen = type || types[Math.floor(Math.random() * types.length)];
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
    });
  }

  update(dt, world, playerPos, playerRadius, enemies, callbacks) {
    // 1. Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      // Smoke trail for 152mm, mortar & Sturmtiger 380mm rocket shells
      if (p.owner === 'player' || p.kind === 'mortar' || p.kind === 'rocket380') {
        p.smokeTimer -= dt;
        if (p.smokeTimer <= 0) {
          p.smokeTimer = p.kind === 'rocket380' ? 0.022 : 0.032;
          this._spawnParticle({
            pos: p.pos.clone(),
            vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.5, (Math.random() - 0.5) * 0.6),
            color: p.kind === 'super_he' || p.kind === 'rocket380' ? 0xffcb66 : 0xcfcfc4,
            scale: p.kind === 'rocket380' ? 0.72 : p.kind === 'super_he' ? 0.52 : 0.36,
            life: p.kind === 'rocket380' ? 0.48 : 0.32,
            grow: 1.7,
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
      if (!detonated && p.kind !== 'mortar' && p.kind !== 'rocket380') {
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

      // Player shell hitting enemies or outposts directly
      if (!detonated && p.owner === 'player') {
        for (const e of enemies) {
          if (!e.alive) continue;
          const dx = p.pos.x - e.pos.x;
          const dz = p.pos.z - e.pos.z;
          if (dx * dx + dz * dz < (e.radius + 0.55) * (e.radius + 0.55)) {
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

      // Enemy shell hitting player
      if (!detonated && p.owner === 'enemy' && p.kind !== 'mortar' && p.kind !== 'rocket380') {
        const dx = p.pos.x - playerPos.x;
        const dz = p.pos.z - playerPos.z;
        if (dx * dx + dz * dz < (playerRadius + 0.35) * (playerRadius + 0.35)) {
          detonated = true;
        }
      }

      if (detonated) {
        this._detonateProjectile(p, world, playerPos, playerRadius, enemies, callbacks);
        this.group.remove(p.mesh);
        p.mesh.material.dispose();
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
      pk.life -= dt;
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

  _detonateProjectile(p, world, playerPos, playerRadius, enemies, callbacks) {
    const impact = new THREE.Vector3(p.pos.x, 0.25, p.pos.z);

    if (p.owner === 'player') {
      const isSuper = p.kind === 'super_he';
      this.spawnExplosion(impact, isSuper ? 1.55 : 1.18, isSuper);
      world.addCrater(impact.x, impact.z, p.splashRadius * 0.56);
      world.crushEnvironmentAt(impact.x, impact.z, p.splashRadius * 0.82, (tx, tz, c) =>
        this.spawnWoodDebris(tx, tz, c)
      );
      callbacks.onPlayerExplosion(impact, isSuper ? 0.95 : 0.62);

      let killsThisBlast = 0;
      let hitAnything = false;

      // Splash damage to enemies
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.pos.x - impact.x, e.pos.z - impact.z);
        const effDist = Math.max(0, d - e.radius);
        if (effDist <= p.splashRadius) {
          const falloff = effDist < 1.2 ? 1.0 : Math.max(0.45, 1 - (effDist / p.splashRadius) * 0.55);
          const dealt = Math.round(p.damage * falloff);
          hitAnything = true;
          const killed = callbacks.onDamageEnemy(e, dealt);
          if (killed) killsThisBlast++;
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
      const isArcing = p.kind === 'mortar' || isRocket;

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
