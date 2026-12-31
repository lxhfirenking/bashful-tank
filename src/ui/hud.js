/**
 * Manages the HUD, Fox Commander portrait animations, live 2D minimap radar,
 * floating callouts, Field Garage upgrades, and menus.
 */
export const UPGRADE_CATALOG = [
  {
    id: 'loader',
    name: 'Loader Crew',
    desc: 'Speeds up the 152mm howitzer reload by 15% per level.',
    baseCost: 2,
    maxLevel: 5,
  },
  {
    id: 'armor',
    name: 'Reinforced Armor',
    desc: 'Adds +35 Max HP, repairs hull, and improves directional armor deflection.',
    baseCost: 2,
    maxLevel: 5,
  },
  {
    id: 'engine',
    name: 'Diesel Engine Tune',
    desc: 'Increases top speed and hull/turret traverse agility.',
    baseCost: 2,
    maxLevel: 5,
  },
  {
    id: 'heCharge',
    name: '152mm HE Charge',
    desc: 'Boosts direct shell damage & splash blast radius.',
    baseCost: 3,
    maxLevel: 5,
  },
];

// Option L2: Stylized Soviet Tanker Helmet (Shlemofon) Bashful Fox Lives Icon
const FOX_LIFE_ICON_SVG = (isLost) => `
  <svg class="fox-life-icon${isLost ? ' is-lost' : ''}" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M14 26 L7 8 L25 18 Z" fill="#da6c2c" stroke="#362211" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M50 26 L57 8 L39 18 Z" fill="#da6c2c" stroke="#362211" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M32 15 C47 15 55 27 53 42 C51 52 43 57 32 57 C21 57 13 52 11 42 C9 27 17 15 32 15 Z" fill="#da6c2c" stroke="#362211" stroke-width="2.4"/>
    <path d="M11 33 C11 16 20 11 32 11 C44 11 53 16 53 33 C47 26 39 24 32 24 C25 24 17 26 11 33 Z" fill="#3a3f38" stroke="#1b1f1a" stroke-width="2.4"/>
    <path d="M23 13 L23 24 M32 11 L32 24 M41 13 L41 24" stroke="#5b6358" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="17" y="19" width="12" height="7.5" rx="3.2" fill="#9cd3e8" stroke="#c89e42" stroke-width="1.8"/>
    <rect x="35" y="19" width="12" height="7.5" rx="3.2" fill="#9cd3e8" stroke="#c89e42" stroke-width="1.8"/>
    <line x1="29" y1="22.8" x2="35" y2="22.8" stroke="#c89e42" stroke-width="2"/>
    <path d="M12 41 C19 36 26 38 32 43 C38 38 45 36 52 41 C50 51 42 56 32 56 C22 56 14 51 12 41 Z" fill="#faf0dc"/>
    <circle cx="23" cy="36" r="3.1" fill="#1b1411"/>
    <circle cx="41" cy="36" r="3.1" fill="#1b1411"/>
    <circle cx="24" cy="35" r="1.1" fill="#fff"/>
    <circle cx="42" cy="35" r="1.1" fill="#fff"/>
    <path d="M28 43.5 Q32 41.2 36 43.5 L32 48.5 Z" fill="#1b1411"/>
  </svg>`;

export class GameHUD {
  constructor() {
    this.hud = document.getElementById('hud');
    this.stageName = document.getElementById('stage-name');
    this.objectiveText = document.getElementById('objective-text');
    this.livesValue = document.getElementById('lives-value');
    this.scoreValue = document.getElementById('score-value');
    this.comboBadge = document.getElementById('combo-badge');

    this.bossBarWrap = document.getElementById('boss-bar-wrap');
    this.bossName = document.getElementById('boss-name');
    this.bossHpFill = document.getElementById('boss-hp-fill');
    this.hqBarWrap = document.getElementById('hq-bar-wrap');
    this.hqBarTitle = document.getElementById('hq-bar-title');
    this.hqHpFill = document.getElementById('hq-hp-fill');
    this.hqAlertBanner = document.getElementById('hq-alert-banner');
    this.cmdGroupBtns = Array.from(document.querySelectorAll('.cmd-grp-btn[data-ally-group]'));
    this.cmdOrderBtns = Array.from(document.querySelectorAll('.cmd-ord-btn[data-ally-order]'));
    this.cmdCntEls = {
      light: document.getElementById('cmd-cnt-light'),
      medium: document.getElementById('cmd-cnt-medium'),
      heavy: document.getElementById('cmd-cnt-heavy'),
      all: document.getElementById('cmd-cnt-all'),
    };
    this.cmdOrdEls = {
      light: document.getElementById('cmd-ord-light'),
      medium: document.getElementById('cmd-ord-medium'),
      heavy: document.getElementById('cmd-ord-heavy'),
    };
    this.radioDispatch = document.getElementById('radio-dispatch');
    this.radioAvatarWrap = document.getElementById('radio-avatar-wrap');
    this.radioAvatar = document.getElementById('radio-avatar');
    this.radioSender = document.getElementById('radio-sender');
    this.radioText = document.getElementById('radio-text');
    this.historicVictoryCommander = document.getElementById('historic-victory-commander');
    this.radioTimer = null;
    this.cinematicOverlay = document.getElementById('cinematic-overlay');
    this.cinematicCaption = document.getElementById('cinematic-caption');
    this.cinematicSkipBtn = document.getElementById('btn-cinematic-skip');
    this.briefingOverlay = document.getElementById('briefing-overlay');
    this.fhqLabel1 = document.getElementById('fhq-label-1');
    this.fhqCost1 = document.getElementById('fhq-cost-1');

    this.foxPortrait = document.getElementById('fox-portrait');
    this.foxMoodLabel = document.getElementById('fox-mood');
    this.hpText = document.getElementById('hp-text');
    this.hpFill = document.getElementById('hp-fill');
    this.reloadText = document.getElementById('reload-text');
    this.reloadFill = document.getElementById('reload-fill');

    this.buffHe = document.getElementById('buff-he');
    this.buffEspresso = document.getElementById('buff-espresso');
    this.buffShield = document.getElementById('buff-shield');
    this.aimModePill = document.getElementById('aim-mode-pill');

    this.calloutLayer = document.getElementById('callout-layer');
    this.calloutStagger = 0;
    this.bannerToast = document.getElementById('banner-toast');
    this.bannerTimer = null;

    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');

    this.titleOverlay = document.getElementById('title-overlay');
    this.titleBestScore = document.getElementById('title-best-score');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.garageOverlay = document.getElementById('garage-overlay');
    this.garageStageCleared = document.getElementById('garage-stage-cleared');
    this.garageStars = document.getElementById('garage-stars');
    this.upgradeGrid = document.getElementById('upgrade-grid');

    this.endOverlay = document.getElementById('end-overlay');
    this.endBadge = document.getElementById('end-badge');
    this.endTitle = document.getElementById('end-title');
    this.victoryFoxStage = document.getElementById('victory-fox-stage');
    this.endDesc = document.getElementById('end-desc');
    this.endScore = document.getElementById('end-score');
    this.endKills = document.getElementById('end-kills');
    this.endTrees = document.getElementById('end-trees');
    this.endBest = document.getElementById('end-best');
    this.btnRetryStage = document.getElementById('btn-retry-stage');
    this.btnPlayAgain = document.getElementById('btn-play-again');

    this._lastLivesKey = '';
    this.btnMute = document.getElementById('btn-mute');
    this.btnMusic = document.getElementById('btn-music');

    // Foxhole HQ Support HUD references
    this.fhqHud = document.getElementById('foxhole-hq-hud');
    this.fhqBarFill = document.getElementById('fhq-bar-fill');
    this.fhqBarOvercharge = document.getElementById('fhq-bar-overcharge');
    this.fhqPtsVal = document.getElementById('fhq-pts-val');
    this.fhqBtns = {
      1: document.getElementById('fhq-btn-1'),
      2: document.getElementById('fhq-btn-2'),
      3: document.getElementById('fhq-btn-3'),
    };
    this.fhqCdVeils = {
      1: document.getElementById('fhq-cd-1'),
      2: document.getElementById('fhq-cd-2'),
      3: document.getElementById('fhq-cd-3'),
    };
    this.fhqBt7Count = document.getElementById('fhq-bt7-count');
    this.supportTargetingPill = document.getElementById('support-targeting-pill');
    this.supportTargetingText = document.getElementById('support-targeting-text');
  }

  showScreen(mode) {
    this.hud.classList.toggle('hidden', mode !== 'playing' && mode !== 'paused');
    this.titleOverlay.classList.toggle('hidden', mode !== 'title');
    this.pauseOverlay.classList.toggle('hidden', mode !== 'paused');
    this.garageOverlay.classList.toggle('hidden', mode !== 'garage');
    if (this.briefingOverlay) {
      this.briefingOverlay.classList.toggle('hidden', mode !== 'briefing');
    }
    this.endOverlay.classList.toggle('hidden', mode !== 'victory' && mode !== 'gameover');
  }

  showRadioDispatch(sender, text, durationSec = 5.4, { speaker = null, urgent = false } = {}) {
    if (!this.radioDispatch) return;
    this.radioDispatch.classList.remove('speaker-papa_bear', 'speaker-comrade_vixen', 'speaker-urgent');

    const portraitMap = {
      papa_bear: { src: 'assets/portraits/papa_bear.jpg', alt: 'Papa Bear — 5th Guards HQ' },
      comrade_vixen: { src: 'assets/portraits/comrade_vixen.jpg', alt: 'Comrade Vixen — Guards Signals' },
    };
    const pInfo = speaker ? portraitMap[speaker] : null;
    if (this.radioAvatarWrap && this.radioAvatar) {
      if (pInfo) {
        this.radioAvatar.src = pInfo.src;
        this.radioAvatar.alt = pInfo.alt;
        this.radioAvatarWrap.classList.remove('hidden');
        this.radioDispatch.classList.add(`speaker-${speaker}`);
        if (urgent) this.radioDispatch.classList.add('speaker-urgent');
      } else {
        this.radioAvatarWrap.classList.add('hidden');
      }
    }

    this.radioSender.textContent = sender;
    this.radioText.textContent = text;
    this.radioDispatch.classList.remove('hidden');
    clearTimeout(this.radioTimer);
    this.radioTimer = setTimeout(() => {
      this.radioDispatch.classList.add('hidden');
    }, Math.round(durationSec * 1000));
  }

  hideRadioDispatch() {
    clearTimeout(this.radioTimer);
    if (this.radioDispatch) this.radioDispatch.classList.add('hidden');
  }

  showCinematicLetterbox(caption) {
    if (!this.cinematicOverlay) return;
    if (this.cinematicCaption) this.cinematicCaption.textContent = caption || '';
    document.body.classList.add('cinematic-active');
    this.cinematicOverlay.classList.remove('hidden');
    requestAnimationFrame(() => {
      this.cinematicOverlay.classList.add('active');
    });
  }

  hideCinematicLetterbox() {
    document.body.classList.remove('cinematic-active');
    if (!this.cinematicOverlay) return;
    this.cinematicOverlay.classList.remove('active');
    setTimeout(() => {
      if (this.cinematicOverlay && !this.cinematicOverlay.classList.contains('active')) {
        this.cinematicOverlay.classList.add('hidden');
      }
    }, 340);
  }

  setTier1SupportLabel(label, titleText, cost = null) {
    if (this.fhqLabel1) this.fhqLabel1.textContent = label;
    if (this.fhqCost1 && cost !== null) this.fhqCost1.textContent = String(cost);
    if (this.fhqBtns[1] && titleText) this.fhqBtns[1].title = titleText;
  }

  setBestScore(best) {
    this.titleBestScore.textContent = best.toLocaleString();
  }

  setMutedIcon(muted) {
    if (!this.btnMute) return;
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnMute.classList.toggle('is-muted', !!muted);
    this.btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  setMusicMutedIcon(muted) {
    if (!this.btnMusic) return;
    this.btnMusic.textContent = '🎵';
    this.btnMusic.classList.toggle('is-muted', !!muted);
    this.btnMusic.title = muted ? 'Music: OFF (Press M to enable)' : 'Music: ON (Press M to mute)';
    this.btnMusic.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  updateCommandDeck({ selectedGroup, counts, orders }) {
    const glyphs = { push: '⚔', rally: '🛡', defend_hq: '🚩' };
    for (const grp of ['light', 'medium', 'heavy', 'all']) {
      if (this.cmdCntEls[grp]) {
        this.cmdCntEls[grp].textContent = String(counts[grp] ?? 0);
      }
    }
    for (const cls of ['light', 'medium', 'heavy']) {
      const el = this.cmdOrdEls[cls];
      if (el) {
        const ord = orders[cls] || 'push';
        el.textContent = glyphs[ord] || '⚔';
        el.className = `cmd-ord ord-${ord}`;
      }
    }
    for (const btn of this.cmdGroupBtns) {
      const g = btn.dataset.allyGroup;
      btn.classList.toggle('is-selected', g === selectedGroup);
      btn.classList.toggle('is-empty', (counts[g] ?? 0) === 0);
    }
    // Highlight the active order for the selected group (or if ALL share the same order!)
    let activeOrder = null;
    if (selectedGroup === 'all') {
      if (orders.light === orders.medium && orders.medium === orders.heavy) {
        activeOrder = orders.light;
      }
    } else {
      activeOrder = orders[selectedGroup] || 'push';
    }
    for (const btn of this.cmdOrderBtns) {
      btn.classList.toggle('is-active', btn.dataset.allyOrder === activeOrder);
    }
  }

  updateStats({
    stageTitle,
    outpostsLeft,
    objectiveOverride = null,
    summitHoldHighlight = false,
    hqPost = null,
    hqUnderAttack = false,
    commandDeck = null,
    boss,
    lives = 3,
    maxLives = 3,
    score,
    combo,
    hp,
    maxHp,
    reloadRatio,
    buffs,
    aimMode,
    foxMood,
  }) {
    this.stageName.textContent = stageTitle;

    if (this.hqBarWrap) {
      if (hqPost) {
        this.hqBarWrap.classList.remove('hidden');
        this.hqBarWrap.classList.toggle('under-attack', !!hqUnderAttack);
        const hqPct = Math.max(0, Math.round((hqPost.hp / Math.max(1, hqPost.maxHp)) * 100));
        this.hqBarTitle.textContent = hqUnderAttack
          ? `🚨 ${hqPost.label || 'HQ'} UNDER ATTACK · ${hqPct}%`
          : `🚩 ${hqPost.label || 'HQ'} INTEGRITY · ${hqPct}%`;
        this.hqHpFill.style.width = `${hqPct}%`;
        if (commandDeck) {
          this.updateCommandDeck(commandDeck);
        }
      } else {
        this.hqBarWrap.classList.add('hidden');
        this.hqBarWrap.classList.remove('under-attack');
      }
    }
    if (this.hqAlertBanner) {
      this.hqAlertBanner.classList.toggle('hidden', !hqUnderAttack);
      this.hqAlertBanner.classList.toggle('below-boss', !!(boss && (boss.alive || boss.hp > 0)));
    }

    if (this.livesValue) {
      const livesKey = `${lives}/${maxLives}`;
      if (this._lastLivesKey !== livesKey) {
        this._lastLivesKey = livesKey;
        let html = '';
        for (let i = 0; i < maxLives; i++) {
          html += FOX_LIFE_ICON_SVG(i >= lives);
        }
        this.livesValue.innerHTML = html;
      }
    }

    if (boss && (boss.alive || boss.hp > 0)) {
      this.objectiveText.textContent = objectiveOverride || `Defeat Boss: ${boss.name}`;
      this.bossBarWrap.classList.remove('hidden');
      this.bossName.textContent = boss.name;
      this.bossHpFill.style.width = `${Math.max(0, (boss.hp / Math.max(1, boss.maxHp)) * 100)}%`;
    } else {
      this.bossBarWrap.classList.add('hidden');
      this.objectiveText.textContent =
        objectiveOverride ||
        (outpostsLeft > 0
          ? `Clear Critter Outposts: ${outpostsLeft} left`
          : 'Boss Approaching in Northern Clearing!');
    }
    this.objectiveText.classList.toggle('objective-summit-pulse', !!summitHoldHighlight);

    this.scoreValue.textContent = score.toLocaleString();

    if (combo > 1) {
      this.comboBadge.textContent = `×${combo}`;
      this.comboBadge.classList.remove('hidden');
    } else {
      this.comboBadge.classList.add('hidden');
    }

    const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    this.hpText.textContent = `${Math.ceil(hp)} / ${maxHp}`;
    this.hpFill.style.width = `${hpPct}%`;
    this.hpFill.classList.toggle('low', hpPct < 30);

    const relPct = Math.max(0, Math.min(100, reloadRatio * 100));
    this.reloadFill.style.width = `${relPct}%`;
    this.reloadFill.classList.toggle('ready', reloadRatio >= 0.999);
    this.reloadText.textContent = reloadRatio >= 0.999 ? 'LOADED!' : `${Math.round(relPct)}%`;

    // Buff pills
    this.buffHe.classList.toggle('hidden', buffs.superHe <= 0);
    if (buffs.superHe > 0) this.buffHe.textContent = `🔥 SUPER-HE ×${buffs.superHe}`;

    this.buffEspresso.classList.toggle('hidden', buffs.espressoTimer <= 0);
    if (buffs.espressoTimer > 0) {
      this.buffEspresso.textContent = `☕ FAST LOADER ${Math.ceil(buffs.espressoTimer)}s`;
    }

    this.buffShield.classList.toggle('hidden', !buffs.shield);

    const aimLabels = {
      hull: 'TURRET: HULL-LOCK',
      keys: 'TURRET: J/K AIM',
      mouse: 'TURRET: MOUSE AIM',
      touch: 'TURRET: TOUCH AIM',
    };
    this.aimModePill.textContent = aimLabels[aimMode] || 'TURRET: HULL-LOCK';

    // Fox portrait mood sync
    this.foxPortrait.classList.remove('state-fire', 'state-happy', 'state-duck');
    if (foxMood === 'fire') {
      this.foxPortrait.classList.add('state-fire');
      this.foxMoodLabel.textContent = 'BOOM!';
    } else if (foxMood === 'happy') {
      this.foxPortrait.classList.add('state-happy');
      this.foxMoodLabel.textContent = 'Yip!';
    } else if (foxMood === 'duck') {
      this.foxPortrait.classList.add('state-duck');
      this.foxMoodLabel.textContent = 'Eep!';
    } else {
      this.foxMoodLabel.textContent = hpPct < 30 ? 'Careful!' : 'Ready!';
    }
  }

  updateSupportHUD(state, isTouchUI = false) {
    if (!this.fhqHud || !state) return;

    const primaryPct = Math.min(100, (state.rawPoints / state.primaryCap) * 100);
    const overPct = Math.max(0, Math.min(100, ((state.rawPoints - state.primaryCap) / state.primaryCap) * 100));

    this.fhqHud.classList.toggle('overcharged', state.overcharged);
    if (this.fhqBarFill) this.fhqBarFill.style.height = `${primaryPct.toFixed(1)}%`;
    if (this.fhqBarOvercharge) this.fhqBarOvercharge.style.height = `${overPct.toFixed(1)}%`;
    if (this.fhqPtsVal) this.fhqPtsVal.textContent = `${state.points}/${state.maxPoints}`;

    if (this.fhqBt7Count) {
      this.fhqBt7Count.textContent = `${state.activeBt7}/${state.maxBt7}`;
      this.fhqBt7Count.classList.toggle('hidden', state.activeBt7 === 0);
    }

    const slotMap = [
      { slot: 1, key: 'bt7', isTargeting: false },
      { slot: 2, key: 'il2', isTargeting: state.targetingMode === 'il2_start' || state.targetingMode === 'il2_dir' },
      { slot: 3, key: 'katyusha', isTargeting: state.targetingMode === 'katyusha' },
    ];

    for (const s of slotMap) {
      const btn = this.fhqBtns[s.slot];
      const veil = this.fhqCdVeils[s.slot];
      const cd = state.cooldowns[s.key] || 0;
      const ready = !!state.canUse[s.key];

      if (btn) {
        btn.classList.toggle('targeting', s.isTargeting);
        btn.classList.toggle('ready', !s.isTargeting && ready);
        btn.classList.toggle('locked', !s.isTargeting && !ready);
      }
      if (veil) {
        if (cd > 0.05) {
          veil.textContent = `${Math.ceil(cd)}s`;
          veil.classList.remove('hidden');
        } else {
          veil.classList.add('hidden');
        }
      }
    }

    if (this.supportTargetingPill && this.supportTargetingText) {
      const targeting = state.targetingMode !== 'none';
      this.supportTargetingPill.classList.toggle('hidden', !targeting);
      if (targeting && this.bannerToast) {
        // Prevent transient toast banners from peeking out behind the active targeting prompt pill!
        this.bannerToast.classList.add('hidden');
      }
      if (targeting) {
        if (state.targetingMode === 'il2_start') {
          this.supportTargetingText.textContent = isTouchUI
            ? '✈️ IL-2 STRAFE: Touch & drag on battlefield to aim strafe'
            : '✈️ IL-2 STRAFE: Left-Click ground for START POINT · Right-Click / Esc Cancel';
        } else if (state.targetingMode === 'il2_dir') {
          this.supportTargetingText.textContent = isTouchUI
            ? '✈️ IL-2 STRAFE: Tap target direction to launch!'
            : '✈️ IL-2 ANCHORED: Move mouse to rotate · Left-Click LAUNCH · RMB Cancel';
        } else if (state.targetingMode === 'katyusha') {
          this.supportTargetingText.textContent = isTouchUI
            ? '🚀 KATYUSHA (R=11.5): Tap battlefield target zone to launch!'
            : '🚀 KATYUSHA (R=11.5): Left-Click target zone · Right-Click / Esc Cancel';
        }
      }
    }
  }

  spawnCallout(text, offsetY = 0, variant = 'normal') {
    const el = document.createElement('div');
    el.className = 'callout-float' + (variant !== 'normal' ? ` callout-${variant}` : '');
    el.textContent = text;
    // Slight vertical stagger so consecutive hits/ricochets stay readable without overlapping
    const stagger = (this.calloutStagger % 3) * 3.5;
    this.calloutStagger++;
    el.style.top = `${38 + offsetY + stagger}%`;
    this.calloutLayer.appendChild(el);
    setTimeout(() => el.remove(), 2450);
  }

  showBanner(text, durationMs = 4000) {
    this.bannerToast.textContent = text;
    this.bannerToast.classList.remove('hidden');
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.bannerToast.classList.add('hidden');
    }, durationMs);
  }

  renderGarage(stageClearedName, stars, levels, onBuy) {
    this.garageStageCleared.textContent = `${stageClearedName} CLEARED!`;
    this.garageStars.textContent = `${stars} ★`;
    this.upgradeGrid.innerHTML = '';

    for (const item of UPGRADE_CATALOG) {
      const lvl = levels[item.id] || 0;
      const maxed = lvl >= item.maxLevel;
      const cost = item.baseCost + lvl;

      const card = document.createElement('div');
      card.className = 'upgrade-item';
      card.innerHTML = `
        <div class="upgrade-top">
          <span class="upgrade-name">${item.name}</span>
          <span class="upgrade-lvl">LVL ${lvl} / ${item.maxLevel}</span>
        </div>
        <div class="upgrade-desc">${item.desc}</div>
        <button class="upgrade-buy-btn" ${maxed || stars < cost ? 'disabled' : ''}>
          ${maxed ? 'MAXED OUT' : `UPGRADE (${cost} ★)`}
        </button>
      `;
      const btn = card.querySelector('button');
      btn.addEventListener('click', () => onBuy(item, cost));
      this.upgradeGrid.appendChild(card);
    }
  }

  renderEndScreen({ victory, canRetryStage = false, livesLeft = 0, stageNumber = 1, score, kills, trees, best }) {
    if (this.historicVictoryCommander) {
      this.historicVictoryCommander.classList.add('hidden');
    }
    if (this.victoryFoxStage) {
      this.victoryFoxStage.classList.toggle('hidden', !victory);
    }
    if (victory) {
      this.endBadge.textContent = 'ALL 5 FRONTS LIBERATED!';
      this.endTitle.textContent = 'GRAND VICTORY!';
      this.endDesc.textContent =
        'The Bashful Fox salutes from the cupola! Even the E 100 and 1,000-ton P. 1000 Ratte were no match for your 152mm KV-2!';
      this.btnRetryStage.classList.add('hidden');
      this.btnPlayAgain.className = 'btn-primary';
      this.btnPlayAgain.textContent = 'PLAY AGAIN';
    } else if (canRetryStage && livesLeft > 0) {
      this.endBadge.textContent = `KV-2 DISABLED · ${livesLeft} REPLACEMENT${livesLeft === 1 ? '' : 'S'} LEFT`;
      this.endTitle.textContent = 'REPLACEMENT KV-2 READY!';
      this.endDesc.textContent =
        'Bashful Fox found a replacement KV-2 at the forest depot and is ready to roll out again! Score earned during this stage will reset, while all upgrades & power-ups from prior levels are kept.';
      this.btnRetryStage.classList.remove('hidden');
      this.btnRetryStage.textContent = `ROLL OUT AGAIN · STAGE ${stageNumber}`;
      this.btnPlayAgain.className = 'btn-secondary';
      this.btnPlayAgain.textContent = 'NEW CAMPAIGN';
    } else {
      this.endBadge.textContent = 'ALL 3 KV-2 TANKS LOST';
      this.endTitle.textContent = 'PATROL ENDED';
      this.endDesc.textContent =
        'Bashful Fox ran out of replacement KV-2 tanks and tucked safely into a woodland burrow. Tune up and launch a new patrol!';
      this.btnRetryStage.classList.add('hidden');
      this.btnPlayAgain.className = 'btn-primary';
      this.btnPlayAgain.textContent = 'PLAY AGAIN';
    }
    this.endScore.textContent = score.toLocaleString();
    this.endKills.textContent = kills;
    this.endTrees.textContent = trees;
    this.endBest.textContent = best.toLocaleString();
  }

  drawMinimap(
    world,
    playerPos,
    playerHullYaw,
    playerTurretWorldYaw,
    enemies,
    pickups,
    allies = [],
    support = null,
    enemyStrikes = [],
    hqUnderAttack = false,
    summitHoldHighlight = false
  ) {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const half = world.stage.mapHalfSize;

    const toMapX = (wx) => ((wx + half) / (half * 2)) * w;
    const toMapY = (wz) => ((wz + half) / (half * 2)) * h;

    ctx.clearRect(0, 0, w, h);

    // Biome tint background
    ctx.fillStyle = world.stage.hasProvingApron
      ? '#252d36'
      : world.stage.hasSnow
        ? '#2d3f4f'
        : world.stage.id === 3
          ? '#2e2c22'
          : world.stage.id === 1
            ? '#3b2e1e'
            : '#1e2e1b';
    ctx.fillRect(0, 0, w, h);

    // Stage 5 Pentagonal Star Fort concrete courtyard overlay
    if (world.stage.isStarFort) {
      ctx.fillStyle = 'rgba(130, 140, 150, 0.28)';
      ctx.strokeStyle = 'rgba(218, 178, 72, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const vx = toMapX(Math.cos(a) * 48);
        const vy = toMapY(Math.sin(a) * 48);
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (world.stage.hasProvingApron) {
      const a0 = toMapX(-42);
      const a1 = toMapX(42);
      ctx.fillStyle = 'rgba(130, 140, 150, 0.24)';
      ctx.fillRect(a0, a0, a1 - a0, a1 - a0);
    }

    // Tactical road network overlay
    if (world.stage.roads && world.stage.roads.length) {
      ctx.strokeStyle = world.stage.hasSnow ? 'rgba(215, 232, 245, 0.34)' : 'rgba(196, 172, 128, 0.26)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const poly of world.stage.roads) {
        ctx.beginPath();
        for (let i = 0; i < poly.length; i++) {
          const rx = toMapX(poly[i][0]);
          const ry = toMapY(poly[i][1]);
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }
    }

    // Stage 4 Central Supply Cache pad ring
    if (world.stage.hasCentralSupplyPad) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(toMapX(0), toMapY(0), 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle tactical grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let g = 1; g < 4; g++) {
      const p = (w / 4) * g;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }

    // Optional creek + bridges
    if (world.stage.hasCreek) {
      const cy = toMapY(world.stage.creekZ);
      ctx.fillStyle = '#387fa3';
      ctx.fillRect(0, cy - 5, w, 10);
      ctx.fillStyle = '#a37544';
      for (const bx of world.stage.bridgesX) {
        ctx.fillRect(toMapX(bx) - 5, cy - 6, 10, 12);
      }
    }

    // Historic Battle landmarks: Psel River, Railway Embankment, AT Ditches, Sectors & Prokhorovka HQ!
    if (world.stage.riverBarrier) {
      const rb = world.stage.riverBarrier;
      ctx.strokeStyle = '#3c85a8';
      ctx.lineWidth = Math.max(5, (rb.width / (half * 2)) * w);
      ctx.beginPath();
      for (let x = -half; x <= half; x += 8) {
        const rz = rb.baseZ + Math.sin(x * rb.freq) * rb.amp;
        if (x === -half) ctx.moveTo(toMapX(x), toMapY(rz));
        else ctx.lineTo(toMapX(x), toMapY(rz));
      }
      ctx.stroke();
    }
    if (world.stage.railwayEmbankment) {
      const rail = world.stage.railwayEmbankment;
      ctx.strokeStyle = 'rgba(218, 206, 178, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toMapX(rail.start[0]), toMapY(rail.start[1]));
      ctx.lineTo(toMapX(rail.end[0]), toMapY(rail.end[1]));
      ctx.stroke();
    }
    if (world.atDitchCells && world.atDitchCells.length > 0) {
      for (const cell of world.atDitchCells) {
        ctx.strokeStyle = cell.collapsed ? 'rgba(168, 132, 82, 0.85)' : '#18130d';
        ctx.lineWidth = cell.collapsed ? 2.0 : 2.9;
        ctx.beginPath();
        ctx.moveTo(toMapX(cell.x1), toMapY(cell.z1));
        ctx.lineTo(toMapX(cell.x2), toMapY(cell.z2));
        ctx.stroke();
      }
    } else if (world.stage.atDitches) {
      ctx.strokeStyle = '#18130d';
      ctx.lineWidth = 2.6;
      for (const d of world.stage.atDitches) {
        ctx.beginPath();
        ctx.moveTo(toMapX(d.start[0]), toMapY(d.start[1]));
        ctx.lineTo(toMapX(d.end[0]), toMapY(d.end[1]));
        ctx.stroke();
      }
    }
    for (const sec of world.sectors || []) {
      const sx = toMapX(sec.x);
      const sy = toMapY(sec.z);
      const sr = (sec.radius / (half * 2)) * w;
      const isHoldBeacon = summitHoldHighlight && sec.id === 'hill';
      if (isHoldBeacon) {
        const pulse = (performance.now() * 0.0018) % 1;
        ctx.strokeStyle = `rgba(255, 214, 92, ${(1 - pulse).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(sx, sy, sr + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 214, 92, 0.16)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = isHoldBeacon
        ? '#ffd65c'
        : sec.owner === 'soviet'
          ? '#5be37d'
          : sec.owner === 'contested'
            ? '#ffd166'
            : 'rgba(170, 194, 218, 0.72)';
      ctx.lineWidth = isHoldBeacon ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.stroke();
      if (isHoldBeacon) {
        ctx.fillStyle = '#ffe285';
        ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HOLD!', sx, sy - sr - 4);
      }
    }
    if (world.hqPost && world.hqPost.alive) {
      const hx = toMapX(world.hqPost.x);
      const hy = toMapY(world.hqPost.z);
      if (hqUnderAttack) {
        const pulse = (performance.now() * 0.0022) % 1;
        ctx.strokeStyle = `rgba(255, 62, 48, ${(1 - pulse).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(hx, hy, 6 + pulse * 18, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ff3b30';
        ctx.font = '900 10px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HQ!', hx, hy - 9);
      }
      ctx.fillStyle = hqUnderAttack ? '#ff2a1f' : '#e84838';
      ctx.fillRect(hx - 4.5, hy - 4.5, 9, 9);
      ctx.strokeStyle = '#ffd97d';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx - 4.5, hy - 4.5, 9, 9);
    }
    if (enemyStrikes && enemyStrikes.length > 0) {
      ctx.strokeStyle = 'rgba(255, 62, 48, 0.95)';
      ctx.fillStyle = 'rgba(255, 48, 36, 0.28)';
      ctx.lineWidth = 1.8;
      for (const st of enemyStrikes) {
        const cx = toMapX(st.center.x);
        const cy = toMapY(st.center.z);
        const r = ((st.radius || 10) / (half * 2)) * w;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Intact boulders & Dragon's Teeth subtle markers (shattered ones vanish from radar!)
    for (const r of world.rocks) {
      if (!r.alive) continue;
      ctx.fillStyle = r.isDragonsTooth ? 'rgba(220, 224, 214, 0.55)' : 'rgba(200, 210, 195, 0.28)';
      ctx.beginPath();
      ctx.arc(toMapX(r.x), toMapY(r.z), r.isDragonsTooth ? 1.8 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pickups (persistent tactical caches glow extra crisp!)
    for (const pk of pickups) {
      const mx = toMapX(pk.x);
      const my = toMapY(pk.z);
      ctx.fillStyle = pk.persistent ? '#ffd166' : '#7bed9f';
      ctx.fillRect(mx - 2.3, my - 2.3, 4.6, 4.6);
    }

    // Intact Outposts
    for (const op of world.outposts) {
      if (!op.alive) continue;
      const ox = toMapX(op.x);
      const oy = toMapY(op.z);
      ctx.fillStyle = '#feca57';
      ctx.beginPath();
      ctx.arc(ox, oy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Enemies, Center 600mm Karl-Gerät & Stage Boss
    for (const e of enemies) {
      if (!e.alive) continue;
      const ex = toMapX(e.pos.x);
      const ey = toMapY(e.pos.z);
      if (e.isStarFortCore) {
        ctx.fillStyle = '#d63031';
        ctx.beginPath();
        ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffeaa7';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.fillStyle = e.isBoss ? '#ff3838' : '#ff6b6b';
        ctx.beginPath();
        ctx.arc(ex, ey, e.isBoss ? 5.8 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active incoming Foxhole HQ strike zones on minimap
    if (support) {
      ctx.strokeStyle = 'rgba(255, 86, 62, 0.9)';
      ctx.lineWidth = 1.6;
      for (const b of support.activeBarrages || []) {
        if (b.remainingImpacts <= 0) continue;
        const bx = toMapX(b.center.x);
        const by = toMapY(b.center.z);
        const br = (11.5 / (half * 2)) * w;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const r of support.activeIl2Runs || []) {
        const ax = toMapX(r.anchor.x);
        const ay = toMapY(r.anchor.z);
        const ex = toMapX(r.anchor.x + r.dirX * 26);
        const ey = toMapY(r.anchor.z + r.dirZ * 26);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }

    // Allied Soviet BT-7 Escort Tanks (crisp emerald green dots!)
    for (const ally of allies) {
      if (!ally.alive) continue;
      const ax = toMapX(ally.pos.x);
      const ay = toMapY(ally.pos.z);
      ctx.fillStyle = '#5be37d';
      ctx.beginPath();
      ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8ffed';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Player KV-2 hull facing arc (front armor!) + golden turret aim ray
    const px = toMapX(playerPos.x);
    const py = toMapY(playerPos.z);

    // Hull front-armor arc indicator
    ctx.strokeStyle = 'rgba(131, 224, 148, 0.85)';
    ctx.lineWidth = 2.4;
    const hullMapAngle = Math.atan2(Math.cos(playerHullYaw), Math.sin(playerHullYaw));
    ctx.beginPath();
    ctx.arc(px, py, 8.5, hullMapAngle - 0.72, hullMapAngle + 0.72);
    ctx.stroke();

    // Turret aim ray
    ctx.strokeStyle = 'rgba(255, 226, 120, 0.82)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.sin(playerTurretWorldYaw) * 16, py + Math.cos(playerTurretWorldYaw) * 16);
    ctx.stroke();

    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.arc(px, py, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}
