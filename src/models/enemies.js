import * as THREE from 'three';
import {
  buildSdkfz222,
  buildPz2Luchs,
  buildPak40Nest,
  buildWespe,
  buildOpelSupply,
} from './axis/lightAndSupport.js';
import {
  buildPz3,
  buildPz4,
  buildStug3,
  buildJagdpanzer4,
  buildPantherG,
} from './axis/mediumsAndTDs.js';
import {
  buildJagdtiger,
  buildTiger2Boss,
  buildSturmtigerBoss,
  buildMausBoss,
} from './axis/heaviesAndBosses.js';
import {
  buildTiger1E,
  buildFerdinand,
  buildWirbelwind,
  buildHummel,
  buildE50,
} from './axis/lateWarAndFlak.js';
import {
  buildE75,
  buildJagdpanzerE100,
  buildE100Boss,
  buildRatteBoss,
} from './axis/blueprintSuperHeavies.js';
import {
  buildMg42Nest,
  buildFlak88Nest,
  buildPantherturmBunker,
} from './axis/emplacements.js';
import {
  buildNebelwerferNest,
  buildKarlGerat,
} from './axis/siegeArtillery.js';

/**
 * Historically built WWII German Axis vehicle roster (zero paper-only tanks!)
 * modeled with KV-2-grade mechanical details, subtle historical camo & Balkenkreuz
 * markings, authentic sloped hulls, tapered turrets/casemates, and realistic proportions.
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
    maxTraverse: Math.PI / 2, // ±90° front firing arc over horseshoe sandbag parapet (open rear blind spot!)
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
  tiger1_e: {
    name: 'Tiger I Ausf. E',
    shortLabel: 'Tiger I Ausf. E',
    category: 'Heavy Tank',
    gunDesc: '8.8 cm KwK 36 L/56',
    hp: 245,
    speed: 3.3,
    radius: 2.25,
    weightClass: 'heavy',
    score: 520,
    fireRate: 2.8,
    range: 35,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '88mm KwK 36',
    shotDamage: 20,
    shotSpeed: 29,
  },
  ferdinand: {
    name: 'Ferdinand / Elefant (Sd.Kfz. 184)',
    shortLabel: 'Ferdinand / Elefant',
    category: 'Heavy TD (Casemate)',
    gunDesc: '8.8 cm PaK 43/2 L/71',
    hp: 270,
    speed: 2.7,
    radius: 2.35,
    weightClass: 'heavy',
    isCasemate: true,
    score: 560,
    fireRate: 2.95,
    range: 38,
    shotKind: 'at',
    caliber: 'heavy',
    caliberLabel: '88mm PaK 43',
    shotDamage: 22,
    shotSpeed: 34,
  },
  wirbelwind: {
    name: 'Flakpanzer IV "Wirbelwind"',
    shortLabel: 'Wirbelwind Flak',
    category: 'Quad-20mm Flak Tank',
    gunDesc: '4 × 2 cm Flakvierling 38',
    hp: 135,
    speed: 3.7,
    radius: 1.9,
    weightClass: 'medium',
    score: 310,
    fireRate: 2.45,
    range: 29,
    shotKind: 'light',
    caliber: 'small',
    caliberLabel: 'Quad 20mm Flak',
    shotDamage: 5,
    shotSpeed: 26,
  },
  hummel: {
    name: 'Hummel (15cm sFH 18)',
    shortLabel: 'Hummel 15cm SPG',
    category: 'Heavy Artillery SPG',
    gunDesc: '15 cm sFH 18/1 L/30',
    hp: 120,
    speed: 2.4,
    radius: 1.95,
    weightClass: 'medium',
    score: 360,
    fireRate: 4.1,
    range: 43,
    shotKind: 'mortar',
    caliber: 'top',
    caliberLabel: '150mm sFH 18',
    shotDamage: 22,
    shotSpeed: 18,
    splash: 4.0,
  },
  e50: {
    name: 'E 50 "Standardpanzer"',
    shortLabel: 'E 50 Standardpanzer',
    category: 'Blueprint Medium-Heavy',
    gunDesc: '8.8 cm KwK L/71',
    hp: 255,
    speed: 4.5,
    radius: 2.2,
    weightClass: 'heavy',
    score: 550,
    fireRate: 2.65,
    range: 36,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '88mm L/71',
    shotDamage: 20,
    shotSpeed: 32,
  },
  e75: {
    name: 'E 75 "Standardpanzer"',
    shortLabel: 'E 75 Heavy',
    category: 'Blueprint Heavy Tank',
    gunDesc: '12.8 cm KwK 44 L/55',
    hp: 320,
    speed: 3.4,
    radius: 2.55,
    weightClass: 'heavy',
    score: 680,
    fireRate: 3.05,
    range: 37,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '128mm KwK 44',
    shotDamage: 23,
    shotSpeed: 30,
  },
  jpe100: {
    name: 'Jagdpanzer E 100 (17cm PaK 46)',
    shortLabel: 'Jagdpanzer E 100',
    category: 'Blueprint Super-Heavy TD',
    gunDesc: '17 cm PaK 46',
    hp: 460,
    speed: 2.5,
    radius: 2.9,
    weightClass: 'heavy',
    isCasemate: true,
    score: 920,
    fireRate: 3.55,
    range: 40,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '170mm PaK 46',
    shotDamage: 28,
    shotSpeed: 29,
    splash: 2.4,
  },
  boss_e100: {
    name: 'Oberst Badger · E 100 (15cm KwK 44)',
    shortLabel: 'E 100 (15cm)',
    category: 'Stage 4 Boss · Blueprint Super-Heavy',
    gunDesc: '15 cm KwK 44 L/38',
    hp: 1050,
    speed: 2.4,
    radius: 3.3,
    weightClass: 'boss',
    score: 3600,
    fireRate: 2.65,
    range: 42,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '150mm KwK 44',
    shotDamage: 25,
    shotSpeed: 27,
    splash: 2.6,
    isBoss: true,
  },
  boss_ratte: {
    name: 'Feldmarschall Bear · Landkreuzer P. 1000 "Ratte"',
    shortLabel: 'P. 1000 "Ratte"',
    category: 'Stage 5 Finale Boss · 1000t Land Battleship',
    gunDesc: '2 × 28 cm Naval + 12.8 cm + Flak',
    hp: 1650,
    speed: 1.55,
    radius: 6.1,
    weightClass: 'boss',
    score: 6000,
    fireRate: 3.1,
    range: 52,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: 'Twin 280mm Naval',
    shotDamage: 24,
    shotSpeed: 26,
    splash: 3.4,
    isBoss: true,
  },
  // --- NEW FORTIFIED STATIC EMPLACEMENTS & SIEGE ARTILLERY ---
  mg42_nest: {
    name: 'MG 42 Sandbag Bunker',
    shortLabel: 'MG 42 Nest',
    category: 'Static MG Emplacement',
    gunDesc: '7.92 mm MG 42 on Lafette 42',
    hp: 45,
    speed: 0,
    radius: 1.45,
    weightClass: 'light',
    isStatic: true,
    maxTraverse: (3 * Math.PI) / 4, // ±135° firing arc (only the 90° directly behind is unreachable!)
    score: 110,
    fireRate: 2.15,
    range: 28,
    shotKind: 'light',
    caliber: 'small',
    caliberLabel: '7.92mm MG 42',
    shotDamage: 2,
    shotSpeed: 31,
  },
  flak88: {
    name: '8.8 cm FlaK 36 AA/AT Emplacement',
    shortLabel: '8.8cm FlaK 36',
    category: 'Static Heavy AA / AT Gun',
    gunDesc: '8.8 cm FlaK 36 L/56 (Unshielded)',
    hp: 105,
    speed: 0,
    radius: 2.75,
    weightClass: 'light',
    isStatic: true,
    score: 360,
    fireRate: 3.1,
    range: 42,
    shotKind: 'at',
    caliber: 'heavy',
    caliberLabel: '88mm FlaK 36',
    shotDamage: 22,
    shotSpeed: 35,
  },
  pantherturm: {
    name: 'Pantherturm Concrete Bunker',
    shortLabel: 'Pantherturm',
    category: 'Fortified Turret Bunker',
    gunDesc: '7.5 cm KwK 42 L/70 Bunker',
    hp: 235,
    speed: 0,
    radius: 2.35,
    weightClass: 'heavy',
    isStatic: true,
    score: 480,
    fireRate: 2.75,
    range: 39,
    shotKind: 'heavy',
    caliber: 'heavy',
    caliberLabel: '75mm L/70 Bunker',
    shotDamage: 19,
    shotSpeed: 33,
  },
  nebelwerfer: {
    name: '15 cm Nebelwerfer 41 Battery',
    shortLabel: 'Nebelwerfer 41',
    category: 'Static Rocket Battery',
    gunDesc: '6 × 15 cm Wurfgranate 41',
    hp: 75,
    speed: 0,
    radius: 1.75,
    weightClass: 'light',
    isStatic: true,
    score: 320,
    fireRate: 5.4,
    range: 48,
    shotKind: 'nebel_rocket',
    caliber: 'top',
    caliberLabel: '150mm Nebelwerfer',
    shotDamage: 14,
    shotSpeed: 19,
    splash: 3.1,
  },
  karl_gerat: {
    name: '600 mm Mörser "Karl-Gerät" (040)',
    shortLabel: '600mm Karl-Gerät',
    category: 'Stage 5 Star Fort Centerpiece · Siege Mortar',
    gunDesc: '60 cm Karl-Gerät L/8.44',
    hp: 620,
    speed: 0,
    radius: 5.05,
    weightClass: 'heavy',
    isStatic: true,
    score: 1800,
    fireRate: 5.4,
    range: 92,
    shotKind: 'mortar',
    caliber: 'top',
    caliberLabel: '600mm Siege Mortar',
    shotDamage: 30,
    shotSpeed: 15,
    splash: 6.4,
  },
};

/**
 * Monotonic directional armor tiers for Axis armored vehicles (+ armored Pantherturm turret).
 * Static open/unarmored emplacements (MG 42, PaK 40, FlaK 36, Nebelwerfer, Karl-Gerät) stay omnidirectional (1.0×).
 * Every facing (Front / Side / Rear) scales monotonically tougher from Light -> Super-Heavy.
 */
export const ENEMY_ARMOR_TIER_BY_TYPE = {
  // Tier 1: Light & Open-Top Armored Vehicles
  sdkfz222: 'light',
  pz2_luchs: 'light',
  wespe: 'light',
  hummel: 'light',
  wirbelwind: 'light',
  opel_supply: 'light',
  // Tier 2: Medium Tanks & Assault Guns
  pz3_j: 'medium',
  pz3_n: 'medium',
  pz4_f1: 'medium',
  pz4_h: 'medium',
  stug3_g: 'medium',
  stuh42: 'medium',
  jpz4_70: 'medium',
  // Tier 3: Heavy Tanks, Heavy TDs & Fortified Pantherturm Turret
  panther_g: 'heavy',
  tiger1_e: 'heavy',
  ferdinand: 'heavy',
  e50: 'heavy',
  boss_tiger2: 'heavy',
  boss_sturmtiger: 'heavy',
  pantherturm: 'heavy',
  // Tier 4: Super-Heavy Titans
  jagdtiger: 'super',
  e75: 'super',
  jpe100: 'super',
  boss_maus: 'super',
  boss_e100: 'super',
  boss_ratte: 'super',
};

export const ENEMY_ARMOR_MULTIPLIERS = {
  light: {
    he152: { front: 1.1, side: 1.2, rear: 1.35 },
    ally45: { front: 1.0, side: 1.15, rear: 1.35 },
  },
  medium: {
    he152: { front: 0.85, side: 1.05, rear: 1.3 },
    ally45: { front: 0.45, side: 0.95, rear: 1.3 },
  },
  heavy: {
    he152: { front: 0.68, side: 0.95, rear: 1.2 },
    ally45: { front: 0, side: 0.6, rear: 1.1 }, // BT-7 45mm AP ricochets off Heavy fronts!
  },
  super: {
    he152: { front: 0.55, side: 0.85, rear: 1.1 },
    ally45: { front: 0, side: 0.35, rear: 0.85 }, // BT-7 45mm AP ricochets off Super-Heavy fronts!
  },
};

/**
 * Historical roof / armored deck resistance on Heavy & Super-Heavy Stage Bosses
 * against off-map top-down air & rocket support strikes (Il-2 / Katyusha).
 * Regular vehicles and static emplacements keep 1.0× full damage.
 */
export const BOSS_TOP_ARMOR_MULTIPLIERS = {
  boss_tiger2: 0.75,
  boss_sturmtiger: 0.75,
  boss_maus: 0.6,
  boss_e100: 0.6,
  boss_ratte: 0.45, // Colossal 1,000-ton naval armored deck!
};

/**
 * Resolves directional front / side / rear armor for enemy armored vehicles.
 * - Static emplacements (except Pantherturm) & ram hits bypass directional armor (1.0×).
 * - Top-down support strikes (Il-2 / Katyusha) apply 1.0× to regular enemies and historical
 *   roof/deck resistance to Stage Bosses (`BOSS_TOP_ARMOR_MULTIPLIERS`).
 * - KV-2 152mm HE determines facing from the shell explosion point (falling back to shooter on dead-center hits)
 *   and preserves exact distance splash falloff passed in via `rawDamage`.
 * - Super-HE gets a +0.12 frontal armor-crush bonus against resistant fronts.
 * - Pantherturm uses its rotating turret facing (`yaw + turretYaw`).
 */
export function resolveEnemyDirectionalHit(enemy, rawDamage, hitInfo = null) {
  const tier = ENEMY_ARMOR_TIER_BY_TYPE[enemy.type];
  const sourceKind = hitInfo?.sourceKind || 'none';

  // Top-down air/rocket strikes (Il-2 / Katyusha): 1.0× on regular foes, historical roof/deck armor on Bosses
  if (sourceKind === 'top') {
    const topMult = BOSS_TOP_ARMOR_MULTIPLIERS[enemy.type] ?? 1.0;
    return {
      finalDamage: Math.max(1, Math.round(rawDamage * topMult)),
      zone: 'top',
      mult: topMult,
      bounced: false,
      tier: tier || 'none',
    };
  }

  // Non-armored static emplacements or ramming -> bypass directional armor (1.0×)!
  if (!tier || sourceKind === 'ram' || sourceKind === 'none') {
    return {
      finalDamage: Math.max(1, Math.round(rawDamage)),
      zone: 'none',
      mult: 1.0,
      bounced: false,
      tier: tier || 'none',
    };
  }

  // Determine vector from enemy center toward impact point (HE) or shooter origin (AP)
  let vx = 0;
  let vz = 0;
  if (sourceKind === 'he152' && hitInfo.impactPos) {
    vx = hitInfo.impactPos.x - enemy.pos.x;
    vz = hitInfo.impactPos.z - enemy.pos.z;
    if (vx * vx + vz * vz < 0.35 * 0.35 && hitInfo.originPos) {
      vx = hitInfo.originPos.x - enemy.pos.x;
      vz = hitInfo.originPos.z - enemy.pos.z;
    }
  } else if (hitInfo.originPos) {
    vx = hitInfo.originPos.x - enemy.pos.x;
    vz = hitInfo.originPos.z - enemy.pos.z;
  } else if (hitInfo.impactPos) {
    vx = hitInfo.impactPos.x - enemy.pos.x;
    vz = hitInfo.impactPos.z - enemy.pos.z;
  }

  const len = Math.hypot(vx, vz);
  let zone = 'side';
  if (len > 0.001) {
    // Pantherturm's thick sloped front armor is on its rotating Panther turret!
    const facingYaw = enemy.type === 'pantherturm' ? enemy.yaw + enemy.turretYaw : enemy.yaw;
    const fwdX = Math.sin(facingYaw);
    const fwdZ = Math.cos(facingYaw);
    const dot = (vx / len) * fwdX + (vz / len) * fwdZ;
    if (dot >= 0.58) zone = 'front';
    else if (dot <= -0.58) zone = 'rear';
    else zone = 'side';
  }

  const table = ENEMY_ARMOR_MULTIPLIERS[tier];
  const weaponKey = sourceKind === 'ally45' ? 'ally45' : 'he152';
  let mult = table[weaponKey][zone];

  // Jagdpanzer IV/70's 80mm sloped frontal casemate is extra tough vs 45mm AP
  if (enemy.type === 'jpz4_70' && weaponKey === 'ally45' && zone === 'front') {
    mult = 0.25;
  }

  // Super-HE gets +0.12 frontal armor-crush bonus against resistant fronts
  if (weaponKey === 'he152' && hitInfo.isSuperHE && zone === 'front' && mult < 1.0) {
    mult = Math.min(1.0, mult + 0.12);
  }

  if (weaponKey === 'ally45' && mult <= 0) {
    return {
      finalDamage: 0,
      zone,
      mult: 0,
      bounced: true,
      tier,
    };
  }

  return {
    finalDamage: Math.max(1, Math.round(rawDamage * mult)),
    zone,
    mult,
    bounced: false,
    tier,
  };
}

/**
 * Historical combat tonnage (metric tons) & gun caliber (mm) for all 31 Axis vehicles & emplacements,
 * used to compute physically grounded caliber-vs-weight firing recoil & suspension heft!
 */
export const VEHICLE_WEIGHT_CALIBER = {
  sdkfz222:        { massTons: 4.8,  caliberMm: 20,  kind: 'autocannon' },
  pz2_luchs:       { massTons: 12,   caliberMm: 20,  kind: 'autocannon' },
  pak40:           { massTons: 1.4,  caliberMm: 75,  kind: 'static_at' },
  pz3_j:           { massTons: 22,   caliberMm: 50,  kind: 'standard' },
  pz3_n:           { massTons: 23,   caliberMm: 75,  kind: 'short_gun' },
  pz4_f1:          { massTons: 22,   caliberMm: 75,  kind: 'short_gun' },
  pz4_h:           { massTons: 25,   caliberMm: 75,  kind: 'standard' },
  stug3_g:         { massTons: 24,   caliberMm: 75,  kind: 'standard' },
  stuh42:          { massTons: 24,   caliberMm: 105, kind: 'howitzer' },
  jpz4_70:         { massTons: 26,   caliberMm: 75,  kind: 'high_vel' },
  panther_g:       { massTons: 45,   caliberMm: 75,  kind: 'high_vel' },
  wespe:           { massTons: 11,   caliberMm: 105, kind: 'spg' },
  opel_supply:     { massTons: 5.8,  caliberMm: 0,   kind: 'unarmed' },
  jagdtiger:       { massTons: 72,   caliberMm: 128, kind: 'standard' },
  boss_tiger2:     { massTons: 69,   caliberMm: 88,  kind: 'high_vel' },
  boss_sturmtiger: { massTons: 68,   caliberMm: 380, kind: 'rocket_mortar' },
  boss_maus:       { massTons: 188,  caliberMm: 128, kind: 'standard' },
  tiger1_e:        { massTons: 57,   caliberMm: 88,  kind: 'standard' },
  ferdinand:       { massTons: 65,   caliberMm: 88,  kind: 'high_vel' },
  wirbelwind:      { massTons: 22,   caliberMm: 20,  kind: 'quad_flak' },
  hummel:          { massTons: 24,   caliberMm: 150, kind: 'spg' },
  e50:             { massTons: 60,   caliberMm: 88,  kind: 'high_vel' },
  e75:             { massTons: 92,   caliberMm: 128, kind: 'standard' },
  jpe100:          { massTons: 130,  caliberMm: 170, kind: 'standard' },
  boss_e100:       { massTons: 140,  caliberMm: 150, kind: 'standard' },
  boss_ratte:      { massTons: 1000, caliberMm: 280, kind: 'twin_naval' },
  mg42_nest:       { massTons: 0.4,  caliberMm: 8,   kind: 'mg_nest' },
  flak88:          { massTons: 5.0,  caliberMm: 88,  kind: 'static_flak88' },
  pantherturm:     { massTons: 45,   caliberMm: 75,  kind: 'concrete_bunker' },
  nebelwerfer:     { massTons: 0.55, caliberMm: 150, kind: 'rocket_carriage' },
  karl_gerat:      { massTons: 124,  caliberMm: 600, kind: 'karl_mortar' },
};

/**
 * Derives balanced cartoon-realism recoil physics (barrel slide, hydraulic return speed,
 * directional hull angular kick, and suspension spring-damper) from caliber vs. tonnage!
 * Reference baseline: KV-2 (52 tons, 152mm) -> hullKickVel ≈ 1.71 rad/s, barrelKick = 0.65.
 */
export function computeRecoilProfile(type) {
  const info = VEHICLE_WEIGHT_CALIBER[type] || { massTons: 30, caliberMm: 75, kind: 'standard' };
  const { massTons, caliberMm, kind } = info;

  // Suspension spring-damper: lighter vehicles bounce livelier; super-heavies heave slowly!
  let suspK = 34;
  let suspDamp = 5.8;
  if (kind === 'static_at') {
    suspK = 54;
    suspDamp = 7.6;
  } else if (massTons < 18) {
    suspK = 42;
    suspDamp = 5.2;
  } else if (massTons < 48) {
    suspK = 34;
    suspDamp = 5.8;
  } else if (massTons < 100) {
    suspK = 26;
    suspDamp = 6.2;
  } else if (massTons < 300) {
    suspK = 20;
    suspDamp = 6.3;
  } else {
    suspK = 14;
    suspDamp = 5.6;
  }

  // Hit-impact flinch scales inversely with vehicle weight
  const hitFlinch = Math.min(1.65, Math.pow(36 / Math.max(4.5, massTons), 0.54));

  if (caliberMm <= 0 || kind === 'unarmed') {
    return { massTons, caliberMm, barrelKick: 0, barrelReturn: 2.0, hullKickVel: 0, suspK, suspDamp, hitFlinch };
  }

  // Barrel slide distance & hydraulic return speed scaled by caliber
  let barrelKick = Math.min(0.95, Math.max(0.14, 0.1 + (caliberMm / 152) * 0.56));
  let barrelReturn = Math.max(0.95, 2.8 - (caliberMm / 152) * 1.15);

  // Gun momentum force relative to KV-2's 152mm howitzer
  let calForce = Math.pow(caliberMm / 152, 1.52);
  if (kind === 'short_gun') {
    calForce *= 0.78;
    barrelKick *= 0.82;
  } else if (kind === 'high_vel') {
    calForce *= 1.26;
    barrelKick *= 1.08;
  } else if (kind === 'autocannon') {
    calForce *= 1.45;
    barrelKick = 0.15;
    barrelReturn = 3.6;
  } else if (kind === 'quad_flak') {
    calForce *= 2.4;
    barrelKick = 0.18;
    barrelReturn = 3.2;
  } else if (kind === 'spg') {
    calForce *= 1.16;
    barrelKick *= 1.12;
  } else if (kind === 'rocket_mortar') {
    // 380mm rocket vents blast gases forward/around tube -> short tube shudder + big blast shock!
    calForce = 1.22;
    barrelKick = 0.24;
    barrelReturn = 1.65;
  } else if (kind === 'twin_naval') {
    // Dual 280mm battleship guns firing simultaneously!
    calForce *= 1.52;
    barrelKick = 0.96;
    barrelReturn = 0.95;
  }

  // Sublinear mass resistance so 11t Wespe rocks dramatically while 188t Maus & 1000t Ratte still show readable titanic heft
  const massResist = Math.pow(52 / Math.max(4.5, massTons), 0.58);
  let hullKickVel = Math.min(2.45, Math.max(0.24, calForce * massResist * 1.72));
  if (kind === 'static_at') {
    // Anchored trail spades keep PaK 40 carriage pitch snappy & grounded
    hullKickVel = 1.12;
    barrelKick = 0.48;
  } else if (kind === 'mg_nest') {
    // Sandbagged MG 42 tripod: rapid tiny barrel buzz, zero sandbag tipping!
    hullKickVel = 0.08;
    barrelKick = 0.08;
    barrelReturn = 4.5;
  } else if (kind === 'static_flak88') {
    // Cruciform outrigger base stays planted while long 88mm L/56 slams cleanly back!
    hullKickVel = 0.36;
    barrelKick = 0.62;
    barrelReturn = 1.75;
  } else if (kind === 'concrete_bunker') {
    // Buried concrete Pantherturm never tips; crisp 75mm L/70 hydraulic recoil only!
    hullKickVel = 0.06;
    barrelKick = 0.46;
    barrelReturn = 2.05;
  } else if (kind === 'rocket_carriage') {
    // Recoilless vented rockets give quick shudder on wheeled PaK carriage
    hullKickVel = 0.48;
    barrelKick = 0.14;
    barrelReturn = 2.6;
  } else if (kind === 'karl_mortar') {
    // 124-ton lowered 600mm siege mortar: colossal deep hydraulic barrel slam + heavy turntable thud!
    hullKickVel = 0.58;
    barrelKick = 0.88;
    barrelReturn = 0.72;
  }

  return {
    massTons,
    caliberMm,
    barrelKick,
    barrelReturn,
    hullKickVel,
    suspK,
    suspDamp,
    hitFlinch,
  };
}

const LABEL_TEX_CACHE = new Map();
function getUnitLabelSprite(text, isHeavy = false) {
  let tex = LABEL_TEX_CACHE.get(text);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 68;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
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
    this.maxTraverse = spec.maxTraverse || null;
    this.burstRemaining = 0;
    this.burstTimer = 0;
    this.burstIndex = 0;
    this.weightClass = spec.weightClass;
    this.guaranteedPickup = !!spec.guaranteedPickup || !!options.guaranteedPickup;
    this.fragileToSplash = ['pak40', 'mg42_nest', 'flak88', 'nebelwerfer'].includes(type);
    this.groupId = options.groupId || null;
    this.isStarFortCore = !!options.isStarFortCore || type === 'karl_gerat';
    this.patrolRoute = Array.isArray(options.patrolRoute) && options.patrolRoute.length >= 2 ? options.patrolRoute : null;
    this.patrolIndex =
      this.patrolRoute && options.patrolStartIndex !== undefined
        ? ((options.patrolStartIndex % this.patrolRoute.length) + this.patrolRoute.length) % this.patrolRoute.length
        : 0;
    this.patrolSpeed = options.patrolSpeed || null;
    this.alertRadius =
      options.alertRadius !== undefined
        ? options.alertRadius
        : type === 'karl_gerat'
          ? 70
          : type === 'wespe' || type === 'hummel' || type === 'nebelwerfer'
            ? 40
            : 30;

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
    this.hideLabels = !!options.hideLabels;
    this.escortTarget = options.escortTarget || null;
    this.escortSlot = options.escortSlot || null;
    this.isBossEscort = !!options.isBossEscort || !!options.escortTarget;

    this.fireCooldown = 1.1 + Math.random() * 1.1;
    this.specialCooldown = 7.2;
    this.ramCooldown = 0;
    this.lockedTarget = 'player'; // 'player' | AlliedBt7Entity reference (prevents turret target thrashing!)
    this.targetLockTimer = 0;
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

    // Weight-vs-caliber recoil & suspension physics (matching KV-2 heft!)
    this.recoilProfile = computeRecoilProfile(type);
    this.pitchAngle = 0;
    this.pitchVel = 0;
    this.rollAngle = 0;
    this.rollVel = 0;
    this.barrelRecoil = 0;
    this.rearBarrelRecoil = 0;
    this.flakBarrelRecoil = 0;

    this._buildVisual();

    // Wrap all vehicle visual geometry inside `this.hullTilt` so recoil pitch/roll & hit flinch
    // rock the tank smoothly on its suspension while keeping the boss ring & nameplates level!
    this.hullTilt = new THREE.Group();
    while (this.root.children.length > 0) {
      this.hullTilt.add(this.root.children[0]);
    }
    this.root.add(this.hullTilt);

    // Give the Stage Bosses an imposing in-game presence + subtle crimson command ring
    // (while keeping true 1:1 historical scale inside tank-preview.html via `trueScale: true`!)
    if (this.isBoss && !options.trueScale) {
      const bossScale = 1.25;
      this.bossScale = bossScale;
      this.root.scale.setScalar(bossScale);
      this.radius *= bossScale;
      this._buildBossCommandRing();
    }

    if (!this.isBoss && !this.hideLabels) {
      this._buildHealthBarAndLabel();
    }
  }

  _buildBossCommandRing() {
    this.bossRingGroup = new THREE.Group();
    this.bossRingGroup.position.y = 0.05;

    const ringR = this.radius / (this.bossScale || 1.25) + 0.55;
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xe84235,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(new THREE.RingGeometry(ringR, ringR + 0.24, 36), outerMat);
    outer.rotation.x = -Math.PI / 2;
    this.bossRingGroup.add(outer);

    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const inner = new THREE.Mesh(new THREE.RingGeometry(ringR - 0.18, ringR - 0.06, 36), innerMat);
    inner.rotation.x = -Math.PI / 2;
    this.bossRingGroup.add(inner);

    this.bossRingClock = 0;
    this.bossRingOuterMat = outerMat;
    this.root.add(this.bossRingGroup);
  }

  _track(mat) {
    this.flashMats.push(mat);
    return mat;
  }

  _buildHealthBarAndLabel() {
    const baseY =
      this.type === 'karl_gerat'
        ? 5.85
        : this.type === 'jpe100'
          ? 4.6
          : this.type === 'jagdtiger' || this.type === 'e75'
            ? 4.35
            : this.type === 'panther_g' || this.type === 'tiger1_e' || this.type === 'ferdinand' || this.type === 'e50' || this.type === 'flak88'
              ? 3.85
              : this.type === 'mg42_nest' || this.type === 'nebelwerfer'
                ? 2.85
                : 3.45;

    this.labelSprite = getUnitLabelSprite(
      this.shortLabel,
      this.weightClass === 'heavy' || this.type === 'jagdtiger'
    );
    this.labelSprite.position.set(0, baseY + 0.52, 0);
    this.root.add(this.labelSprite);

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

  _buildVisual() {
    switch (this.type) {
      case 'sdkfz222': return buildSdkfz222(this);
      case 'pz2_luchs': return buildPz2Luchs(this);
      case 'pak40': return buildPak40Nest(this);
      case 'pz3_j': return buildPz3(this, false);
      case 'pz3_n': return buildPz3(this, true);
      case 'pz4_f1': return buildPz4(this, false);
      case 'pz4_h': return buildPz4(this, true);
      case 'stug3_g': return buildStug3(this, false);
      case 'stuh42': return buildStug3(this, true);
      case 'jpz4_70': return buildJagdpanzer4(this);
      case 'panther_g': return buildPantherG(this);
      case 'wespe': return buildWespe(this);
      case 'opel_supply': return buildOpelSupply(this);
      case 'jagdtiger': return buildJagdtiger(this);
      case 'boss_tiger2': return buildTiger2Boss(this);
      case 'boss_sturmtiger': return buildSturmtigerBoss(this);
      case 'boss_maus': return buildMausBoss(this);
      case 'tiger1_e': return buildTiger1E(this);
      case 'ferdinand': return buildFerdinand(this);
      case 'wirbelwind': return buildWirbelwind(this);
      case 'hummel': return buildHummel(this);
      case 'e50': return buildE50(this);
      case 'e75': return buildE75(this);
      case 'jpe100': return buildJagdpanzerE100(this);
      case 'boss_e100': return buildE100Boss(this);
      case 'boss_ratte': return buildRatteBoss(this);
      case 'mg42_nest': return buildMg42Nest(this);
      case 'flak88': return buildFlak88Nest(this);
      case 'pantherturm': return buildPantherturmBunker(this);
      case 'nebelwerfer': return buildNebelwerferNest(this);
      case 'karl_gerat': return buildKarlGerat(this);
      default: return buildPz4(this, true);
    }
  }

  /**
   * Triggers physical sliding gun-barrel recoil and directional caliber-vs-weight hull kick!
   * @param {'main' | 'rear' | 'flak'} source
   */
  triggerFireRecoil(source = 'main') {
    const p = this.recoilProfile;
    if (!p || p.caliberMm <= 0) return;

    if (source === 'rear') {
      // Ratte's rear 128mm Maus-style turret kicks its own barrel + subtle 1000-ton shudder
      this.rearBarrelRecoil = 0.56;
      const fireYaw = this.rearTurretYaw !== undefined ? this.rearTurretYaw : Math.PI;
      const rearKick = 0.34;
      this.pitchVel += -rearKick * Math.cos(fireYaw);
      this.rollVel += rearKick * 0.82 * Math.sin(fireYaw);
      return;
    }

    if (source === 'flak') {
      this.flakBarrelRecoil = 0.16;
      this.pitchVel += (Math.random() - 0.5) * 0.12;
      this.rollVel += (Math.random() - 0.5) * 0.12;
      return;
    }

    this.barrelRecoil = p.barrelKick;
    const fireYaw = this.isCasemate ? 0 : this.turretYaw;
    const kick = p.hullKickVel;
    this.pitchVel += -kick * Math.cos(fireYaw);
    this.rollVel += kick * 0.84 * Math.sin(fireYaw);
  }

  /**
   * Advances hull suspension spring-damper, hydraulic gun-barrel return, boss ring pulse,
   * and hit flash. Safe to call standalone inside tank-preview.html too!
   */
  updateVisuals(dt) {
    const p = this.recoilProfile;
    const k = p ? p.suspK : 32;
    const damp = p ? p.suspDamp : 6.0;

    this.pitchVel += (-this.pitchAngle * k - this.pitchVel * damp) * dt;
    this.pitchAngle += this.pitchVel * dt;
    this.rollVel += (-this.rollAngle * k - this.rollVel * damp) * dt;
    this.rollAngle += this.rollVel * dt;

    // Clamp extreme angular deflection so even rapid barrages stay realistic
    this.pitchAngle = Math.max(-0.26, Math.min(0.26, this.pitchAngle));
    this.rollAngle = Math.max(-0.22, Math.min(0.22, this.rollAngle));

    if (this.hullTilt) {
      this.hullTilt.rotation.x = this.pitchAngle;
      this.hullTilt.rotation.z = this.rollAngle;
    }

    const retSpd = p ? p.barrelReturn : 1.8;
    if (this.barrelRecoil > 0) {
      this.barrelRecoil = Math.max(0, this.barrelRecoil - dt * retSpd);
    }
    if (this.barrelGroup) {
      this.barrelGroup.position.z = -this.barrelRecoil;
    }

    if (this.rearBarrelRecoil > 0) {
      this.rearBarrelRecoil = Math.max(0, this.rearBarrelRecoil - dt * 1.45);
    }
    if (this.rearBarrelGroup) {
      this.rearBarrelGroup.position.z = -this.rearBarrelRecoil;
    }

    if (this.flakBarrelRecoil > 0) {
      this.flakBarrelRecoil = Math.max(0, this.flakBarrelRecoil - dt * 2.8);
    }
    if (this.flakBarrelGroups) {
      for (const fg of this.flakBarrelGroups) {
        fg.position.z = -this.flakBarrelRecoil;
      }
    }

    if (this.bossRingGroup) {
      this.bossRingClock += dt;
      const pulse = 1 + Math.sin(this.bossRingClock * 3.6) * 0.035;
      this.bossRingGroup.scale.set(pulse, 1, pulse);
      this.bossRingOuterMat.opacity = 0.48 + Math.sin(this.bossRingClock * 3.6) * 0.16;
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
  }

  takeDamage(amount) {
    if (!this.alive) return false;
    this.alerted = true;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.22;

    // Weight-scaled hit-impact suspension flinch!
    const flinch = (this.recoilProfile ? this.recoilProfile.hitFlinch : 0.7) * Math.min(1.5, Math.max(0.45, amount / 32));
    this.pitchVel += (Math.random() - 0.5) * 1.65 * flinch;
    this.rollVel += (Math.random() - 0.5) * 1.85 * flinch;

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

  /**
   * Selects and sticks to a combat target (KV-2 or allied BT-7) with commitment timer,
   * distance/alignment hysteresis, and limited-traverse arc awareness so turrets & casemates
   * never oscillate back and forth between orbiting BT-7s without firing.
   */
  _selectCombatTarget(dt, playerPos, allies) {
    if (this.targetLockTimer > 0) {
      this.targetLockTimer = Math.max(0, this.targetLockTimer - dt);
    }

    const wrapAngle = (a) => {
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return a;
    };

    const currentGunYaw = this.yaw + (this.isCasemate ? 0 : this.turretYaw);
    const maxEngDist = this.range + 6;

    const evalCandidate = (ref, pos) => {
      const dx = pos.x - this.pos.x;
      const dz = pos.z - this.pos.z;
      const d = Math.hypot(dx, dz) || 0.001;
      const ang = Math.atan2(dx, dz);
      const localYaw = Math.abs(wrapAngle(ang - this.yaw));
      const inArc = !this.maxTraverse || localYaw <= this.maxTraverse + 0.06;
      const aimErr = Math.abs(wrapAngle(ang - currentGunYaw));
      return { ref, pos, d, inArc, aimErr };
    };

    // No allies alive -> always target KV-2 cleanly
    const aliveAllies = allies && allies.length > 0 ? allies.filter((a) => a && a.alive) : [];
    if (aliveAllies.length === 0) {
      this.lockedTarget = 'player';
      return playerPos;
    }

    // Check if our currently locked target is still alive, in range, and inside firing arc
    let currentEval = null;
    if (this.lockedTarget === 'player') {
      currentEval = evalCandidate('player', playerPos);
    } else if (this.lockedTarget && this.lockedTarget.alive) {
      currentEval = evalCandidate(this.lockedTarget, this.lockedTarget.pos);
    }

    const currentValid =
      currentEval !== null &&
      currentEval.inArc &&
      (currentEval.d <= maxEngDist || currentEval.ref === 'player');

    // Hold lock strictly during active bursts or while commitment timer is active!
    if (currentValid && (this.burstRemaining > 0 || this.targetLockTimer > 0)) {
      return currentEval.pos;
    }

    // Score all candidates (KV-2 + in-range alive BT-7s) with strong stickiness hysteresis
    const candidates = [evalCandidate('player', playerPos)];
    for (const ally of aliveAllies) {
      const ev = evalCandidate(ally, ally.pos);
      if (ev.d <= maxEngDist) {
        candidates.push(ev);
      }
    }

    let best = candidates[0];
    let bestScore = Infinity;
    for (const c of candidates) {
      // Penalize targets outside limited-traverse arc (so PaK 40 / MG 42 ignore unreachable blind-spot BT-7s!)
      const arcPenalty = c.inArc ? 0 : 999;
      // Favor targets already close to where the gun is aiming so slow turrets/casemates finish their shot!
      const alignCost = c.aimErr * (this.isCasemate ? 4.5 : 3.0);
      // Strong hysteresis bonus for sticking with current valid target
      const stickyBonus = c.ref === this.lockedTarget ? -5.5 : 0;
      const score = c.d + alignCost + arcPenalty + stickyBonus;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }

    if (best.ref !== this.lockedTarget) {
      this.lockedTarget = best.ref;
      // Commit long enough for turret/casemate to swing onto target and fire!
      this.targetLockTimer = this.isCasemate ? 3.4 : 2.6;
    } else if (this.targetLockTimer <= 0) {
      this.targetLockTimer = 1.2;
    }

    return best.pos;
  }

  update(dt, playerPos, world, combat, spawnReinforcement, allies = []) {
    if (!this.alive) return;

    if (this.ramCooldown > 0) {
      this.ramCooldown = Math.max(0, this.ramCooldown - dt);
    }

    this.updateVisuals(dt);

    // Sticky, hysteresis-stabilized & firing-arc-aware target selection (KV-2 vs allied BT-7s)
    playerPos = this._selectCombatTarget(dt, playerPos, allies);

    const dx = playerPos.x - this.pos.x;
    const dz = playerPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const angleToPlayer = Math.atan2(dx, dz);

    const alertDist = this.alertRadius;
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

    // 1b. Active Waypoint Patrol AI (cruises forest roads, outpost rings & bridgehead loops until alerted!)
    if (!this.alerted) {
      if (this.patrolRoute && this.speed > 0) {
        const wp = this.patrolRoute[this.patrolIndex];
        const wx = wp[0] - this.pos.x;
        const wz = wp[1] - this.pos.z;
        const wdist = Math.hypot(wx, wz);
        if (wdist < 2.6) {
          this.patrolIndex = (this.patrolIndex + 1) % this.patrolRoute.length;
        } else {
          const desiredYaw = Math.atan2(wx, wz);
          let diff = desiredYaw - this.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const patrolTurn = this.weightClass === 'light' ? 2.1 : 1.45;
          this.yaw += Math.max(-patrolTurn * dt, Math.min(patrolTurn * dt, diff));

          const basePatrolSpd = this.patrolSpeed ? Math.min(this.speed, this.patrolSpeed) : this.speed * 0.62;
          const cruiseSpd = Math.abs(diff) > 0.75 ? basePatrolSpd * 0.52 : basePatrolSpd;
          this.pos.x += Math.sin(this.yaw) * cruiseSpd * dt;
          this.pos.z += Math.cos(this.yaw) * cruiseSpd * dt;
          world.resolveTankCollisions(this.pos, this.radius);
          for (const w of this.wheels) {
            w.rotation.x += cruiseSpd * dt * 1.5;
          }
          // Gently recenter turret forward while cruising on patrol
          if (!this.isCasemate) {
            let tDiff = -this.turretYaw;
            while (tDiff > Math.PI) tDiff -= Math.PI * 2;
            while (tDiff < -Math.PI) tDiff += Math.PI * 2;
            this.turretYaw += Math.max(-1.2 * dt, Math.min(1.2 * dt, tDiff));
            this.turret.rotation.y = this.turretYaw;
          }
        }
      }
      this.root.position.copy(this.pos);
      this.root.rotation.y = this.yaw;
      return;
    }

    // 2. Combat Movement AI (with Bodyguard Screen formation when escorting a Stage Boss!)
    let hullAlignedForCasemate = true;
    const activeBossEscort = this.escortTarget && this.escortTarget.alive;
    if (this.speed > 0 && (dist < 64 || activeBossEscort)) {
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeTimer = 2.5 + Math.random() * 2.5;
        this.strafeDir *= -1;
      }

      let desiredYaw = angleToPlayer;
      let moveSpd = this.speed;

      if (activeBossEscort) {
        const boss = this.escortTarget;
        const slot = this.escortSlot || { side: this.strafeDir, lat: 11, fwd: 2 };
        const bToPX = playerPos.x - boss.pos.x;
        const bToPZ = playerPos.z - boss.pos.z;
        const bossThreatYaw = Math.atan2(bToPX, bToPZ);
        const fwdX = Math.sin(bossThreatYaw);
        const fwdZ = Math.cos(bossThreatYaw);
        const rightX = Math.cos(bossThreatYaw);
        const rightZ = -Math.sin(bossThreatYaw);

        // Preferred flank screening position beside the Boss facing the threat
        const anchorX = boss.pos.x + rightX * (slot.side * slot.lat) + fwdX * slot.fwd;
        const anchorZ = boss.pos.z + rightZ * (slot.side * slot.lat) + fwdZ * slot.fwd;
        const ax = anchorX - this.pos.x;
        const az = anchorZ - this.pos.z;
        const distToAnchor = Math.hypot(ax, az);
        const distToBoss = Math.hypot(boss.pos.x - this.pos.x, boss.pos.z - this.pos.z);
        const maxLeash = boss.type === 'boss_ratte' ? 34 : 28;
        const minClear = boss.radius + this.radius + 3.2;

        if (distToBoss < minClear) {
          // Ease laterally away from the Boss hull so escorts never bunch up against it
          desiredYaw = Math.atan2(this.pos.x - boss.pos.x, this.pos.z - boss.pos.z);
        } else if (distToBoss > maxLeash) {
          // Hard bodyguard leash: rally straight back to the Boss's screen formation!
          desiredYaw = Math.atan2(ax, az);
        } else if (this.isCasemate) {
          // Casemate bodyguards (StuG III G, Jpz IV/70) position on flank, then square hull to fire
          if (distToAnchor > 9.5 && dist > 18) {
            desiredYaw = Math.atan2(ax, az);
          } else {
            desiredYaw = angleToPlayer;
            if (dist < 22) moveSpd = 0;
          }
        } else if (distToAnchor > 8.5) {
          // Drive smoothly into flank screening slot while turret tracks & fires on the move
          desiredYaw = Math.atan2(ax, az);
        } else {
          // Inside bodyguard screen zone: angle/strafe around the Boss's flank without drifting away
          const pref = this.weightClass === 'light' ? 15 : 18;
          if (dist < pref - 3) desiredYaw = angleToPlayer + Math.PI * 0.65 * slot.side;
          else desiredYaw = angleToPlayer + Math.PI * 0.42 * this.strafeDir;
          moveSpd = this.speed * 0.85;
        }
      } else if (this.type === 'opel_supply') {
        desiredYaw = angleToPlayer + Math.PI * 0.68 * this.strafeDir;
      } else if (this.type === 'sdkfz222' || this.type === 'pz2_luchs') {
        desiredYaw = dist > 16 ? angleToPlayer : angleToPlayer + 1.15 * this.strafeDir;
      } else if (this.type === 'wespe' || this.type === 'hummel') {
        if (dist < 19) desiredYaw = angleToPlayer + Math.PI;
        else if (dist > 34) desiredYaw = angleToPlayer;
        else moveSpd = 0;
      } else if (this.isCasemate) {
        desiredYaw = angleToPlayer;
        const pref =
          this.type === 'boss_sturmtiger' || this.type === 'jpe100'
            ? 26
            : this.type === 'jagdtiger' || this.type === 'ferdinand'
              ? 24
              : 21;
        if (dist < pref - 2) moveSpd = 0;
      } else {
        const pref = this.type === 'boss_ratte' ? 30 : this.isBoss ? 21 : 17;
        if (dist < pref - 3) desiredYaw = angleToPlayer + Math.PI * 0.72 * this.strafeDir;
        else if (dist < pref + 4) desiredYaw = angleToPlayer + Math.PI * 0.45 * this.strafeDir;
      }

      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnSpd = this.type === 'boss_ratte'
        ? 0.85
        : this.isBoss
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
        if (this.type === 'boss_ratte') {
          world.crushEnvironmentAt(this.pos.x, this.pos.z, this.radius * 0.92, (tx, tz, c) =>
            combat.spawnWoodDebris(tx, tz, c)
          );
        }
        for (const w of this.wheels) {
          w.rotation.x += moveSpd * dt * 1.6;
        }
      }
    }

    // 3. Turret Tracking (Casemates keep turretYaw = 0!)
    let turretAligned = hullAlignedForCasemate;
    if (!this.isCasemate) {
      let targetLocalYaw = angleToPlayer - this.yaw;
      while (targetLocalYaw > Math.PI) targetLocalYaw -= Math.PI * 2;
      while (targetLocalYaw < -Math.PI) targetLocalYaw += Math.PI * 2;

      // Clamp desired local yaw for limited-traverse static emplacements (PaK 40 ±41°, MG 42 ±50°)
      // so flanking outside their firing arc prevents them from swinging 360° to shoot behind themselves!
      const clampedTargetYaw = this.maxTraverse
        ? Math.max(-this.maxTraverse, Math.min(this.maxTraverse, targetLocalYaw))
        : targetLocalYaw;

      // Always wrap shortest-arc delta so turrets never spin 360° the long way across ±π!
      let turretDiff = clampedTargetYaw - this.turretYaw;
      while (turretDiff > Math.PI) turretDiff -= Math.PI * 2;
      while (turretDiff < -Math.PI) turretDiff += Math.PI * 2;

      const turRate =
        this.type === 'karl_gerat'
          ? 0.58
          : this.type === 'boss_ratte'
            ? 1.5
            : this.isBoss
              ? 1.95
              : 3.1;
      this.turretYaw += Math.max(-turRate * dt, Math.min(turRate * dt, turretDiff));
      while (this.turretYaw > Math.PI) this.turretYaw -= Math.PI * 2;
      while (this.turretYaw < -Math.PI) this.turretYaw += Math.PI * 2;
      if (this.maxTraverse) {
        this.turretYaw = Math.max(-this.maxTraverse, Math.min(this.maxTraverse, this.turretYaw));
      }
      this.turret.rotation.y = this.turretYaw;

      // Recompute post-step error against true player angle; flanked limited-arc guns stay unaligned & silent!
      let remainDiff = targetLocalYaw - this.turretYaw;
      while (remainDiff > Math.PI) remainDiff -= Math.PI * 2;
      while (remainDiff < -Math.PI) remainDiff += Math.PI * 2;
      turretAligned = Math.abs(remainDiff) < 0.22;

      // Track Ratte's rear 128mm Maus-style turret cleanly toward the player too!
      if (this.rearTurret) {
        let rearDiff = targetLocalYaw - this.rearTurretYaw;
        while (rearDiff > Math.PI) rearDiff -= Math.PI * 2;
        while (rearDiff < -Math.PI) rearDiff += Math.PI * 2;
        this.rearTurretYaw += Math.max(-2.1 * dt, Math.min(2.1 * dt, rearDiff));
        while (this.rearTurretYaw > Math.PI) this.rearTurretYaw -= Math.PI * 2;
        while (this.rearTurretYaw < -Math.PI) this.rearTurretYaw += Math.PI * 2;
        this.rearTurret.rotation.y = this.rearTurretYaw;
      }
    }

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;

    // 4. Firing AI (requires barrel/turret alignment; handles sequential MG 42 & Nebelwerfer bursts!)
    if (this.burstRemaining > 0) {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        if (this.type === 'mg42_nest') {
          if (!turretAligned || dist > this.range + 4) {
            // Player flanked out of MG 42 firing arc or escaped range — cut burst short!
            this.burstRemaining = 0;
            this.fireCooldown = this.fireRate * 0.7;
          } else {
            this.root.updateMatrixWorld(true);
            const origin = new THREE.Vector3();
            this.muzzle.getWorldPosition(origin);
            const jitter = (Math.random() - 0.5) * 0.055;
            const target = new THREE.Vector3(
              this.pos.x + Math.sin(angleToPlayer + jitter) * dist,
              0,
              this.pos.z + Math.cos(angleToPlayer + jitter) * dist
            );
            combat.fireEnemyShot(origin, target, {
              kind: 'light',
              caliber: 'small',
              caliberLabel: this.caliberLabel,
              damage: this.shotDamage,
              speed: this.shotSpeed,
            });
            this.triggerFireRecoil('main');
            this.burstRemaining--;
            this.burstTimer = 0.085; // Rapid sequential machine-gun burst rhythm!
            if (this.burstRemaining === 0) {
              this.fireCooldown = this.fireRate * (0.85 + Math.random() * 0.3);
            }
          }
        } else if (this.type === 'nebelwerfer') {
          // Sequential 1-by-1 15 cm Wurfgranate 41 rocket launch (cycling through the 6 tubes!), then full reload!
          this.root.updateMatrixWorld(true);
          const origin = new THREE.Vector3();
          this.muzzle.getWorldPosition(origin);
          const tubeAngle = (this.burstIndex % 6) * (Math.PI / 3);
          const worldYaw = this.yaw + this.turretYaw;
          const rightX = Math.cos(worldYaw);
          const rightZ = -Math.sin(worldYaw);
          const offR = Math.cos(tubeAngle) * 0.2;
          const offY = Math.sin(tubeAngle) * 0.2;
          origin.x += rightX * offR;
          origin.y += offY;
          origin.z += rightZ * offR;

          const scatterAngle = this.burstIndex * 1.6 + Math.random() * 0.8;
          const scatterR = 1.4 + Math.random() * 2.8;
          const target = new THREE.Vector3(
            playerPos.x + Math.cos(scatterAngle) * scatterR,
            0,
            playerPos.z + Math.sin(scatterAngle) * scatterR
          );
          combat.fireEnemyShot(origin, target, {
            kind: 'nebel_rocket',
            caliber: 'top',
            caliberLabel: this.caliberLabel,
            damage: this.shotDamage,
            speed: this.shotSpeed,
            splash: this.splash,
          });
          this.triggerFireRecoil('main');
          this.burstIndex++;
          this.burstRemaining--;
          this.burstTimer = 0.42; // One rocket at a time ("whoosh... whoosh... whoosh... whoosh!")
          if (this.burstRemaining === 0) {
            this.fireCooldown = this.fireRate * (0.9 + Math.random() * 0.22);
          }
        } else {
          this.burstRemaining = 0;
        }
      }
    } else if (this.shotDamage > 0 && dist <= this.range && turretAligned) {
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0) {
        if (this.type === 'mg42_nest') {
          this.burstRemaining = 6;
          this.burstTimer = 0;
        } else if (this.type === 'nebelwerfer') {
          this.burstRemaining = 4;
          this.burstTimer = 0;
          this.burstIndex = 0;
        } else {
          this.fireCooldown = this.fireRate * (0.88 + Math.random() * 0.28);
          this.root.updateMatrixWorld(true);
          const origin = new THREE.Vector3();
          this.muzzle.getWorldPosition(origin);

          if (this.type === 'wirbelwind') {
            // Quad-20mm Flakvierling 38 4-barrel volley
            const spreads = [-0.14, -0.05, 0.05, 0.14];
            for (const spread of spreads) {
              const target = new THREE.Vector3(
                this.pos.x + Math.sin(angleToPlayer + spread) * dist,
                0,
                this.pos.z + Math.cos(angleToPlayer + spread) * dist
              );
              combat.fireEnemyShot(origin, target, {
                kind: 'light',
                caliber: 'small',
                caliberLabel: this.caliberLabel,
                damage: this.shotDamage,
                speed: this.shotSpeed,
              });
            }
          } else if (this.type === 'karl_gerat') {
            // Colossal 600 mm Karl-Gerät siege mortar shell (heavily telegraphed red danger ring!)
            const target = new THREE.Vector3(
              playerPos.x + (Math.random() - 0.5) * 3.0,
              0,
              playerPos.z + (Math.random() - 0.5) * 3.0
            );
            combat.fireEnemyShot(origin, target, {
              kind: 'rocket380',
              caliber: 'top',
              caliberLabel: this.caliberLabel,
              damage: this.shotDamage,
              speed: 14,
              splash: this.splash,
            });
          } else if (this.type === 'boss_tiger2') {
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
          } else if (this.type === 'boss_ratte') {
            // Colossal Landkreuzer P. 1000 "Ratte" TWIN 280mm Naval Battleship Salvo from exact twin muzzles!
            const worldTurretYaw = this.yaw + this.turretYaw;
            const right = new THREE.Vector3(Math.cos(worldTurretYaw), 0, -Math.sin(worldTurretYaw));
            const muzzles = this.twinMuzzles && this.twinMuzzles.length === 2 ? this.twinMuzzles : [this.muzzle];
            muzzles.forEach((m, idx) => {
              const o2 = new THREE.Vector3();
              m.getWorldPosition(o2);
              const sideSign = idx === 0 ? -1 : 1;
              const t2 = playerPos.clone().addScaledVector(right, sideSign * 0.65);
              combat.fireEnemyShot(o2, t2, {
                kind: 'heavy',
                caliber: 'heavy',
                caliberLabel: this.caliberLabel,
                damage: this.shotDamage,
                speed: this.shotSpeed,
                splash: this.splash,
              });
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
          this.triggerFireRecoil('main');
        }
      }
    }

    // 5. Boss Special Abilities (Heavy artillery barrages & Ratte rear turret/Flak; escorts now use Initial Formation + 50% HP Wave!)
    if (this.isBoss && dist <= this.range) {
      this.specialCooldown -= dt;
      if (this.specialCooldown <= 0) {
        if (this.type === 'boss_maus' && turretAligned) {
          this.specialCooldown = 8.5;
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
          this.triggerFireRecoil('main');
        } else if (this.type === 'boss_e100' && turretAligned) {
          // E 100 fires a 3-shell 15cm HE siege barrage from its main barrel!
          this.specialCooldown = 8.5;
          this.root.updateMatrixWorld(true);
          const origin = new THREE.Vector3();
          this.muzzle.getWorldPosition(origin);
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI * 2 + Math.random() * 0.5;
            const target = new THREE.Vector3(
              playerPos.x + Math.cos(a) * 5.8,
              0,
              playerPos.z + Math.sin(a) * 5.8
            );
            combat.fireEnemyShot(origin, target, {
              kind: 'mortar',
              caliber: 'top',
              caliberLabel: '150mm Siege HE',
              damage: 18,
              speed: 19,
              splash: 3.8,
            });
          }
          this.triggerFireRecoil('main');
        } else if (this.type === 'boss_ratte') {
          // Landkreuzer P. 1000 "Ratte": Rear 128mm Turret 4-Shell Artillery Barrage from rear barrel + Side 20mm Flak AA turrets!
          this.specialCooldown = 7.0;
          this.root.updateMatrixWorld(true);
          const rearOrigin = new THREE.Vector3();
          (this.rearMuzzle || this.muzzle).getWorldPosition(rearOrigin);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + Math.random() * 0.4;
            const target = new THREE.Vector3(
              playerPos.x + Math.cos(a) * 6.2,
              0,
              playerPos.z + Math.sin(a) * 6.2
            );
            combat.fireEnemyShot(rearOrigin, target, {
              kind: 'mortar',
              caliber: 'top',
              caliberLabel: '128mm Rear Turret',
              damage: 18,
              speed: 19,
              splash: 3.8,
            });
          }
          this.triggerFireRecoil('rear');
          // Side 20mm Flak AA turrets spray bursts from their actual deck mounts
          const flakList = this.flakMuzzles && this.flakMuzzles.length ? this.flakMuzzles : [this.muzzle];
          const spreads = [-0.14, 0, 0.14];
          spreads.forEach((spread, idx) => {
            const flakOrigin = new THREE.Vector3();
            flakList[idx % flakList.length].getWorldPosition(flakOrigin);
            const target = new THREE.Vector3(
              this.pos.x + Math.sin(angleToPlayer + spread) * dist,
              0,
              this.pos.z + Math.cos(angleToPlayer + spread) * dist
            );
            combat.fireEnemyShot(flakOrigin, target, {
              kind: 'light',
              caliber: 'small',
              caliberLabel: 'Ratte 20mm Flak',
              damage: 6,
              speed: 26,
            });
          });
          this.triggerFireRecoil('flak');
        }
      }
    }
  }
}
