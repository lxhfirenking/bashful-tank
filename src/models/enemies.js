import * as THREE from 'three';
import { makeStyledMaterial } from '../engine/scene.js';

/**
 * Historically built WWII German Axis vehicle roster (zero paper-only tanks!)
 * modeled with authentic sloped hull profiles, tapered turrets/casemates,
 * realistic length-to-width proportions, and distinct gun/mantlet shapes.
 *
 * Coordinate convention: Forward is +Z, Up is +Y, Width is X.
 */
export const ENEMY_SPECS = {
  sdkfz222: {
    name: 'Sd.Kfz. 222 Scout',
    shortLabel: 'Sd.Kfz. 222',
    category: 'Recon Car',
    gunDesc: '2 cm KwK 30 L/55',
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
    shortLabel: 'Pz. II L "Luchs"',
    category: 'Light Tank',
    gunDesc: '2 cm KwK 38 L/55',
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
    shortLabel: '7.5cm PaK 40',
    category: 'Static AT Gun',
    gunDesc: '7.5 cm PaK 40 L/46',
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
    shortLabel: 'Panzer III Ausf. J',
    category: 'Medium Tank',
    gunDesc: '5 cm KwK 39 L/60',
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
    shortLabel: 'Panzer III Ausf. N',
    category: 'Medium Support',
    gunDesc: '7.5 cm KwK 37 L/24 + Schürzen',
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
    shortLabel: 'Panzer IV Ausf. F1',
    category: 'Medium Tank',
    gunDesc: '7.5 cm KwK 37 L/24',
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
    shortLabel: 'Panzer IV Ausf. H',
    category: 'Medium Tank',
    gunDesc: '7.5 cm KwK 40 L/48 + Schürzen',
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
    shortLabel: 'StuG III Ausf. G',
    category: 'Assault Gun (Casemate)',
    gunDesc: '7.5 cm StuK 40 L/48 + Saukopf',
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
    shortLabel: 'StuH 42',
    category: 'Assault Howitzer (Casemate)',
    gunDesc: '10.5 cm StuH 42 L/28',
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
    shortLabel: 'Jagdpanzer IV /70',
    category: 'Tank Destroyer (Casemate)',
    gunDesc: '7.5 cm PaK 42 L/70',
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
    shortLabel: 'Panther Ausf. G',
    category: 'Heavy-Medium Tank',
    gunDesc: '7.5 cm KwK 42 L/70',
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
    shortLabel: 'Wespe SPG',
    category: 'Artillery SPG',
    gunDesc: '10.5 cm leFH 18/2 L/28',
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
    shortLabel: 'Opel Blitz Truck',
    category: 'Supply Logistics',
    gunDesc: 'Unarmed · Drops Crate',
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
    shortLabel: 'Jagdtiger',
    category: 'Super-Heavy TD (Casemate)',
    gunDesc: '12.8 cm PaK 44 L/55',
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
    shortLabel: 'Tiger II (Henschel)',
    category: 'Stage 1 Boss · Heavy',
    gunDesc: '8.8 cm KwK 43 L/71',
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
    shortLabel: 'Sturmtiger',
    category: 'Stage 2 Boss · Assault Mortar',
    gunDesc: '38 cm RW 61 Rocket Mortar',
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
    shortLabel: 'Panzer VIII Maus',
    category: 'Stage 3 Boss · Super-Heavy',
    gunDesc: '12.8 cm KwK 44 + 7.5 cm Coax',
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

// ============================================================================
// GEOMETRY SCULPTING HELPERS FOR TRUE WWII SLOPED ARMOR & TAPERED TURRETS
// ============================================================================

/**
 * Extrudes a 2D side silhouette (points as [z, y]) across width X centered at 0.
 * Enables authentic sloped Tiger II / Panther / Jagdpanzer IV / Sturmtiger hulls!
 */
function createSideExtrudeGeo(pointsZY, width) {
  const shape = new THREE.Shape();
  shape.moveTo(pointsZY[0][0], pointsZY[0][1]);
  for (let i = 1; i < pointsZY.length; i++) {
    shape.lineTo(pointsZY[i][0], pointsZY[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: false,
  });
  // ExtrudeGeometry puts 2D (x,y) on XY and extrudes along +Z.
  // Rotate -90° around Y so shape's X maps to +Z (forward) and extrusion depth maps to X (width)!
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an authentic sloped/tapered armored turret or casemate prism
 * by lofting a bottom polygon (array of [x, z]) up to a top polygon (array of [x, z]).
 */
function createLoftedArmorGeo(bottomXZ, topXZ, height) {
  const n = bottomXZ.length;
  const positions = [];
  const indices = [];

  // Bottom vertices: 0..n-1, Top vertices: n..2n-1
  for (let i = 0; i < n; i++) positions.push(bottomXZ[i][0], 0, bottomXZ[i][1]);
  for (let i = 0; i < n; i++) positions.push(topXZ[i][0], height, topXZ[i][1]);

  // Side quads (outward-facing CCW normals for polygons ordered back-left -> back-right -> front-right -> front-left)
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const b0 = i;
    const b1 = next;
    const t0 = n + i;
    const t1 = n + next;
    indices.push(b0, t1, b1, b0, t0, t1);
  }

  // Top (+Y outward) & Bottom (-Y outward) caps
  for (let i = 1; i < n - 1; i++) {
    indices.push(n, n + i + 1, n + i); // Top face (+Y)
    indices.push(0, i, i + 1); // Bottom face (-Y)
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  // Convert to non-indexed so flat armor faces get razor-crisp planar normals!
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/**
 * Cached crisp floating label sprite textures for each non-boss enemy type.
 */
const LABEL_TEX_CACHE = new Map();
function getUnitLabelSprite(text, isHeavy = false) {
  let tex = LABEL_TEX_CACHE.get(text);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 68;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Measure text and draw tight rounded dark pill
    ctx.font = '800 24px "Trebuchet MS", "Segoe UI", sans-serif';
    const tw = Math.min(290, ctx.measureText(text).width);
    const pw = tw + 28;
    const ph = 40;
    const px = (canvas.width - pw) / 2;
    const py = (canvas.height - ph) / 2;

    ctx.fillStyle = isHeavy ? 'rgba(46, 18, 16, 0.86)' : 'rgba(22, 27, 20, 0.82)';
    ctx.strokeStyle = isHeavy ? 'rgba(255, 168, 76, 0.9)' : 'rgba(236, 222, 188, 0.65)';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isHeavy ? '#ffd68a' : '#fbf5e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    LABEL_TEX_CACHE.set(text, tex);
  }

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.5, 0.96, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export class EnemyEntity {
  constructor(type, x, z, stageScale = 1, options = {}) {
    const spec = ENEMY_SPECS[type];
    this.type = type;
    this.name = spec.name;
    this.shortLabel = spec.shortLabel || spec.name;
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

    this.alerted = !!options.alerted || this.isBoss;
    this.entryTarget = options.entryTarget ? options.entryTarget.clone() : null;
    this.hideLabels = !!options.hideLabels; // True inside tank-preview.html gallery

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
    if (!this.isBoss && !this.hideLabels) {
      this._buildHealthBarAndLabel();
    }
  }

  _track(mat) {
    this.flashMats.push(mat);
    return mat;
  }

  _buildHealthBarAndLabel() {
    const baseY = this.type === 'jagdtiger' ? 4.35 : this.type === 'panther_g' ? 3.8 : 3.45;

    // Floating tank / AT gun nameplate above every non-boss enemy!
    this.labelSprite = getUnitLabelSprite(
      this.shortLabel,
      this.weightClass === 'heavy' || this.type === 'jagdtiger'
    );
    this.labelSprite.position.set(0, baseY + 0.52, 0);
    this.root.add(this.labelSprite);

    // Damage HP bar tucked cleanly beneath the nameplate
    this.hpBarGroup = new THREE.Group();
    this.hpBarGroup.position.set(0, baseY, 0);

    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 0.26),
      new THREE.MeshBasicMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide })
    );
    this.hpBarGroup.add(bg);

    this.hpFillMat = new THREE.MeshBasicMaterial({ color: 0xff5a45, side: THREE.DoubleSide });
    this.hpFill = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.18), this.hpFillMat);
    this.hpFill.position.z = 0.01;
    this.hpBarGroup.add(this.hpFill);
    this.hpBarGroup.visible = false;
    this.root.add(this.hpBarGroup);
  }

  _addCritterCommander(parent, kind, scale, y, z, x = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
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
          makeStyledMaterial(0x2d3238, { roughness: 0.65 })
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

  /**
   * Shared track & road-wheel assembly supporting interleaved Schachtellaufwerk
   * (Panther, Tiger II, Luchs, Sturmtiger, Jagdtiger), standard German road wheels
   * (Pz III, Pz IV, StuG), and optional Schürzen side skirts.
   */
  _addTrackRun({
    trackX,
    trackW,
    length,
    trackTopY,
    wheelCount,
    wheelR,
    interleaved = false,
    schurzen = false,
    skirtColor = 0x5c5339,
    fenderColor = 0x4b4a3f,
    wheelColor = 0x4b4f52,
    rearDrive = false,
  }) {
    const trackMat = makeStyledMaterial(0x212224, { roughness: 0.92, metalness: 0.26 });
    const rimMat = makeStyledMaterial(wheelColor, { roughness: 0.62, metalness: 0.38 });
    const fenderMat = this._track(makeStyledMaterial(fenderColor, { roughness: 0.72, metalness: 0.2 }));
    const skirtMat = this._track(makeStyledMaterial(skirtColor, { roughness: 0.72, metalness: 0.2 }));

    const halfL = length * 0.5;
    // Trapezoidal side-profile track belt (angled front & rear sprocket rises!)
    const trackProfile = [
      [-halfL * 0.88, 0.04],
      [halfL * 0.88, 0.04],
      [halfL, trackTopY * 0.62],
      [halfL * 0.92, trackTopY],
      [-halfL * 0.92, trackTopY],
      [-halfL, trackTopY * 0.62],
    ];
    const trackGeo = createSideExtrudeGeo(trackProfile, trackW);

    for (const side of [-1, 1]) {
      const sx = side * trackX;
      const belt = new THREE.Mesh(trackGeo, trackMat);
      belt.position.x = sx;
      belt.castShadow = true;
      belt.receiveShadow = true;
      this.root.add(belt);

      // Fender / trackguard running over top of tracks
      const fender = new THREE.Mesh(new THREE.BoxGeometry(trackW * 1.12, 0.08, length * 1.04), fenderMat);
      fender.position.set(sx, trackTopY + 0.06, 0);
      fender.castShadow = true;
      this.root.add(fender);

      // Front drive sprocket & rear idler
      const frontR = wheelR * (rearDrive ? 0.92 : 1.02);
      const rearR = wheelR * (rearDrive ? 1.02 : 0.9);
      const sprockF = new THREE.Mesh(new THREE.CylinderGeometry(frontR, frontR, trackW + 0.06, 12), rimMat);
      sprockF.rotation.z = Math.PI / 2;
      sprockF.position.set(sx, trackTopY * 0.62, halfL * 0.88);
      this.root.add(sprockF);
      this.wheels.push(sprockF);

      const sprockR = new THREE.Mesh(new THREE.CylinderGeometry(rearR, rearR, trackW + 0.06, 12), rimMat);
      sprockR.rotation.z = Math.PI / 2;
      sprockR.position.set(sx, trackTopY * 0.62, -halfL * 0.88);
      this.root.add(sprockR);
      this.wheels.push(sprockR);

      // Road wheels (staggered outer/inner if German Schachtellaufwerk!)
      for (let w = 0; w < wheelCount; w++) {
        const t = wheelCount > 1 ? w / (wheelCount - 1) - 0.5 : 0;
        const wz = t * (length * 0.72);
        const offsetOut = interleaved ? (w % 2 === 0 ? 0.06 : -0.02) : 0.02;
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, trackW + 0.04, 12), rimMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx + side * offsetOut, wheelR + 0.05, wz);
        this.root.add(wheel);
        this.wheels.push(wheel);
      }

      // Optional Schürzen spaced side-skirt panels (segmented with subtle panel gaps!)
      if (schurzen) {
        const panels = 4;
        const pLen = (length * 0.92) / panels;
        for (let p = 0; p < panels; p++) {
          const pz = -length * 0.46 + (p + 0.5) * pLen;
          const plate = new THREE.Mesh(new THREE.BoxGeometry(0.07, trackTopY * 0.72, pLen - 0.06), skirtMat);
          plate.position.set(sx + side * (trackW * 0.62), trackTopY * 0.78, pz);
          plate.castShadow = true;
          this.root.add(plate);
        }
      }
    }
  }

  _addDoubleBaffleMuzzleBrake(parent, x, y, z, scale = 1, mat) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.12 * scale, 0.36 * scale, 10), mat);
    body.rotation.x = Math.PI / 2;
    g.add(body);
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.19 * scale, 0.28 * scale), mat);
    g.add(baffle);
    parent.add(g);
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

  /**
   * 1. Sd.Kfz. 222 — Faceted diamond-tapered 4x4 armored car with wire-mesh "birdcage" turret!
   */
  _buildSdkfz222() {
    const mainMat = this._track(makeStyledMaterial(0x6f726b, { roughness: 0.72, metalness: 0.2 }));
    const darkMat = this._track(makeStyledMaterial(0x4b4e48, { roughness: 0.78, metalness: 0.24 }));
    const tireMat = makeStyledMaterial(0x212121, { roughness: 0.9 });
    const steelMat = makeStyledMaterial(0x3a3d3b, { roughness: 0.58, metalness: 0.45 });

    // Multi-faceted boat-shaped Sd.Kfz. 222 lower + upper sloped armored hull!
    const hullBottom = [
      [-0.52, -1.42], [0.52, -1.42], [0.78, -0.55], [0.78, 0.55], [0.46, 1.48], [-0.46, 1.48], [-0.78, 0.55], [-0.78, -0.55],
    ];
    const hullMid = [
      [-0.44, -1.26], [0.44, -1.26], [0.84, -0.45], [0.84, 0.45], [0.4, 1.32], [-0.4, 1.32], [-0.84, 0.45], [-0.84, -0.45],
    ];
    const hullTop = [
      [-0.36, -0.95], [0.36, -0.95], [0.58, -0.35], [0.58, 0.35], [0.34, 0.92], [-0.34, 0.92], [-0.58, 0.35], [-0.58, -0.35],
    ];
    const lowerMesh = new THREE.Mesh(createLoftedArmorGeo(hullBottom, hullMid, 0.34), darkMat);
    lowerMesh.position.y = 0.38;
    lowerMesh.castShadow = true;
    this.root.add(lowerMesh);

    const upperMesh = new THREE.Mesh(createLoftedArmorGeo(hullMid, hullTop, 0.38), mainMat);
    upperMesh.position.y = 0.72;
    upperMesh.castShadow = true;
    this.root.add(upperMesh);

    // Tall spindly 4x4 wheels with flared fenders
    for (const sx of [-0.86, 0.86]) {
      for (const sz of [-0.84, 0.86]) {
        const wGroup = new THREE.Group();
        wGroup.position.set(sx, 0.42, sz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wGroup.add(tire);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.27, 10), darkMat);
        hub.rotation.z = Math.PI / 2;
        wGroup.add(hub);
        this.root.add(wGroup);
        this.wheels.push(wGroup);

        const arch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.82), darkMat);
        arch.position.set(sx, 0.88, sz);
        this.root.add(arch);
      }
    }

    // Rear spare wheel & whip antenna
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 12), tireMat);
    spare.rotation.z = Math.PI / 2;
    spare.position.set(-0.74, 0.78, -0.7);
    this.root.add(spare);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 1.5, 6), steelMat);
    ant.position.set(0.46, 1.65, -0.78);
    this.root.add(ant);

    // Oversized open-top 10-sided turret with iconic wire-mesh "birdcage" frame!
    this.turret.position.set(0, 1.08, 0.05);
    this.root.add(this.turret);

    const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.52, 8), darkMat);
    turretRing.position.y = 0.26;
    turretRing.castShadow = true;
    this.turret.add(turretRing);

    // Iconic angled wire-mesh grenade screen hoops over the open turret
    for (const side of [-1, 1]) {
      const hoop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.96), steelMat);
      hoop.position.set(side * 0.28, 0.58, 0);
      hoop.rotation.z = -side * 0.36;
      this.turret.add(hoop);
    }

    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.58, 8), steelMat);
    gun.rotation.x = Math.PI / 2 - 0.1;
    gun.position.set(0, 0.34, 1.15);
    this.turret.add(gun);

    const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 1.1, 6), steelMat);
    coax.rotation.x = Math.PI / 2 - 0.1;
    coax.position.set(0.15, 0.32, 0.95);
    this.turret.add(coax);

    this.muzzle.position.set(0, 0.42, 1.95);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'squirrel', 0.96, 0.82, -0.05);
  }

  /**
   * 2. Panzer II Ausf. L "Luchs" — Compact, agile, sloped-glacis light recon tank with interleaved wheels!
   */
  _buildPz2Luchs() {
    const mainMat = this._track(makeStyledMaterial(0x9a8c66, { roughness: 0.72, metalness: 0.18 }));
    const darkMat = this._track(makeStyledMaterial(0x695f44, { roughness: 0.78, metalness: 0.22 }));
    const steelMat = makeStyledMaterial(0x3e4240, { roughness: 0.58, metalness: 0.45 });

    // Compact square-ish Luchs hull (Length ~2.85, Width ~2.18) with sloped front glacis!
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
    this.root.add(hull);

    // Rear engine louvers & spare track bar on glacis
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.72), darkMat);
    louver.position.set(0, 1.06, -0.82);
    this.root.add(louver);

    this._addTrackRun({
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

    // Sleek low-profile sloped Luchs turret
    this.turret.position.set(0, 1.04, 0.14);
    this.root.add(this.turret);

    const tBot = [[-0.58, -0.78], [0.58, -0.78], [0.64, 0.2], [0.44, 0.72], [-0.44, 0.72], [-0.64, 0.2]];
    const tTop = [[-0.46, -0.68], [0.46, -0.68], [0.5, 0.16], [0.36, 0.62], [-0.36, 0.62], [-0.5, 0.16]];
    const tMesh = new THREE.Mesh(createLoftedArmorGeo(tBot, tTop, 0.54), mainMat);
    tMesh.castShadow = true;
    this.turret.add(tMesh);

    const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.24), darkMat);
    mantlet.position.set(0, 0.28, 0.72);
    this.turret.add(mantlet);

    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, 1.72, 10), steelMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(-0.06, 0.28, 1.52);
    gun.castShadow = true;
    this.turret.add(gun);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 1.35, 6), steelMat);
    ant.position.set(0.42, 1.15, -0.58);
    this.turret.add(ant);

    this.muzzle.position.set(-0.06, 0.28, 2.42);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'squirrel', 0.92, 0.8, -0.06);
  }

  /**
   * 3. 7.5cm PaK 40 AT Nest — Authentic double-layered sloped chevron shield, split trails & muzzle brake!
   */
  _buildPak40Nest() {
    const bagMat = this._track(makeStyledMaterial(0x9e8c67, { roughness: 0.92 }));
    const bushMat = makeStyledMaterial(0x3a6434, { roughness: 0.88, flatShading: true });
    const gunMat = this._track(makeStyledMaterial(0x5d6458, { roughness: 0.62, metalness: 0.35 }));
    const steelMat = makeStyledMaterial(0x3c413e, { roughness: 0.55, metalness: 0.48 });
    const tireMat = makeStyledMaterial(0x222324, { roughness: 0.9 });
    const woodMat = makeStyledMaterial(0x7c5432, { roughness: 0.9 });
    const brassMat = makeStyledMaterial(0xd9ae48, { roughness: 0.35, metalness: 0.6 });
    const spineMat = makeStyledMaterial(0x5c422c, { roughness: 0.92, flatShading: true });
    const faceMat = makeStyledMaterial(0xd9be98, { roughness: 0.9 });
    const beadBlack = makeStyledMaterial(0x16120f, { roughness: 0.2 });

    // Sandbag revetment (omitted cleanly in gallery preview? No, keeps nest recognizable!)
    if (!this.hideLabels) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.52, 5, 8), bagMat);
        bag.rotation.z = Math.PI / 2;
        bag.rotation.y = -a;
        bag.position.set(Math.cos(a) * 1.48, 0.3, Math.sin(a) * 1.48);
        bag.castShadow = true;
        this.root.add(bag);
      }
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.4;
        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), bushMat);
        tuft.position.set(Math.cos(a) * 1.58, 0.5, Math.sin(a) * 1.58);
        this.root.add(tuft);
      }
    }

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 0.52), woodMat);
    crate.position.set(-0.98, 0.18, -0.78);
    crate.rotation.y = 0.4;
    this.root.add(crate);

    for (const bx of [-0.18, 0, 0.18]) {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.36, 8), brassMat);
      shell.position.set(-0.98 + bx, 0.44, -0.78);
      this.root.add(shell);
    }

    this.turret.position.set(0, 0.52, 0);
    this.root.add(this.turret);

    // Wide tubular split trails with rear digging spades & heavy spoked PaK wheels
    for (const side of [-1, 1]) {
      const trail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 1.85), gunMat);
      trail.position.set(side * 0.56, -0.24, -0.78);
      trail.rotation.y = side * 0.36;
      trail.rotation.x = 0.16;
      trail.castShadow = true;
      this.turret.add(trail);

      const spade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.14), steelMat);
      spade.position.set(side * 0.9, -0.38, -1.62);
      this.turret.add(spade);

      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 14), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.78, -0.04, 0.28);
      wheel.castShadow = true;
      this.turret.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.19, 10), gunMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(side * 0.78, -0.04, 0.28);
      this.turret.add(hub);

      // Sloped angled double-wing chevron PaK 40 armor shield!
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.94, 0.1), gunMat);
      wing.position.set(side * 0.36, 0.44, 0.46);
      wing.rotation.y = -side * 0.34;
      wing.rotation.x = -0.26;
      wing.castShadow = true;
      this.turret.add(wing);
    }

    // Horizontal sliding breech block + long slender 75mm L/46 tube + double-baffle brake
    const breech = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.72), steelMat);
    breech.position.set(0, 0.46, 0.22);
    this.turret.add(breech);

    const recoilCradle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.96), gunMat);
    recoilCradle.position.set(0, 0.36, 0.92);
    this.turret.add(recoilCradle);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.102, 2.62, 12), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.5, 1.65);
    barrel.castShadow = true;
    this.turret.add(barrel);

    this._addDoubleBaffleMuzzleBrake(this.turret, 0, 0.5, 3.0, 0.92, steelMat);
    this.muzzle.position.set(0, 0.5, 3.22);
    this.turret.add(this.muzzle);

    // Spiky hedgehog AT gunner
    const spines = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), spineMat);
    spines.position.set(-0.28, 0.62, -0.26);
    this.turret.add(spines);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 8), faceMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(-0.28, 0.62, 0.12);
    this.turret.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), beadBlack);
    nose.position.set(-0.28, 0.62, 0.32);
    this.turret.add(nose);
  }

  /**
   * 4 & 5. Panzer III Ausf. J (50mm L/60, Panzergrau) & Ausf. N (stubby 75mm L/24 + Schürzen, Dunkelgelb!)
   * Authentic stepped Panzer III hull (6 road wheels, compact narrower turret with external mantlet!)
   */
  _buildPz3(isAusfN) {
    const baseHex = isAusfN ? 0x94855f : 0x525a62;
    const darkHex = isAusfN ? 0x64593e : 0x363c42;
    const mainMat = this._track(makeStyledMaterial(baseHex, { roughness: 0.7, metalness: 0.22 }));
    const darkMat = this._track(makeStyledMaterial(darkHex, { roughness: 0.76, metalness: 0.26 }));
    const steelMat = makeStyledMaterial(0x3b4045, { roughness: 0.56, metalness: 0.46 });

    // Classic stepped Panzer III hull profile (Length ~3.35, Width ~2.18)
    const hullProfile = [
      [-1.58, 0.38],
      [1.46, 0.38],
      [1.68, 0.68],
      [1.58, 0.88],
      [1.12, 0.94], // Front glacis shelf
      [1.06, 1.24], // Vertical driver plate!
      [-0.65, 1.24],
      [-0.85, 1.12], // Slightly lower engine deck
      [-1.52, 1.12],
      [-1.66, 0.72],
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.64), mainMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    // Signature Panzer III protruding driver's visor box on left vertical front plate + bow MG
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.2), darkMat);
    visor.position.set(-0.34, 1.12, 1.14);
    this.root.add(visor);

    const bowMg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.38, 8), steelMat);
    bowMg.rotation.x = Math.PI / 2;
    bowMg.position.set(0.42, 1.1, 1.24);
    this.root.add(bowMg);

    // Twin engine deck air vents
    for (const s of [-0.46, 0.46]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.56), darkMat);
      vent.position.set(s, 1.15, -1.14);
      this.root.add(vent);
    }

    this._addTrackRun({
      trackX: 1.0,
      trackW: 0.38,
      length: 3.3,
      trackTopY: 0.98,
      wheelCount: 6,
      wheelR: 0.25,
      schurzen: isAusfN,
      skirtColor: baseHex,
      fenderColor: darkHex,
      wheelColor: darkHex,
    });

    // Narrower tapered Panzer III turret + external spaced mantlet + rear Rommelkiste bin!
    this.turret.position.set(0, 1.24, 0.06);
    this.root.add(this.turret);

    const tBot = [[-0.58, -0.84], [0.58, -0.84], [0.7, 0.18], [0.52, 0.76], [-0.52, 0.76], [-0.7, 0.18]];
    const tTop = [[-0.46, -0.74], [0.46, -0.74], [0.56, 0.16], [0.42, 0.66], [-0.42, 0.66], [-0.56, 0.16]];
    const tMesh = new THREE.Mesh(createLoftedArmorGeo(tBot, tTop, 0.68), mainMat);
    tMesh.castShadow = true;
    this.turret.add(tMesh);

    const bustle = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 0.38), darkMat);
    bustle.position.set(0, 0.36, -0.96);
    this.turret.add(bustle);

    // Classic Panzer III external spaced box mantlet
    const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 0.24), darkMat);
    mantlet.position.set(0, 0.34, 0.78);
    this.turret.add(mantlet);

    // Cylindrical Panzer III commander cupola
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.22, 12), darkMat);
    cupola.position.set(-0.08, 0.76, -0.26);
    this.turret.add(cupola);

    if (isAusfN) {
      // Wrap-around turret Schürzen + short stubby 7.5cm KwK 37 L/24 howitzer!
      for (const side of [-1, 1]) {
        const tSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.65), mainMat);
        tSkirt.position.set(side * 0.84, 0.36, -0.1);
        this.turret.add(tSkirt);
      }
      const rearSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.54, 0.06), mainMat);
      rearSkirt.position.set(0, 0.36, -1.16);
      this.turret.add(rearSkirt);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 1.24, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.34, 1.38);
      barrel.castShadow = true;
      this.turret.add(barrel);
      this.muzzle.position.set(0, 0.34, 2.04);
    } else {
      // Long sleek 5cm KwK 39 L/60 extending clearly past front hull!
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 2.38, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.34, 1.94);
      barrel.castShadow = true;
      this.turret.add(barrel);
      this.muzzle.position.set(0, 0.34, 3.16);
    }
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'badger', 0.88, 1.0, -0.26, -0.08);
  }

  /**
   * 6 & 7. Panzer IV Ausf. F1 (short 75mm L/24, grey) & Ausf. H (long 75mm L/48 + muzzle brake + full Schürzen!)
   * Authentic larger Panzer IV hull (8 small road wheels, horizontal rear muffler, wider hexagonal turret!)
   */
  _buildPz4(isAusfH) {
    const baseHex = isAusfH ? 0x9b8c62 : 0x5c646c;
    const darkHex = isAusfH ? 0x6b5f42 : 0x3b4147;
    const mainMat = this._track(makeStyledMaterial(baseHex, { roughness: 0.68, metalness: 0.22 }));
    const darkMat = this._track(makeStyledMaterial(darkHex, { roughness: 0.74, metalness: 0.26 }));
    const steelMat = makeStyledMaterial(0x3a3f44, { roughness: 0.56, metalness: 0.46 });

    // Classic Panzer IV boxy stepped hull (Length ~3.62, slightly wider & taller than Pz III!)
    const hullProfile = [
      [-1.72, 0.36],
      [1.56, 0.36],
      [1.8, 0.68],
      [1.72, 0.9],
      [1.22, 0.98],
      [1.16, 1.32], // Sharp vertical Panzer IV front superstructure plate!
      [-1.66, 1.32], // Flat squared-off Panzer IV rear engine deck
      [-1.8, 0.78],
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.84), mainMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    // Classic horizontal Panzer IV rear cylindrical exhaust muffler!
    const muffler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1.48, 12),
      makeStyledMaterial(0x6e4730, { roughness: 0.84 })
    );
    muffler.rotation.z = Math.PI / 2;
    muffler.position.set(0, 0.84, -1.88);
    this.root.add(muffler);

    // 8 iconic small Panzer IV road wheels per side!
    this._addTrackRun({
      trackX: 1.12,
      trackW: 0.4,
      length: 3.56,
      trackTopY: 1.02,
      wheelCount: 8,
      wheelR: 0.21,
      schurzen: isAusfH,
      skirtColor: baseHex,
      fenderColor: darkHex,
      wheelColor: darkHex,
    });

    // Spacious hexagonal Panzer IV turret with wide rear Rommelkiste stowage bin
    this.turret.position.set(0, 1.32, 0.08);
    this.root.add(this.turret);

    const tBot = [[-0.68, -0.94], [0.68, -0.94], [0.84, 0.2], [0.66, 0.88], [-0.66, 0.88], [-0.84, 0.2]];
    const tTop = [[-0.56, -0.84], [0.56, -0.84], [0.7, 0.18], [0.56, 0.78], [-0.56, 0.78], [-0.7, 0.18]];
    const tMesh = new THREE.Mesh(createLoftedArmorGeo(tBot, tTop, 0.74), mainMat);
    tMesh.castShadow = true;
    this.turret.add(tMesh);

    const bustle = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.52, 0.46), darkMat);
    bustle.position.set(0, 0.4, -1.14);
    bustle.castShadow = true;
    this.turret.add(bustle);

    const mantlet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.26), darkMat);
    mantlet.position.set(0, 0.38, 0.92);
    this.turret.add(mantlet);

    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.24, 14), darkMat);
    cupola.position.set(-0.08, 0.82, -0.28);
    this.turret.add(cupola);

    if (isAusfH) {
      // Iconic wrap-around hexagonal Panzer IV Ausf. H turret Schürzen + long 75mm L/48 + muzzle brake!
      for (const side of [-1, 1]) {
        const sPlate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.64, 1.88), mainMat);
        sPlate.position.set(side * 1.02, 0.4, -0.14);
        sPlate.castShadow = true;
        this.turret.add(sPlate);
      }
      const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.6, 0.07), mainMat);
      backPlate.position.set(0, 0.4, -1.36);
      this.turret.add(backPlate);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.65, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.38, 2.25);
      barrel.castShadow = true;
      this.turret.add(barrel);

      this._addDoubleBaffleMuzzleBrake(this.turret, 0, 0.38, 3.62, 1.0, steelMat);
      this.muzzle.position.set(0, 0.38, 3.84);
    } else {
      // Short stubby 75mm L/24 ending right over the front hull!
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 1.32, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.38, 1.54);
      barrel.castShadow = true;
      this.turret.add(barrel);
      this.muzzle.position.set(0, 0.38, 2.24);
    }
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'badger', 0.94, 1.08, -0.28, -0.08);
  }

  /**
   * 8 & 9. StuG III Ausf. G (75mm L/48 + Saukopf) & StuH 42 (thick 105mm howitzer)
   * Authentic super-low-profile casemate on Panzer III chassis, sloped angled cheeks, offset gun & cupola!
   */
  _buildStug3(isStuh42) {
    const baseHex = isStuh42 ? 0x867d59 : 0x747764;
    const darkHex = isStuh42 ? 0x5c553b : 0x4f5244;
    const mainMat = this._track(makeStyledMaterial(baseHex, { roughness: 0.72, metalness: 0.2 }));
    const darkMat = this._track(makeStyledMaterial(darkHex, { roughness: 0.78, metalness: 0.24 }));
    const steelMat = makeStyledMaterial(0x3a3f3e, { roughness: 0.56, metalness: 0.46 });

    // Low Panzer III hull base
    const hullProfile = [
      [-1.62, 0.36],
      [1.48, 0.36],
      [1.68, 0.66],
      [1.6, 0.88],
      [-1.56, 1.04],
      [-1.68, 0.7],
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 1.66), darkMat);
    hull.castShadow = true;
    this.root.add(hull);

    // Wide low-slung hexagonal-angled StuG III casemate superstructure!
    const cBot = [[-0.96, -0.68], [0.96, -0.68], [1.14, 0.45], [0.84, 1.18], [-0.84, 1.18], [-1.14, 0.45]];
    const cTop = [[-0.84, -0.62], [0.84, -0.62], [0.96, 0.42], [0.74, 1.08], [-0.74, 1.08], [-0.96, 0.42]];
    const casemate = new THREE.Mesh(createLoftedArmorGeo(cBot, cTop, 0.66), mainMat);
    casemate.position.y = 0.92;
    casemate.castShadow = true;
    this.root.add(casemate);

    // Commander's low cupola on left roof + loader's folded MG shield
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.18, 12), darkMat);
    cupola.position.set(-0.42, 1.66, -0.05);
    this.root.add(cupola);

    const mgShield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.06), darkMat);
    mgShield.position.set(0.36, 1.72, 0.08);
    this.root.add(mgShield);

    // Iconic cast "Saukopf" (Pig's Head) conical gun mantlet offset slightly right!
    const saukopf = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 0.64, 14), darkMat);
    saukopf.rotation.x = Math.PI / 2;
    saukopf.position.set(0.14, 1.24, 1.38);
    saukopf.castShadow = true;
    this.root.add(saukopf);

    this._addTrackRun({
      trackX: 1.02,
      trackW: 0.38,
      length: 3.32,
      trackTopY: 0.94,
      wheelCount: 6,
      wheelR: 0.25,
      schurzen: true,
      skirtColor: baseHex,
      fenderColor: darkHex,
      wheelColor: darkHex,
    });

    this.turret.position.set(0, 1.24, 0);
    this.root.add(this.turret);

    if (isStuh42) {
      // Thick shorter 10.5cm StuH 42 howitzer + beefy muzzle brake!
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.16, 1.88, 14), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0.14, 0, 2.38);
      barrel.castShadow = true;
      this.turret.add(barrel);

      this._addDoubleBaffleMuzzleBrake(this.turret, 0.14, 0, 3.38, 1.15, steelMat);
      this.muzzle.position.set(0.14, 0, 3.62);
    } else {
      // Sleek long 7.5cm StuK 40 L/48 + double-baffle muzzle brake!
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.115, 2.6, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0.14, 0, 2.75);
      barrel.castShadow = true;
      this.turret.add(barrel);

      this._addDoubleBaffleMuzzleBrake(this.turret, 0.14, 0, 4.1, 0.96, steelMat);
      this.muzzle.position.set(0.14, 0, 4.32);
    }
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'raccoon', 0.88, 1.9, -0.05, -0.42);
  }

  /**
   * 10. Jagdpanzer IV /70 (V) — Ultra-sleek, razor-low pike-nose wedge TD + massively overhanging 75mm L/70!
   */
  _buildJagdpanzer4() {
    const mainMat = this._track(makeStyledMaterial(0x93855d, { roughness: 0.7, metalness: 0.2 }));
    const darkMat = this._track(makeStyledMaterial(0x63593d, { roughness: 0.76, metalness: 0.25 }));
    const steelMat = makeStyledMaterial(0x3a3f42, { roughness: 0.54, metalness: 0.48 });

    // Iconic continuous low-slung arrowhead/wedge side silhouette (50° sloped glacis straight into casemate!)
    const wedgeProfile = [
      [-1.78, 0.36],
      [1.64, 0.36],
      [1.92, 0.86], // Sharp nose beak!
      [0.72, 1.56], // Continuous 50° sloped casemate front!
      [-1.08, 1.56], // Low flat casemate roof
      [-1.22, 1.18], // Sloped rear casemate drop
      [-1.82, 1.14], // Engine deck
      [-1.9, 0.74],
    ];
    const body = new THREE.Mesh(createSideExtrudeGeo(wedgeProfile, 2.08), mainMat);
    body.castShadow = true;
    body.receiveShadow = true;
    this.root.add(body);

    // Subtle inward-angled upper side cheek bevels
    const cBot = [[-1.04, -1.06], [1.04, -1.06], [1.04, 0.72], [-1.04, 0.72]];
    const cTop = [[-0.86, -1.02], [0.86, -1.02], [0.86, 0.68], [-0.86, 0.68]];
    const cap = new THREE.Mesh(createLoftedArmorGeo(cBot, cTop, 0.14), darkMat);
    cap.position.y = 1.55;
    this.root.add(cap);

    // Cast conical Saukopf gun collar set cleanly into the sharp sloped wedge front
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 0.56, 14), darkMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0.16, 1.24, 1.44);
    this.root.add(collar);

    this._addTrackRun({
      trackX: 1.14,
      trackW: 0.4,
      length: 3.65,
      trackTopY: 0.98,
      wheelCount: 8,
      wheelR: 0.21,
      schurzen: true,
      skirtColor: 0x93855d,
      fenderColor: 0x63593d,
      wheelColor: 0x5d5642,
    });

    this.turret.position.set(0, 1.24, 0);
    this.root.add(this.turret);

    // Authentic 7.5cm PaK 42 L/70 — extraordinarily long barrel overhanging far forward, NO muzzle brake!
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.128, 3.45, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.16, 0, 3.22);
    barrel.castShadow = true;
    this.turret.add(barrel);

    this.muzzle.position.set(0.16, 0, 4.98);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'raccoon', 0.88, 1.9, -0.35, -0.35);
  }

  /**
   * 11. Panther Ausf. G — True 2.0:1 long sloped 55° glacis, interleaved wheels,
   * hexagonal tapered Panther turret with rounded Ausf. G chin mantlet & long 75mm L/70!
   */
  _buildPantherG() {
    const mainMat = this._track(makeStyledMaterial(0x8e835f, { roughness: 0.68, metalness: 0.22 }));
    const darkMat = this._track(makeStyledMaterial(0x5b553d, { roughness: 0.74, metalness: 0.26 }));
    const steelMat = makeStyledMaterial(0x3a3f42, { roughness: 0.54, metalness: 0.48 });

    // Authentic Panther Ausf. G hull: continuous straight sponson + steep 55° front glacis (Length ~4.35, Width ~2.18 -> 2.0:1!)
    const hullProfile = [
      [-2.05, 0.4],
      [1.72, 0.4],
      [2.18, 0.86], // Sharp sloped lower/upper nose seam!
      [1.24, 1.46], // Steep 55° Panther glacis!
      [-1.92, 1.46], // Flat engine deck
      [-2.18, 0.86], // Sloped rear plate
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.06), mainMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    // Classic Panther twin circular rear fan grilles & vertical twin rear exhausts
    for (const s of [-0.55, 0.55]) {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 14), darkMat);
      fan.position.set(s, 1.48, -1.48);
      this.root.add(fan);

      const exBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.28), darkMat);
      exBox.position.set(s * 1.1, 1.04, -2.18);
      this.root.add(exBox);
    }

    // Interleaved Schachtellaufwerk Panther suspension (8 overlapping large road wheels!)
    this._addTrackRun({
      trackX: 1.24,
      trackW: 0.46,
      length: 4.18,
      trackTopY: 1.14,
      wheelCount: 8,
      wheelR: 0.36,
      interleaved: true,
      fenderColor: 0x5b553d,
      wheelColor: 0x6f674c,
    });

    // Iconic Panther Ausf. G angled hexagonal turret (narrower front, sloped side walls!)
    this.turret.position.set(0, 1.46, 0.08);
    this.root.add(this.turret);

    const tBot = [[-0.64, -1.16], [0.64, -1.16], [0.92, 0.16], [0.68, 1.04], [-0.68, 1.04], [-0.92, 0.16]];
    const tTop = [[-0.48, -1.04], [0.48, -1.04], [0.68, 0.14], [0.54, 0.92], [-0.54, 0.92], [-0.68, 0.14]];
    const tMesh = new THREE.Mesh(createLoftedArmorGeo(tBot, tTop, 0.82), mainMat);
    tMesh.castShadow = true;
    this.turret.add(tMesh);

    // Authentic Ausf. G rounded "chin" gun mantlet (curved cylinder + flat lower chin!)
    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.28, 16), darkMat);
    mantlet.rotation.z = Math.PI / 2;
    mantlet.position.set(0, 0.42, 1.08);
    this.turret.add(mantlet);

    const chin = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 0.32), darkMat);
    chin.position.set(0, 0.18, 1.12);
    this.turret.add(chin);

    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.22, 14), darkMat);
    cupola.position.set(-0.28, 0.9, -0.32);
    this.turret.add(cupola);

    // Long slender 7.5cm KwK 42 L/70 + double-baffle muzzle brake!
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.132, 3.35, 14), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.44, 2.75);
    barrel.castShadow = true;
    this.turret.add(barrel);

    this._addDoubleBaffleMuzzleBrake(this.turret, 0, 0.44, 4.46, 1.0, steelMat);
    this.muzzle.position.set(0, 0.44, 4.68);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'raccoon', 0.95, 1.18, -0.32, -0.28);
  }

  /**
   * 12. Wespe (Sd.Kfz. 124) — Modified Panzer II hull with rear open-top sloped fighting compartment & 105mm howitzer!
   */
  _buildWespe() {
    const mainMat = this._track(makeStyledMaterial(0x8a8260, { roughness: 0.74, metalness: 0.18 }));
    const darkMat = this._track(makeStyledMaterial(0x5c563f, { roughness: 0.8, metalness: 0.22 }));
    const steelMat = makeStyledMaterial(0x3e423d, { roughness: 0.56, metalness: 0.44 });
    const brassMat = makeStyledMaterial(0xdcb14a, { roughness: 0.35, metalness: 0.6 });

    // Low sloped-front Panzer II-derived Wespe chassis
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
    this.root.add(hull);

    // Rear open-topped, outward-sloped fighting compartment walls!
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 1.85), mainMat);
      wall.position.set(side * 0.92, 1.38, -0.45);
      wall.rotation.z = side * 0.18;
      wall.castShadow = true;
      this.root.add(wall);

      for (const sz of [-1.08, -0.82]) {
        const round = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.46, 8), brassMat);
        round.position.set(side * 0.68, 1.28, sz);
        this.root.add(round);
      }
    }

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 0.14), darkMat);
    frontWall.position.set(0, 1.38, 0.46);
    frontWall.rotation.x = -0.26;
    this.root.add(frontWall);

    this._addTrackRun({
      trackX: 1.02,
      trackW: 0.36,
      length: 3.1,
      trackTopY: 0.92,
      wheelCount: 5,
      wheelR: 0.26,
      fenderColor: 0x5c563f,
      wheelColor: 0x5c563f,
    });

    this.turret.position.set(0, 1.18, -0.15);
    this.root.add(this.turret);

    // Prominent boxy Wespe gun shield & long 10.5cm leFH 18/2 howitzer overhanging forward!
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.64, 0.24), darkMat);
    shield.position.set(0, 0.46, 0.68);
    shield.rotation.x = -0.24;
    this.turret.add(shield);

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 2.38, 14), steelMat);
    tube.rotation.x = Math.PI / 2 - 0.38;
    tube.position.set(0, 0.88, 1.65);
    tube.castShadow = true;
    this.turret.add(tube);

    this._addDoubleBaffleMuzzleBrake(this.turret, 0, 1.32, 2.78, 1.05, steelMat);
    this.muzzle.position.set(0, 1.4, 2.95);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'owl', 0.96, 0.78, -0.58);
  }

  /**
   * 13. Opel Blitz 3t Cargo Truck — Rounded hood, slatted radiator grille, cab & arched canvas cargo bed!
   */
  _buildOpelSupply() {
    const cabMat = this._track(makeStyledMaterial(0x647052, { roughness: 0.76 }));
    const woodMat = this._track(makeStyledMaterial(0x94683b, { roughness: 0.88 }));
    const steelMat = makeStyledMaterial(0x363a35, { roughness: 0.65, metalness: 0.4 });
    const glassMat = makeStyledMaterial(0x9cc7d9, { roughness: 0.18, metalness: 0.2 });
    const crateGold = makeStyledMaterial(0xf5b942, { roughness: 0.5, emissive: 0x553500 });
    const tireMat = makeStyledMaterial(0x212121, { roughness: 0.9 });

    // Chassis rails
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 3.8), steelMat);
    frame.position.set(0, 0.52, 0.05);
    this.root.add(frame);

    // Long utilitarian wooden cargo bed + slatted sides + canvas-bow hoops
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.26, 2.48), woodMat);
    bed.position.set(0, 0.82, -0.68);
    bed.castShadow = true;
    this.root.add(bed);

    for (const side of [-0.98, 0.98]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 2.44), woodMat);
      rail.position.set(side, 1.18, -0.68);
      this.root.add(rail);
    }
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 0.1), woodMat);
    tailgate.position.set(0, 1.18, -1.9);
    this.root.add(tailgate);

    const lootCrate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.92, 1.3), crateGold);
    lootCrate.position.set(0, 1.38, -0.68);
    lootCrate.castShadow = true;
    this.root.add(lootCrate);

    // Classic Opel Blitz cab with sloped windshield & rounded engine hood
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.12, 0.98), cabMat);
    cab.position.set(0, 1.24, 1.02);
    cab.castShadow = true;
    this.root.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.08), glassMat);
    windshield.position.set(0, 1.46, 1.52);
    this.root.add(windshield);

    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.95, 12, 1, false, -Math.PI * 0.5, Math.PI), cabMat);
    hood.rotation.x = Math.PI / 2;
    hood.scale.set(1.0, 1.0, 0.85);
    hood.position.set(0, 0.96, 1.88);
    hood.castShadow = true;
    this.root.add(hood);

    const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.95), cabMat);
    hoodBase.position.set(0, 0.82, 1.88);
    this.root.add(hoodBase);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.08), steelMat);
    grille.position.set(0, 0.94, 2.38);
    this.root.add(grille);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.18), steelMat);
    bumper.position.set(0, 0.54, 2.48);
    this.root.add(bumper);

    // High-clearance front wheels & dual rear cargo wheels
    for (const sx of [-0.94, 0.94]) {
      const wf = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 12), tireMat);
      wf.rotation.z = Math.PI / 2;
      wf.position.set(sx, 0.44, 1.65);
      wf.castShadow = true;
      this.root.add(wf);
      this.wheels.push(wf);

      const wr = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.48, 12), tireMat);
      wr.rotation.z = Math.PI / 2;
      wr.position.set(sx * 0.94, 0.46, -1.08);
      wr.castShadow = true;
      this.root.add(wr);
      this.wheels.push(wr);
    }

    this._addCritterCommander(this.root, 'boar', 0.82, 1.98, 1.02);
    this.turret.position.set(0, 1.2, 0);
    this.root.add(this.turret);
    this.muzzle.position.set(0, 0, 1.5);
    this.turret.add(this.muzzle);
  }

  /**
   * 14. JAGDTIGER (Sd.Kfz. 186) — Elongated 2.13:1 Tiger II sloped chassis + massive
   * sloped-cheek casemate superstructure + bolted Saukopf mantlet + gigantic 12.8cm PaK 44!
   */
  _buildJagdtiger() {
    const mainMat = this._track(makeStyledMaterial(0x6b7477, { roughness: 0.68, metalness: 0.24 }));
    const darkMat = this._track(makeStyledMaterial(0x454d52, { roughness: 0.74, metalness: 0.28 }));
    const steelMat = makeStyledMaterial(0x353b40, { roughness: 0.52, metalness: 0.5 });

    // Elongated Tiger II sloped hull (Length ~5.45, Width ~2.56 -> 2.13:1!)
    const hullProfile = [
      [-2.58, 0.42],
      [2.16, 0.42],
      [2.68, 0.96], // Sharp 50° Tiger II nose!
      [1.68, 1.56], // Steep 50° glacis!
      [-2.38, 1.56],
      [-2.68, 0.98],
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.26), mainMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    // Towering Jagdtiger sloped casemate superstructure (250mm thick inclined front!)
    const cBot = [[-1.18, -1.22], [1.18, -1.22], [1.26, 1.32], [-1.26, 1.32]];
    const cTop = [[-0.96, -1.16], [0.96, -1.16], [1.02, 0.96], [-1.02, 0.96]];
    const casemate = new THREE.Mesh(createLoftedArmorGeo(cBot, cTop, 1.08), mainMat);
    casemate.position.y = 1.54;
    casemate.castShadow = true;
    this.root.add(casemate);

    // Massive bolted external conical Saukopf mantlet
    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 0.85, 16), darkMat);
    mantlet.rotation.x = Math.PI / 2;
    mantlet.position.set(0, 2.04, 1.56);
    mantlet.castShadow = true;
    this.root.add(mantlet);

    // Rear circular engine grilles
    for (const s of [-0.58, 0.58]) {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.08, 14), darkMat);
      fan.position.set(s, 1.58, -1.92);
      this.root.add(fan);
    }

    this._addTrackRun({
      trackX: 1.38,
      trackW: 0.54,
      length: 5.22,
      trackTopY: 1.24,
      wheelCount: 9,
      wheelR: 0.39,
      interleaved: true,
      fenderColor: 0x454d52,
      wheelColor: 0x555e63,
    });

    this.turret.position.set(0, 2.04, 0);
    this.root.add(this.turret);

    // Colossal 12.8cm PaK 44 L/55 barrel (no muzzle brake, massive tapering monoblock!)
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.24, 4.15, 16), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0, 3.85);
    barrel.castShadow = true;
    this.turret.add(barrel);

    this.muzzle.position.set(0, 0, 5.98);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'badger', 1.15, 2.9, -0.35);
  }

  /**
   * 15. Stage 1 Boss: TIGER II "KÖNIGSTIGER" (Ausf. B, Henschel Turret)
   * TRUE 1.97:1 sleek elongated Tiger II hull with steep 50° sloped glacis,
   * sloping upper hull sides, interleaved wheels, iconic narrow-front angled
   * Henschel turret with overhanging rear bustle, Saukopf mantlet & 88mm KwK 43 L/71!
   */
  _buildTiger2Boss() {
    const mainMat = this._track(makeStyledMaterial(0x98885e, { roughness: 0.68, metalness: 0.22 }));
    const darkMat = this._track(makeStyledMaterial(0x63583c, { roughness: 0.74, metalness: 0.26 }));
    const steelMat = makeStyledMaterial(0x3a3e40, { roughness: 0.52, metalness: 0.5 });

    // TRUE Tiger II elongated 1.97:1 sloped hull (Length ~5.18, Width ~2.62 across tracks!)
    // Steep 50° front glacis + sharply angled lower nose + sloped rear transom!
    const hullProfile = [
      [-2.42, 0.42],
      [2.05, 0.42],
      [2.62, 0.96], // Sharp iconic Tiger II nose wedge!
      [1.48, 1.56], // Steep 50° sloped upper front glacis!
      [-2.24, 1.56], // Long flat engine deck
      [-2.58, 0.94], // Sloped rear plate
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.22), mainMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    // Subtle inward-angled Tiger II upper hull sponson side armor
    const sideBevel = createLoftedArmorGeo(
      [[-1.32, -2.24], [1.32, -2.24], [1.32, 1.48], [-1.32, 1.48]],
      [[-1.12, -2.2], [1.12, -2.2], [1.12, 1.44], [-1.12, 1.44]],
      0.34
    );
    const bevelMesh = new THREE.Mesh(sideBevel, mainMat);
    bevelMesh.position.y = 1.22;
    this.root.add(bevelMesh);

    // Bow MG ball mount on right of steep glacis + twin circular rear radiator fans + twin rear exhausts
    const bowMg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8), steelMat);
    bowMg.rotation.x = Math.PI / 2;
    bowMg.position.set(0.58, 1.26, 2.08);
    this.root.add(bowMg);

    for (const s of [-0.56, 0.56]) {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.08, 14), darkMat);
      fan.position.set(s, 1.58, -1.78);
      this.root.add(fan);

      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.78, 10), darkMat);
      ex.position.set(s * 1.15, 1.04, -2.56);
      this.root.add(ex);
    }

    // Authentic Tiger II interleaved 9-wheel Schachtellaufwerk + wide tracks!
    this._addTrackRun({
      trackX: 1.36,
      trackW: 0.54,
      length: 5.02,
      trackTopY: 1.22,
      wheelCount: 9,
      wheelR: 0.39,
      interleaved: true,
      fenderColor: 0x63583c,
      wheelColor: 0x73684a,
    });

    // ICONIC TIGER II HENSCHEL TURRET (NOT a Tiger I box!!):
    // Narrower sloped-back trapezoidal front face, long inward-sloping flat side cheeks,
    // and pronounced overhanging rear bustle!
    this.turret.position.set(0, 1.56, 0.14);
    this.root.add(this.turret);

    const tBot = [
      [-0.78, -1.76], [0.78, -1.76], // Tapered overhanging rear bustle
      [1.06, -0.18], // Widest turret cheeks
      [0.72, 1.28], [-0.72, 1.28], // Narrower flat Tiger II Henschel front plate!
      [-1.06, -0.18],
    ];
    const tTop = [
      [-0.6, -1.62], [0.6, -1.62],
      [0.8, -0.16],
      [0.58, 1.12], [-0.58, 1.12],
      [-0.8, -0.16],
    ];
    const tMesh = new THREE.Mesh(createLoftedArmorGeo(tBot, tTop, 0.96), mainMat);
    tMesh.castShadow = true;
    tMesh.receiveShadow = true;
    this.turret.add(tMesh);

    // Tiger II cylindrical commander cupola offset left-rear
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.24, 14), darkMat);
    cupola.position.set(-0.34, 1.06, -0.34);
    this.turret.add(cupola);

    // Iconic cast conical Tiger II "Saukopf" (sow-belly) gun mantlet!
    const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 0.78, 16), darkMat);
    mantlet.rotation.x = Math.PI / 2;
    mantlet.position.set(0, 0.48, 1.56);
    mantlet.castShadow = true;
    this.turret.add(mantlet);

    // Authentic long, slender tapering 8.8cm KwK 43 L/71 barrel + double-baffle muzzle brake!
    const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.195, 1.85, 14), steelMat);
    barrelRear.rotation.x = Math.PI / 2;
    barrelRear.position.set(0, 0.48, 2.75);
    barrelRear.castShadow = true;
    this.turret.add(barrelRear);

    const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.155, 2.25, 14), steelMat);
    barrelFront.rotation.x = Math.PI / 2;
    barrelFront.position.set(0, 0.48, 4.78);
    barrelFront.castShadow = true;
    this.turret.add(barrelFront);

    this._addDoubleBaffleMuzzleBrake(this.turret, 0, 0.48, 5.98, 1.22, steelMat);

    // Command radio mast + red pennant on rear bustle
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.85, 6), steelMat);
    mast.position.set(0.64, 1.75, -1.45);
    this.turret.add(mast);

    const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.78), makeStyledMaterial(0xd93829));
    pennant.position.set(0.64, 2.48, -1.82);
    this.turret.add(pennant);

    this.muzzle.position.set(0, 0.48, 6.26);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'general_badger', 1.22, 1.38, -0.34, -0.34);
  }

  /**
   * 16. Stage 2 Boss: STURMTIGER (38cm RW 61)
   * TRUE stout 1.70:1 wide Tiger I boxy hull + steeply sloped massive assault pillbox casemate +
   * ball-socket giant 380mm rocket mortar + roof loading jib crane + twin Tiger I exhaust shrouds!
   */
  _buildSturmtigerBoss() {
    const mainMat = this._track(makeStyledMaterial(0x826f50, { roughness: 0.7, metalness: 0.22 }));
    const darkMat = this._track(makeStyledMaterial(0x554834, { roughness: 0.76, metalness: 0.26 }));
    const steelMat = makeStyledMaterial(0x3a3d3b, { roughness: 0.54, metalness: 0.48 });
    const boreMat = makeStyledMaterial(0x111111, { roughness: 0.95 });

    // Stout wide Tiger I lower hull (Length ~4.55, Width ~2.68 -> 1.70:1!)
    const hullProfile = [
      [-2.16, 0.42],
      [2.05, 0.42],
      [2.28, 0.94],
      [2.16, 1.34],
      [-2.18, 1.34],
      [-2.26, 0.88],
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.46), darkMat);
    hull.castShadow = true;
    this.root.add(hull);

    // Classic Tiger I twin cylindrical rear vertical exhaust mufflers with armored shields!
    for (const s of [-0.62, 0.62]) {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.95, 12), steelMat);
      ex.position.set(s, 0.98, -2.32);
      this.root.add(ex);
    }

    // Iconic tall, steeply sloped Sturmtiger pillbox casemate (sloped 150mm front!)
    const cBot = [[-1.42, -1.16], [1.42, -1.16], [1.42, 2.12], [-1.42, 2.12]];
    const cTop = [[-1.24, -1.04], [1.24, -1.04], [1.24, 0.98], [-1.24, 0.98]];
    const casemate = new THREE.Mesh(createLoftedArmorGeo(cBot, cTop, 1.24), mainMat);
    casemate.position.y = 1.32;
    casemate.castShadow = true;
    casemate.receiveShadow = true;
    this.root.add(casemate);

    // Roof-mounted 380mm rocket loading jib crane on rear right corner
    const cranePost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 8), steelMat);
    cranePost.position.set(1.06, 2.95, -0.78);
    this.root.add(cranePost);

    const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.28), steelMat);
    craneBoom.position.set(1.06, 3.45, -1.32);
    craneBoom.rotation.x = 0.25;
    this.root.add(craneBoom);

    // Wide Tiger I interleaved tracks!
    this._addTrackRun({
      trackX: 1.46,
      trackW: 0.6,
      length: 4.46,
      trackTopY: 1.22,
      wheelCount: 8,
      wheelR: 0.39,
      interleaved: true,
      fenderColor: 0x554834,
      wheelColor: 0x695a42,
    });

    // Massive recessed ball-socket mount + unmistakable gaping 380mm RW 61 rocket mortar!
    const ballMantlet = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 14), darkMat);
    ballMantlet.position.set(0, 1.88, 1.56);
    this.root.add(ballMantlet);

    this.turret.position.set(0, 1.88, 0);
    this.root.add(this.turret);

    const rocketBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 1.75, 20), steelMat);
    rocketBarrel.rotation.x = Math.PI / 2 - 0.16;
    rocketBarrel.position.set(0, 0.14, 2.32);
    rocketBarrel.castShadow = true;
    this.turret.add(rocketBarrel);

    const muzzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.24, 20), darkMat);
    muzzleCollar.rotation.x = Math.PI / 2 - 0.16;
    muzzleCollar.position.set(0, 0.28, 3.12);
    this.turret.add(muzzleCollar);

    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.39, 18), boreMat);
    bore.rotation.x = -0.16;
    bore.position.set(0, 0.3, 3.26);
    this.turret.add(bore);

    this.muzzle.position.set(0, 0.36, 3.42);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.root, 'brigadier_boar', 1.32, 2.86, -0.22);
  }

  /**
   * 17. Stage 3 Finale Boss: PANZER VIII "MAUS" (188-ton super-heavy!)
   * TRUE colossal elongated slab-sided super-heavy hull with deep full-length skirt aprons,
   * massive rounded-front curved Maus turret, 128mm main + 75mm coaxial guns, and rear drum!
   */
  _buildMausBoss() {
    const mainMat = this._track(makeStyledMaterial(0x5b6978, { roughness: 0.64, metalness: 0.3 }));
    const darkMat = this._track(makeStyledMaterial(0x3a4552, { roughness: 0.72, metalness: 0.35 }));
    const steelMat = makeStyledMaterial(0x2b323b, { roughness: 0.52, metalness: 0.5 });

    // Colossal elongated Maus hull (Length ~6.3, Width ~3.2 across full skirt aprons!)
    const hullProfile = [
      [-3.05, 0.44],
      [2.6, 0.44],
      [3.16, 1.05], // Sloped lower/upper Maus nose
      [2.28, 1.76], // Heavy 200mm sloped upper front hull!
      [-2.96, 1.76], // Enormous flat top hull deck
      [-3.16, 1.1],
    ];
    const hull = new THREE.Mesh(createSideExtrudeGeo(hullProfile, 2.65), mainMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.root.add(hull);

    // Massive full-length recessed track armor skirt aprons (iconic Maus vertical slab walls!)
    for (const side of [-1, 1]) {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.34, 6.08), darkMat);
      apron.position.set(side * 1.82, 1.08, -0.02);
      apron.castShadow = true;
      this.root.add(apron);
    }

    // Iconic rear cylindrical external auxiliary fuel drum
    const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 2.45, 16), darkMat);
    fuelTank.rotation.z = Math.PI / 2;
    fuelTank.position.set(0, 1.38, -3.52);
    fuelTank.castShadow = true;
    this.root.add(fuelTank);

    this._addTrackRun({
      trackX: 1.54,
      trackW: 0.68,
      length: 5.95,
      trackTopY: 1.32,
      wheelCount: 10,
      wheelR: 0.36,
      interleaved: false,
      fenderColor: 0x3a4552,
      wheelColor: 0x4b5866,
      rearDrive: true,
    });

    // Rear-mounted colossal Maus turret with ICONIC CURVED ROUNDED FRONT FACE!
    this.turret.position.set(0, 1.76, -0.68);
    this.root.add(this.turret);

    // Swept angled Maus turret body
    const tBot = [
      [-1.24, -1.78], [1.24, -1.78],
      [1.46, 0.3],
      [1.26, 1.48], [-1.26, 1.48],
      [-1.46, 0.3],
    ];
    const tTop = [
      [-0.96, -1.66], [0.96, -1.66],
      [1.14, 0.25],
      [1.04, 1.32], [-1.04, 1.32],
      [-1.14, 0.25],
    ];
    const tMesh = new THREE.Mesh(createLoftedArmorGeo(tBot, tTop, 1.36), darkMat);
    tMesh.castShadow = true;
    tMesh.receiveShadow = true;
    this.turret.add(tMesh);

    // Iconic huge curved cylindrical Maus front turret face / mantlet!
    const curvedFront = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.38, 20), mainMat);
    curvedFront.rotation.z = Math.PI / 2;
    curvedFront.position.set(0, 0.68, 1.46);
    curvedFront.castShadow = true;
    this.turret.add(curvedFront);

    // 12.8cm KwK 44 main gun + coaxial 7.5cm KwK 44 secondary gun!
    const mainBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 4.1, 16), steelMat);
    mainBarrel.rotation.x = Math.PI / 2;
    mainBarrel.position.set(-0.24, 0.72, 3.65);
    mainBarrel.castShadow = true;
    this.turret.add(mainBarrel);

    const coaxBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 2.25, 12), steelMat);
    coaxBarrel.rotation.x = Math.PI / 2;
    coaxBarrel.position.set(0.46, 0.72, 2.75);
    this.turret.add(coaxBarrel);

    this.muzzle.position.set(-0.24, 0.72, 5.75);
    this.turret.add(this.muzzle);

    this._addCritterCommander(this.turret, 'marshal_bear', 1.36, 1.72, -0.22);
  }

  takeDamage(amount) {
    if (!this.alive) return false;
    this.alerted = true;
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

    const alertDist = this.type === 'wespe' ? 40 : 35;
    if (!this.alerted && dist < alertDist) {
      this.alerted = true;
    }

    if (this.hpBarGroup && this.hpBarGroup.visible) {
      this.hpBarGroup.rotation.y = -this.yaw;
    }

    // 1. Edge-of-map reinforcement entry drive-in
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
        desiredYaw = angleToPlayer;
        const pref = this.type === 'boss_sturmtiger' ? 25 : this.type === 'jagdtiger' ? 24 : 21;
        if (dist < pref - 2) moveSpd = 0;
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
          combat.fireEnemyShot(origin, playerPos, {
            kind: 'heavy',
            caliber: this.caliber,
            caliberLabel: this.caliberLabel,
            damage: this.shotDamage,
            speed: this.shotSpeed,
          });
        } else if (this.type === 'boss_sturmtiger') {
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

      if (this.isBoss) {
        this.specialCooldown -= dt;
        if (this.specialCooldown <= 0) {
          this.specialCooldown = 8.5;
          if (this.type === 'boss_tiger2' && spawnReinforcement) {
            spawnReinforcement('pz2_luchs');
          } else if (this.type === 'boss_sturmtiger' && spawnReinforcement) {
            spawnReinforcement('stug3_g');
          } else if (this.type === 'boss_maus') {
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
