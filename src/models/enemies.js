import * as THREE from 'three';
import { makeStyledMaterial } from '../engine/scene.js';

/**
 * Historically built WWII German Axis vehicle roster (zero paper-only tanks!)
 * commanded by rival woodland critters.
 *
 * Casemate vehicles (StuG III G, StuH 42, Jagdpanzer IV/70, Jagdtiger, Sturmtiger)
 * have `isCasemate: true` and aim by rotating their entire hull!
 */
export const ENEMY_SPECS = {
  sdkfz222: {
    name: 'Sd.Kfz. 222 Scout',
    hp: 60,
    speed: 6.4,
    radius: 1.45,
    weightClass: 'light',
    score: 100,
    fireRate: 2.1,
    range: 24,
    shotKind: 'light',
    caliber: 'small',
    caliberLabel: '20mm KwK 30',
    shotDamage: 7,
    shotSpeed: 23,
  },
  pz2_luchs: {
    name: 'Panzer II Ausf. L "Luchs"',
    hp: 80,
    speed: 6.8,
    radius: 1.55,
    weightClass: 'light',
    score: 135,
    fireRate: 1.9,
    range: 25,
    shotKind: 'light',
    caliber: 'small',
    caliberLabel: '20mm KwK 38',
    shotDamage: 8,
    shotSpeed: 24,
  },
  pak40: {
    name: '7.5cm PaK 40 AT Nest',
    hp: 85,
    speed: 0,
    radius: 1.55,
    weightClass: 'light',
    isStatic: true,
    score: 160,
    fireRate: 3.1,
    range: 32,
    shotKind: 'at',
    caliber: 'medium',
    caliberLabel: '75mm PaK 40',
    shotDamage: 15,
    shotSpeed: 33,
  },
  pz3_j: {
    name: 'Panzer III Ausf. J',
    hp: 115,
    speed: 4.3,
    radius: 1.75,
    weightClass: 'medium',
    score: 210,
    fireRate: 2.6,
    range: 27,
    shotKind: 'heavy',
    caliber: 'medium',
    caliberLabel: '50mm L/60',
    shotDamage: 13,
    shotSpeed: 27,
  },
  pz3_n: {
    name: 'Panzer III Ausf. N',
    hp: 130,
    speed: 4.0,
    radius: 1.82,
    weightClass: 'medium',
    score: 235,
    fireRate: 2.9,
    range: 25,
    shotKind: 'heavy',
    caliber: 'medium',
    caliberLabel: '75mm L/24',
    shotDamage: 16,
    shotSpeed: 22,
  },
  pz4_f1: {
    name: 'Panzer IV Ausf. F1',
    hp: 125,
    speed: 4.0,
    radius: 1.85,
    weightClass: 'medium',
    score: 230,
    fireRate: 2.85,
    range: 26,
    shotKind: 'heavy',
    caliber: 'medium',
    caliberLabel: '75mm L/24',
    shotDamage: 15,
    shotSpeed: 22,
  },
  pz4_h: {
    name: 'Panzer IV Ausf. H',
    hp: 150,
    speed: 3.7,
    radius: 1.92,
    weightClass: 'medium',
    score: 280,
    fireRate: 2.75,
    range: 30,
    shotKind: 'heavy',
    caliber: 'medium',
    caliberLabel: '75mm L/48',
    shotDamage: 17,
    shotSpeed: 27,
  },
  stug3_g: {
    name: 'StuG III Ausf. G',
    hp: 135,
    speed: 3.9,
    radius: 1.8,
    weightClass: 'medium',
    isCasemate: true,
    score: 260,
    fireRate: 2.65,
    range: 31,
    shotKind: 'at',
    caliber: 'medium',
    caliberLabel: '75mm StuK 40',
    shotDamage: 17,
    shotSpeed: 30,
  },
  stuh42: {
    name: 'StuH 42 Assault Howitzer',
    hp: 145,
    speed: 3.6,
    radius: 1.82,
    weightClass: 'medium',
    isCasemate: true,
    score: 290,
    fireRate: 3.3,
    range: 28,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '105mm StuH 42',
    shotDamage: 20,
    shotSpeed: 22,
    splash: 2.0,
  },
  jpz4_70: {
    name: 'Jagdpanzer IV /70 (V)',
    hp: 165,
    speed: 3.8,
    radius: 1.92,
    weightClass: 'medium',
    isCasemate: true,
    score: 330,
    fireRate: 2.8,
    range: 34,
    shotKind: 'at',
    caliber: 'medium',
    caliberLabel: '75mm L/70',
    shotDamage: 19,
    shotSpeed: 34,
  },
  panther_g: {
    name: 'Panther Ausf. G',
    hp: 205,
    speed: 4.4,
    radius: 2.1,
    weightClass: 'heavy',
    score: 420,
    fireRate: 2.7,
    range: 34,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '75mm KwK 42',
    shotDamage: 19,
    shotSpeed: 32,
  },
  wespe: {
    name: 'Wespe 10.5cm SPG',
    hp: 100,
    speed: 2.5,
    radius: 1.75,
    weightClass: 'medium',
    score: 290,
    fireRate: 3.9,
    range: 40,
    shotKind: 'mortar',
    caliber: 'top',
    caliberLabel: '105mm leFH 18',
    shotDamage: 18,
    shotSpeed: 19,
    splash: 3.3,
  },
  opel_supply: {
    name: 'Opel Blitz Supply Truck',
    hp: 105,
    speed: 4.3,
    radius: 1.88,
    weightClass: 'light',
    score: 200,
    fireRate: 99,
    range: 18,
    shotKind: 'light',
    caliber: 'small',
    caliberLabel: 'None',
    shotDamage: 0,
    shotSpeed: 20,
    guaranteedPickup: true,
  },
  jagdtiger: {
    name: 'Jagdtiger (12.8cm PaK 44)',
    hp: 340,
    speed: 2.6,
    radius: 2.65,
    weightClass: 'heavy',
    isCasemate: true,
    score: 680,
    fireRate: 3.2,
    range: 38,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '128mm PaK 44',
    shotDamage: 24,
    shotSpeed: 31,
  },
  boss_tiger2: {
    name: 'General Badger · Tiger II "Königstiger"',
    hp: 460,
    speed: 3.2,
    radius: 2.75,
    weightClass: 'boss',
    score: 1300,
    fireRate: 2.65,
    range: 37,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '88mm KwK 43',
    shotDamage: 19,
    shotSpeed: 30,
    isBoss: true,
  },
  boss_sturmtiger: {
    name: 'Brigadier Boar · Sturmtiger (38cm RW 61)',
    hp: 640,
    speed: 2.8,
    radius: 2.85,
    weightClass: 'boss',
    isCasemate: true,
    score: 1900,
    fireRate: 3.55,
    range: 42,
    shotKind: 'mortar',
    caliber: 'top',
    caliberLabel: '380mm Rocket',
    shotDamage: 26,
    shotSpeed: 18,
    splash: 5.2,
    isBoss: true,
  },
  boss_maus: {
    name: 'Marshal Bear · Panzer VIII "Maus"',
    hp: 880,
    speed: 2.2,
    radius: 3.55,
    weightClass: 'boss',
    score: 3000,
    fireRate: 2.6,
    range: 42,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '128mm KwK 44',
    shotDamage: 22,
    shotSpeed: 28,
    isBoss: true,
  },
};

export class EnemyEntity {
  constructor(type, x, z, stageScale = 1, options = {}) {
    const spec = ENEMY_SPECS[type];
    this.type = type;
    this.name = spec.name;
    this.isBoss = !!spec.isBoss;
    this.isCasemate = !!spec.isCasemate;
    this.isStatic = !!spec.isStatic;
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
    this.yaw = options.yaw !== undefined ? options.yaw : Math.random() * Math.PI * 2;
    this.turretYaw = 0;
    this.alive = true;

    // Prepositioned defenders stay alert at their post until player enters range or shoots them!
    // Edge-of-map reinforcements drive onto the battlefield toward their waypoint first!
    this.alerted = !!options.alerted || this.isBoss;
    this.entryTarget = options.entryTarget ? options.entryTarget.clone() : null;

    this.fireCooldown = 1.1 + Math.random() * 1.1;
    this.specialCooldown = 7.2;
    this.ramCooldown = 0;
    this.strafeDir = Math.random() > 0.5 ? 1 : -1;
    this.strafeTimer = 2.4 + Math.random() * 2.5;
    this.hitFlash = 0;

    this.root = new THREE.Group();
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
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
    this.hpBarGroup.position.set(0, this.type === 'jagdtiger' ? 4.3 : 3.45, 0);

    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide })
    );
    this.hpBarGroup.add(bg);

    this.hpFillMat = new THREE.MeshBasicMaterial({ color: 0xff5a45, side: THREE.DoubleSide });
    this.hpFill = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.2), this.hpFillMat);
    this.hpFill.position.z = 0.01;
    this.hpBarGroup.add(this.hpFill);
    this.hpBarGroup.visible = false;
    this.root.add(this.hpBarGroup);
  }

  /**
   * Adds a cute rival woodland critter commander peeking from a tank hatch!
   */
  _addCritterCommander(parent, kind, scale, y, z) {
    const g = new THREE.Group();
    g.position.set(0, y, z);
    g.scale.setScalar(scale);
    parent.add(g);

    const black = makeStyledMaterial(0x161414, { roughness: 0.25 });

    if (kind === 'squirrel') {
      const fur = makeStyledMaterial(0xb05a28, { roughness: 0.92 });
      const belly = makeStyledMaterial(0xf3dfc2, { roughness: 0.92 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), fur);
      g.add(head);
      const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), belly);
      cheeks.position.set(0, -0.05, 0.16);
      g.add(cheeks);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), black);
      nose.position.set(0, -0.02, 0.32);
      g.add(nose);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), fur);
        ear.position.set(s * 0.16, 0.24, -0.04);
        g.add(ear);
      }
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.52, 6, 8), fur);
      tail.position.set(0, 0.12, -0.44);
      tail.rotation.x = -0.55;
      g.add(tail);
    } else if (kind === 'badger' || kind === 'general_badger') {
      const white = makeStyledMaterial(0xf3f2ed, { roughness: 0.92 });
      const dark = makeStyledMaterial(0x1f1f22, { roughness: 0.92 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), white);
      head.castShadow = true;
      g.add(head);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), white);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.28);
      g.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), dark);
      nose.position.set(0, -0.05, 0.42);
      g.add(nose);
      for (const s of [-1, 1]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.42), dark);
        stripe.position.set(s * 0.13, 0.02, 0.06);
        g.add(stripe);
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), dark);
        ear.position.set(s * 0.24, 0.24, -0.12);
        g.add(ear);
      }
      if (kind === 'general_badger') {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.28, 0.22, 12),
          makeStyledMaterial(0x30363b, { roughness: 0.65 })
        );
        cap.position.set(0, 0.34, -0.05);
        g.add(cap);
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.3, 0.07, 12),
          makeStyledMaterial(0xc8372d, { roughness: 0.6 })
        );
        band.position.set(0, 0.25, -0.05);
        g.add(band);
      }
    } else if (kind === 'raccoon') {
      // Clever woodland raccoon for StuG / Jagdpanzer / Panther crews!
      const grey = makeStyledMaterial(0x888b8d, { roughness: 0.92 });
      const mask = makeStyledMaterial(0x212124, { roughness: 0.9 });
      const cream = makeStyledMaterial(0xebe6db, { roughness: 0.92 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), grey);
      g.add(head);
      const maskBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.28), mask);
      maskBar.position.set(0, 0.04, 0.18);
      g.add(maskBar);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), cream);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.28);
      g.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), black);
      nose.position.set(0, -0.05, 0.42);
      g.add(nose);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), grey);
        ear.position.set(s * 0.2, 0.28, -0.06);
        g.add(ear);
      }
    } else if (kind === 'owl') {
      const brown = makeStyledMaterial(0x7c5a3b, { roughness: 0.92 });
      const cream = makeStyledMaterial(0xeadcc2, { roughness: 0.92 });
      const gold = makeStyledMaterial(0xffc93c, { roughness: 0.2 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), brown);
      g.add(body);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), cream);
      face.scale.set(1.15, 0.9, 0.65);
      face.position.set(0, 0.05, 0.22);
      g.add(face);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 6), gold);
      beak.rotation.x = Math.PI / 2 + 0.3;
      beak.position.set(0, 0.01, 0.38);
      g.add(beak);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), gold);
        eye.position.set(s * 0.12, 0.09, 0.34);
        g.add(eye);
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), brown);
        tuft.position.set(s * 0.22, 0.34, 0);
        tuft.rotation.z = -s * 0.35;
        g.add(tuft);
      }
    } else if (kind === 'boar' || kind === 'brigadier_boar') {
      const boarFur = makeStyledMaterial(0x523629, { roughness: 0.92 });
      const snoutPink = makeStyledMaterial(0xb07264, { roughness: 0.85 });
      const ivory = makeStyledMaterial(0xfff4d6, { roughness: 0.45 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), boarFur);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.26, 10), snoutPink);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.34);
      g.add(snout);
      for (const s of [-1, 1]) {
        const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), ivory);
        tusk.rotation.x = 0.55;
        tusk.position.set(s * 0.17, -0.08, 0.36);
        g.add(tusk);
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), boarFur);
        ear.position.set(s * 0.24, 0.3, -0.08);
        g.add(ear);
      }
      if (kind === 'brigadier_boar') {
        const helmet = new THREE.Mesh(
          new THREE.SphereGeometry(0.39, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
          makeStyledMaterial(0x3a403a, { roughness: 0.65 })
        );
        helmet.position.y = 0.05;
        g.add(helmet);
      }
    } else if (kind === 'marshal_bear') {
      const bearFur = makeStyledMaterial(0xedeae4, { roughness: 0.92 });
      const gold = makeStyledMaterial(0xf5c249, { roughness: 0.35, metalness: 0.6 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), bearFur);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), bearFur);
      snout.position.set(0, -0.08, 0.32);
      g.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), black);
      nose.position.set(0, -0.05, 0.5);
      g.add(nose);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bearFur);
        ear.position.set(s * 0.34, 0.34, -0.1);
        g.add(ear);
      }
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.24, 8), gold);
      crown.position.set(0, 0.48, -0.06);
      g.add(crown);
    }
  }

  _addTrackedChassis({ length, width, height, wheelCount, mainColor, darkColor, slopedGlacis = false, schurzen = false }) {
    const mainMat = this._track(makeStyledMaterial(mainColor, { roughness: 0.68, metalness: 0.22 }));
    const darkMat = this._track(makeStyledMaterial(darkColor, { roughness: 0.74, metalness: 0.26 }));
    const trackMat = makeStyledMaterial(0x212224, { roughness: 0.92 });
    const steelMat = makeStyledMaterial(0x464b50, { roughness: 0.56, metalness: 0.45 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(width, height, length), mainMat);
    hull.position.y = height * 0.5 + 0.32;
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    if (slopedGlacis) {
      const glacis = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, height * 0.72, length * 0.26), darkMat);
      glacis.position.set(0, height * 0.65 + 0.24, length * 0.5 + length * 0.07);
      glacis.rotation.x = 0.68;
      glacis.castShadow = true;
      this.root.add(glacis);
    } else {
      const step = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, height * 0.55, length * 0.16), darkMat);
      step.position.set(0, height * 0.58 + 0.28, length * 0.5 + length * 0.04);
      step.rotation.x = 0.45;
      this.root.add(step);
    }

    const trackW = Math.max(0.38, width * 0.22);
    const trackX = width * 0.5 + trackW * 0.45;
    for (const side of [-1, 1]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(trackW * 1.15, 0.1, length * 1.06), darkMat);
      fender.position.set(side * trackX, height + 0.14, 0);
      this.root.add(fender);

      const track = new THREE.Mesh(new THREE.BoxGeometry(trackW, height * 0.84, length * 1.04), trackMat);
      track.position.set(side * trackX, height * 0.44 + 0.06, 0);
      track.castShadow = true;
      this.root.add(track);

      for (let w = 0; w < wheelCount; w++) {
        const t = wheelCount > 1 ? w / (wheelCount - 1) - 0.5 : 0;
        const r = Math.min(0.36, (length / wheelCount) * 0.42);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, trackW + 0.05, 10), steelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(side * trackX, r + 0.04, t * (length * 0.78));
        this.root.add(wheel);
        this.wheels.push(wheel);
      }

      if (schurzen) {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, height * 0.78, length * 0.98), darkMat);
        skirt.position.set(side * (trackX + trackW * 0.62), height * 0.68 + 0.14, 0);
        skirt.castShadow = true;
        this.root.add(skirt);
      }
    }

    return { mainMat, darkMat, steelMat };
  }

  _buildVisual() {
    switch (this.type) {
      case 'sdkfz222': return this._buildSdkfz222();
      case 'pz2_luchs': return this._buildPz2Luchs();
      case 'pak40': return this._buildPak40Nest();
      case 'pz3_j': return this._buildPz3(false);
      case 'pz3_n': return this._buildPz3(true);
      case 'pz4_f1': return this._buildPz4(false);
      case 'pz4_h': return this._buildPz4(true);
      case 'stug3_g': return this._buildStug3(false);
      case 'stuh42': return this._buildStug3(true);
      case 'jpz4_70': return this._buildJagdpanzer4();
      case 'panther_g': return this._buildPantherG();
      case 'wespe': return this._buildWespe();
      case 'opel_supply': return this._buildOpelSupply();
      case 'jagdtiger': return this._buildJagdtiger();
      case 'boss_tiger2': return this._buildTiger2Boss();
      case 'boss_sturmtiger': return this._buildSturmtigerBoss();
      case 'boss_maus': return this._buildMausBoss();
      default: return this._buildPz4(true);
    }
  }

  _buildSdkfz222() {
    const bodyMat = this._track(makeStyledMaterial(0x767367, { roughness: 0.72, metalness: 0.18 }));
    const darkTrim = this._track(makeStyledMaterial(0x4e4c44, { roughness: 0.78, metalness: 0.22 }));
    const tireMat = makeStyledMaterial(0x212121, { roughness: 0.9 });
    const hubMat = makeStyledMaterial(0x636055, { roughness: 0.65, metalness: 0.35 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 2.38), bodyMat);
    chassis.position.y = 0.58;
    chassis.castShadow = true;
    this.root.add(chassis);

    const noseSlope = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.42, 0.65), darkTrim);
    noseSlope.position.set(0, 0.58, 1.32);
    noseSlope.rotation.x = 0.5;
    this.root.add(noseSlope);

    for (const sx of [-0.84, 0.84]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 2.2), darkTrim);
      fender.position.set(sx, 0.78, 0);
      this.root.add(fender);

      for (const sz of [-0.76, 0.76]) {
        const wGroup = new THREE.Group();
        wGroup.position.set(sx, 0.38, sz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14), tireMat);
        tire.rotation.z = Math.PI / 2;
        wGroup.add(tire);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.31, 10), hubMat);
        hub.rotation.z = Math.PI / 2;
        wGroup.add(hub);
        this.root.add(wGroup);
        this.wheels.push(wGroup);
      }
    }

    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 0.68, -1.26);
    this.root.add(spare);

    this.turret.position.set(0, 0.88, -0.05);
    this.root.add(this.turret);

    const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.46, 8), darkTrim);
    turretRing.position.y = 0.24;
    turretRing.castShadow = true;
    this.turret.add(turretRing);

    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 1.48, 8), tireMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 0.3, 1.15);
    this.turret.add(gun);

    this.muzzle.position.set(0, 0.3, 1.9);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'squirrel', 1.0, 0.72, -0.02);
  }

  _buildPz2Luchs() {
    // Panzer II Ausf. L "Luchs" — compact boxy German recon tank with interleaved wheels & 20mm autocannon!
    const { darkMat, steelMat } = this._addTrackedChassis({
      length: 2.75,
      width: 1.75,
      height: 0.68,
      wheelCount: 5,
      mainColor: 0x8c8162, // Dunkelgelb sand-tan
      darkColor: 0x625a43,
      slopedGlacis: false,
    });

    this.turret.position.set(0, 1.02, 0.1);
    this.root.add(this.turret);

    const tBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.58, 1.38), darkMat);
    tBox.position.y = 0.3;
    tBox.castShadow = true;
    this.turret.add(tBox);

    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.65, 10), steelMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 0.32, 1.35);
    gun.castShadow = true;
    this.turret.add(gun);

    this.muzzle.position.set(0, 0.32, 2.2);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'squirrel', 0.95, 0.82, -0.08);
  }

  _buildPak40Nest() {
    const bagMat = this._track(makeStyledMaterial(0x9e8c67, { roughness: 0.92 }));
    const bushMat = makeStyledMaterial(0x3a6434, { roughness: 0.88, flatShading: true });
    const gunMat = this._track(makeStyledMaterial(0x474f49, { roughness: 0.6, metalness: 0.35 }));
    const tireMat = makeStyledMaterial(0x222324, { roughness: 0.9 });
    const woodMat = makeStyledMaterial(0x7c5432, { roughness: 0.9 });
    const brassMat = makeStyledMaterial(0xd9ae48, { roughness: 0.35, metalness: 0.6 });
    const spineMat = makeStyledMaterial(0x5c422c, { roughness: 0.92, flatShading: true });
    const faceMat = makeStyledMaterial(0xd9be98, { roughness: 0.9 });
    const beadBlack = makeStyledMaterial(0x16120f, { roughness: 0.2 });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 5, 8), bagMat);
      bag.rotation.z = Math.PI / 2;
      bag.rotation.y = -a;
      bag.position.set(Math.cos(a) * 1.38, 0.32, Math.sin(a) * 1.38);
      bag.castShadow = true;
      this.root.add(bag);
    }

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.55), woodMat);
    crate.position.set(-0.92, 0.2, -0.78);
    crate.rotation.y = 0.4;
    this.root.add(crate);

    for (const bx of [-0.18, 0, 0.18]) {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.36, 8), brassMat);
      shell.position.set(-0.92 + bx, 0.48, -0.78);
      this.root.add(shell);
    }

    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), bushMat);
      tuft.position.set(Math.cos(a) * 1.48, 0.54, Math.sin(a) * 1.48);
      this.root.add(tuft);
    }

    this.turret.position.set(0, 0.52, 0);
    this.root.add(this.turret);

    for (const side of [-1, 1]) {
      const trail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.55), gunMat);
      trail.position.set(side * 0.48, -0.25, -0.68);
      trail.rotation.y = side * 0.38;
      trail.rotation.x = 0.18;
      this.turret.add(trail);

      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 12), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.72, -0.02, 0.32);
      this.turret.add(wheel);
    }

    const shield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.92, 0.14), gunMat);
    shield.position.set(0, 0.46, 0.55);
    shield.rotation.x = -0.26;
    shield.castShadow = true;
    this.turret.add(shield);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 2.48, 12), gunMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.52, 1.5);
    barrel.castShadow = true;
    this.turret.add(barrel);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), gunMat);
    brake.position.set(0, 0.52, 2.75);
    this.turret.add(brake);

    this.muzzle.position.set(0, 0.52, 2.9);
    this.turret.add(this.muzzle);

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

  _buildPz3(isAusfN) {
    // Panzer III Ausf. J (long 50mm L/60, Panzergrau) vs Ausf. N (short 75mm L/24 + Schürzen!)
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 3.15,
      width: 1.98,
      height: 0.78,
      wheelCount: 6,
      mainColor: isAusfN ? 0x867a5c : 0x576068,
      darkColor: isAusfN ? 0x5d553f : 0x3a4046,
      slopedGlacis: false,
      schurzen: isAusfN,
    });

    this.turret.position.set(0, 1.12, 0.05);
    this.root.add(this.turret);

    const tBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.7, 1.75), darkMat);
    tBox.position.y = 0.36;
    tBox.castShadow = true;
    this.turret.add(tBox);

    const bustle = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.46, 0.38), mainMat);
    bustle.position.set(0, 0.38, -1.02);
    this.turret.add(bustle);

    if (isAusfN) {
      // Short stubby 75mm L/24 barrel + turret skirts
      for (const side of [-1, 1]) {
        const sk = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 1.72), mainMat);
        sk.position.set(side * 0.85, 0.36, -0.05);
        this.turret.add(sk);
      }
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 1.35, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.38, 1.35);
      barrel.castShadow = true;
      this.turret.add(barrel);
      this.muzzle.position.set(0, 0.38, 2.08);
    } else {
      // Long sleek 50mm L/60 barrel
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 2.25, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.38, 1.78);
      barrel.castShadow = true;
      this.turret.add(barrel);
      this.muzzle.position.set(0, 0.38, 2.95);
    }
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'badger', 0.96, 0.96, -0.1);
  }

  _buildPz4(isAusfH) {
    // Panzer IV Ausf. F1 (short 75mm L/24, grey) vs Ausf. H (long 75mm L/48 + muzzle brake + Schürzen, camo-tan!)
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 3.4,
      width: 2.12,
      height: 0.84,
      wheelCount: 6,
      mainColor: isAusfH ? 0x948560 : 0x5c646b,
      darkColor: isAusfH ? 0x675b40 : 0x3b4147,
      slopedGlacis: false,
      schurzen: isAusfH,
    });

    this.turret.position.set(0, 1.18, 0.06);
    this.root.add(this.turret);

    const tBox = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.76, 1.9), darkMat);
    tBox.position.y = 0.39;
    tBox.castShadow = true;
    this.turret.add(tBox);

    const bustle = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 0.44), mainMat);
    bustle.position.set(0, 0.42, -1.14);
    this.turret.add(bustle);

    if (isAusfH) {
      for (const side of [-1, 1]) {
        const sk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 1.92), mainMat);
        sk.position.set(side * 0.94, 0.4, -0.05);
        this.turret.add(sk);
      }
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.12, 2.48, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.42, 1.92);
      barrel.castShadow = true;
      this.turret.add(barrel);

      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.34), darkMat);
      brake.position.set(0, 0.42, 3.16);
      this.turret.add(brake);
      this.muzzle.position.set(0, 0.42, 3.35);
    } else {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 1.38, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.42, 1.42);
      barrel.castShadow = true;
      this.turret.add(barrel);
      this.muzzle.position.set(0, 0.42, 2.15);
    }
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'badger', 1.0, 1.02, -0.1);
  }

  _buildStug3(isStuh42) {
    // Low-profile casemate StuG III Ausf. G (75mm L/48 + Saukopf) or StuH 42 (thick 105mm howitzer)!
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 3.28,
      width: 2.08,
      height: 0.72,
      wheelCount: 6,
      mainColor: isStuh42 ? 0x7d7a5b : 0x6f7363,
      darkColor: isStuh42 ? 0x56543e : 0x4b4e43,
      slopedGlacis: false,
      schurzen: true,
    });

    // Fixed low-profile sloped casemate superstructure (NO rotating turret!)
    const casemate = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.68, 1.85), mainMat);
    casemate.position.set(0, 1.34, 0.16);
    casemate.castShadow = true;
    this.root.add(casemate);

    const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 0.45), darkMat);
    frontSlope.position.set(0, 1.32, 1.12);
    frontSlope.rotation.x = 0.35;
    this.root.add(frontSlope);

    // Iconic cast "Saukopf" (Pig's Head) gun mantlet mounted directly into casemate!
    const saukopf = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), darkMat);
    saukopf.scale.set(1.1, 0.9, 1.35);
    saukopf.position.set(0.14, 1.36, 1.32);
    this.root.add(saukopf);

    this.turret.position.set(0, 1.36, 0);
    this.root.add(this.turret);

    if (isStuh42) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.88, 14), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0.14, 0, 2.25);
      barrel.castShadow = true;
      this.turret.add(barrel);

      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.34), darkMat);
      brake.position.set(0.14, 0, 3.22);
      this.turret.add(brake);
      this.muzzle.position.set(0.14, 0, 3.4);
    } else {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.115, 2.52, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0.14, 0, 2.52);
      barrel.castShadow = true;
      this.turret.add(barrel);

      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.32), darkMat);
      brake.position.set(0.14, 0, 3.8);
      this.turret.add(brake);
      this.muzzle.position.set(0.14, 0, 3.98);
    }
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'raccoon', 0.94, 1.9, -0.15);
  }

  _buildJagdpanzer4() {
    // Sleek, low-slung Jagdpanzer IV /70 (V) wedge casemate with ultra-long 75mm L/70!
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 3.55,
      width: 2.2,
      height: 0.68,
      wheelCount: 6,
      mainColor: 0x8e825f,
      darkColor: 0x62583d,
      slopedGlacis: true,
      schurzen: true,
    });

    // Sharply sloped low wedge casemate
    const casemate = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.64, 2.15), mainMat);
    casemate.position.set(0, 1.24, 0.25);
    casemate.castShadow = true;
    this.root.add(casemate);

    const wedgeFront = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.68, 0.92), darkMat);
    wedgeFront.position.set(0, 1.22, 1.48);
    wedgeFront.rotation.x = 0.72;
    wedgeFront.castShadow = true;
    this.root.add(wedgeFront);

    this.turret.position.set(0, 1.26, 0);
    this.root.add(this.turret);

    // Very long 75mm PaK 42 L/70 (no muzzle brake on /70(V) — authentic!)
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 3.15, 12), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.12, 0, 2.95);
    barrel.castShadow = true;
    this.turret.add(barrel);

    this.muzzle.position.set(0.12, 0, 4.55);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'raccoon', 0.94, 1.82, -0.2);
  }

  _buildPantherG() {
    // Iconic WWII Panther Ausf. G: big sloped glacis, wide tracks, rounded chin-mantlet & long 75mm L/70!
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 3.95,
      width: 2.38,
      height: 0.94,
      wheelCount: 7,
      mainColor: 0x8b8160,
      darkColor: 0x5c583f,
      slopedGlacis: true,
      schurzen: false,
    });

    // Twin rear Panther exhaust boxes
    for (const s of [-0.65, 0.65]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.26), darkMat);
      box.position.set(s, 0.96, -2.06);
      this.root.add(box);
    }

    this.turret.position.set(0, 1.28, 0.1);
    this.root.add(this.turret);

    // Sleek angled Panther turret + iconic cylindrical chin mantlet
    const tBox = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.82, 2.15), mainMat);
    tBox.position.y = 0.42;
    tBox.castShadow = true;
    this.turret.add(tBox);

    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.48, 16), darkMat);
    mantlet.rotation.z = Math.PI / 2;
    mantlet.position.set(0, 0.42, 1.15);
    this.turret.add(mantlet);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 3.1, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.44, 2.65);
    barrel.castShadow = true;
    this.turret.add(barrel);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.34), darkMat);
    brake.position.set(0, 0.44, 4.22);
    this.turret.add(brake);

    this.muzzle.position.set(0, 0.44, 4.42);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'raccoon', 1.02, 1.06, -0.25);
  }

  _buildWespe() {
    const { darkMat, steelMat } = this._addTrackedChassis({
      length: 3.05,
      width: 2.02,
      height: 0.78,
      wheelCount: 5,
      mainColor: 0x7a7457,
      darkColor: 0x54503b,
      slopedGlacis: false,
    });
    const brassMat = makeStyledMaterial(0xdcb14a, { roughness: 0.35, metalness: 0.6 });

    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 2.1), darkMat);
      wall.position.set(side * 0.96, 1.34, -0.22);
      wall.rotation.z = side * 0.16;
      this.root.add(wall);

      for (const sz of [-0.92, -0.68]) {
        const round = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.45, 8), brassMat);
        round.position.set(side * 0.72, 1.25, sz);
        this.root.add(round);
      }
    }

    this.turret.position.set(0, 1.12, 0);
    this.root.add(this.turret);

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 1.8, 14), steelMat);
    tube.rotation.x = Math.PI / 4;
    tube.position.set(0, 0.82, 0.65);
    tube.castShadow = true;
    this.turret.add(tube);

    this.muzzle.position.set(0, 1.48, 1.28);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'owl', 1.0, 0.74, -0.45);
  }

  _buildOpelSupply() {
    const cabMat = this._track(makeStyledMaterial(0x5c6e47, { roughness: 0.76 }));
    const woodMat = this._track(makeStyledMaterial(0x94683b, { roughness: 0.88 }));
    const steelMat = makeStyledMaterial(0x3a3e38, { roughness: 0.65, metalness: 0.4 });
    const crateGold = makeStyledMaterial(0xf5b942, { roughness: 0.5, emissive: 0x553500 });
    const tireMat = makeStyledMaterial(0x232323, { roughness: 0.9 });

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

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.02, 1.05), cabMat);
    cab.position.set(0, 1.0, 0.96);
    cab.castShadow = true;
    this.root.add(cab);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.68, 0.82), cabMat);
    hood.position.set(0, 0.82, 1.65);
    this.root.add(hood);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.2), steelMat);
    bumper.position.set(0, 0.5, 2.16);
    this.root.add(bumper);

    for (const sx of [-0.96, 0.96]) {
      for (const sz of [-1.15, 1.15]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 12), tireMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.44, sz);
        this.root.add(w);
        this.wheels.push(w);
      }
    }

    this._addCritterCommander(this.root, 'boar', 0.85, 1.68, 0.96);
    this.turret.position.set(0, 1.2, 0);
    this.root.add(this.turret);
    this.muzzle.position.set(0, 0, 1.5);
    this.turret.add(this.muzzle);
  }

  /**
   * Stage 3 Elite Guardian: JAGDTIGER (Tiger II chassis + towering casemate + 128mm PaK 44!)
   */
  _buildJagdtiger() {
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 4.9,
      width: 2.95,
      height: 1.12,
      wheelCount: 8,
      mainColor: 0x626b6e, // Winter field-grey
      darkColor: 0x41494d,
      slopedGlacis: true,
      schurzen: false,
    });

    // Massive boxy sloped Jagdtiger casemate superstructure
    const casemate = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.18, 2.75), mainMat);
    casemate.position.set(0, 1.88, -0.1);
    casemate.castShadow = true;
    this.root.add(casemate);

    // Massive cast 250mm thick armored gun mantlet ("Pig's Snout" collar)
    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.72, 16), darkMat);
    mantlet.rotation.x = Math.PI / 2;
    mantlet.position.set(0, 1.9, 1.48);
    mantlet.castShadow = true;
    this.root.add(mantlet);

    this.turret.position.set(0, 1.9, 0);
    this.root.add(this.turret);

    // Colossal 12.8cm PaK 44 L/55 barrel!
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 3.85, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0, 3.45);
    barrel.castShadow = true;
    this.turret.add(barrel);

    this.muzzle.position.set(0, 0, 5.42);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'badger', 1.2, 2.72, -0.45);
  }

  /**
   * Stage 1 Boss: TIGER II "KÖNIGSTIGER" (Ausf. B, Henschel Turret, 88mm KwK 43 L/71!)
   */
  _buildTiger2Boss() {
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 5.0,
      width: 3.05,
      height: 1.14,
      wheelCount: 8,
      mainColor: 0x8d7e58, // Authentic Dunkelgelb ambush tone
      darkColor: 0x5c5339,
      slopedGlacis: true,
      schurzen: false,
    });

    // Twin armored exhaust guards on rear
    for (const s of [-0.7, 0.7]) {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.9, 10), darkMat);
      ex.position.set(s, 1.05, -2.58);
      this.root.add(ex);
    }

    this.turret.position.set(0, 1.48, 0.1);
    this.root.add(this.turret);

    // Iconic long, slab-sided Henschel Tiger II turret with angled cheeks
    const tBox = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.02, 2.95), mainMat);
    tBox.position.set(0, 0.52, -0.15);
    tBox.castShadow = true;
    this.turret.add(tBox);

    // Iconic Tiger II Saukopf mantlet & super-long 88mm KwK 43 L/71!
    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.65, 14), darkMat);
    mantlet.rotation.x = Math.PI / 2;
    mantlet.position.set(0, 0.54, 1.55);
    this.turret.add(mantlet);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.185, 3.75, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.54, 3.45);
    barrel.castShadow = true;
    this.turret.add(barrel);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.44), darkMat);
    brake.position.set(0, 0.54, 5.34);
    this.turret.add(brake);

    // Command radio mast + red pennant
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.9, 6), steelMat);
    mast.position.set(0.85, 1.75, -1.25);
    this.turret.add(mast);

    const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.78), makeStyledMaterial(0xd93829));
    pennant.position.set(0.85, 2.48, -1.62);
    this.turret.add(pennant);

    this.muzzle.position.set(0, 0.54, 5.6);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'general_badger', 1.35, 1.32, -0.28);
  }

  /**
   * Stage 2 Boss: STURMTIGER (Tiger I wide boxy hull + sloped casemate + 380mm RW 61 Rocket Mortar!)
   */
  _buildSturmtigerBoss() {
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 4.55,
      width: 3.25,
      height: 1.08,
      wheelCount: 7,
      mainColor: 0x7a684b, // Warm autumn ambush camo brown-tan
      darkColor: 0x524532,
      slopedGlacis: false,
      schurzen: false,
    });
    const boreMat = makeStyledMaterial(0x141414, { roughness: 0.95 });

    // Iconic tall, steeply sloped Sturmtiger armored casemate superstructure
    const casemate = new THREE.Mesh(new THREE.BoxGeometry(3.05, 1.35, 2.65), mainMat);
    casemate.position.set(0, 1.88, 0.15);
    casemate.castShadow = true;
    this.root.add(casemate);

    const frontArmor = new THREE.Mesh(new THREE.BoxGeometry(2.98, 1.38, 0.75), darkMat);
    frontArmor.position.set(0, 1.82, 1.56);
    frontArmor.rotation.x = 0.56;
    frontArmor.castShadow = true;
    this.root.add(frontArmor);

    // Signature roof-mounted 380mm rocket loading jib crane on rear right!
    const cranePost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 8), steelMat);
    cranePost.position.set(1.15, 2.95, -0.85);
    this.root.add(cranePost);

    const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.25), steelMat);
    craneBoom.position.set(1.15, 3.45, -1.35);
    craneBoom.rotation.x = 0.25;
    this.root.add(craneBoom);

    // Massive rounded ball-mantlet + UNMISTAKABLE stubby ultra-wide 380mm RW 61 barrel!
    const ballMantlet = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), darkMat);
    ballMantlet.position.set(0, 1.85, 1.75);
    this.root.add(ballMantlet);

    this.turret.position.set(0, 1.85, 0);
    this.root.add(this.turret);

    const rocketBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.85, 18), steelMat);
    rocketBarrel.rotation.x = Math.PI / 2 - 0.18;
    rocketBarrel.position.set(0, 0.18, 2.48);
    rocketBarrel.castShadow = true;
    this.turret.add(rocketBarrel);

    // Counterweight ring around the 380mm muzzle + gaping dark bore!
    const muzzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.24, 18), darkMat);
    muzzleCollar.rotation.x = Math.PI / 2 - 0.18;
    muzzleCollar.position.set(0, 0.34, 3.32);
    this.turret.add(muzzleCollar);

    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), boreMat);
    bore.rotation.x = -0.18;
    bore.position.set(0, 0.37, 3.46);
    this.turret.add(bore);

    this.muzzle.position.set(0, 0.42, 3.6);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'brigadier_boar', 1.38, 2.88, -0.2);
  }

  /**
   * Stage 3 Finale Boss: PANZER VIII "MAUS" (188-ton super-heavy, 2 real prototypes built!)
   */
  _buildMausBoss() {
    const { mainMat, darkMat, steelMat } = this._addTrackedChassis({
      length: 5.8,
      width: 3.9,
      height: 1.48,
      wheelCount: 9,
      mainColor: 0x556473,
      darkColor: 0x36414d,
      slopedGlacis: true,
      schurzen: true,
    });

    // Iconic rear cylindrical external auxiliary fuel drum on the Maus!
    const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 2.45, 16), darkMat);
    fuelTank.rotation.z = Math.PI / 2;
    fuelTank.position.set(0, 1.38, -3.26);
    fuelTank.castShadow = true;
    this.root.add(fuelTank);

    this.turret.position.set(0, 1.88, -0.2);
    this.root.add(this.turret);

    const tBox = new THREE.Mesh(new THREE.BoxGeometry(3.12, 1.38, 3.55), darkMat);
    tBox.position.y = 0.68;
    tBox.castShadow = true;
    this.turret.add(tBox);

    // Iconic curved cylindrical Maus front turret mantlet
    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.45, 18), mainMat);
    mantlet.rotation.z = Math.PI / 2;
    mantlet.position.set(0, 0.72, 1.82);
    this.turret.add(mantlet);

    // 128mm KwK 44 main gun + coaxial 75mm KwK 44 secondary gun!
    const mainBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.9, 14), steelMat);
    mainBarrel.rotation.x = Math.PI / 2;
    mainBarrel.position.set(-0.22, 0.72, 3.25);
    mainBarrel.castShadow = true;
    this.turret.add(mainBarrel);

    const coaxBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 2.25, 10), steelMat);
    coaxBarrel.rotation.x = Math.PI / 2;
    coaxBarrel.position.set(0.46, 0.72, 2.52);
    this.turret.add(coaxBarrel);

    this.muzzle.position.set(0, 0.72, 5.22);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'marshal_bear', 1.4, 1.72, -0.18);
  }

  takeDamage(amount) {
    if (!this.alive) return false;
    this.alerted = true; // Taking fire immediately alerts prepositioned defenders!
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

    // Wake up prepositioned garrisons when player enters sight range!
    const alertDist = this.type === 'wespe' ? 40 : 35;
    if (!this.alerted && dist < alertDist) {
      this.alerted = true;
    }

    if (this.hpBarGroup && this.hpBarGroup.visible) {
      this.hpBarGroup.rotation.y = -this.yaw;
    }

    // 1. Edge-of-map reinforcement entry drive-in!
    if (this.entryTarget) {
      const ex = this.entryTarget.x - this.pos.x;
      const ez = this.entryTarget.z - this.pos.z;
      const edist = Math.hypot(ex, ez);
      if (edist < 3.5 || dist < 24) {
        this.entryTarget = null;
        this.alerted = true;
      } else if (this.speed > 0) {
        const entryYaw = Math.atan2(ex, ez);
        let diff = entryYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += Math.max(-2.2 * dt, Math.min(2.2 * dt, diff));
        this.pos.x += Math.sin(this.yaw) * this.speed * dt;
        this.pos.z += Math.cos(this.yaw) * this.speed * dt;
        for (const w of this.wheels) w.rotation.x += this.speed * dt * 1.6;
        // Crush trees on border entry road if needed
        world.crushEnvironmentAt(this.pos.x, this.pos.z, this.radius + 0.3, (tx, tz, c) =>
          combat.spawnWoodDebris(tx, tz, c)
        );
        this.root.position.copy(this.pos);
        this.root.rotation.y = this.yaw;
        return;
      }
    }

    if (!this.alerted) {
      this.root.position.copy(this.pos);
      this.root.rotation.y = this.yaw;
      return;
    }

    // 2. Combat Movement AI
    let hullAlignedForCasemate = true;
    if (this.speed > 0 && dist < 64) {
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeTimer = 2.5 + Math.random() * 2.5;
        this.strafeDir *= -1;
      }

      let desiredYaw = angleToPlayer;
      let moveSpd = this.speed;

      if (this.type === 'opel_supply') {
        desiredYaw = angleToPlayer + Math.PI * 0.68 * this.strafeDir;
      } else if (this.type === 'sdkfz222' || this.type === 'pz2_luchs') {
        desiredYaw = dist > 16 ? angleToPlayer : angleToPlayer + 1.15 * this.strafeDir;
      } else if (this.type === 'wespe') {
        if (dist < 19) desiredYaw = angleToPlayer + Math.PI;
        else if (dist > 34) desiredYaw = angleToPlayer;
        else moveSpd = 0;
      } else if (this.isCasemate) {
        // Casemate tank destroyers & Sturmtiger MUST turn their entire hull toward the KV-2!
        desiredYaw = angleToPlayer;
        const pref = this.type === 'boss_sturmtiger' ? 25 : this.type === 'jagdtiger' ? 24 : 21;
        if (dist < pref - 2) {
          // Hold ground and pivot hull to face player
          moveSpd = 0;
        }
      } else {
        const pref = this.isBoss ? 21 : 17;
        if (dist < pref - 3) desiredYaw = angleToPlayer + Math.PI * 0.72 * this.strafeDir;
        else if (dist < pref + 4) desiredYaw = angleToPlayer + Math.PI * 0.45 * this.strafeDir;
      }

      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnSpd = this.isBoss
        ? 1.15
        : this.isCasemate
          ? 1.45
          : this.weightClass === 'light'
            ? 2.4
            : 1.65;
      this.yaw += Math.max(-turnSpd * dt, Math.min(turnSpd * dt, diff));

      if (this.isCasemate) {
        hullAlignedForCasemate = Math.abs(diff) < 0.28;
      }

      if (moveSpd > 0) {
        this.pos.x += Math.sin(this.yaw) * moveSpd * dt;
        this.pos.z += Math.cos(this.yaw) * moveSpd * dt;
        world.resolveTankCollisions(this.pos, this.radius);
        for (const w of this.wheels) {
          w.rotation.x += moveSpd * dt * 1.6;
        }
      }
    }

    // 3. Turret Tracking (Casemates keep turretYaw = 0!)
    if (!this.isCasemate) {
      let targetLocalYaw = angleToPlayer - this.yaw;
      while (targetLocalYaw > Math.PI) targetLocalYaw -= Math.PI * 2;
      while (targetLocalYaw < -Math.PI) targetLocalYaw += Math.PI * 2;
      const turRate = this.isBoss ? 1.65 : 3.0;
      this.turretYaw += Math.max(-turRate * dt, Math.min(turRate * dt, targetLocalYaw - this.turretYaw));
      this.turret.rotation.y = this.turretYaw;
    }

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;

    // 4. Firing AI
    if (this.shotDamage > 0 && dist <= this.range && (!this.isCasemate || hullAlignedForCasemate)) {
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0) {
        this.fireCooldown = this.fireRate * (0.88 + Math.random() * 0.28);
        this.root.updateMatrixWorld(true);
        const origin = new THREE.Vector3();
        this.muzzle.getWorldPosition(origin);

        if (this.type === 'boss_tiger2') {
          // Tiger II fires crisp heavy 88mm KwK 43 AP shot (+ occasional flank spread)
          combat.fireEnemyShot(origin, playerPos, {
            kind: 'heavy',
            caliber: this.caliber,
            caliberLabel: this.caliberLabel,
            damage: this.shotDamage,
            speed: this.shotSpeed,
          });
        } else if (this.type === 'boss_sturmtiger') {
          // Sturmtiger launches colossal 380mm rocket mortar with huge dodgeable red blast zone!
          const target = new THREE.Vector3(
            playerPos.x + (Math.random() - 0.5) * 2.4,
            0,
            playerPos.z + (Math.random() - 0.5) * 2.4
          );
          combat.fireEnemyShot(origin, target, {
            kind: 'rocket380',
            caliber: 'top',
            caliberLabel: this.caliberLabel,
            damage: this.shotDamage,
            speed: 17,
            splash: this.splash,
          });
        } else {
          const jitter = this.shotKind === 'mortar' ? 2.4 : 1.15;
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

      // Boss Specials (escort reinforcements drive in from map edge — never pop out of thin air!)
      if (this.isBoss) {
        this.specialCooldown -= dt;
        if (this.specialCooldown <= 0) {
          this.specialCooldown = 8.5;
          if (this.type === 'boss_tiger2' && spawnReinforcement) {
            spawnReinforcement('pz2_luchs');
          } else if (this.type === 'boss_sturmtiger' && spawnReinforcement) {
            spawnReinforcement('stug3_g');
          } else if (this.type === 'boss_maus') {
            // Marshal Bear's Maus fires coaxial 75mm + 3-mortar artillery support barrage!
            this.root.updateMatrixWorld(true);
            const origin = new THREE.Vector3();
            this.muzzle.getWorldPosition(origin);
            for (let k = 0; k < 3; k++) {
              const a = (k / 3) * Math.PI * 2 + Math.random() * 0.6;
              const target = new THREE.Vector3(
                playerPos.x + Math.cos(a) * 5.6,
                0,
                playerPos.z + Math.sin(a) * 5.6
              );
              combat.fireEnemyShot(origin, target, {
                kind: 'mortar',
                caliber: 'top',
                caliberLabel: '128mm HE',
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
