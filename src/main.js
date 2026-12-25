import * as THREE from 'three';
import { GameScene } from './engine/scene.js';
import { KV2FoxTank } from './models/kv2Fox.js';
import { ForestWorld, STAGE_CONFIGS } from './world/forest.js';
import { CombatSystem } from './gameplay/combat.js';
import { SupportSystem, getEnemyKillSupportPoints, LIGHT_ALLY_CALIBER_MULT } from './gameplay/supportSystem.js';
import { EnemyEntity, ENEMY_SPECS, resolveEnemyDirectionalHit } from './models/enemies.js';
import { SoundEngine } from './audio/sfx.js';
import { MusicManager } from './audio/music.js';
import { GameHUD } from './ui/hud.js';
import { TouchController } from './ui/touchControls.js';

const BEST_SCORE_KEY = 'bashful_kv2_best_score_v1';

class BashfulKV2Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.gameScene = new GameScene(this.canvas);
    this.sfx = new SoundEngine();
    this.music = new MusicManager();
    this.world = new ForestWorld(this.gameScene.scene);
    this.combat = new CombatSystem(this.gameScene.scene, this.sfx);
    this.support = new SupportSystem(this.gameScene.scene, this.combat, this.sfx);
    this.hud = new GameHUD();
    this.hud.setMusicMutedIcon(this.music.muted);
    this.touchSupportPointerId = null;

    this.player = new KV2FoxTank();
    this.gameScene.scene.add(this.player.root);

    // Game mode & progression state
    this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'garage' | 'victory' | 'gameover'
    this.stageIndex = 0;
    this.maxLives = 3;
    this.lives = this.maxLives;
    this.score = 0;
    this.stageStartScore = 0;
    this.stageStartKills = 0;
    this.stageStartTrees = 0;
    this.stageStartBuffs = { superHe: 0, espressoTimer: 0, shield: false };
    this.bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    this.hud.setBestScore(this.bestScore);
    this.scrapStars = 0;
    this.totalKills = 0;
    this.combo = 1;
    this.comboTimer = 0;

    this.upgrades = { loader: 0, armor: 0, engine: 0, heCharge: 0 };

    // Player physics & combat state
    this.debugGodMode = false;
    this.playerPos = new THREE.Vector3();
    this.playerYaw = Math.PI;
    this.playerSpeed = 0;
    this.playerRadius = 2.05;
    this.hp = 140;
    this.maxHp = 140;
    this.reloadTimer = 0;
    this.wasReloading = false;
    this.exhaustTimer = 0;
    this.ricochetToastCd = 0;
    this.enemyArmorToastCd = 0;
    this.allyRicochetSfxCd = 0;

    // Buffs
    this.buffs = {
      superHe: 0,
      espressoTimer: 0,
      shield: false,
    };

    // Controls
    this.keys = new Set();
    this.aimMode = 'hull'; // 'hull' | 'keys' | 'mouse' | 'touch'
    this.mouseGround = new THREE.Vector3();
    this.touch = new TouchController({
      onFirePress: () => {
        this._unlockAudio();
        if (this.mode === 'playing') {
          this._tryFirePlayer();
        }
      },
      onCenterTurret: () => {
        this._unlockAudio();
        if (this.mode === 'playing') {
          this.aimMode = 'hull';
          this.hud.showBanner('Turret Re-Centered (Hull-Lock)', 1400);
        }
      },
    });

    // Enemies & Stage Spawning
    this.enemies = [];
    this.boss = null;
    this.bossSpawned = false;
    this.ambushTimer = 5.5;
    this.stageClearDelay = 0;

    this.clock = 0;
    this.lastFrame = performance.now();

    this._bindEvents();
    const urlParams = new URLSearchParams(window.location.search);
    const screenParam = urlParams.get('screen');
    const stageParam = Number(urlParams.get('stage'));
    if (screenParam === 'garage') {
      this._loadStage(0, true);
      this.scrapStars = 8;
      this.mode = 'garage';
      this.hud.showScreen('garage');
      this._refreshGarageUI();
    } else if (screenParam === 'victory') {
      this._loadStage(4, true);
      this.mode = 'victory';
      this.hud.renderEndScreen({
        victory: true,
        score: 88450,
        kills: 64,
        trees: 112,
        best: Math.max(this.bestScore, 88450),
      });
      this.hud.showScreen('victory');
    } else if (stageParam >= 1 && stageParam <= STAGE_CONFIGS.length) {
      this.stageIndex = stageParam - 1;
      this.lives = this.maxLives;
      this._snapshotStageStart();
      this.mode = 'playing';
      this._loadStage(this.stageIndex, true);
      const px = urlParams.get('px');
      const pz = urlParams.get('pz');
      if (px !== null && pz !== null && !Number.isNaN(Number(px)) && !Number.isNaN(Number(pz))) {
        this.playerPos.set(Number(px), 0, Number(pz));
        this.player.root.position.copy(this.playerPos);
      }
      const hqPts = Number(urlParams.get('hqpts'));
      if (hqPts > 0 && !Number.isNaN(hqPts)) {
        this.support.addPoints(hqPts, false);
      }
      if (urlParams.get('god') === '1') {
        this.debugGodMode = true;
      }
      if (urlParams.get('boss') === '1') {
        for (const op of this.world.outposts) {
          if (op.alive) this.world.destroyOutpost(op);
        }
        this._spawnStageBoss();
      }
      this.hud.showScreen('playing');
    } else {
      this._setupTitleShowcase();
    }
    requestAnimationFrame((now) => this._loop(now));
  }

  _unlockAudio() {
    this.sfx.unlock();
    this.music.unlock(this.sfx.ctx);
  }

  _toggleMusic() {
    this._unlockAudio();
    const muted = this.music.toggleMute();
    this.hud.setMusicMutedIcon(muted);
    if (this.mode === 'playing' || this.mode === 'paused') {
      this.hud.showBanner(muted ? '🎵 Music: OFF' : '🎵 Music: ON', 1500);
    }
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      this._unlockAudio();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (e.code === 'Escape') {
        if (this.mode === 'playing' && this.support.isTargeting()) {
          this.support.cancelTargeting();
          this.hud.showBanner('Support targeting cancelled — turret control restored.', 1600);
          return;
        }
        if (this.mode === 'playing') this.setPaused(true);
        else if (this.mode === 'paused') this.setPaused(false);
      } else if (e.code === 'KeyP') {
        if (this.mode === 'playing') this.setPaused(true);
        else if (this.mode === 'paused') this.setPaused(false);
      } else if (e.code === 'KeyM') {
        if (this.mode === 'playing' || this.mode === 'paused') {
          this._toggleMusic();
        }
      }

      if (this.mode === 'playing') {
        if (e.code === 'Digit1' || e.code === 'Numpad1') {
          this._triggerSupportSlot(1);
        } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
          this._triggerSupportSlot(2);
        } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
          this._triggerSupportSlot(3);
        }
        if (e.code === 'KeyJ' || e.code === 'KeyK') {
          this.aimMode = 'keys';
        }
        if (e.code === 'KeyR' || e.code === 'KeyL') {
          this.aimMode = 'hull';
          this.hud.showBanner('Turret Re-Centered (Hull-Lock)', 1400);
        }
        if (e.code === 'Space') {
          this._tryFirePlayer();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Suppress right-click context menu on canvas so RMB cleanly cancels Foxhole HQ targeting!
    this.canvas.addEventListener('contextmenu', (e) => {
      if (this.mode === 'playing') e.preventDefault();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.mode !== 'playing') return;
      // Mobile touch Il-2 drag targeting
      if (this.touchSupportPointerId !== null && e.pointerId === this.touchSupportPointerId && this.support.isTargeting()) {
        e.preventDefault();
        const pt = this.gameScene.screenToGround(e.clientX, e.clientY);
        if (pt) this.support.updateTargetingCursor(pt);
        return;
      }
      // Ignore touch pointers and never hijack mobile Touch UI with synthetic mouse events!
      if (e.pointerType === 'touch' || this.touch.active) return;
      const pt = this.gameScene.screenToGround(e.clientX, e.clientY);
      if (!pt) return;
      if (this.support.isTargeting()) {
        // Mouse controls Foxhole HQ support cursor instead of turning KV-2 turret!
        this.support.updateTargetingCursor(pt);
        return;
      }
      this.mouseGround.copy(pt);
      this.aimMode = 'mouse';
      this.touch.aimActive = false;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this._unlockAudio();
      if (this.mode !== 'playing') return;

      // Mobile touch battlefield tap / drag while Foxhole HQ support targeting is active
      if (e.pointerType === 'touch' || this.touch.active) {
        if (!this.support.isTargeting()) return;
        e.preventDefault();
        const pt = this.gameScene.screenToGround(e.clientX, e.clientY);
        if (!pt) return;
        if (this.support.targetingMode === 'il2_start') {
          this.touchSupportPointerId = e.pointerId;
          this.support.handleTouchIl2DragStart(pt);
        } else {
          const res = this.support.handleTargetingClick(pt);
          if (res && res.launched && res.type) {
            this.music.playSupportStinger(res.type, this.sfx.ctx);
          }
          if (res && res.message) this.hud.showBanner(res.message, 2800);
        }
        return;
      }

      // Desktop PC: Right-click cancels Foxhole HQ targeting and restores turret control!
      if (e.button === 2) {
        if (this.support.isTargeting()) {
          e.preventDefault();
          this.support.cancelTargeting();
          this.hud.showBanner('Support targeting cancelled — turret control restored.', 1600);
        }
        return;
      }

      if (e.button === 0) {
        const pt = this.gameScene.screenToGround(e.clientX, e.clientY);
        if (this.support.isTargeting()) {
          if (pt) {
            const res = this.support.handleTargetingClick(pt);
            if (res && res.launched && res.type) {
              this.music.playSupportStinger(res.type, this.sfx.ctx);
            }
            if (res && res.launched && res.message) this.hud.showBanner(res.message, 2800);
          }
          return;
        }
        if (pt) {
          this.mouseGround.copy(pt);
          this.aimMode = 'mouse';
          this.touch.aimActive = false;
        }
        this._tryFirePlayer();
      }
    });

    const endTouchSupportDrag = (e) => {
      if (this.touchSupportPointerId === null || e.pointerId !== this.touchSupportPointerId) return;
      this.touchSupportPointerId = null;
      const pt = this.gameScene.screenToGround(e.clientX, e.clientY);
      const res = this.support.handleTouchIl2DragEnd(pt);
      if (res && res.launched && res.type) {
        this.music.playSupportStinger(res.type, this.sfx.ctx);
      }
      if (res && res.message) this.hud.showBanner(res.message, 2800);
    };
    window.addEventListener('pointerup', endTouchSupportDrag);
    window.addEventListener('pointercancel', endTouchSupportDrag);

    // Foxhole HQ HUD buttons ([1], [2], [3]) & Cancel button (stopPropagation avoids canvas click-through!)
    for (const slot of [1, 2, 3]) {
      const btn = document.getElementById(`fhq-btn-${slot}`);
      if (btn) {
        btn.addEventListener('pointerdown', (e) => e.stopPropagation());
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this._unlockAudio();
          if (this.mode === 'playing') this._triggerSupportSlot(slot);
        });
      }
    }
    const cancelBtn = document.getElementById('btn-cancel-support');
    if (cancelBtn) {
      cancelBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      cancelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.support.cancelTargeting()) {
          this.hud.showBanner('Support targeting cancelled.', 1500);
        }
      });
    }

    // UI Buttons
    document.getElementById('btn-start').addEventListener('click', () => {
      this._unlockAudio();
      this.startNewCampaign();
    });
    const btnPause = document.getElementById('btn-pause');
    btnPause.addEventListener('pointerdown', (e) => e.stopPropagation());
    btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.mode === 'playing') this.setPaused(true);
    });
    const btnMute = document.getElementById('btn-mute');
    btnMute.addEventListener('pointerdown', (e) => e.stopPropagation());
    btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      this._unlockAudio();
      const muted = this.sfx.toggleMute();
      this.hud.setMutedIcon(muted);
    });
    const btnMusic = document.getElementById('btn-music');
    if (btnMusic) {
      btnMusic.addEventListener('pointerdown', (e) => e.stopPropagation());
      btnMusic.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleMusic();
      });
    }
    document.getElementById('btn-resume').addEventListener('click', () => this.setPaused(false));
    document.getElementById('btn-restart-stage').addEventListener('click', () => {
      this._unlockAudio();
      this.score = this.stageStartScore;
      this.totalKills = this.stageStartKills;
      this.world.treesToppledCount = this.stageStartTrees;
      this.combo = 1;
      this.comboTimer = 0;
      this.buffs = { ...this.stageStartBuffs };
      this.mode = 'playing';
      this.music.setPaused(false);
      this._loadStage(this.stageIndex, true);
      this.hud.showScreen('playing');
    });
    document.getElementById('btn-quit-title').addEventListener('click', () => this._returnToTitle());
    document.getElementById('btn-next-stage').addEventListener('click', () => {
      this._unlockAudio();
      this.stageIndex++;
      this._snapshotStageStart();
      this.mode = 'playing';
      this._loadStage(this.stageIndex, false);
      this.hud.showScreen('playing');
    });
    document.getElementById('btn-retry-stage').addEventListener('click', () => {
      this._unlockAudio();
      this._retryCurrentStage();
    });
    document.getElementById('btn-play-again').addEventListener('click', () => {
      this._unlockAudio();
      this.startNewCampaign();
    });
    document.getElementById('btn-end-title').addEventListener('click', () => this._returnToTitle());
  }

  _setupTitleShowcase() {
    this._loadStage(0, true);
    this.mode = 'title';
    this.hud.showScreen('title');
  }

  _returnToTitle() {
    this.sfx.updateEngine(0, false);
    this.music.setPaused(false);
    this.music.fadeOutAndStop(0.6);
    this.touch.resetInputs();
    this.support.cancelTargeting();
    this._setupTitleShowcase();
  }

  setPaused(paused) {
    this.mode = paused ? 'paused' : 'playing';
    this.hud.showScreen(this.mode);
    this.music.setPaused(paused);
    if (paused) {
      this.sfx.updateEngine(0, false);
      this.touch.resetInputs();
      this.support.cancelTargeting();
    }
  }

  _snapshotStageStart() {
    this.stageStartScore = this.score;
    this.stageStartKills = this.totalKills;
    this.stageStartTrees = this.world.treesToppledCount;
    this.stageStartBuffs = {
      superHe: this.buffs.superHe,
      espressoTimer: this.buffs.espressoTimer,
      shield: this.buffs.shield,
    };
  }

  _retryCurrentStage() {
    if (this.lives <= 0) {
      this.startNewCampaign();
      return;
    }
    // Reset score & stats earned during the failed attempt while keeping all prior-level upgrades & power-ups!
    this.score = this.stageStartScore;
    this.totalKills = this.stageStartKills;
    this.world.treesToppledCount = this.stageStartTrees;
    this.combo = 1;
    this.comboTimer = 0;
    this.buffs = { ...this.stageStartBuffs };

    this.mode = 'playing';
    this._loadStage(this.stageIndex, true);
    this.hud.showScreen('playing');
    this.hud.showBanner(
      `🦊 Bashful Fox found a replacement KV-2 and rolls out again! (${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left)`,
      4200
    );
  }

  startNewCampaign() {
    this.stageIndex = 0;
    this.lives = this.maxLives;
    this.score = 0;
    this.scrapStars = 0;
    this.totalKills = 0;
    this.world.treesToppledCount = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.upgrades = { loader: 0, armor: 0, engine: 0, heCharge: 0 };
    this.buffs = { superHe: 0, espressoTimer: 0, shield: false };
    this._snapshotStageStart();

    this.mode = 'playing';
    this._loadStage(0, true);
    this.hud.showScreen('playing');
    this.hud.showBanner('Stage 1: Sunlit Pine Glade — Clear all 3 Critter Outposts!', 3200);
  }

  _getReloadDuration() {
    const base = 2.15 * Math.pow(0.85, this.upgrades.loader);
    return this.buffs.espressoTimer > 0 ? base * 0.5 : base;
  }

  _getTopSpeed() {
    // Balanced Heavy Juggernaut (~35% weightier than arcade car speed)
    return 7.4 + this.upgrades.engine * 0.95;
  }

  _getTurnRate() {
    return 1.32 + this.upgrades.engine * 0.16;
  }

  _getShellDamage(isSuperHE) {
    const base = 95 + this.upgrades.heCharge * 22;
    return isSuperHE ? Math.round(base * 1.45) : base;
  }

  _getSplashRadius(isSuperHE) {
    const base = 4.6 + this.upgrades.heCharge * 0.65;
    return isSuperHE ? base * 1.45 : base;
  }

  _clearEnemies() {
    for (const e of this.enemies) {
      this.gameScene.scene.remove(e.root);
    }
    this.enemies = [];
    this.boss = null;
    this.bossSpawned = false;
    this.bossHalfHpWaveSpawned = false;
  }

  _triggerSupportSlot(slot) {
    const initialPt = this.aimMode === 'mouse' ? this.mouseGround : this.playerPos;
    const res = this.support.triggerSlot(slot, this.playerPos, this.world, initialPt);
    const isEnteringTarget = res && (res.action === 'target_il2' || res.action === 'target_katyusha');
    if (res && res.message && !isEnteringTarget) {
      this.hud.showBanner(res.message, res.ok ? 3200 : 1800);
    }
    if (res && res.ok && res.action === 'bt7') {
      this.player.triggerHappyReaction();
      this.sfx.playFoxYip('happy');
      this.music.playSupportStinger('bt7', this.sfx.ctx);
    }
  }

  _loadStage(index, fullHeal) {
    this._clearEnemies();
    this.combat.clear();
    this.support.resetForStage();
    this.touchSupportPointerId = null;

    const cfg = this.world.buildStage(index);
    this.gameScene.applyBiomeLighting(cfg);
    this.player.setNightMode(cfg.isTwilight);

    this.maxHp = 140 + this.upgrades.armor * 35;
    if (fullHeal) {
      this.hp = this.maxHp;
    } else {
      // Generous between-stage field repair (+50% max HP)
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.5));
    }

    this.playerPos.set(cfg.playerStart.x, 0, cfg.playerStart.z);
    this.playerYaw = cfg.playerStart.yaw;
    this.playerSpeed = 0;
    this.player.turretYaw = 0;
    this.aimMode = 'hull';
    this.reloadTimer = 0;
    this.wasReloading = false;
    this.ambushTimer = 14.0;
    this.stageClearDelay = 0;

    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.player.setShieldVisible(this.buffs.shield);

    // Preposition ALL stage defenders (outpost garrisons, patrols, static emplacements & Karl-Gerät!)
    // so enemies exist naturally on the battlefield instead of popping out of thin air!
    this.alertedGroups = new Set();
    this.karlAwakened = false;
    for (const def of cfg.prepositionedEnemies) {
      this._spawnEnemy(def.type, def.x, def.z, {
        yaw: def.yaw,
        alerted: false,
        groupId: def.groupId,
        alertRadius: def.alertRadius,
        patrolRoute: def.patrolRoute,
        patrolStartIndex: def.patrolStartIndex,
        patrolSpeed: def.patrolSpeed,
        isStarFortCore: def.isStarFortCore,
        guaranteedPickup: def.guaranteedPickup,
      });
    }

    // Pre-placed persistent tactical loot crates (e.g. Stage 4 Central Kill-Zone Supply Cache!)
    if (cfg.staticPickups) {
      for (const sp of cfg.staticPickups) {
        this.combat.spawnPickup(sp.x, sp.z, sp.type, true);
      }
    }

    if (this.mode === 'playing') {
      this.music.setPaused(false);
      this.music.playRandomPatrol(this.sfx.ctx);
      const hint =
        cfg.id === 2
          ? `${cfg.title} — Pick off the outer outposts before ambushing the Armored Convoy!`
          : cfg.id === 3
            ? `${cfg.title} — Raid the Central Supply Cache & Crush Both Pockets!`
            : cfg.isStarFort
              ? `${cfg.title} — Breach the 5-Bastion Star Fort & Watch for 600mm Karl-Gerät!`
              : `${cfg.title} — Clear ${cfg.outposts.length} Fortified Outposts!`;
      this.hud.showBanner(hint, 3600);
    }
  }

  _awakenStarFortKarl() {
    if (this.karlAwakened || !this.world.stage || !this.world.stage.isStarFort) return;
    const karl = this.enemies.find((e) => e.alive && e.isStarFortCore);
    if (!karl) return;
    this.karlAwakened = true;
    karl.alerted = true;
    this.sfx.playBossWarning();
    this.hud.showBanner('⚠️ 600mm KARL-GERÄT TRACKING FROM STAR FORT CENTER!', 4200);
  }

  _alertGroup(groupId, customLabel = null) {
    if (!groupId) return;
    const firstAlert = !this.alertedGroups.has(groupId);
    this.alertedGroups.add(groupId);

    for (const e of this.enemies) {
      if (e.alive && e.groupId === groupId) {
        e.alerted = true;
      }
    }
    let linkedLabel = customLabel;
    for (const op of this.world.outposts) {
      if (op.groupId === groupId) {
        op.triggered = true;
        if (!linkedLabel && op.groupLabel) linkedLabel = op.groupLabel;
      }
    }

    if (firstAlert && linkedLabel) {
      const isPocket = groupId === 'pocket_west' || groupId === 'pocket_east';
      const isConvoy = groupId === 's3_convoy';
      this.hud.showBanner(
        isPocket
          ? `⚠️ ${linkedLabel} ALERTED — Both Outposts Responding!`
          : isConvoy
            ? `⚠️ WINTER ARMORED CONVOY ALERTED — Full Column Engaging!`
            : `${linkedLabel} Alerted!`,
        3600
      );
    }

    // In Stage 5 Star Fort, attacking any bastion corner wakes the central 600mm Karl-Gerät!
    if (this.world.stage && this.world.stage.isStarFort && groupId.startsWith('sf_') && groupId !== 'sf_center') {
      this._awakenStarFortKarl();
    }
  }

  _spawnEnemy(type, x, z, options = {}) {
    const stageScale = 1 + this.stageIndex * 0.14;
    const enemy = new EnemyEntity(type, x, z, stageScale, options);
    this.gameScene.scene.add(enemy.root);
    this.enemies.push(enemy);
    return enemy;
  }

  /**
   * Spawns a mobile reinforcement vehicle just outside a border road entry point
   * so it naturally drives onto the map from the forest edge!
   * ALL static emplacements are strictly barred from mid-stage edge spawning.
   */
  _spawnEdgeReinforcement(type, preferredEntryIndex = null, extraOptions = {}) {
    if (!ENEMY_SPECS[type] || ENEMY_SPECS[type].isStatic) return null;
    const entries = this.world.stage.entryPoints;
    const ep =
      preferredEntryIndex !== null
        ? entries[preferredEntryIndex % entries.length]
        : entries[Math.floor(Math.random() * entries.length)];

    // Start 5 units outside the map edge and drive smoothly inward through the road gap
    const dirX = Math.sign(ep.targetX - ep.x);
    const dirZ = Math.sign(ep.targetZ - ep.z);
    const startX = ep.x - dirX * 5;
    const startZ = ep.z - dirZ * 5;

    return this._spawnEnemy(type, startX, startZ, {
      yaw: ep.yaw,
      alerted: true,
      entryTarget: new THREE.Vector3(ep.targetX, 0, ep.targetZ),
      ...extraOptions,
    });
  }

  _tryFirePlayer() {
    if (this.reloadTimer > 0) return;

    const isSuperHE = this.buffs.superHe > 0;
    if (isSuperHE) this.buffs.superHe--;

    this.reloadTimer = this._getReloadDuration();
    this.wasReloading = true;

    const muzzlePos = this.player.getMuzzleWorldPosition();
    const aimDir = this.player.getTurretWorldDirection();
    const targetDist =
      this.aimMode === 'mouse'
        ? Math.hypot(this.mouseGround.x - muzzlePos.x, this.mouseGround.z - muzzlePos.z)
        : 22;

    this.combat.firePlayerShell(muzzlePos, aimDir, {
      damage: this._getShellDamage(isSuperHE),
      splashRadius: this._getSplashRadius(isSuperHE),
      isSuperHE,
      targetDist,
    });

    this.player.triggerFireRecoil();
    this.gameScene.addShake(isSuperHE ? 0.8 : 0.5, 0.24);
  }

  _addScore(basePts) {
    const gained = Math.round(basePts * this.combo);
    this.score += gained;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      this.hud.setBestScore(this.bestScore);
    }
    return gained;
  }

  _bumpCombo() {
    this.combo = Math.min(5, this.combo + 1);
    this.comboTimer = 5.5;
  }

  _damageEnemy(enemy, amount, hitInfo = null) {
    if (!enemy.alive) return { killed: false, bounced: false, zone: 'none', mult: 1, finalDamage: 0, tier: 'none' };
    if (enemy.groupId) {
      this._alertGroup(enemy.groupId);
    }

    const hit = resolveEnemyDirectionalHit(enemy, amount, hitInfo);
    if (hit.bounced) {
      if (this.allyRicochetSfxCd <= 0) {
        this.sfx.playRicochet();
        this.allyRicochetSfxCd = 0.45;
      }
      return { killed: false, bounced: true, zone: hit.zone, mult: 0, finalDamage: 0, tier: hit.tier };
    }

    const finalDmg = hit.finalDamage;
    const actualDmg = Math.min(Math.max(0, enemy.hp), finalDmg);
    const isOffMapSupport = hitInfo && hitInfo.sourceKind === 'top';
    // Only direct combat damage (KV-2 cannon / BT-7 escorts) generates Boss HQ points —
    // prevents Il-2 & Katyusha strikes from self-refunding back-to-back air/rocket spam!
    if (enemy.isBoss && actualDmg > 0 && !isOffMapSupport) {
      this.support.addBossDamagePoints(actualDmg);
    }
    const killed = enemy.takeDamage(finalDmg);

    // Boss 50% HP dramatic reinforcement wave (2 fresh bodyguard escorts rushing from flanking roads!)
    if (enemy.isBoss && enemy.alive && !this.bossHalfHpWaveSpawned && enemy.hp <= enemy.maxHp * 0.5) {
      this._spawnBossHalfHpWave();
    }

    // Clear floating armor feedback for player 152mm HE shots & Boss deck/roof armor resistance!
    if (hitInfo && hitInfo.sourceKind === 'he152' && hit.tier !== 'none' && this.enemyArmorToastCd <= 0) {
      if (hit.zone === 'rear') {
        this.hud.spawnCallout(`FLANK REAR! -${finalDmg}`, -5, 'normal');
        this.enemyArmorToastCd = 0.5;
      } else if (hit.zone === 'front' && (hit.tier === 'heavy' || hit.tier === 'super')) {
        this.hud.spawnCallout(`ENEMY FRONT (-${finalDmg})`, -5, 'glancing');
        this.enemyArmorToastCd = 0.6;
      }
    } else if (isOffMapSupport && hit.mult < 1.0 && this.enemyArmorToastCd <= 0) {
      const label = enemy.type === 'boss_ratte' ? 'NAVAL DECK ARMOR!' : 'BOSS ROOF ARMOR!';
      this.hud.spawnCallout(`${label} (${Math.round(hit.mult * 100)}%)`, -6, 'glancing');
      this.enemyArmorToastCd = 1.4;
    }

    if (killed) {
      this.support.addPoints(getEnemyKillSupportPoints(enemy.type, enemy.isBoss));
      this.gameScene.scene.remove(enemy.root);
      const bigBoom = enemy.isBoss || enemy.isStarFortCore;
      this.combat.spawnExplosion(enemy.pos, bigBoom ? 2.2 : 1.15, bigBoom);
      this.gameScene.addShake(bigBoom ? 1.2 : 0.45, bigBoom ? 0.55 : 0.2);

      this.totalKills++;
      const pts = this._addScore(enemy.score);
      this._bumpCombo();
      this.player.triggerHappyReaction();
      if (this.combo >= 2 || bigBoom) {
        this.sfx.playFoxYip('happy');
      }

      if (enemy.isBoss) {
        this.hud.spawnCallout(`BOSS DEFEATED! +${pts}`);
        this.sfx.playVictory();
        const isFinalStage = this.stageIndex >= STAGE_CONFIGS.length - 1;
        if (isFinalStage) {
          this.music.playFinalVictory(this.sfx.ctx);
        } else {
          this.music.playInterstageVictory(this.sfx.ctx);
        }
        this.stageClearDelay = 2.4;
        // Clear remaining minions nicely
        for (const other of this.enemies) {
          if (other.alive && !other.isBoss) {
            other.alive = false;
            this.gameScene.scene.remove(other.root);
            this.combat.spawnExplosion(other.pos, 0.85, false);
          }
        }
      } else if (enemy.isStarFortCore) {
        this.hud.spawnCallout(`600mm KARL-GERÄT SILENCED! +${pts}`, -8, 'ricochet');
        this.combat.spawnPickup(enemy.pos.x - 1.8, enemy.pos.z, 'super_he', true);
        this.combat.spawnPickup(enemy.pos.x + 1.8, enemy.pos.z, 'repair', true);
      } else {
        this.hud.spawnCallout(`+${pts}`);
        // Pickup drop chance (Opel Supply Trucks guarantee a Honey-Berry Health Box;
        // Boss escorts favor Honey-Berry repair crates when KV-2 HP < 60%!)
        if (enemy.type === 'opel_supply') {
          this.combat.spawnPickup(enemy.pos.x, enemy.pos.z, 'repair');
        } else if (enemy.guaranteedPickup || Math.random() < 0.38) {
          const escortRepairBias = enemy.isBossEscort && this.hp < this.maxHp * 0.6 && Math.random() < 0.75;
          this.combat.spawnPickup(enemy.pos.x, enemy.pos.z, escortRepairBias ? 'repair' : null);
        }
      }
    }
    return { killed, bounced: false, zone: hit.zone, mult: hit.mult, finalDamage: finalDmg, tier: hit.tier };
  }

  _damageOutpost(op, amount) {
    if (!op.alive) return;
    if (op.groupId) {
      this._alertGroup(op.groupId, op.groupLabel);
    }
    op.hp -= amount;
    op.hitFlash = 0.25;
    if (op.hp <= 0) {
      this.world.destroyOutpost(op);
      this.support.addPoints(12);
      this.combat.spawnExplosion(new THREE.Vector3(op.x, 0.6, op.z), 1.65, true);
      this.gameScene.addShake(0.95, 0.38);
      const pts = this._addScore(400);
      this._bumpCombo();
      this.player.triggerHappyReaction();
      this.sfx.playFoxYip('happy');
      this.hud.spawnCallout(`OUTPOST CLEARED! +${pts}`, -6);

      // Guaranteed field pickup from every cleared outpost (guarantees Honey-Berry Health Box when damaged!)
      const outpostLootType = this.hp < this.maxHp * 0.68 ? 'repair' : null;
      this.combat.spawnPickup(op.x, op.z, outpostLootType);

      // Check if all outposts are cleared -> AWAKEN STAGE BOSS!
      const remaining = this.world.outposts.filter((o) => o.alive).length;
      if (remaining === 0 && !this.bossSpawned) {
        this._spawnStageBoss();
      }
    }
  }

  _spawnStageBoss() {
    this.bossSpawned = true;
    this.bossHalfHpWaveSpawned = false;
    const bCfg = this.world.stage.boss;
    // Stage Boss drives dramatically onto the battlefield from the North forest border road!
    this.boss = this._spawnEnemy(bCfg.type, bCfg.x, bCfg.z - 5, {
      yaw: 0,
      alerted: true,
      entryTarget: new THREE.Vector3(bCfg.targetX, 0, bCfg.targetZ),
    });

    // Spawn Initial Escort Detachment flanking the Boss in a clean V/wedge formation!
    const escorts = bCfg.escorts || [];
    const half = this.world.stage.mapHalfSize - 6;
    const isRatte = bCfg.type === 'boss_ratte';
    const baseLat = isRatte ? 12.2 : Math.max(8.5, this.boss.radius + 5.2);
    escorts.forEach((escType, idx) => {
      const isOddTrail = idx === escorts.length - 1 && escorts.length % 2 === 1;
      const rank = Math.floor(idx / 2); // 0 = inner wingmen, 1 = outer flankers
      const side = idx % 2 === 0 ? -1 : 1;
      const lat = isOddTrail ? 0 : baseLat + rank * (isRatte ? 6.2 : 4.2);
      const startX = Math.max(-half, Math.min(half, bCfg.x + side * lat));
      const startZ = bCfg.z - (isOddTrail ? 13.5 : 7.5 + rank * 6.0);
      const targetX = Math.max(-half, Math.min(half, bCfg.targetX + side * (lat * 0.92)));
      const targetZ = bCfg.targetZ - (isOddTrail ? 9.5 : 2.5 + rank * 5.0);
      const screenLat = isRatte ? 13.5 + rank * 5.0 : 9.5 + rank * 3.8;
      const screenFwd = rank === 0 ? 3.5 : -6.0;

      this._spawnEnemy(escType, startX, startZ, {
        yaw: 0,
        alerted: true,
        entryTarget: new THREE.Vector3(targetX, 0, targetZ),
        escortTarget: this.boss,
        escortSlot: { side, lat: screenLat, fwd: screenFwd },
        isBossEscort: true,
      });
    });

    this.sfx.playBossWarning();
    this.music.playRandomBoss(this.sfx.ctx);
    const escortSuffix = escorts.length > 0 ? ` + ${escorts.length} ESCORTS` : '';
    this.hud.showBanner(`⚠️ BOSS ROLLING IN${escortSuffix}: ${bCfg.name}!`, 4600);
  }

  _spawnBossHalfHpWave() {
    if (this.bossHalfHpWaveSpawned || !this.boss || !this.boss.alive) return;
    this.bossHalfHpWaveSpawned = true;
    const bCfg = this.world.stage.boss;
    const wave = bCfg.halfHpWave || [];
    if (wave.length === 0) return;

    const entries = this.world.stage.entryPoints || [];
    const isRatte = bCfg.type === 'boss_ratte';
    const flankIndices = entries.length >= 3 ? [1, 2] : [0, 0];

    wave.forEach((escType, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const epIdx = flankIndices[idx % flankIndices.length];
      this._spawnEdgeReinforcement(escType, epIdx, {
        escortTarget: this.boss,
        escortSlot: {
          side,
          lat: isRatte ? 15.0 : 11.0,
          fwd: 4.5,
        },
        isBossEscort: true,
      });
    });

    this.sfx.playBossWarning();
    this.hud.showBanner(`⚠️ BOSS AT 50% — ${wave.length} REINFORCEMENT ESCORTS RUSHING IN!`, 4200);
  }

  /**
   * Directional WWII KV-2 armor model!
   * - Front armor (75mm sloped glacis): IMMUNE to small-caliber 20mm rounds, strongly resists medium AT/75mm.
   * - Side armor: Strong vs small caliber, moderate vs medium/heavy.
   * - Rear engine deck: Vulnerable weak spot!
   * - Top deck: Thin vs arcing Owl mortars (dodge the red ring!).
   */
  _damagePlayer(hitInfo) {
    if (this.mode !== 'playing') return { bounced: false };

    const { damage, caliber, caliberLabel, originPos, isMortar } =
      typeof hitInfo === 'number'
        ? { damage: hitInfo, caliber: 'medium', caliberLabel: 'Shell', originPos: this.playerPos, isMortar: false }
        : hitInfo;

    // Determine impact facing relative to KV-2 hull orientation
    let zone = 'front';
    if (isMortar || caliber === 'top') {
      zone = 'top';
    } else {
      const toShooterX = originPos.x - this.playerPos.x;
      const toShooterZ = originPos.z - this.playerPos.z;
      const len = Math.hypot(toShooterX, toShooterZ) || 1;
      const fwdX = Math.sin(this.playerYaw);
      const fwdZ = Math.cos(this.playerYaw);
      const dot = (toShooterX / len) * fwdX + (toShooterZ / len) * fwdZ;

      if (dot >= 0.62) zone = 'front';
      else if (dot <= -0.62) zone = 'rear';
      else zone = 'side';
    }

    const armorLvl = this.upgrades.armor;
    const armorFactor = Math.max(0.65, 1 - armorLvl * 0.1);
    let finalDamage = damage;
    let bounced = false;
    let calloutText = '';
    let calloutVariant = 'normal';

    if (caliber === 'small') {
      if (zone === 'front') {
        bounced = true;
        finalDamage = 0;
        calloutText = `RICOCHET! (${caliberLabel} Front)`;
        calloutVariant = 'ricochet';
      } else if (zone === 'side') {
        if (armorLvl >= 2) {
          bounced = true;
          finalDamage = 0;
          calloutText = `RICOCHET! (${caliberLabel} Side)`;
          calloutVariant = 'ricochet';
        } else {
          finalDamage = Math.max(1, Math.round(damage * 0.28 * armorFactor));
          calloutText = `GLANCING SIDE (-${finalDamage})`;
          calloutVariant = 'glancing';
        }
      } else {
        finalDamage = Math.max(2, Math.round(damage * 1.0 * armorFactor));
        calloutText = `REAR HIT! (-${finalDamage})`;
        calloutVariant = 'crit';
      }
    } else if (caliber === 'medium') {
      if (zone === 'front') {
        finalDamage = Math.max(2, Math.round(damage * 0.36 * armorFactor));
        calloutText = `FRONT ARMOR! (-${finalDamage})`;
        calloutVariant = 'glancing';
      } else if (zone === 'side') {
        finalDamage = Math.max(4, Math.round(damage * 0.78 * armorFactor));
      } else {
        finalDamage = Math.round(damage * 1.35 * armorFactor);
        calloutText = `REAR PENETRATION! (-${finalDamage})`;
        calloutVariant = 'crit';
      }
    } else if (caliber === 'heavy') {
      if (zone === 'front') {
        finalDamage = Math.max(5, Math.round(damage * 0.6 * armorFactor));
        calloutText = `GLACIS HIT (-${finalDamage})`;
        calloutVariant = 'glancing';
      } else if (zone === 'side') {
        finalDamage = Math.round(damage * 1.0 * armorFactor);
      } else {
        finalDamage = Math.round(damage * 1.35 * armorFactor);
        calloutText = `REAR PENETRATION! (-${finalDamage})`;
        calloutVariant = 'crit';
      }
    } else {
      // Top-down mortar hit
      finalDamage = Math.round(damage * armorFactor);
      calloutText = `ROOF HIT! (-${finalDamage})`;
      calloutVariant = 'crit';
    }

    if (bounced) {
      this.sfx.playRicochet();
      this.player.triggerRicochetReaction();
      if (this.ricochetToastCd <= 0) {
        this.hud.spawnCallout(calloutText, -4, calloutVariant);
        this.ricochetToastCd = 0.55;
      }
      return { bounced: true };
    }

    if (this.buffs.shield) {
      this.buffs.shield = false;
      this.player.setShieldVisible(false);
      this.hud.spawnCallout('ACORN SHIELD BLOCKED!', -4, 'ricochet');
      this.sfx.playPickup();
      return { bounced: true };
    }

    if (this.debugGodMode) {
      return { bounced: false };
    }
    this.hp = Math.max(0, this.hp - finalDamage);
    this.support.addPlayerDamagedPoints(finalDamage);
    this.player.triggerDamageReaction();
    this.sfx.playFoxYip('eep');
    this.gameScene.addShake(zone === 'rear' ? 0.65 : 0.42, 0.22);

    if (calloutText && this.ricochetToastCd <= 0) {
      this.hud.spawnCallout(calloutText, -4, calloutVariant);
      this.ricochetToastCd = 0.45;
    }

    if (this.hp <= 0) {
      this.lives = Math.max(0, this.lives - 1);
      this.mode = 'gameover';
      this.sfx.updateEngine(0, false);
      this.music.fadeOutAndStop(0.8);
      this.touch.resetInputs();
      this.combat.spawnExplosion(this.playerPos, 1.8, false);
      this.hud.renderEndScreen({
        victory: false,
        canRetryStage: this.lives > 0,
        livesLeft: this.lives,
        stageNumber: this.stageIndex + 1,
        score: this.lives > 0 ? this.stageStartScore : this.score,
        kills: this.totalKills,
        trees: this.world.treesToppledCount,
        best: this.bestScore,
      });
      this.hud.showScreen('gameover');
    }
    return { bounced: false };
  }

  _applyPickup(pk) {
    this.player.triggerHappyReaction();
    this.sfx.playFoxYip('happy');
    this.hud.spawnCallout(pk.label);

    if (pk.type === 'repair') {
      this.hp = Math.min(this.maxHp, this.hp + 35);
    } else if (pk.type === 'super_he') {
      this.buffs.superHe += 3;
    } else if (pk.type === 'espresso') {
      this.buffs.espressoTimer = 10;
    } else if (pk.type === 'shield') {
      this.buffs.shield = true;
      this.player.setShieldVisible(true);
    }
  }

  _openGarageOrVictory() {
    this.sfx.updateEngine(0, false);
    this.touch.resetInputs();
    if (this.stageIndex >= STAGE_CONFIGS.length - 1) {
      this.mode = 'victory';
      this.hud.renderEndScreen({
        victory: true,
        score: this.score,
        kills: this.totalKills,
        trees: this.world.treesToppledCount,
        best: this.bestScore,
      });
      this.hud.showScreen('victory');
      return;
    }

    // Award Scrap Stars based on stage clear + score!
    const earnedStars = 4 + Math.min(5, Math.floor(this.score / 1200));
    this.scrapStars += earnedStars;
    this.mode = 'garage';
    this.hud.showScreen('garage');
    this._refreshGarageUI();
  }

  _refreshGarageUI() {
    const stageName = STAGE_CONFIGS[this.stageIndex].shortName.toUpperCase();
    this.hud.renderGarage(stageName, this.scrapStars, this.upgrades, (item, cost) => {
      if (this.scrapStars < cost || this.upgrades[item.id] >= item.maxLevel) return;
      this.scrapStars -= cost;
      this.upgrades[item.id]++;
      if (item.id === 'armor') {
        this.maxHp = 140 + this.upgrades.armor * 35;
        this.hp = this.maxHp;
      }
      this.sfx.playPickup();
      this._refreshGarageUI();
    });
  }

  _updatePlaying(dt) {
    if (this.ricochetToastCd > 0) {
      this.ricochetToastCd = Math.max(0, this.ricochetToastCd - dt);
    }
    if (this.enemyArmorToastCd > 0) {
      this.enemyArmorToastCd = Math.max(0, this.enemyArmorToastCd - dt);
    }
    if (this.allyRicochetSfxCd > 0) {
      this.allyRicochetSfxCd = Math.max(0, this.allyRicochetSfxCd - dt);
    }

    // 1. Player Movement (Hefty, planted 52-ton WWII KV-2 inertia & tracked traction)
    const keyThrottle =
      (this.keys.has('ArrowUp') || this.keys.has('KeyW') ? 1 : 0) -
      (this.keys.has('ArrowDown') || this.keys.has('KeyS') ? 1 : 0);
    const keySteer =
      (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0) -
      (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0);

    const throttle = keyThrottle !== 0 ? keyThrottle : this.touch.throttle;
    const steer = keySteer !== 0 ? keySteer : this.touch.steer;

    const topSpd = this._getTopSpeed();
    const targetSpeed =
      throttle > 0 ? topSpd * throttle : throttle < 0 ? topSpd * 0.52 * throttle : 0;
    const accelRate = Math.abs(throttle) > 0.02 ? 5.6 : 8.6;
    this.playerSpeed += (targetSpeed - this.playerSpeed) * Math.min(1, accelRate * dt);

    const turnRate = this._getTurnRate();
    const reverseFlip = this.playerSpeed < -0.8 ? -1 : 1;
    this.playerYaw += steer * turnRate * reverseFlip * dt;

    this.playerPos.x += Math.sin(this.playerYaw) * this.playerSpeed * dt;
    this.playerPos.z += Math.cos(this.playerYaw) * this.playerSpeed * dt;

    // Collisions + crushing destructible forest trees, fences, sandbags, barricades & Czech hedgehogs!
    this.world.resolveTankCollisions(this.playerPos, this.playerRadius);
    let hitMetalBarrier = false;
    const crushed = this.world.crushEnvironmentAt(
      this.playerPos.x,
      this.playerPos.z,
      this.playerRadius + 0.35,
      (tx, tz, c, isMetal) => {
        if (isMetal) {
          hitMetalBarrier = true;
          this.combat.spawnRamSparks(new THREE.Vector3(tx, 0.85, tz));
        }
        this.combat.spawnWoodDebris(tx, tz, c);
      }
    );
    if (crushed > 0) {
      this.playerSpeed *= hitMetalBarrier ? 0.85 : 0.92; // Extra weighty crunch through steel hedgehogs!
      if (hitMetalBarrier) this.sfx.playMetalCrunch();
      else this.sfx.playTreeCrunch();
      this.gameScene.addShake(hitMetalBarrier ? 0.28 : 0.18, 0.12);
    }

    // Stamp mud/snow tank tracks & diesel exhaust puffs
    if (Math.abs(this.playerSpeed) > 0.45) {
      this.world.stampTankTracks(this.playerPos, this.playerYaw);
    }
    this.exhaustTimer -= dt;
    if (this.exhaustTimer <= 0) {
      this.exhaustTimer = Math.abs(this.playerSpeed) > 1.2 ? 0.16 : 0.44;
      const rearX = this.playerPos.x - Math.sin(this.playerYaw) * 2.15;
      const rearZ = this.playerPos.z - Math.cos(this.playerYaw) * 2.15;
      this.combat.spawnExhaustPuff(new THREE.Vector3(rearX, 1.5, rearZ));
    }

    // 2. Turret Aiming (Weightier KV-2 turret traverse!)
    if (this.touch.aimActive) {
      this.aimMode = 'touch';
    }
    let touchTurretError = 0;
    const turretSpeed = 1.75 + this.upgrades.engine * 0.24;
    if (this.aimMode === 'hull') {
      // Gently align to hull forward
      let diff = -this.player.turretYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.turretYaw += Math.max(-turretSpeed * dt, Math.min(turretSpeed * dt, diff));
    } else if (this.aimMode === 'keys') {
      const tInput = (this.keys.has('KeyJ') ? 1 : 0) - (this.keys.has('KeyK') ? 1 : 0);
      this.player.turretYaw += tInput * turretSpeed * dt;
    } else if (this.aimMode === 'mouse') {
      const worldTargetYaw = Math.atan2(
        this.mouseGround.x - this.playerPos.x,
        this.mouseGround.z - this.playerPos.z
      );
      let desiredLocal = worldTargetYaw - this.playerYaw;
      while (desiredLocal > Math.PI) desiredLocal -= Math.PI * 2;
      while (desiredLocal < -Math.PI) desiredLocal += Math.PI * 2;
      let delta = desiredLocal - this.player.turretYaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      this.player.turretYaw += Math.max(-turretSpeed * 1.4 * dt, Math.min(turretSpeed * 1.4 * dt, delta));
    } else if (this.aimMode === 'touch') {
      // Stabilized compass aim: holds exact world direction regardless of hull turns!
      let desiredLocal = this.touch.aimWorldYaw - this.playerYaw;
      while (desiredLocal > Math.PI) desiredLocal -= Math.PI * 2;
      while (desiredLocal < -Math.PI) desiredLocal += Math.PI * 2;
      let delta = desiredLocal - this.player.turretYaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const step = Math.max(-turretSpeed * 1.45 * dt, Math.min(turretSpeed * 1.45 * dt, delta));
      this.player.turretYaw += step;
      touchTurretError = Math.abs(delta - step);
    }

    // Hold Space, manual FIRE button, OR pull Right Aim Stick into outer fire ring (once aligned!)
    const stickAutoFire = this.touch.aimFireActive && touchTurretError < 0.28;
    if ((this.keys.has('Space') || this.touch.fireHeld || stickAutoFire) && this.reloadTimer <= 0) {
      this._tryFirePlayer();
      if (stickAutoFire && navigator.vibrate) {
        try { navigator.vibrate(18); } catch (_) {}
      }
    }

    // 3. Reload & Buff Timers
    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - dt);
      if (this.reloadTimer === 0 && this.wasReloading) {
        this.wasReloading = false;
        this.sfx.playReloadReady();
      }
    }

    if (this.buffs.espressoTimer > 0) {
      this.buffs.espressoTimer = Math.max(0, this.buffs.espressoTimer - dt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }

    // Sync KV-2 visual transform & Bashful Fox animations
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.player.update(dt, this.playerSpeed, throttle, steer);
    this.sfx.updateEngine(this.playerSpeed / topSpd, true);

    // Update 3D aim reticle & diegetic reload ring
    const aimDir = this.player.getTurretWorldDirection();
    if (this.aimMode === 'mouse') {
      this.gameScene.reticleGroup.position.set(this.mouseGround.x, 0.08, this.mouseGround.z);
    } else {
      this.gameScene.reticleGroup.position.set(
        this.playerPos.x + aimDir.x * 16,
        0.08,
        this.playerPos.z + aimDir.z * 16
      );
    }
    const reloadRatio = 1 - this.reloadTimer / this._getReloadDuration();
    this.gameScene.updateReloadRing(this.playerPos.x, this.playerPos.z, reloadRatio, this.buffs.superHe > 0);
    this.touch.updateReloadUI(reloadRatio, this.buffs.superHe > 0);

    // 4. Localized outpost strongpoint alerts (plus Stage 3 Convoy, Stage 4 2-outpost pockets & Stage 5 Karl-Gerät!)
    for (const op of this.world.outposts) {
      if (!op.alive || op.triggered) continue;
      const d = Math.hypot(this.playerPos.x - op.x, this.playerPos.z - op.z);
      if (d < (op.alertRadius || 28)) {
        this._alertGroup(op.groupId, op.groupLabel);
      }
    }

    // Mobile reinforcements drive in naturally from map-edge border roads when enemy count drops low
    const activeNonBoss = this.enemies.filter((e) => e.alive && !e.isBoss).length;
    if (!this.bossSpawned && activeNonBoss < 3) {
      this.ambushTimer -= dt;
      if (this.ambushTimer <= 0) {
        this.ambushTimer = 18.0 + Math.random() * 8.0;
        const pool = this.world.stage.reinforcementPool;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        this._spawnEdgeReinforcement(pick);
        this.hud.showBanner('Axis Reinforcement Entering from Forest Edge!', 3600);
      }
    }

    // 5. Update Enemies & Resolve Tank-to-Tank Collisions + 52-ton KV-2 Ramming!
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        this.enemies.splice(i, 1);
        continue;
      }
      e.update(
        dt,
        this.playerPos,
        this.world,
        this.combat,
        (type) => {
          if (this.enemies.length < 5) {
            this._spawnEdgeReinforcement(type);
          }
        },
        this.support.allies
      );

      // Prevent tank-to-tank clipping & apply heavy KV-2 ram damage to small vehicles!
      const dx = e.pos.x - this.playerPos.x;
      const dz = e.pos.z - this.playerPos.z;
      const minD = e.radius + this.playerRadius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const overlap = minD - d;
        const nx = dx / d;
        const nz = dz / d;

        // Ramming crush damage when 52-ton KV-2 slams into light/medium foes!
        const spd = Math.abs(this.playerSpeed);
        if (e.ramCooldown <= 0 && spd >= 0.9 && !e.isBoss) {
          const contactPos = new THREE.Vector3(
            this.playerPos.x + nx * this.playerRadius,
            0.9,
            this.playerPos.z + nz * this.playerRadius
          );
          if (e.weightClass === 'light') {
            const ramDmg = Math.round(28 + spd * 5.2); // ~65 dmg at cruise -> crushes Scout Cars in 1-2 solid hits!
            e.ramCooldown = 0.55;
            this.sfx.playMetalCrunch();
            this.combat.spawnRamSparks(contactPos);
            this.gameScene.addShake(0.32, 0.16);
            const ramRes = this._damageEnemy(e, ramDmg, { sourceKind: 'ram' });
            if (ramRes.killed) {
              this.hud.spawnCallout('RAM SQUASHED!', -8, 'ricochet');
            } else {
              this.hud.spawnCallout(`RAM CRUSH! -${ramDmg}`, -6);
            }
            // Knock light enemy car back on impact
            if (e.alive && e.speed > 0) {
              e.pos.x += nx * 1.65;
              e.pos.z += nz * 1.65;
              this.world.resolveTankCollisions(e.pos, e.radius);
              e.root.position.copy(e.pos);
            }
            this.playerSpeed *= 0.72;
          } else if (e.weightClass === 'medium' && spd >= 3.0) {
            const ramDmg = Math.round(14 + spd * 1.8);
            e.ramCooldown = 0.7;
            this.sfx.playMetalCrunch();
            this.combat.spawnRamSparks(contactPos);
            this.gameScene.addShake(0.28, 0.15);
            this._damageEnemy(e, ramDmg, { sourceKind: 'ram' });
            this.hud.spawnCallout(`RAM IMPACT! -${ramDmg}`, -6);
            this.playerSpeed *= 0.55;
          }
        }

        if (!e.alive) {
          this.enemies.splice(i, 1);
          continue;
        }

        if (e.speed === 0 || e.isBoss) {
          this.playerPos.x -= nx * overlap;
          this.playerPos.z -= nz * overlap;
        } else {
          e.pos.x += nx * overlap * 0.85;
          e.pos.z += nz * overlap * 0.85;
          this.playerPos.x -= nx * overlap * 0.15;
          this.playerPos.z -= nz * overlap * 0.15;
          e.root.position.copy(e.pos);
        }
        this.player.root.position.copy(this.playerPos);
      }
    }

    // Enemy-to-enemy separation
    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        if (!a.alive || !b.alive) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const minD = a.radius + b.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (minD - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          if (a.speed > 0) {
            a.pos.x -= nx * push;
            a.pos.z -= nz * push;
            a.root.position.copy(a.pos);
          }
          if (b.speed > 0) {
            b.pos.x += nx * push;
            b.pos.z += nz * push;
            b.root.position.copy(b.pos);
          }
        }
      }
    }

    // 6. Update Combat Projectiles, Particles & Pickups (including Allied BT-7 shells & enemy fire vs BT-7s!)
    this.combat.update(
      dt,
      this.world,
      this.playerPos,
      this.playerRadius,
      this.enemies,
      {
        onPlayerExplosion: (impact, shake) => this.gameScene.addShake(shake, 0.25),
        onDamageEnemy: (enemy, dmg, hitInfo) => this._damageEnemy(enemy, dmg, hitInfo),
        onDamageOutpost: (op, dmg) => this._damageOutpost(op, dmg),
        onDamagePlayer: (hitInfo) => this._damagePlayer(hitInfo),
        onLightArmorAlly: (ally, hitInfo) => {
          const mult = LIGHT_ALLY_CALIBER_MULT[hitInfo.caliber] ?? 1.0;
          const scaledDmg = Math.max(1, Math.round(hitInfo.damage * mult));
          const destroyed = ally.takeDamage(scaledDmg);
          if (destroyed) {
            this.combat.spawnExplosion(ally.pos, 1.0, false);
            this.hud.spawnCallout('BT-7 ESCORT LOST!', -6, 'glancing');
            if (!this.support.allies.some((a) => a && a.alive)) {
              this.music.fadeOutSupportStinger('bt7');
            }
          }
        },
        onPickup: (pk) => this._applyPickup(pk),
        onPlayerHit: () => this.player.triggerHappyReaction(),
        onMultiKill: (count) => {
          const bonus = this._addScore(count * 150);
          this.hud.spawnCallout(`DERP MULTI-KILL ×${count}! +${bonus}`, -8);
          this.sfx.playFoxYip('happy');
        },
      },
      this.support.allies
    );

    // 6b. Update Foxhole HQ Support System (Allied BT-7 Escort AI, Il-2M3 Strafes, Katyusha 20-Rocket Barrages!)
    this.support.update(dt, this.world, this.playerPos, this.playerRadius, this.enemies, this.gameScene.camera, {
      onDamageEnemy: (enemy, dmg, hitInfo) => this._damageEnemy(enemy, dmg, hitInfo),
      onDamageOutpost: (op, dmg) => this._damageOutpost(op, dmg),
      onSupportShake: (intensity, dur) => this.gameScene.addShake(intensity, dur),
    });

    // 7. Update Forest World & Camera
    this.world.update(dt, this.clock);
    this.gameScene.updateCamera(this.playerPos, aimDir.x, aimDir.z, dt);

    // 8. Stage Clear Countdown -> Field Garage / Victory
    if (this.stageClearDelay > 0) {
      this.stageClearDelay -= dt;
      if (this.stageClearDelay <= 0) {
        this._openGarageOrVictory();
      }
    }

    // 9. Update HUD & Live Minimap
    const outpostsLeft = this.world.outposts.filter((o) => o.alive).length;
    this.hud.updateStats({
      stageTitle: this.world.stage.title,
      outpostsLeft,
      boss: this.boss,
      lives: this.lives,
      maxLives: this.maxLives,
      score: this.score,
      combo: this.combo,
      hp: this.hp,
      maxHp: this.maxHp,
      reloadRatio,
      buffs: this.buffs,
      aimMode: this.aimMode,
      foxMood: this.player.foxMood,
    });
    this.hud.updateSupportHUD(this.support.getHudState(), this.touch.active);
    this.hud.drawMinimap(
      this.world,
      this.playerPos,
      this.playerYaw,
      this.playerYaw + this.player.turretYaw,
      this.enemies,
      this.combat.pickups,
      this.support.allies,
      this.support
    );
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.clock += dt;

    if (this.mode === 'playing') {
      this._updatePlaying(dt);
    } else if (this.mode === 'title') {
      // Atmospheric live 3D showcase orbit around Bashful Fox & KV-2 in the pine forest!
      this.player.turretYaw = Math.sin(this.clock * 0.55) * 0.65;
      this.player.update(dt, 0, 0, 0);
      this.world.update(dt, this.clock);
      this.gameScene.reticleGroup.visible = false;
      this.gameScene.reloadRing.group.visible = false;
      const orbitA = this.clock * 0.25;
      this.gameScene.camera.position.set(
        this.playerPos.x + Math.sin(orbitA) * 14,
        10.5,
        this.playerPos.z + Math.cos(orbitA) * 14
      );
      this.gameScene.camera.lookAt(this.playerPos.x, 2.2, this.playerPos.z);
    }

    if (this.mode === 'playing') {
      this.gameScene.reticleGroup.visible = !this.support.isTargeting();
      this.gameScene.reloadRing.group.visible = true;
    }

    this.gameScene.render();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__foxTankGame = new BashfulKV2Game();
});
