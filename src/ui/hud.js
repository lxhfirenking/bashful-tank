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
    this.endDesc = document.getElementById('end-desc');
    this.endScore = document.getElementById('end-score');
    this.endKills = document.getElementById('end-kills');
    this.endTrees = document.getElementById('end-trees');
    this.endBest = document.getElementById('end-best');
    this.btnRetryStage = document.getElementById('btn-retry-stage');
    this.btnPlayAgain = document.getElementById('btn-play-again');

    this.btnMute = document.getElementById('btn-mute');
  }

  showScreen(mode) {
    this.hud.classList.toggle('hidden', mode !== 'playing' && mode !== 'paused');
    this.titleOverlay.classList.toggle('hidden', mode !== 'title');
    this.pauseOverlay.classList.toggle('hidden', mode !== 'paused');
    this.garageOverlay.classList.toggle('hidden', mode !== 'garage');
    this.endOverlay.classList.toggle('hidden', mode !== 'victory' && mode !== 'gameover');
  }

  setBestScore(best) {
    this.titleBestScore.textContent = best.toLocaleString();
  }

  setMutedIcon(muted) {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  updateStats({ stageTitle, outpostsLeft, boss, lives = 3, maxLives = 3, score, combo, hp, maxHp, reloadRatio, buffs, aimMode, foxMood }) {
    this.stageName.textContent = stageTitle;

    if (this.livesValue) {
      let html = '';
      for (let i = 0; i < maxLives; i++) {
        html += i < lives ? '♥' : '<span class="life-lost">♥</span>';
      }
      this.livesValue.innerHTML = html;
    }

    if (boss && boss.alive) {
      this.objectiveText.textContent = `Defeat Boss: ${boss.name}`;
      this.bossBarWrap.classList.remove('hidden');
      this.bossName.textContent = boss.name;
      this.bossHpFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      this.bossBarWrap.classList.add('hidden');
      this.objectiveText.textContent =
        outpostsLeft > 0
          ? `Clear Critter Outposts: ${outpostsLeft} left`
          : 'Boss Approaching in Northern Clearing!';
    }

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

  drawMinimap(world, playerPos, playerHullYaw, playerTurretWorldYaw, enemies, pickups) {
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
