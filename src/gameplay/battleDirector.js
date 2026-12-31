import * as THREE from 'three';
import { EnemyEntity } from '../models/enemies.js';
import { HistoricAlliedUnit } from './alliedUnits.js';
import { buildJu87StukaModel } from '../models/axis/ju87Stuka.js';

/**
 * Orchestrates multi-phase Historic Battles (starting with Battle of Prokhorovka, July 12, 1943):
 *   - Dynamic seasonal theater camo assignment for Soviet & German spawns
 *   - Allied Soviet tank/AT waves & squad orders
 *   - Tactical sector control rings (Oktyabrskiy State Farm, Hill 252.2, Prokhorovka HQ)
 *   - Scripted allied opening Katyusha & Phase 3 Il-2 flyovers
 *   - Enemy off-map conventional German 10.5cm/15cm artillery & 3D Ju-87G Stuka tank-buster runs
 *   - Non-blocking radio narrative feed & strategic defeat / victory evaluation
 */
export class HistoricBattleDirector {
  constructor(battleCfg, { scene, world, combat, support, sfx, music, voice = null, hud, playCinematic = null }) {
    this.cfg = battleCfg;
    this.scene = scene;
    this.world = world;
    this.combat = combat;
    this.support = support;
    this.sfx = sfx;
    this.music = music;
    this.voice = voice;
    this.hud = hud;
    this.playCinematic = playCinematic;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.active = true;
    this.phaseIndex = 0; // 0 = Phase 1, 1 = Phase 2, 2 = Phase 3
    this.battleTime = 0;
    this.phaseTime = 0;
    this.phase2HoldElapsed = 0;
    this._villageThreatWarned = false;

    this.allies = [];
    this.enemyStrikes = []; // Active telegraphed German 15cm artillery & Ju-87G Stuka strikes!
    this.stukaTracers = []; // Glowing 37mm BK 3,7 cannon tracer beams!
    this.scheduledEvents = [];
    this.sectorState = {};
    this.commandEnemies = [];
    this.commandReserveSpawned = false;
    this.initialCommandCount = 0;
    this.ditchBreached = false;
    this.desperateWaveTimer = 0;
    this.desperateStrikeTimer = 0;
    this.desperateWaveIdx = 0;
    this.desperateSpawnedUnits = 0;
    this.desperateStrikesFired = 0;
    this.desperateExhaustedAnnounced = false;
    // Mount & Blade-style per-class division command state:
    // F1=light, F2=medium, F3=heavy, F4=all -> F5=push, F6=rally, F7=defend_hq
    this.selectedAllyGroup = 'all';
    this.classOrders = { light: 'push', medium: 'push', heavy: 'push' };
    this.allyStance = 'push'; // Kept synced with selected group for legacy callers
    this.hqUnderAttack = false;
    this.hqUnderFireTimer = 0;
    this.hqThreatEnemy = null;

    this.stats = {
      enemiesDestroyed: 0,
      alliesSpawned: 0,
      alliesLost: 0,
      phasesCompleted: 0,
    };

    this._sovietCamoIdx = 0;
    this._axisCamoIdx = 0;
    this._hqAlertCooldown = 0;
    this.summitHoldCued = false;
    this.summitHoldHighlight = false;
    this._radioQueue = [];
    this._radioActiveTimer = 0;

    for (const s of battleCfg.map.sectors || []) {
      this.sectorState[s.id] = {
        id: s.id,
        name: s.name,
        x: s.x,
        z: s.z,
        radius: s.radius,
        owner: s.initialOwner || 'axis',
        progress: s.initialOwner === 'soviet' ? 1 : 0, // 0 = Axis, 1 = Soviet
      };
    }
  }

  dispose() {
    this.active = false;
    for (const a of this.allies) {
      if (a.root && a.root.parent) a.root.parent.remove(a.root);
    }
    this.allies = [];
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    if (this.group.parent) this.group.parent.remove(this.group);
    this.enemyStrikes = [];
    this.stukaTracers = [];
    this.scheduledEvents = [];
    this.commandEnemies = [];
  }

  selectAllyGroup(group, { silent = false } = {}) {
    if (!['light', 'medium', 'heavy', 'all'].includes(group)) return this.selectedAllyGroup;
    this.selectedAllyGroup = group;
    if (group !== 'all') {
      this.allyStance = this.classOrders[group] || 'push';
    }
    if (!silent && this.voice) {
      let count = 0;
      for (const a of this.allies) {
        if (!a.alive || a.isStatic) continue;
        if (group === 'all' || a.armorClass === group) count++;
      }
      const clipKey = count > 0 ? `select_${group}` : `select_${group}_empty`;
      this.voice.play(clipKey);
    }
    return this.selectedAllyGroup;
  }

  issueAllyOrder(order, explicitGroup = null) {
    if (!['push', 'rally', 'defend_hq'].includes(order)) return null;
    const grp = explicitGroup || this.selectedAllyGroup || 'all';
    const targetClasses = grp === 'all' ? ['light', 'medium', 'heavy'] : [grp];

    for (const cls of targetClasses) {
      this.classOrders[cls] = order;
    }
    this.allyStance = order;

    let affectedCount = 0;
    for (const a of this.allies) {
      if (!a.alive || a.isStatic) continue;
      if (grp === 'all' || a.armorClass === grp) {
        a.stance = order;
        if (order === 'push' && !a.targetSector) {
          a.targetSector = this.phaseIndex >= 2 ? 'hill' : 'farm';
        }
        affectedCount++;
      }
    }

    const grpNames = {
      light: 'LIGHT ARMOR',
      medium: 'MEDIUM ARMOR',
      heavy: 'HEAVY ARMOR',
      all: 'ALL ARMOR',
    };
    const orderInfo = {
      push: ['⚔ PUSH FRONT', 'pressing the front line & objectives!'],
      rally: ['🛡 RALLY TO KV-2', 'forming an armored wedge around your KV-2!'],
      defend_hq: ['🚩 DEFEND HQ', 'falling back to shield Prokhorovka HQ!'],
    };
    const [oTitle, oDesc] = orderInfo[order];
    if (this.voice && affectedCount > 0) {
      const ackKey = order === 'rally' ? 'order_rally' : order === 'defend_hq' ? 'order_hq' : 'order_push';
      this.voice.play(ackKey);
    }
    this.pushRadio(
      `📻 ${grpNames[grp]} (${affectedCount}) → ${oTitle}`,
      affectedCount > 0
        ? `${grpNames[grp]} ${oDesc}`
        : `No mobile ${grpNames[grp].toLowerCase()} active yet—incoming reserves will follow ${oTitle}.`,
      3.4
    );
    return { group: grp, order, count: affectedCount };
  }

  cycleAllyStance() {
    const orderList = ['push', 'rally', 'defend_hq'];
    const cur =
      this.selectedAllyGroup === 'all'
        ? this.classOrders.medium
        : this.classOrders[this.selectedAllyGroup] || 'push';
    const next = orderList[(orderList.indexOf(cur) + 1) % orderList.length];
    this.issueAllyOrder(next);
    return next;
  }

  getCommandDeckState() {
    const counts = { light: 0, medium: 0, heavy: 0, all: 0 };
    for (const a of this.allies) {
      if (!a.alive || a.isStatic) continue;
      if (counts[a.armorClass] !== undefined) counts[a.armorClass]++;
      counts.all++;
    }
    return {
      selectedGroup: this.selectedAllyGroup,
      counts,
      orders: { ...this.classOrders },
    };
  }

  getAllyStanceLabel() {
    const cur =
      this.selectedAllyGroup === 'all'
        ? this.classOrders.medium
        : this.classOrders[this.selectedAllyGroup] || 'push';
    if (cur === 'rally') return 'RALLY TO KV-2';
    if (cur === 'defend_hq') return 'DEFEND HQ';
    return 'PUSH FRONT';
  }

  notifyHqDamaged() {
    this.hqUnderFireTimer = 6.5;
  }

  pickSovietCamo(explicit = null) {
    if (explicit) return explicit;
    const pool = this.cfg.camoTheater?.soviet || ['standard_4bo'];
    const picked = pool[this._sovietCamoIdx % pool.length];
    this._sovietCamoIdx++;
    return picked;
  }

  pickAxisCamo(type, explicit = null) {
    if (explicit) return explicit;
    const earlyTypes = ['pz3_j', 'sdkfz222', 'pz2_luchs'];
    const pool =
      earlyTypes.includes(type) && this.cfg.camoTheater?.axisEarlyHoldover
        ? this.cfg.camoTheater.axisEarlyHoldover
        : this.cfg.camoTheater?.axis || ['kursk_tri'];
    const picked = pool[this._axisCamoIdx % pool.length];
    this._axisCamoIdx++;
    return picked;
  }

  /**
   * Initializes deployed Soviet & German forces and starts Phase 1.
   */
  start(enemiesArray) {
    // 1. Spawn initial Soviet defenders & 29th Tank Corps opening wave
    for (const def of this.cfg.initialAllies || []) {
      this.spawnAlly(def);
    }

    // 2. Spawn initial German forward screen & Hill 252.2 overlook
    for (const def of this.cfg.initialEnemies || []) {
      this.spawnEnemy(def, enemiesArray);
    }

    // 3. Begin Phase 1
    this._beginPhase(0, enemiesArray);
  }

  spawnAlly(def) {
    const unit = new HistoricAlliedUnit(def.type, def.x, def.z, {
      yaw: def.yaw,
      order: def.order || 'advance_sector',
      targetSector: def.targetSector || (this.phaseIndex >= 2 ? 'hill' : 'farm'),
      squad: def.squad || '5th Guards Tank Army',
      isPlayerEscort: !!def.isPlayerEscort,
      slotIndex: this.allies.length,
      camoOverride: this.pickSovietCamo(def.camoOverride),
      hideSpecialMarkings: this.cfg.camoTheater?.sovietHideMarkings !== false,
    });
    // Summoned Foxhole HQ escorts spawn on RALLY TO KV-2 by default (obeying future F1/F4 orders);
    // reinforcement waves automatically inherit their armor class's current Mount & Blade order!
    if (!unit.isStatic && !def.isPlayerEscort) {
      unit.stance = this.classOrders[unit.armorClass] || 'push';
    }
    this.scene.add(unit.root);
    this.allies.push(unit);
    this.stats.alliesSpawned++;
    return unit;
  }

  spawnEnemy(def, enemiesArray) {
    const camoOverride = this.pickAxisCamo(def.type, def.camoOverride);
    const enemy = new EnemyEntity(def.type, def.x, def.z, 1.0, {
      yaw: def.yaw,
      alerted: !!def.alerted,
      alertRadius: def.alertRadius !== undefined ? def.alertRadius : 34,
      guaranteedPickup: !!def.guaranteedPickup,
      entryTarget: def.entryTarget ? new THREE.Vector3(def.entryTarget[0], 0, def.entryTarget[1]) : null,
      sectorTarget: def.sectorTarget ? new THREE.Vector3(def.sectorTarget[0], 0, def.sectorTarget[1]) : null,
      nameOverride: def.nameOverride,
      shortLabelOverride: def.shortLabelOverride,
      hpOverride: def.hpOverride,
      isBoss: def.isBoss,
      isCommandUnit: !!def.isCommandUnit,
      supportDamageMult: def.supportDamageMult,
      unlimitedEngageRange: !!def.unlimitedEngageRange || !!def.isCommandUnit,
      camoOverride,
      objectiveTag: def.phaseTag || null,
    });
    if (def.sallyTarget) {
      enemy.sallyTarget = new THREE.Vector3(def.sallyTarget[0], 0, def.sallyTarget[1]);
    }
    if (this.world && this.world.getGroundHeight) {
      const gY = this.world.getGroundHeight(def.x, def.z);
      enemy.pos.y = gY;
      enemy.root.position.y = gY;
    }
    this.scene.add(enemy.root);
    enemiesArray.push(enemy);
    if (def.isCommandUnit) {
      this.commandEnemies.push(enemy);
    }
    return enemy;
  }

  /**
   * Called by Foxhole HQ Tier 1 in Historic Battles to deploy a battle-themed Guards Escort!
   */
  spawnFoxholeTier1Escort(playerPos, playerYaw) {
    const t1 = this.cfg.foxholeHq?.tier1;
    if (!t1) return null;
    const activeEscorts = this.allies.filter((a) => a.alive && a.isPlayerEscort).length;
    if (activeEscorts >= (t1.maxActive || 3)) return null;

    const half = this.cfg.map.mapHalfSize || 120;
    const hq = this.cfg.map.hqPost || { x: half - 28, z: -18 };
    const spawnX = Math.max(-half + 14, Math.min(half - 14, playerPos.x + 14 + (Math.random() - 0.5) * 6));
    const spawnZ = Math.max(-half + 18, Math.min(half - 18, playerPos.z + (Math.random() - 0.5) * 10));
    const sx = Math.hypot(spawnX - playerPos.x, spawnZ - playerPos.z) < 8 ? hq.x - 10 : spawnX;
    const sz = Math.hypot(spawnX - playerPos.x, spawnZ - playerPos.z) < 8 ? hq.z : spawnZ;

    return this.spawnAlly({
      type: t1.unitType || 't34_76',
      x: sx,
      z: sz,
      yaw: playerYaw,
      order: 'escort_player',
      isPlayerEscort: true,
      camoOverride: t1.camoOverride || 'standard_4bo',
      squad: 'Foxhole HQ Escort',
    });
  }

  getActiveEscortCount() {
    return this.allies.filter((a) => a.alive && a.isPlayerEscort).length;
  }

  pushRadio(sender, text, duration = 5.4, { speaker = null, urgent = false, immediate = false } = {}) {
    const item = { sender, text, duration, speaker, urgent };
    if (immediate) {
      this._radioQueue.unshift(item);
      this._radioActiveTimer = 0;
    } else {
      this._radioQueue.push(item);
    }
  }

  _beginPhase(index, enemiesArray) {
    this.phaseIndex = index;
    this.phaseTime = 0;
    this.phase2HoldElapsed = 0;
    this._villageThreatWarned = false;
    this.summitHoldCued = false;
    this.summitHoldHighlight = false;
    this.scheduledEvents = [];
    const phase = this.cfg.phases[index];
    if (!phase) return;

    if (phase.openingRadio) {
      const phaseSpeaker =
        phase.voiceKey === 'phase2' || phase.voiceKey === 'phase3' ? 'papa_bear' : null;
      const senderLabel =
        phaseSpeaker === 'papa_bear'
          ? `🐻 PAPA BEAR · ${phase.openingRadio.sender.replace(/^[^\w]+/, '')}`
          : phase.openingRadio.sender;
      this.pushRadio(senderLabel, phase.openingRadio.text, 6.4, { speaker: phaseSpeaker });
    }
    if (phase.voiceKey && this.voice) {
      this.voice.play(phase.voiceKey);
    }

    if (phase.triggerBossMusic && this.music) {
      this.music.playRandomBoss(this.sfx.ctx);
    }

    // Scripted German aggressive sally-out ahead of opening Katyusha barrage!
    if (phase.sallyEvent) {
      const se = phase.sallyEvent;
      this.scheduledEvents.push({
        time: se.delay || 1.4,
        fired: false,
        run: (ctx) => {
          if (se.radio) this.pushRadio(se.radio.sender, se.radio.text, 5.4);
          for (const e of ctx.enemies) {
            if (e.alive && e.sallyTarget) {
              e.sectorTarget = e.sallyTarget.clone();
              e.alerted = true;
              e.unlimitedEngageRange = true;
              e.sallyTarget = null;
            }
          }
        },
      });
    }

    // Scripted opening allied Katyusha or Il-2 strike!
    // Supports proximity-triggered launch (`triggerPlayerX`) + optional cinematic camera pan!
    if (phase.openingStrike) {
      const os = phase.openingStrike;
      const runStrike = () => {
        if (os.radio) {
          const strikeSpeaker = os.voiceKey === 'katyusha' ? 'comrade_vixen' : null;
          const sLabel =
            strikeSpeaker === 'comrade_vixen'
              ? `🦊 COMRADE VIXEN · ${os.radio.sender.replace(/^[^\w]+/, '')}`
              : os.radio.sender;
          this.pushRadio(sLabel, os.radio.text, 5.2, { speaker: strikeSpeaker });
        }
        if (os.voiceKey && this.voice) this.voice.play(os.voiceKey);
        if (os.kind === 'ally_katyusha') {
          this.support.launchScriptedKatyusha(new THREE.Vector3(os.x, 0, os.z));
        }
        if (os.cinematic && this.playCinematic) {
          this.playCinematic(os.cinematic);
        }
      };
      if (os.triggerPlayerX !== undefined) {
        this.scheduledEvents.push({
          time: os.fallbackDelay || 18.0,
          triggerPlayerX: os.triggerPlayerX,
          fired: false,
          run: runStrike,
        });
      } else {
        this.scheduledEvents.push({
          time: os.delay || 2.0,
          fired: false,
          run: runStrike,
        });
      }
    }

    // Optional phase-level cinematic beat (e.g., Phase 3 Hill 252.2 Command Group + Il-2 Reveal!)
    if (phase.cinematic && this.playCinematic) {
      const pc = phase.cinematic;
      this.scheduledEvents.push({
        time: pc.delay !== undefined ? pc.delay : 0.4,
        fired: false,
        run: () => {
          this.playCinematic(pc);
        },
      });
    }
    // Scripted allied air strike(s) (supports single `alliedStrike` or multi-plane `alliedStrikes` pair!)
    const strikes = [];
    if (phase.alliedStrike) strikes.push(phase.alliedStrike);
    if (Array.isArray(phase.alliedStrikes)) strikes.push(...phase.alliedStrikes);
    for (const strike of strikes) {
      this.scheduledEvents.push({
        time: strike.delay || 4.0,
        fired: false,
        run: () => {
          if (strike.kind === 'ally_il2') {
            const [fx, fz] = strike.from;
            const [tx, tz] = strike.to;
            this.support.launchScriptedIl2(new THREE.Vector3(fx, 0, fz), new THREE.Vector3(tx, 0, tz));
          }
        },
      });
    }

    // Single mid-phase allied wave (Phase 1)
    if (phase.alliedWave) {
      const w = phase.alliedWave;
      this.scheduledEvents.push({
        time: w.delay,
        fired: false,
        run: () => {
          if (w.radio) this.pushRadio(w.radio.sender, w.radio.text, 5.2);
          for (const u of w.units) this.spawnAlly(u);
        },
      });
    }

    // Multi-wave allied reinforcements (Phases 2 & 3)
    for (const w of phase.alliedWaves || []) {
      this.scheduledEvents.push({
        time: w.delay,
        fired: false,
        run: () => {
          if (w.radio) this.pushRadio(w.radio.sender, w.radio.text, 5.2);
          for (const u of w.units) this.spawnAlly(u);
        },
      });
    }

    // Enemy counter-attack waves (Phase 2) + optional dramatic warning camera pan!
    for (const w of phase.enemyWaves || []) {
      this.scheduledEvents.push({
        time: w.delay,
        fired: false,
        run: () => {
          if (w.radio) {
            const wSpeaker = w.voiceKey ? 'comrade_vixen' : null;
            const wLabel =
              wSpeaker === 'comrade_vixen'
                ? `🦊 COMRADE VIXEN · ${w.radio.sender.replace(/^[^\w]+/, '')}`
                : w.radio.sender;
            this.pushRadio(wLabel, w.radio.text, 5.8, { speaker: wSpeaker, urgent: !!wSpeaker });
          }
          if (w.voiceKey && this.voice) this.voice.play(w.voiceKey);
          for (const u of w.units) this.spawnEnemy({ ...u, phaseTag: 'phase2_counter' }, enemiesArray);
          if (w.cinematic && this.playCinematic) {
            this.playCinematic(w.cinematic);
          }
        },
      });
    }

    // Enemy off-map conventional 15cm artillery & Ju-87G Stuka tank-buster runs!
    for (const st of phase.enemyStrikes || []) {
      this.scheduledEvents.push({
        time: st.delay,
        fired: false,
        run: (ctx) => {
          if (st.radio) {
            this.pushRadio('🦊 COMRADE VIXEN · Luftwaffe / Artillery Warning', st.radio, 5.2, {
              speaker: 'comrade_vixen',
              urgent: true,
            });
          }
          const targetPt = this._pickEnemyStrikeTarget(st.target, ctx.playerPos);
          if (st.kind === 'german_artillery') {
            if (this.voice) this.voice.play('artillery');
            this._launchGermanArtillery(targetPt);
          } else if (st.kind === 'german_stuka') {
            if (this.voice) this.voice.play('stuka');
            this._launchGermanStuka(targetPt);
          } else if (st.kind === 'german_stuka_pair') {
            if (this.voice) this.voice.play('stuka');
            this._launchGermanStuka(targetPt);
            const secondPt = this._pickEnemyStrikeTarget('cluster', ctx.playerPos, targetPt);
            this._launchGermanStuka(secondPt, 0.9);
          }
        },
      });
    }

    // Phase 3 II SS Heavy Command Group on Hill 252.2!
    if (phase.commandGroup) {
      this.commandReserveSpawned = false;
      this.initialCommandCount = 0;
      this.ditchBreached = false;
      this.desperateWaveTimer = 0;
      this.desperateStrikeTimer = 0;
      this.desperateWaveIdx = 0;
      this.desperateSpawnedUnits = 0;
      this.desperateStrikesFired = 0;
      this.desperateExhaustedAnnounced = false;
      if (this.sfx && this.sfx.playBossWarning) this.sfx.playBossWarning();
      for (const u of phase.commandGroup) {
        this.spawnEnemy({ ...u, phaseTag: 'phase3_hill' }, enemiesArray);
        if (u.isCommandUnit) this.initialCommandCount++;
      }
      // Redirect surviving mobile allies to advance toward Hill 252.2 when on PUSH FRONT!
      for (const a of this.allies) {
        if (a.alive && !a.isStatic) {
          a.order = 'advance_sector';
          a.targetSector = 'hill';
        }
      }
    }
  }

  /**
   * Smart cluster-targeting selector: finds the densest concentration of Soviet armor
   * (allies + player) so German 15cm artillery & Ju-87G Stuka runs actually hammer real
   * troop formations instead of dropping on empty steppe!
   */
  _pickEnemyStrikeTarget(mode, playerPos, avoidPt = null) {
    const candidates = [
      { pos: playerPos, weight: 1.65 },
      ...this.allies
        .filter((a) => a.alive)
        .map((a) => ({
          pos: a.pos,
          weight: a.armorClass === 'heavy' ? 1.45 : a.armorClass === 'medium' ? 1.15 : 0.85,
        })),
    ];

    let bestCenter = playerPos.clone();
    let bestScore = -1;
    const clusterR = 18;

    for (const c of candidates) {
      if (avoidPt && c.pos.distanceTo(avoidPt) < 16) continue;
      let score = 0;
      let sx = 0;
      let sz = 0;
      let wSum = 0;
      for (const o of candidates) {
        const d = c.pos.distanceTo(o.pos);
        if (d <= clusterR) {
          const w = o.weight * (1 - (d / (clusterR + 4)) * 0.45);
          score += w;
          sx += o.pos.x * w;
          sz += o.pos.z * w;
          wSum += w;
        }
      }
      if (score > bestScore && wSum > 0) {
        bestScore = score;
        bestCenter.set(sx / wSum, 0, sz / wSum);
      }
    }
    return bestCenter;
  }

  // =========================================================================
  // ENEMY OFF-MAP STRIKES: CONVENTIONAL 10.5cm/15cm ARTILLERY & JU-87G STUKA
  // =========================================================================

  _createDangerRingMesh(radius) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    });
    const g = new THREE.Group();
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), mat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.16;
    fill.renderOrder = 25;
    g.add(fill);

    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xff7058,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    });
    const rim = new THREE.Mesh(new THREE.RingGeometry(radius - 0.45, radius, 36), rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.18;
    rim.renderOrder = 26;
    g.add(rim);

    return { group: g, fillMat: mat, rimMat };
  }

  _launchGermanArtillery(targetPos) {
    const radius = 12.8;
    const warn = this._createDangerRingMesh(radius);
    const gY = this.world.getGroundHeight ? this.world.getGroundHeight(targetPos.x, targetPos.z) : 0;
    warn.group.position.set(targetPos.x, gY, targetPos.z);
    this.group.add(warn.group);

    if (this.sfx && this.sfx.playBossWarning) {
      this.sfx.playBossWarning();
    }

    this.enemyStrikes.push({
      kind: 'german_artillery',
      center: targetPos.clone(),
      radius,
      warnGroup: warn.group,
      fillMat: warn.fillMat,
      rimMat: warn.rimMat,
      age: 0,
      warnDuration: 2.4,
      shellsTotal: 14,
      shellsFired: 0,
      shellInterval: 0.28,
      nextShellTime: 2.4,
      done: false,
    });
  }

  _launchGermanStuka(targetPos, extraDelay = 0) {
    // Sweeping west-to-east strafing corridor across densest Soviet armor cluster
    const length = 36;
    const width = 7.4;
    const yaw = Math.PI / 2 + (Math.random() - 0.5) * 0.4;
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const startPt = targetPos.clone().addScaledVector(dir, -length * 0.5);

    const g = new THREE.Group();
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xff2f24,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(width, length), fillMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.16;
    strip.renderOrder = 25;
    g.add(strip);

    const borderMat = new THREE.MeshBasicMaterial({
      color: 0xff8a70,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    });
    for (const sx of [-width * 0.5, width * 0.5]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.3, length), borderMat);
      line.rotation.x = -Math.PI / 2;
      line.renderOrder = 26;
      line.position.set(sx, 0.11, 0);
      g.add(line);
    }
    g.position.set(targetPos.x, 0, targetPos.z);
    g.rotation.y = yaw;
    this.group.add(g);

    const built = buildJu87StukaModel();
    const planeRoot = built.root;
    planeRoot.position.copy(startPt).addScaledVector(dir, -66);
    planeRoot.position.y = 15.0;
    planeRoot.rotation.y = yaw;
    planeRoot.rotation.x = 0.15;
    this.group.add(planeRoot);

    this._playStukaJerichoSiren();

    this.enemyStrikes.push({
      kind: 'german_stuka',
      startPt,
      center: targetPos.clone(),
      dir,
      yaw,
      length,
      width,
      warnGroup: g,
      fillMat,
      rimMat: borderMat,
      planeRoot,
      propGroup: built.propGroup,
      muzzles: built.muzzles || [],
      age: -extraDelay,
      flyInDelay: 2.1,
      burstsTotal: 10,
      burstsFired: 0,
      done: false,
    });
  }

  _spawnStukaTracer(fromPos, toPos) {
    const dir = new THREE.Vector3().subVectors(toPos, fromPos);
    const len = dir.length();
    if (len < 0.2) return;
    const geo = new THREE.CylinderGeometry(0.08, 0.14, len, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff9438,
      transparent: true,
      opacity: 0.94,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.addVectors(fromPos, toPos).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.group.add(mesh);
    this.stukaTracers.push({ mesh, life: 0.16, maxLife: 0.16 });
  }

  _playStukaJerichoSiren() {
    const ctx = this.sfx?.ctx;
    if (!ctx || this.sfx.muted) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 1.85);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.05);
    } catch (_) {
      // Ignore if audio locked
    }
  }

  _updateEnemyStrikes(dt, { playerPos, playerRadius, callbacks }) {
    for (let i = this.enemyStrikes.length - 1; i >= 0; i--) {
      const st = this.enemyStrikes[i];
      st.age += dt;
      const pulse = 0.5 + 0.5 * Math.sin(st.age * 14);
      if (st.fillMat) st.fillMat.opacity = 0.22 + pulse * 0.2;

      if (st.kind === 'german_artillery') {
        if (st.age >= st.nextShellTime && st.shellsFired < st.shellsTotal) {
          st.shellsFired++;
          st.nextShellTime += st.shellInterval;
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * (st.radius - 1.2);
          const ix = st.center.x + Math.cos(a) * r;
          const iz = st.center.z + Math.sin(a) * r;
          const impact = new THREE.Vector3(ix, 0.25, iz);

          this.combat.spawnExplosion(impact, 1.38, true);
          this.world.addCrater(ix, iz, 2.7);
          this.world.crushEnvironmentAt(ix, iz, 3.2, (tx, tz, c) => this.combat.spawnWoodDebris(tx, tz, c));
          if (this.world.damageAtDitchesAt) {
            this.world.damageAtDitchesAt(ix, iz, 4.4, 95, (dx, dz, stage) => {
              this.combat.spawnDirtDebris(dx, dz, stage === 'collapsed');
              if (stage === 'collapsed') callbacks.onAtDitchCollapsed?.(dx, dz);
            });
          }
          if (this.sfx) this.sfx.playExplosion(1.0);

          this._applyEnemyStrikeDamage(impact, 5.2, 44, '15cm sFH 18 Artillery', playerPos, playerRadius, callbacks);
        }
        if (st.shellsFired >= st.shellsTotal && st.age > st.nextShellTime + 0.6) {
          this.group.remove(st.warnGroup);
          this.enemyStrikes.splice(i, 1);
        }
      } else if (st.kind === 'german_stuka') {
        if (st.age < 0) continue;
        if (st.propGroup) st.propGroup.rotation.z += dt * 42;

        const speed = 38;
        const travel = (st.age - st.flyInDelay) * speed;
        st.planeRoot.position.copy(st.startPt).addScaledVector(st.dir, travel);
        const diveCurve =
          travel < 0
            ? 15.0 + (travel / 66) * 5.0
            : travel < st.length
              ? 10.0
              : 10.0 + ((travel - st.length) / 45) * 9.5;
        st.planeRoot.position.y = Math.max(9.2, diveCurve);
        st.planeRoot.rotation.x = travel < st.length * 0.7 ? 0.15 : -0.18;

        // Fire twin 37mm BK 3,7 cannon bursts with visible glowing tracer beams!
        if (travel >= 0 && travel <= st.length && st.burstsFired < st.burstsTotal) {
          const frac = st.burstsFired / Math.max(1, st.burstsTotal - 1);
          if (travel >= frac * st.length) {
            st.burstsFired++;
            const perp = new THREE.Vector3(-st.dir.z, 0, st.dir.x);
            st.planeRoot.updateMatrixWorld(true);
            for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
              const side = sideIdx === 0 ? -1.45 : 1.45;
              const impact = st.startPt
                .clone()
                .addScaledVector(st.dir, frac * st.length)
                .addScaledVector(perp, side + (Math.random() - 0.5) * 1.1);
              impact.y = 0.25;
              const gunPos = new THREE.Vector3();
              if (st.muzzles[sideIdx]) {
                st.muzzles[sideIdx].getWorldPosition(gunPos);
              } else {
                gunPos.copy(st.planeRoot.position).addScaledVector(perp, side);
              }
              this._spawnStukaTracer(gunPos, impact);
              this.combat.spawnExplosion(impact, 0.92, false);
              this.world.addCrater(impact.x, impact.z, 1.5);
              this._applyEnemyStrikeDamage(impact, 3.6, 40, '37mm BK 3,7 Stuka', playerPos, playerRadius, callbacks);
            }
            if (this.sfx) this.sfx.playIl2CannonBurst();
          }
        }

        if (travel > st.length + 54) {
          this.group.remove(st.warnGroup);
          this.group.remove(st.planeRoot);
          this.enemyStrikes.splice(i, 1);
        }
      }
    }

    // Fade out Stuka 37mm tracer beams
    for (let i = this.stukaTracers.length - 1; i >= 0; i--) {
      const tr = this.stukaTracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.group.remove(tr.mesh);
        tr.mesh.geometry.dispose();
        tr.mesh.material.dispose();
        this.stukaTracers.splice(i, 1);
      } else {
        tr.mesh.material.opacity = (tr.life / tr.maxLife) * 0.94;
      }
    }
  }

  _applyEnemyStrikeDamage(impact, splashR, damage, label, playerPos, playerRadius, callbacks) {
    if (Math.hypot(playerPos.x - impact.x, playerPos.z - impact.z) <= splashR + playerRadius * 0.5) {
      callbacks.onDamagePlayer({
        damage,
        caliber: 'top',
        caliberLabel: label,
        originPos: impact,
        impactPos: impact,
        isMortar: true,
      });
    }
    for (const a of this.allies) {
      if (!a.alive) continue;
      if (Math.hypot(a.pos.x - impact.x, a.pos.z - impact.z) <= splashR + a.radius * 0.55) {
        const killed = a.takeDamage(damage, { caliber: 'top' });
        if (killed) this._handleAllyDestroyed(a);
      }
    }
  }

  _handleAllyDestroyed(ally) {
    this.stats.alliesLost++;
    this.combat.spawnExplosion(ally.pos.clone().setY(1.0), 1.2, false);
    this.world.addCrater(ally.pos.x, ally.pos.z, 2.2);
    if (ally.root && ally.root.parent) ally.root.parent.remove(ally.root);
    if (this.sfx) this.sfx.playExplosion(0.8);
  }

  onEnemyKilled(enemy) {
    this.stats.enemiesDestroyed++;
  }

  onAllyDamaged(ally, hitInfo) {
    const killed = ally.takeDamage(hitInfo.damage, hitInfo);
    if (killed) {
      this._handleAllyDestroyed(ally);
    }
  }

  getActiveBossForBar() {
    const aliveCmd = this.commandEnemies.filter((e) => e.alive);
    if (!aliveCmd.length) return null;
    const totalHp = aliveCmd.reduce((acc, e) => acc + e.hp, 0);
    const totalMax = aliveCmd.reduce((acc, e) => acc + e.maxHp, 0);
    return {
      name: `II SS Command Group (${aliveCmd.length} Heavy Armor Left)`,
      hp: totalHp,
      maxHp: totalMax,
    };
  }

  getCurrentObjectiveText() {
    const phase = this.cfg.phases[this.phaseIndex];
    if (!phase) return 'Victory!';
    if (this.phaseIndex === 0) {
      const pct = Math.round((this.sectorState.farm?.progress || 0) * 100);
      return `Phase 1/3: Capture Oktyabrskiy Farm (${pct}%)`;
    }
    if (this.phaseIndex === 1) {
      const farm = this.sectorState.farm;
      const pct = Math.round((farm?.progress || 0) * 100);
      if (farm && farm.progress <= 0.05) {
        return '🚨 VILLAGE LOST! Retake Oktyabrskiy Village to Resume!';
      }
      if (farm && farm.owner !== 'soviet') {
        return `⚠️ VILLAGE CONTESTED (${pct}%) — HOLD PAUSED!`;
      }
      const rem = Math.max(0, Math.ceil((phase.holdDuration || 110) - this.phase2HoldElapsed));
      return `Phase 2/3: Hold Oktyabrskiy Village (${rem}s) · Defend HQ`;
    }
    const aliveCmd = this.commandEnemies.filter((e) => e.alive).length;
    if (aliveCmd > 0) {
      return `Phase 3/3: Destroy II SS Command Armor (${aliveCmd} left) & Seize Hill 252.2`;
    }
    const pct = Math.round((this.sectorState.hill?.progress || 0) * 100);
    if (this.summitHoldHighlight) {
      return `🏆 Ridge Cleared! Hold Hill 252.2 Summit (${pct}% / 100%)`;
    }
    return `Phase 3/3: Secure Hill 252.2 Summit (${pct}%)`;
  }

  /**
   * Main per-frame Historic Battle update.
   * Returns `{ status: 'ongoing' | 'victory' | 'defeat_hq', radioEvent }`.
   */
  update(dt, { playerPos, playerRadius, enemies, callbacks }) {
    if (!this.active) return { status: 'ongoing' };

    this.battleTime += dt;
    this.phaseTime += dt;
    this._hqAlertCooldown = Math.max(0, this._hqAlertCooldown - dt);
    this.hqUnderFireTimer = Math.max(0, this.hqUnderFireTimer - dt);

    // 1. Strategic Defeat Check & Live HQ Threat Monitor
    if (this.world.hqPost && !this.world.hqPost.alive) {
      this.active = false;
      return { status: 'defeat_hq' };
    }
    this.hqThreatEnemy = null;
    if (this.world.hqPost && this.world.hqPost.alive) {
      const hx = this.world.hqPost.x;
      const hz = this.world.hqPost.z;
      let nearestThreat = null;
      let nearestD = 50;
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.pos.x - hx, e.pos.z - hz);
        if (d < nearestD) {
          nearestD = d;
          nearestThreat = e;
        }
      }
      this.hqThreatEnemy = nearestThreat;
      this.hqUnderAttack = !!nearestThreat || this.hqUnderFireTimer > 0;
    } else {
      this.hqUnderAttack = false;
    }

    // Light-assist auto-HQ intercept: ONLY divisions currently left on PUSH FRONT peel up to 2 nearby tanks;
    // divisions explicitly ordered to RALLY TO KV-2 or DEFEND HQ strictly obey the player!
    for (const a of this.allies) a.hqIntercept = false;
    if (this.hqThreatEnemy) {
      const eligible = this.allies
        .filter((a) => a.alive && !a.isStatic && a.stance === 'push')
        .sort((a, b) => a.pos.distanceTo(this.hqThreatEnemy.pos) - b.pos.distanceTo(this.hqThreatEnemy.pos));
      for (let k = 0; k < Math.min(2, eligible.length); k++) {
        eligible[k].hqIntercept = true;
      }
    }

    // 2. Drain scheduled phase events (time-based OR player proximity-triggered!)
    for (const ev of this.scheduledEvents) {
      const proxTriggered = ev.triggerPlayerX !== undefined && playerPos.x <= ev.triggerPlayerX;
      if (!ev.fired && (this.phaseTime >= ev.time || proxTriggered)) {
        ev.fired = true;
        ev.run({ playerPos, enemies });
      }
    }

    // 3. Update all Soviet Allied Combat Units (passing active strikes, stance & HQ threat!)
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const a = this.allies[i];
      if (!a.alive) {
        this.allies.splice(i, 1);
        continue;
      }
      a.update(dt, {
        world: this.world,
        playerPos,
        enemies,
        allies: this.allies,
        sectors: Object.values(this.sectorState),
        combat: this.combat,
        sfx: this.sfx,
        enemyStrikes: this.enemyStrikes,
        allyStance: this.allyStance,
        hqThreat: this.hqThreatEnemy,
        phaseIndex: this.phaseIndex,
      });
    }

    // 4. Update Enemy Off-Map Artillery & Ju-87G Stuka Strikes
    this._updateEnemyStrikes(dt, { playerPos, playerRadius, callbacks });

    // 5. Sector Capture & Phase Progression Logic
    this._updateSectorCapture('farm', dt, playerPos, enemies);
    this._updateSectorCapture('hill', dt, playerPos, enemies);

    // Check Phase 1 -> Phase 2 (Oktyabrskiy Village captured!)
    if (this.phaseIndex === 0) {
      const farm = this.sectorState.farm;
      if (farm && farm.progress >= 1) {
        this.stats.phasesCompleted = 1;
        this.combat.spawnPickup(farm.x + 5, farm.z - 4, 'repair', false);
        this.combat.spawnPickup(farm.x - 5, farm.z + 4, 'super_he', false);
        this._beginPhase(1, enemies);
      }
    }
    // Check Phase 2 -> Phase 3 (Tug-of-War Village Hold: countdown ONLY ticks while Soviet forces hold Oktyabrskiy Village!)
    else if (this.phaseIndex === 1) {
      const phase2 = this.cfg.phases[1];
      const farm = this.sectorState.farm;
      const villageHeld = farm && farm.owner === 'soviet' && farm.progress >= 0.72;
      if (villageHeld) {
        this.phase2HoldElapsed += dt;
        if (farm.progress >= 0.9) this._villageThreatWarned = false;
      } else if (farm && farm.progress < 0.6 && !this._villageThreatWarned) {
        this._villageThreatWarned = true;
        if (this.sfx && this.sfx.playBossWarning) this.sfx.playBossWarning();
        if (this.voice) this.voice.play('village_lost');
        this.pushRadio(
          '🦊 COMRADE VIXEN · OKTYABRSKIY VILLAGE OVERRUN!',
          'German panzers are recapturing Oktyabrskiy Village! Hold countdown PAUSED—drive them out to resume the offensive!',
          5.6,
          { speaker: 'comrade_vixen', urgent: true }
        );
      }

      const latestWaveDelay = (phase2.enemyWaves || []).reduce((m, w) => Math.max(m, w.delay || 0), 0);
      const allEnemyWavesSpawned = this.phaseTime >= latestWaveDelay + 4;
      const aliveCounter = enemies.filter((e) => e.alive && e.objectiveTag === 'phase2_counter').length;
      if (
        villageHeld &&
        (this.phase2HoldElapsed >= (phase2.holdDuration || 110) ||
          (allEnemyWavesSpawned && aliveCounter === 0))
      ) {
        this.stats.phasesCompleted = 2;
        this._beginPhase(2, enemies);
      }
    }
    // Check Phase 3 -> Mid-Phase II SS Reserve Counter-Push & VICTORY
    else if (this.phaseIndex === 2) {
      const phase3 = this.cfg.phases[2];
      const hill = this.sectorState.hill;

      // Trigger II SS Heavy Reserve Counter-Push at 50% Command Group casualties OR Hill >= 40% cap OR 45s!
      if (!this.commandReserveSpawned && phase3 && phase3.commandReserveWave) {
        const aliveCmdNow = this.commandEnemies.filter((e) => e.alive).length;
        const halfDown = this.initialCommandCount > 0 && aliveCmdNow <= Math.floor(this.initialCommandCount * 0.5);
        const hillThreatened = hill && hill.progress >= 0.4;
        if (halfDown || hillThreatened || this.phaseTime >= 45) {
          this.commandReserveSpawned = true;
          const rw = phase3.commandReserveWave;
          if (this.sfx && this.sfx.playBossWarning) this.sfx.playBossWarning();
          if (rw.radio) this.pushRadio(rw.radio.sender, rw.radio.text, 6.0);
          for (const u of rw.units || []) {
            this.spawnEnemy({ ...u, phaseTag: 'phase3_reserve' }, enemies);
          }
        }
      }

      // FINITE PHASE 3 OFF-MAP GERMAN RESERVES: Once Soviet forces breach west of the AT Ditch,
      // II SS commits up to `maxTotalUnits` (12 tanks across 4 waves every 20s), then STOPS with a radio callout!
      const flood = phase3?.desperateFlood;
      const ditchX = this.cfg.map?.atDitchNav?.x;
      if (flood && ditchX !== undefined) {
        if (!this.ditchBreached) {
          const alliesPast = this.allies.filter((a) => a.alive && a.pos.x < ditchX - 5).length;
          if (playerPos.x < ditchX - 5 || alliesPast >= 2) {
            this.ditchBreached = true;
            this.desperateWaveTimer = 5.0;
            this.desperateStrikeTimer = 12.0;
            if (this.sfx && this.sfx.playBossWarning) this.sfx.playBossWarning();
            if (this.voice) this.voice.play('ditch_breach');
            this.pushRadio(
              '🦊 COMRADE VIXEN · II SS RESERVES COMMITTING!',
              'We crossed the Anti-Tank Ditch! II SS is throwing its remaining local panzer reserves onto Hill 252.2—hold the ridge and break them!',
              6.0,
              { speaker: 'comrade_vixen', urgent: true }
            );
          }
        } else {
          const maxTotal = flood.maxTotalUnits || 12;
          const remainingBudget = Math.max(0, maxTotal - this.desperateSpawnedUnits);

          if (remainingBudget > 0) {
            this.desperateWaveTimer -= dt;
            if (this.desperateWaveTimer <= 0) {
              this.desperateWaveTimer = flood.intervalSec || 20;
              const aliveAxis = enemies.filter((e) => e.alive).length;
              const cap = flood.maxActiveAxis || 20;
              if (aliveAxis < cap) {
                const pool = flood.pools[this.desperateWaveIdx % flood.pools.length];
                this.desperateWaveIdx++;
                const spawnCount = Math.min(pool.length, remainingBudget, cap - aliveAxis);
                const [tx, tz] = flood.target || [-104, -36];
                for (let k = 0; k < spawnCount; k++) {
                  const zOff = (k - (spawnCount - 1) * 0.5) * 14;
                  this.spawnEnemy(
                    {
                      type: pool[k],
                      x: flood.spawnX || -142,
                      z: tz + zOff,
                      yaw: Math.PI / 2,
                      sectorTarget: [tx + (k % 2) * 8, tz + zOff * 0.5],
                      alerted: true,
                      unlimitedEngageRange: true,
                      phaseTag: 'phase3_flood',
                    },
                    enemies
                  );
                }
                this.desperateSpawnedUnits += spawnCount;

                if (this.desperateSpawnedUnits >= maxTotal) {
                  this.desperateExhaustedAnnounced = true;
                  if (this.voice) this.voice.play('reserves_done');
                  if (flood.exhaustedRadio) {
                    this.pushRadio(
                      `🦊 COMRADE VIXEN · ${flood.exhaustedRadio.sender.replace(/^[^\w]+/, '')}`,
                      flood.exhaustedRadio.text,
                      6.2,
                      { speaker: 'comrade_vixen', urgent: false }
                    );
                  }
                } else {
                  this.pushRadio(
                    `⚠️ Western Ridge Reserve (Wave ${this.desperateWaveIdx}/${flood.pools.length})`,
                    `II SS Kampfgruppe (${spawnCount} panzers) cresting the western ridge toward Hill 252.2!`,
                    4.4
                  );
                }
              }
            }
          }

          const maxStrikes = flood.maxTotalStrikes || 3;
          if (this.desperateStrikesFired < maxStrikes && remainingBudget > 0) {
            this.desperateStrikeTimer -= dt;
            if (this.desperateStrikeTimer <= 0) {
              this.desperateStrikeTimer = flood.strikeIntervalSec || 28;
              this.desperateStrikesFired++;
              const pt = this._pickEnemyStrikeTarget('cluster', playerPos);
              if (this.desperateStrikesFired % 2 === 1) {
                if (this.voice) this.voice.play('stuka');
                this.pushRadio('🦊 COMRADE VIXEN · Luftwaffe Alert!', '✈️ Desperate Ju-87G Stuka dive over Hill 252.2!', 4.6, {
                  speaker: 'comrade_vixen',
                  urgent: true,
                });
                this._launchGermanStuka(pt);
              } else {
                if (this.voice) this.voice.play('artillery');
                this.pushRadio('🦊 COMRADE VIXEN · Artillery Incoming!', '💥 German 15cm defensive barrage slamming our spearhead!', 4.6, {
                  speaker: 'comrade_vixen',
                  urgent: true,
                });
                this._launchGermanArtillery(pt);
              }
            }
          }
        }
      }

      const aliveCmd = this.commandEnemies.filter((e) => e.alive).length;
      const cmdReserveDone = !phase3?.commandReserveWave || this.commandReserveSpawned;
      const floodBudgetDone = !flood || (this.ditchBreached && this.desperateSpawnedUnits >= (flood.maxTotalUnits || 12));
      const aliveRidgeThreats = enemies.filter((e) => {
        if (!e.alive) return false;
        if (e.phaseTag === 'phase3_flood' || e.phaseTag === 'phase3_reserve') return true;
        if (hill && Math.hypot(e.pos.x - hill.x, e.pos.z - hill.z) <= hill.radius + 18) return true;
        return false;
      }).length;

      const allRidgeCleared = aliveCmd === 0 && cmdReserveDone && floodBudgetDone && aliveRidgeThreats === 0;
      this.summitHoldHighlight = !!(allRidgeCleared && hill && hill.progress < 1);

      if (this.summitHoldHighlight && !this.summitHoldCued && hill.progress < 0.96) {
        this.summitHoldCued = true;
        if (this.voice) this.voice.play('hold_summit');
        this.pushRadio(
          '🦊 COMRADE VIXEN · HOLD HILL 252.2!',
          'All German armor on the ridge is neutralized! Move onto Hill 252.2 and hold the summit until capture reaches 100%!',
          6.4,
          { speaker: 'comrade_vixen', urgent: false, immediate: true }
        );
      }

      if (aliveCmd === 0 && cmdReserveDone && hill && hill.progress >= 1) {
        this.summitHoldHighlight = false;
        this.stats.phasesCompleted = 3;
        this.active = false;
        return { status: 'victory' };
      }
    }

    // 6. Radio queue pacing
    let radioEvent = null;
    if (this._radioActiveTimer > 0) {
      this._radioActiveTimer -= dt;
    } else if (this._radioQueue.length > 0) {
      radioEvent = this._radioQueue.shift();
      this._radioActiveTimer = radioEvent.duration;
    }

    return { status: 'ongoing', radioEvent };
  }

  _updateSectorCapture(secId, dt, playerPos, enemies) {
    const sec = this.sectorState[secId];
    if (!sec) return;
    // Hill 252.2 only begins capturing during Phase 3 so the layered ridge fight & SS Reserve matter!
    if (secId === 'hill' && this.phaseIndex < 2) {
      sec.owner = 'axis';
      this.world.setSectorVisual(secId, 'axis', 0);
      return;
    }
    const r2 = sec.radius * sec.radius;

    let sovietScore = 0;
    const pdx = playerPos.x - sec.x;
    const pdz = playerPos.z - sec.z;
    if (pdx * pdx + pdz * pdz <= r2) sovietScore += 2.2;
    for (const a of this.allies) {
      if (!a.alive) continue;
      const dx = a.pos.x - sec.x;
      const dz = a.pos.z - sec.z;
      if (dx * dx + dz * dz <= r2) sovietScore += 0.9;
    }

    let axisScore = 0;
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = e.pos.x - sec.x;
      const dz = e.pos.z - sec.z;
      if (dx * dx + dz * dz <= r2) axisScore += e.isCommandUnit ? 2.5 : 1.1;
    }

    // Hill 252.2 captures deliberately slowly (~48-65s capped even with an allied swarm!)
    // so all 4 finite II SS reserve waves arrive and contest the summit before victory;
    // once all Command units & 12/12 ridge reserves are destroyed, speed up uncontested cleanup ~2x!
    const isHill = secId === 'hill';
    const baseClearRate = isHill
      ? Math.min(0.021, 0.011 + Math.min(sovietScore, 4.0) * 0.0024)
      : 0.14 + sovietScore * 0.045;
    const clearRate = isHill && this.summitHoldHighlight ? baseClearRate * 2.0 : baseClearRate;
    const contestedRate = isHill ? 0.007 : 0.06;

    if (sovietScore > 0 && axisScore === 0) {
      sec.progress = Math.min(1, sec.progress + dt * clearRate);
    } else if (sovietScore > axisScore * 1.4 && axisScore < 2.0) {
      sec.progress = Math.min(1, sec.progress + dt * contestedRate);
    } else if (isHill && axisScore > sovietScore && sec.progress > 0) {
      // German reserve panzers cresting Hill 252.2 can push capture back if left unchallenged!
      const hillDrain = Math.min(0.018, 0.006 + (axisScore - sovietScore) * 0.004);
      sec.progress = Math.max(0, sec.progress - dt * hillDrain);
    } else if (secId === 'farm' && this.phaseIndex === 1 && axisScore > sovietScore) {
      // Phase 2 Tug-of-War: unopposed German panzers actively drain & recapture Oktyabrskiy Village!
      const drainRate = 0.068 + (axisScore - sovietScore) * 0.028;
      sec.progress = Math.max(0, sec.progress - dt * drainRate);
    }

    let owner = 'axis';
    if (secId === 'farm' && this.phaseIndex === 1) {
      // In Phase 2, keep Soviet control while >= 72% & not overwhelmed; drop to contested/axis as Germans push in!
      if (sec.progress >= 0.72 && axisScore <= sovietScore * 1.15) owner = 'soviet';
      else if (sec.progress <= 0.05) owner = 'axis';
      else owner = 'contested';
    } else {
      owner =
        sec.progress >= 1 ? 'soviet' : sovietScore > 0 || sec.progress > 0.08 ? 'contested' : 'axis';
    }
    sec.owner = owner;
    this.world.setSectorVisual(secId, owner, sec.progress);
  }
}
