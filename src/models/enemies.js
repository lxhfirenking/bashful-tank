import * as THREE from 'three';
import { makeStyledMaterial } from '../engine/scene.js';

const ENEMY_SPECS = {
  squirrel: {
    name: 'Squirrel Scout',
    hp: 65,
    speed: 6.4,
    radius: 1.45,
    weightClass: 'light', // Crushed easily by 52-ton KV-2!
    score: 100,
    fireRate: 2.15,
    range: 24,
    shotKind: 'light',
    caliber: 'small', // 20mm autocannon — bounces off KV-2 front armor!
    caliberLabel: '20mm',
    shotDamage: 7,
    shotSpeed: 23,
    isBoss: false,
  },
  hedgehog: {
    name: 'Hedgehog AT Nest',
    hp: 85,
    speed: 0,
    radius: 1.55,
    weightClass: 'light',
    score: 150,
    fireRate: 2.95,
    range: 31,
    shotKind: 'at',
    caliber: 'medium', // 50mm AT — heavily reduced on KV-2 front, dangerous to sides/rear!
    caliberLabel: '50mm AT',
    shotDamage: 14,
    shotSpeed: 32,
    isBoss: false,
  },
  badger: {
    name: 'Badger Panzer',
    hp: 135,
    speed: 3.8,
    radius: 1.85,
    weightClass: 'medium',
    score: 250,
    fireRate: 2.85,
    range: 28,
    shotKind: 'heavy',
    caliber: 'medium', // 75mm KwK
    caliberLabel: '75mm',
    shotDamage: 16,
    shotSpeed: 25,
    isBoss: false,
  },
  owl: {
    name: 'Owl Mortar SPG',
    hp: 105,
    speed: 2.4,
    radius: 1.75,
    weightClass: 'medium',
    score: 300,
    fireRate: 3.8,
    range: 39,
    shotKind: 'mortar',
    caliber: 'top', // Top-down high-explosive mortar
    caliberLabel: '105mm Mortar',
    shotDamage: 18,
    shotSpeed: 19,
    splash: 3.3,
    isBoss: false,
  },
  boar_truck: {
    name: 'Boar Supply Truck',
    hp: 110,
    speed: 4.3,
    radius: 1.9,
    weightClass: 'light',
    score: 200,
    fireRate: 99,
    range: 18,
    shotKind: 'light',
    caliber: 'small',
    caliberLabel: 'None',
    shotDamage: 0,
    shotSpeed: 20,
    isBoss: false,
    guaranteedPickup: true,
  },
  boss_badger: {
    name: 'General Badger · Panzer IV "Ausf. Grump"',
    hp: 420,
    speed: 3.4,
    radius: 2.75,
    weightClass: 'boss',
    score: 1200,
    fireRate: 2.55,
    range: 36,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '88mm',
    shotDamage: 16,
    shotSpeed: 26,
    isBoss: true,
  },
  boss_boar: {
    name: 'Brigadier Boar · "Twin-Barrel Stomp"',
    hp: 620,
    speed: 3.8,
    radius: 3.05,
    weightClass: 'boss',
    score: 1800,
    fireRate: 2.2,
    range: 36,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '88mm Twin',
    shotDamage: 15,
    shotSpeed: 26,
    isBoss: true,
  },
  boss_bear: {
    name: 'Marshal Bear · "Iron Maus" Super-Tank',
    hp: 860,
    speed: 2.4,
    radius: 3.55,
    weightClass: 'boss',
    score: 2800,
    fireRate: 2.55,
    range: 42,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '128mm',
    shotDamage: 20,
    shotSpeed: 26,
    isBoss: true,
  },
};

export class EnemyEntity {
  constructor(type, x, z, stageScale = 1) {
    const spec = ENEMY_SPECS[type];
    this.type = type;
    this.name = spec.name;
    this.isBoss = !!spec.isBoss;
    this.weightClass = spec.weightClass;
    this.guaranteedPickup = !!spec.guaranteedPickup;

    this.maxHp = Math.round(spec.hp * (this.isBoss ? 1 : stageScale));
    this.hp = this.maxHp;
    this.speed = spec.speed;
    this.radius = spec.radius;
    this.score = spec.score;
    this.fireRate = spec.fireRate;
    this.range = spec.range;
    this.shotKind = spec.shotKind;
    this.caliber = spec.caliber;
    this.caliberLabel = spec.caliberLabel;
    this.shotDamage = spec.shotDamage;
    this.shotSpeed = spec.shotSpeed;
    this.splash = spec.splash || 0;

    this.pos = new THREE.Vector3(x, 0, z);
    this.yaw = Math.random() * Math.PI * 2;
    this.turretYaw = 0;
    this.alive = true;

    this.fireCooldown = 1.2 + Math.random() * 1.2;
    this.specialCooldown = 6.8;
    this.ramCooldown = 0;
    this.strafeDir = Math.random() > 0.5 ? 1 : -1;
    this.strafeTimer = 2.4 + Math.random() * 2.4;
    this.hitFlash = 0;
    this.popIn = 0.01;
    this.chargeTimer = 0;

    this.root = new THREE.Group();
    this.root.position.copy(this.pos);
    this.turret = new THREE.Group();
    this.muzzle = new THREE.Object3D();
    this.flashMats = [];
    this.wheels = [];

    this._buildVisual();
    if (!this.isBoss) {
      this._buildHealthBar();
    }
  }

  _track(mat) {
    this.flashMats.push(mat);
    return mat;
  }

  _buildHealthBar() {
    this.hpBarGroup = new THREE.Group();
    this.hpBarGroup.position.set(0, 3.45, 0);

    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide })
    );
    this.hpBarGroup.add(bg);

    this.hpFillMat = new THREE.MeshBasicMaterial({ color: 0xff5a45, side: THREE.DoubleSide });
    this.hpFill = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.2), this.hpFillMat);
    this.hpFill.position.z = 0.01;
    this.hpBarGroup.add(this.hpFill);
    this.hpBarGroup.visible = false;
    this.root.add(this.hpBarGroup);
  }

  _buildVisual() {
    if (this.type === 'squirrel') this._buildSquirrelScout();
    else if (this.type === 'hedgehog') this._buildHedgehogNest();
    else if (this.type === 'badger') this._buildBadgerPanzer(1.0, false);
    else if (this.type === 'owl') this._buildOwlMortar();
    else if (this.type === 'boar_truck') this._buildBoarTruck();
    else if (this.type === 'boss_badger') this._buildBadgerPanzer(1.48, true);
    else if (this.type === 'boss_boar') this._buildBossBoar();
    else if (this.type === 'boss_bear') this._buildBossBear();
  }

  /**
   * Sd.Kfz. 222-inspired armored scout car driven by a cheeky squirrel!
   */
  _buildSquirrelScout() {
    const bodyMat = this._track(makeStyledMaterial(0x7c7666, { roughness: 0.72, metalness: 0.18 }));
    const darkTrim = this._track(makeStyledMaterial(0x524f45, { roughness: 0.78, metalness: 0.22 }));
    const tireMat = makeStyledMaterial(0x212121, { roughness: 0.9 });
    const hubMat = makeStyledMaterial(0x636055, { roughness: 0.65, metalness: 0.35 });
    const furMat = makeStyledMaterial(0xb05a28, { roughness: 0.92 });
    const bellyMat = makeStyledMaterial(0xf3dfc2, { roughness: 0.92 });
    const beadBlack = makeStyledMaterial(0x14100d, { roughness: 0.18 });

    // Sloped armored scout chassis + angled nose
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 2.38), bodyMat);
    chassis.position.y = 0.58;
    chassis.castShadow = true;
    this.root.add(chassis);

    const noseSlope = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.42, 0.65), darkTrim);
    noseSlope.position.set(0, 0.58, 1.32);
    noseSlope.rotation.x = 0.5;
    noseSlope.castShadow = true;
    this.root.add(noseSlope);

    // Side fenders & twin tiny headlights
    for (const sx of [-0.84, 0.84]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 2.2), darkTrim);
      fender.position.set(sx, 0.78, 0);
      this.root.add(fender);

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff0b5 }));
      lamp.position.set(sx * 0.85, 0.88, 1.05);
      this.root.add(lamp);

      for (const sz of [-0.76, 0.76]) {
        const wGroup = new THREE.Group();
        wGroup.position.set(sx, 0.38, sz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wGroup.add(tire);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.31, 10), hubMat);
        hub.rotation.z = Math.PI / 2;
        wGroup.add(hub);

        this.root.add(wGroup);
        this.wheels.push(wGroup);
      }
    }

    // Rear spare wheel & radio whip antenna
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 0.68, -1.26);
    this.root.add(spare);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 1.35, 6), darkTrim);
    ant.position.set(0.58, 1.45, -0.95);
    ant.rotation.x = -0.15;
    this.root.add(ant);

    // Open-top octagonal armored turret with 20mm autocannon
    this.turret.position.set(0, 0.88, -0.05);
    this.root.add(this.turret);

    const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.46, 8), darkTrim);
    turretRing.position.y = 0.24;
    turretRing.castShadow = true;
    this.turret.add(turretRing);

    const gunMantlet = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.26), darkTrim);
    gunMantlet.position.set(0, 0.3, 0.56);
    this.turret.add(gunMantlet);

    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 1.48, 8), tireMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 0.3, 1.15);
    this.turret.add(gun);

    this.muzzle.position.set(0, 0.3, 1.9);
    this.turret.add(this.muzzle);

    // Expressive squirrel commander
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), furMat);
    head.position.set(0, 0.72, -0.02);
    this.turret.add(head);

    const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bellyMat);
    cheeks.position.set(0, 0.66, 0.16);
    this.turret.add(cheeks);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), beadBlack);
    nose.position.set(0, 0.69, 0.32);
    this.turret.add(nose);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), beadBlack);
      eye.position.set(side * 0.12, 0.77, 0.22);
      this.turret.add(eye);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), furMat);
      ear.position.set(side * 0.16, 0.96, -0.05);
      this.turret.add(ear);
    }

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.58, 6, 8), furMat);
    tail.position.set(0, 0.85, -0.45);
    tail.rotation.x = -0.55;
    this.turret.add(tail);
  }

  /**
   * PaK 38/40-inspired Hedgehog Anti-Tank Nest with split trails, spoked wheels & ammo crate!
   */
  _buildHedgehogNest() {
    const bagMat = this._track(makeStyledMaterial(0x9e8c67, { roughness: 0.92 }));
    const bushMat = makeStyledMaterial(0x3a6434, { roughness: 0.88, flatShading: true });
    const gunMat = this._track(makeStyledMaterial(0x474f49, { roughness: 0.6, metalness: 0.35 }));
    const tireMat = makeStyledMaterial(0x222324, { roughness: 0.9 });
    const woodMat = makeStyledMaterial(0x7c5432, { roughness: 0.9 });
    const brassMat = makeStyledMaterial(0xd9ae48, { roughness: 0.35, metalness: 0.6 });
    const spineMat = makeStyledMaterial(0x5c422c, { roughness: 0.92, flatShading: true });
    const faceMat = makeStyledMaterial(0xd9be98, { roughness: 0.9 });
    const beadBlack = makeStyledMaterial(0x16120f, { roughness: 0.2 });

    // Sandbag semicircle bunker
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 5, 8), bagMat);
      bag.rotation.z = Math.PI / 2;
      bag.rotation.y = -a;
      bag.position.set(Math.cos(a) * 1.38, 0.32, Math.sin(a) * 1.38);
      bag.castShadow = true;
      this.root.add(bag);
    }

    // Stacked ammo box with shiny brass 50mm shells
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.55), woodMat);
    crate.position.set(-0.92, 0.2, -0.78);
    crate.rotation.y = 0.4;
    crate.castShadow = true;
    this.root.add(crate);

    for (const bx of [-0.18, 0, 0.18]) {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.36, 8), brassMat);
      shell.position.set(-0.92 + bx, 0.48, -0.78);
      this.root.add(shell);
    }

    // Camo bush tufts
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), bushMat);
      tuft.position.set(Math.cos(a) * 1.48, 0.54, Math.sin(a) * 1.48);
      this.root.add(tuft);
    }

    this.turret.position.set(0, 0.52, 0);
    this.root.add(this.turret);

    // Split AT carriage trails & spoked gun wheels
    for (const side of [-1, 1]) {
      const trail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.55), gunMat);
      trail.position.set(side * 0.48, -0.25, -0.68);
      trail.rotation.y = side * 0.38;
      trail.rotation.x = 0.18;
      this.turret.add(trail);

      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 12), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.72, -0.02, 0.32);
      wheel.castShadow = true;
      this.turret.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.19, 8), gunMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(side * 0.72, -0.02, 0.32);
      this.turret.add(hub);
    }

    // Sloped PaK armor gun shield + long barrel with iconic muzzle brake!
    const shield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.92, 0.14), gunMat);
    shield.position.set(0, 0.46, 0.55);
    shield.rotation.x = -0.26;
    shield.castShadow = true;
    this.turret.add(shield);

    const recoilTube = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.85), gunMat);
    recoilTube.position.set(0, 0.42, 0.72);
    this.turret.add(recoilTube);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 2.38, 12), gunMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.52, 1.48);
    barrel.castShadow = true;
    this.turret.add(barrel);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), gunMat);
    brake.position.set(0, 0.52, 2.66);
    this.turret.add(brake);

    this.muzzle.position.set(0, 0.52, 2.82);
    this.turret.add(this.muzzle);

    // Spiky hedgehog gunner
    const spines = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), spineMat);
    spines.position.set(0, 0.72, -0.18);
    this.turret.add(spines);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 8), faceMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.72, 0.24);
    this.turret.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), beadBlack);
    nose.position.set(0, 0.72, 0.45);
    this.turret.add(nose);
  }

  /**
   * Authentic Panzer III/IV-inspired Badger tank (and General Badger's Ausf. Grump boss!).
   */
  _buildBadgerPanzer(scale, isGeneral) {
    const greyMain = this._track(makeStyledMaterial(isGeneral ? 0x475059 : 0x5c646b, { roughness: 0.68, metalness: 0.24 }));
    const greyDark = this._track(makeStyledMaterial(0x383e45, { roughness: 0.74, metalness: 0.28 }));
    const trackMat = makeStyledMaterial(0x222326, { roughness: 0.92 });
    const steelMat = makeStyledMaterial(0x4a5056, { roughness: 0.58, metalness: 0.45 });
    const whiteFur = makeStyledMaterial(0xf3f2ed, { roughness: 0.92 });
    const blackFur = makeStyledMaterial(0x1f1f22, { roughness: 0.92 });

    // Lower hull & sloped Panzer glacis
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.12 * scale, 0.84 * scale, 3.35 * scale), greyMain);
    hull.position.y = 0.72 * scale;
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    const glacis = new THREE.Mesh(new THREE.BoxGeometry(2.04 * scale, 0.46 * scale, 0.68 * scale), greyDark);
    glacis.position.set(0, 0.85 * scale, 1.72 * scale);
    glacis.rotation.x = 0.58;
    this.root.add(glacis);

    // Driver visor & bow MG
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.55 * scale, 0.14 * scale, 0.16 * scale), steelMat);
    visor.position.set(-0.35 * scale, 1.06 * scale, 1.66 * scale);
    this.root.add(visor);

    const bowMg = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.05 * scale, 0.42 * scale, 8), steelMat);
    bowMg.rotation.x = Math.PI / 2;
    bowMg.position.set(0.45 * scale, 1.0 * scale, 1.85 * scale);
    this.root.add(bowMg);

    // Rear horizontal Panzer muffler & engine louvers
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.16 * scale, 1.55 * scale, 10), makeStyledMaterial(0x6e4730, { roughness: 0.82 }));
    muffler.rotation.z = Math.PI / 2;
    muffler.position.set(0, 0.82 * scale, -1.78 * scale);
    this.root.add(muffler);

    for (const side of [-1, 1]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.52 * scale, 0.1 * scale, 3.55 * scale), greyDark);
      fender.position.set(side * 1.18 * scale, 0.94 * scale, 0);
      this.root.add(fender);

      const track = new THREE.Mesh(new THREE.BoxGeometry(0.46 * scale, 0.74 * scale, 3.48 * scale), trackMat);
      track.position.set(side * 1.16 * scale, 0.42 * scale, 0);
      track.castShadow = true;
      this.root.add(track);

      // 5 Panzer road wheels per side
      for (let w = 0; w < 5; w++) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.5 * scale, 10), steelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(side * 1.16 * scale, 0.28 * scale, (-1.2 + w * 0.6) * scale);
        this.root.add(wheel);
        this.wheels.push(wheel);
      }

      // General Badger gets spaced Panzer IV Schürzen armor skirts with struts!
      if (isGeneral) {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.1 * scale, 0.7 * scale, 3.35 * scale), greyDark);
        skirt.position.set(side * 1.48 * scale, 0.65 * scale, 0);
        skirt.castShadow = true;
        this.root.add(skirt);
      }
    }

    // Turret with Panzer mantlet, muzzle brake, cupola & smoke dischargers
    this.turret.position.set(0, 1.18 * scale, 0.05 * scale);
    this.root.add(this.turret);

    const tBox = new THREE.Mesh(new THREE.BoxGeometry(1.56 * scale, 0.76 * scale, 1.92 * scale), greyDark);
    tBox.position.y = 0.39 * scale;
    tBox.castShadow = true;
    this.turret.add(tBox);

    // Rear turret stowage bustle box (classic Panzer IV!)
    const bustle = new THREE.Mesh(new THREE.BoxGeometry(1.18 * scale, 0.54 * scale, 0.45 * scale), greyMain);
    bustle.position.set(0, 0.42 * scale, -1.14 * scale);
    bustle.castShadow = true;
    this.turret.add(bustle);

    // Turret side smoke launchers
    for (const side of [-1, 1]) {
      const smokePod = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.06 * scale, 0.28 * scale, 8), steelMat);
      smokePod.rotation.x = 0.6;
      smokePod.position.set(side * 0.84 * scale, 0.52 * scale, 0.58 * scale);
      this.turret.add(smokePod);

      if (isGeneral) {
        // Turret side spaced armor shields
        const tSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.62 * scale, 1.95 * scale), greyMain);
        tSkirt.position.set(side * 0.96 * scale, 0.4 * scale, -0.05 * scale);
        this.turret.add(tSkirt);
      }
    }

    const mantlet = new THREE.Mesh(new THREE.BoxGeometry(1.15 * scale, 0.44 * scale, 0.32 * scale), steelMat);
    mantlet.position.set(0, 0.42 * scale, 1.04 * scale);
    this.turret.add(mantlet);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.13 * scale, 2.38 * scale, 12), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.42 * scale, 1.85 * scale);
    barrel.castShadow = true;
    this.turret.add(barrel);

    // Classic German double-baffle muzzle brake!
    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.22 * scale, 0.34 * scale), greyDark);
    muzzleBrake.position.set(0, 0.42 * scale, 3.05 * scale);
    this.turret.add(muzzleBrake);

    this.muzzle.position.set(0, 0.42 * scale, 3.25 * scale);
    this.turret.add(this.muzzle);

    // Cupola rim + grumpy black-and-white striped Badger commander!
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * scale, 0.48 * scale, 0.18 * scale, 14), greyMain);
    cupola.position.set(0, 0.82 * scale, -0.1 * scale);
    this.turret.add(cupola);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35 * scale, 12, 10), whiteFur);
    head.position.set(0, 1.02 * scale, -0.1 * scale);
    head.castShadow = true;
    this.turret.add(head);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.15 * scale, 0.3 * scale, 8), whiteFur);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.96 * scale, 0.28 * scale);
    this.turret.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06 * scale, 8, 8), blackFur);
    nose.position.set(0, 0.96 * scale, 0.42 * scale);
    this.turret.add(nose);

    for (const side of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12 * scale, 0.36 * scale, 0.44 * scale), blackFur);
      stripe.position.set(side * 0.14 * scale, 1.04 * scale, 0.06 * scale);
      this.turret.add(stripe);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1 * scale, 8, 8), blackFur);
      ear.position.set(side * 0.25 * scale, 1.28 * scale, -0.14 * scale);
      this.turret.add(ear);
    }

    if (isGeneral) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38 * scale, 0.28 * scale, 0.22 * scale, 12),
        makeStyledMaterial(0x9e2a2b, { roughness: 0.62 })
      );
      cap.position.set(0, 1.36 * scale, -0.06 * scale);
      this.turret.add(cap);

      // Command antenna + red officer pennant!
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.035 * scale, 1.6 * scale, 6), steelMat);
      mast.position.set(0.65 * scale, 1.5 * scale, -0.8 * scale);
      this.turret.add(mast);

      const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.05 * scale, 0.28 * scale, 0.65 * scale), makeStyledMaterial(0xd93829));
      pennant.position.set(0.65 * scale, 2.15 * scale, -1.1 * scale);
      this.turret.add(pennant);
    }
  }

  /**
   * Wespe/Hummel-inspired Open-Top Owl Mortar SPG with ammo racks & elevation cradle!
   */
  _buildOwlMortar() {
    const hullMat = this._track(makeStyledMaterial(0x6e694e, { roughness: 0.76, metalness: 0.16 }));
    const trimMat = this._track(makeStyledMaterial(0x524e3a, { roughness: 0.8 }));
    const trackMat = makeStyledMaterial(0x252420, { roughness: 0.92 });
    const mortarMat = this._track(makeStyledMaterial(0x3f433c, { roughness: 0.58, metalness: 0.42 }));
    const brassMat = makeStyledMaterial(0xdcb14a, { roughness: 0.35, metalness: 0.6 });
    const owlBrown = makeStyledMaterial(0x7c5a3b, { roughness: 0.92 });
    const owlCream = makeStyledMaterial(0xeadcc2, { roughness: 0.92 });
    const goldEye = makeStyledMaterial(0xffc93c, { roughness: 0.2 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.84, 3.05), hullMat);
    hull.position.y = 0.64;
    hull.castShadow = true;
    this.root.add(hull);

    // Open-top sloped casemate armor walls
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 2.15), trimMat);
      wall.position.set(side * 0.98, 1.34, -0.25);
      wall.rotation.z = side * 0.16;
      wall.castShadow = true;
      this.root.add(wall);

      const track = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.68, 3.15), trackMat);
      track.position.set(side * 1.14, 0.38, 0);
      this.root.add(track);

      for (let w = 0; w < 4; w++) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 10), mortarMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(side * 1.14, 0.28, -1.0 + w * 0.68);
        this.root.add(wheel);
        this.wheels.push(wheel);
      }

      // Vertical brass mortar shells racked inside the fighting compartment
      for (const sz of [-0.95, -0.72]) {
        const round = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.45, 8), brassMat);
        round.position.set(side * 0.72, 1.25, sz);
        this.root.add(round);
      }
    }

    const frontCasemate = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 0.16), trimMat);
    frontCasemate.position.set(0, 1.32, 0.8);
    frontCasemate.rotation.x = -0.25;
    this.root.add(frontCasemate);

    this.turret.position.set(0, 1.12, 0);
    this.root.add(this.turret);

    // Gun cradle + thick 105mm mortar tube
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.72), trimMat);
    cradle.position.set(0, 0.42, 0.22);
    this.turret.add(cradle);

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 1.78, 14), mortarMat);
    tube.rotation.x = Math.PI / 4;
    tube.position.set(0, 0.82, 0.62);
    tube.castShadow = true;
    this.turret.add(tube);

    this.muzzle.position.set(0, 1.48, 1.25);
    this.turret.add(this.muzzle);

    // Big-eyed Owl Artillery Spotter with ear tufts & beak!
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), owlBrown);
    body.position.set(0, 0.72, -0.45);
    this.turret.add(body);

    const face = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), owlCream);
    face.scale.set(1.15, 0.9, 0.65);
    face.position.set(0, 0.78, -0.2);
    this.turret.add(face);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 6), goldEye);
    beak.rotation.x = Math.PI / 2 + 0.3;
    beak.position.set(0, 0.74, -0.02);
    this.turret.add(beak);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), goldEye);
      eye.position.set(side * 0.13, 0.82, -0.05);
      this.turret.add(eye);

      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), owlBrown);
      tuft.position.set(side * 0.22, 1.06, -0.42);
      tuft.rotation.z = -side * 0.35;
      this.turret.add(tuft);
    }
  }

  /**
   * Detailed WWII Wooden Cargo Supply Truck driven by a Wild Boar!
   */
  _buildBoarTruck() {
    const cabMat = this._track(makeStyledMaterial(0x5c6e47, { roughness: 0.76 }));
    const woodMat = this._track(makeStyledMaterial(0x94683b, { roughness: 0.88 }));
    const steelMat = makeStyledMaterial(0x3a3e38, { roughness: 0.65, metalness: 0.4 });
    const crateGold = makeStyledMaterial(0xf5b942, { roughness: 0.5, emissive: 0x553500 });
    const tireMat = makeStyledMaterial(0x232323, { roughness: 0.9 });
    const boarMat = makeStyledMaterial(0x5c4033, { roughness: 0.92 });
    const tuskMat = makeStyledMaterial(0xfff4d6, { roughness: 0.45 });

    // Cargo bed + slatted wooden side rails
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.52, 2.35), woodMat);
    bed.position.set(0, 0.72, -0.58);
    bed.castShadow = true;
    this.root.add(bed);

    for (const side of [-0.98, 0.98]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 2.3), woodMat);
      rail.position.set(side, 1.15, -0.58);
      this.root.add(rail);
    }

    const lootCrate = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.96, 1.32), crateGold);
    lootCrate.position.set(0, 1.38, -0.58);
    lootCrate.castShadow = true;
    this.root.add(lootCrate);

    // Armored hood, radiator grille & bumper
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.02, 1.05), cabMat);
    cab.position.set(0, 1.0, 0.96);
    cab.castShadow = true;
    this.root.add(cab);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.68, 0.82), cabMat);
    hood.position.set(0, 0.82, 1.65);
    hood.castShadow = true;
    this.root.add(hood);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 0.08), steelMat);
    grille.position.set(0, 0.82, 2.08);
    this.root.add(grille);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.2), steelMat);
    bumper.position.set(0, 0.5, 2.16);
    this.root.add(bumper);

    for (const sx of [-0.96, 0.96]) {
      for (const sz of [-1.15, 1.15]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 12), tireMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.44, sz);
        w.castShadow = true;
        this.root.add(w);
        this.wheels.push(w);
      }
    }

    // Boar driver head + tiny tusks
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), boarMat);
    head.position.set(0, 1.68, 0.96);
    this.root.add(head);

    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 6), tuskMat);
      tusk.rotation.x = 0.6;
      tusk.position.set(side * 0.14, 1.62, 1.24);
      this.root.add(tusk);
    }

    this.turret.position.set(0, 1.2, 0);
    this.root.add(this.turret);
    this.muzzle.position.set(0, 0, 1.5);
    this.turret.add(this.muzzle);
  }

  _buildBossBoar() {
    const armorMat = this._track(makeStyledMaterial(0x6b4b3e, { roughness: 0.66, metalness: 0.26 }));
    const trimMat = this._track(makeStyledMaterial(0x473026, { roughness: 0.7, metalness: 0.32 }));
    const trackMat = makeStyledMaterial(0x211e1d, { roughness: 0.92 });
    const steelMat = makeStyledMaterial(0x4a4542, { roughness: 0.55, metalness: 0.45 });
    const ivoryMat = makeStyledMaterial(0xfff5dc, { roughness: 0.42 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.28, 4.5), armorMat);
    hull.position.y = 0.96;
    hull.castShadow = true;
    this.root.add(hull);

    // Armored bulldozer ram blade on front
    const blade = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.72, 0.28), steelMat);
    blade.position.set(0, 0.58, 2.48);
    blade.rotation.x = -0.35;
    blade.castShadow = true;
    this.root.add(blade);

    for (const side of [-1, 1]) {
      const track = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.08, 4.78), trackMat);
      track.position.set(side * 2.08, 0.56, 0);
      track.castShadow = true;
      this.root.add(track);

      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 4.45), trimMat);
      skirt.position.set(side * 2.52, 0.88, 0);
      this.root.add(skirt);

      // Vertical exhaust stacks
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.4, 10), steelMat);
      stack.position.set(side * 1.45, 1.88, -1.95);
      this.root.add(stack);

      // Giant curved ivory bumper tusks
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.45, 8), ivoryMat);
      tusk.rotation.x = Math.PI / 2 - 0.32;
      tusk.rotation.z = -side * 0.22;
      tusk.position.set(side * 1.25, 0.85, 2.85);
      this.root.add(tusk);
    }

    this.turret.position.set(0, 1.66, 0);
    this.root.add(this.turret);

    const tBody = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.14, 2.7), trimMat);
    tBody.position.y = 0.56;
    tBody.castShadow = true;
    this.turret.add(tBody);

    // Twin heavy barrels with recoil sleeves & muzzle brakes!
    for (const side of [-0.6, 0.6]) {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 1.0, 12), armorMat);
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.set(side, 0.6, 1.55);
      this.turret.add(sleeve);

      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 2.9, 12), steelMat);
      b.rotation.x = Math.PI / 2;
      b.position.set(side, 0.6, 2.35);
      b.castShadow = true;
      this.turret.add(b);

      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), trimMat);
      brake.position.set(side, 0.6, 3.85);
      this.turret.add(brake);
    }
    this.muzzle.position.set(0, 0.6, 4.0);
    this.turret.add(this.muzzle);

    // Brigadier Boar Commander
    const boarHead = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), makeStyledMaterial(0x523629, { roughness: 0.9 }));
    boarHead.position.set(0, 1.48, -0.1);
    this.turret.add(boarHead);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.34, 10), makeStyledMaterial(0xb07264, { roughness: 0.85 }));
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 1.4, 0.46);
    this.turret.add(snout);
  }

  _buildBossBear() {
    const mausMain = this._track(makeStyledMaterial(0x556473, { roughness: 0.64, metalness: 0.32 }));
    const mausDark = this._track(makeStyledMaterial(0x36414d, { roughness: 0.72, metalness: 0.36 }));
    const steelMat = makeStyledMaterial(0x2d353e, { roughness: 0.55, metalness: 0.5 });
    const trackMat = makeStyledMaterial(0x1f2226, { roughness: 0.92 });
    const bearFur = makeStyledMaterial(0xedeae4, { roughness: 0.92 });
    const goldMat = makeStyledMaterial(0xf5c249, { roughness: 0.35, metalness: 0.6 });

    // Colossal sloped Maus super-heavy hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.45, 1.56, 5.75), mausMain);
    hull.position.y = 1.12;
    hull.castShadow = true;
    this.root.add(hull);

    const glacis = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.25), mausDark);
    glacis.position.set(0, 1.18, 2.95);
    glacis.rotation.x = 0.62;
    this.root.add(glacis);

    // Rear external Maus auxiliary fuel cylinder
    const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 2.4, 14), mausDark);
    fuelTank.rotation.z = Math.PI / 2;
    fuelTank.position.set(0, 1.38, -3.22);
    this.root.add(fuelTank);

    for (const side of [-1, 1]) {
      const track = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.22, 5.95), trackMat);
      track.position.set(side * 2.42, 0.62, 0);
      track.castShadow = true;
      this.root.add(track);

      // Heavy Maus recessed armored side skirts
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 5.7), mausDark);
      skirt.position.set(side * 2.75, 0.85, 0);
      skirt.castShadow = true;
      this.root.add(skirt);
    }

    this.turret.position.set(0, 1.98, -0.2);
    this.root.add(this.turret);

    const tBox = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.38, 3.55), mausDark);
    tBox.position.y = 0.68;
    tBox.castShadow = true;
    this.turret.add(tBox);

    // Iconic rounded Maus front mantlet + 128mm main gun + coaxial 75mm gun!
    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.4, 16), steelMat);
    mantlet.rotation.z = Math.PI / 2;
    mantlet.position.set(0, 0.72, 1.85);
    this.turret.add(mantlet);

    const mainBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 3.8, 14), steelMat);
    mainBarrel.rotation.x = Math.PI / 2;
    mainBarrel.position.set(-0.22, 0.72, 3.1);
    mainBarrel.castShadow = true;
    this.turret.add(mainBarrel);

    const coaxBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.2, 10), steelMat);
    coaxBarrel.rotation.x = Math.PI / 2;
    coaxBarrel.position.set(0.45, 0.72, 2.45);
    this.turret.add(coaxBarrel);

    this.muzzle.position.set(0, 0.72, 5.0);
    this.turret.add(this.muzzle);

    // Marshal Bear with golden crown & muzzle!
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 12), bearFur);
    head.position.set(0, 1.78, -0.15);
    this.turret.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), bearFur);
    snout.position.set(0, 1.66, 0.42);
    this.turret.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), makeStyledMaterial(0x1b1918));
    nose.position.set(0, 1.7, 0.68);
    this.turret.add(nose);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bearFur);
      ear.position.set(side * 0.48, 2.28, -0.18);
      this.turret.add(ear);
    }

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.34, 8), goldMat);
    crown.position.set(0, 2.45, -0.12);
    this.turret.add(crown);
  }

  takeDamage(amount) {
    if (!this.alive) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.22;

    if (this.hpBarGroup) {
      this.hpBarGroup.visible = true;
      const ratio = Math.max(0.01, this.hp / this.maxHp);
      this.hpFill.scale.x = ratio;
      this.hpFill.position.x = -(1 - ratio);
    }

    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  update(dt, playerPos, world, combat, spawnReinforcement) {
    if (!this.alive) return;

    if (this.ramCooldown > 0) {
      this.ramCooldown = Math.max(0, this.ramCooldown - dt);
    }

    if (this.popIn < 1) {
      this.popIn = Math.min(1, this.popIn + dt * 3.8);
      const s = 1 + Math.sin(this.popIn * Math.PI) * 0.16;
      this.root.scale.setScalar(this.popIn < 0.99 ? this.popIn * s : 1);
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

    const dx = playerPos.x - this.pos.x;
    const dz = playerPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const angleToPlayer = Math.atan2(dx, dz);

    if (this.hpBarGroup && this.hpBarGroup.visible) {
      this.hpBarGroup.rotation.y = -this.yaw;
    }

    // Heavier, more grounded movement AI
    if (this.speed > 0 && dist < 54) {
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeTimer = 2.4 + Math.random() * 2.5;
        this.strafeDir *= -1;
      }

      let desiredYaw = angleToPlayer;
      let moveSpd = this.speed;

      if (this.type === 'boar_truck') {
        desiredYaw = angleToPlayer + Math.PI * 0.65 * this.strafeDir;
      } else if (this.type === 'squirrel') {
        // Flanking scouts try to circle toward the KV-2's weaker side/rear!
        desiredYaw = dist > 16 ? angleToPlayer : angleToPlayer + 1.15 * this.strafeDir;
      } else if (this.type === 'owl') {
        if (dist < 19) desiredYaw = angleToPlayer + Math.PI;
        else if (dist > 33) desiredYaw = angleToPlayer;
        else moveSpd = 0;
      } else if (this.type === 'boss_boar' && this.chargeTimer > 0) {
        this.chargeTimer -= dt;
        moveSpd = this.speed * 1.95;
        world.crushEnvironmentAt(this.pos.x, this.pos.z, this.radius + 0.6, (tx, tz, c) =>
          combat.spawnWoodDebris(tx, tz, c)
        );
      } else {
        const pref = this.isBoss ? 20 : 17;
        if (dist < pref - 3) desiredYaw = angleToPlayer + Math.PI * 0.72 * this.strafeDir;
        else if (dist < pref + 4) desiredYaw = angleToPlayer + Math.PI * 0.45 * this.strafeDir;
      }

      if (moveSpd > 0) {
        let diff = desiredYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turnSpd = this.isBoss ? 1.3 : this.weightClass === 'light' ? 2.4 : 1.7;
        this.yaw += Math.max(-turnSpd * dt, Math.min(turnSpd * dt, diff));

        this.pos.x += Math.sin(this.yaw) * moveSpd * dt;
        this.pos.z += Math.cos(this.yaw) * moveSpd * dt;
        world.resolveTankCollisions(this.pos, this.radius);

        for (const w of this.wheels) {
          w.rotation.x += moveSpd * dt * 1.6;
        }
      }
    }

    // Turret tracking
    let targetLocalYaw = angleToPlayer - this.yaw;
    while (targetLocalYaw > Math.PI) targetLocalYaw -= Math.PI * 2;
    while (targetLocalYaw < -Math.PI) targetLocalYaw += Math.PI * 2;
    const turRate = this.isBoss ? 1.85 : 3.2;
    this.turretYaw += Math.max(-turRate * dt, Math.min(turRate * dt, targetLocalYaw - this.turretYaw));
    this.turret.rotation.y = this.turretYaw;

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;

    // Firing AI (now passes caliber & caliberLabel for KV-2 directional armor!)
    if (this.shotDamage > 0 && dist <= this.range) {
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0) {
        this.fireCooldown = this.fireRate * (0.88 + Math.random() * 0.28);
        this.root.updateMatrixWorld(true);
        const origin = new THREE.Vector3();
        this.muzzle.getWorldPosition(origin);

        if (this.type === 'boss_badger') {
          for (const spread of [-0.2, 0, 0.2]) {
            const target = new THREE.Vector3(
              this.pos.x + Math.sin(angleToPlayer + spread) * dist,
              0,
              this.pos.z + Math.cos(angleToPlayer + spread) * dist
            );
            combat.fireEnemyShot(origin, target, {
              kind: 'heavy',
              caliber: this.caliber,
              caliberLabel: this.caliberLabel,
              damage: this.shotDamage,
              speed: this.shotSpeed,
            });
          }
        } else if (this.type === 'boss_boar') {
          const right = new THREE.Vector3(Math.cos(angleToPlayer), 0, -Math.sin(angleToPlayer));
          for (const side of [-0.65, 0.65]) {
            const o2 = origin.clone().addScaledVector(right, side);
            combat.fireEnemyShot(o2, playerPos, {
              kind: 'heavy',
              caliber: this.caliber,
              caliberLabel: this.caliberLabel,
              damage: this.shotDamage,
              speed: this.shotSpeed,
            });
          }
        } else {
          const jitter = this.shotKind === 'mortar' ? 2.4 : 1.25;
          const target = new THREE.Vector3(
            playerPos.x + (Math.random() - 0.5) * jitter,
            0,
            playerPos.z + (Math.random() - 0.5) * jitter
          );
          combat.fireEnemyShot(origin, target, {
            kind: this.shotKind,
            caliber: this.caliber,
            caliberLabel: this.caliberLabel,
            damage: this.shotDamage,
            speed: this.shotSpeed,
            splash: this.splash,
          });
        }
      }

      if (this.isBoss) {
        this.specialCooldown -= dt;
        if (this.specialCooldown <= 0) {
          this.specialCooldown = 7.8;
          if (this.type === 'boss_badger' && spawnReinforcement) {
            spawnReinforcement('squirrel', this.pos.x + (Math.random() > 0.5 ? 6 : -6), this.pos.z + 5);
          } else if (this.type === 'boss_boar') {
            this.chargeTimer = 1.6;
          } else if (this.type === 'boss_bear') {
            this.root.updateMatrixWorld(true);
            const origin = new THREE.Vector3();
            this.muzzle.getWorldPosition(origin);
            for (let k = 0; k < 4; k++) {
              const a = (k / 4) * Math.PI * 2 + Math.random() * 0.5;
              const target = new THREE.Vector3(
                playerPos.x + Math.cos(a) * 5.6,
                0,
                playerPos.z + Math.sin(a) * 5.6
              );
              combat.fireEnemyShot(origin, target, {
                kind: 'mortar',
                caliber: 'top',
                caliberLabel: '128mm Mortar',
                damage: 16,
                speed: 19,
                splash: 3.4,
              });
            }
          }
        }
      }
    }
  }
}
