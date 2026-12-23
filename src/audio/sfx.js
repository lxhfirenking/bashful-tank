/**
 * Procedural Web Audio synthesizer for Bashful KV-2: Woodland Patrol.
 * Zero external sound files needed — generates cannon booms, diesel engine rumble,
 * tree crunches, enemy shots, UI chimes, and subtle cute fox reactions!
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;

    // Continuous diesel engine nodes
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.engineFilter = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);

      this._createNoiseBuffer();
      this._initEngineLoop();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  _initEngineLoop() {
    const t = this.ctx.currentTime;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.setValueAtTime(38, t);

    this.engineSub = this.ctx.createOscillator();
    this.engineSub.type = 'triangle';
    this.engineSub.frequency.setValueAtTime(19, t);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(125, t);
    this.engineFilter.Q.setValueAtTime(2.0, t);

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.setValueAtTime(0, t);

    this.engineOsc.connect(this.engineFilter);
    this.engineSub.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);

    this.engineOsc.start(t);
    this.engineSub.start(t);
  }

  updateEngine(speedRatio, active) {
    if (!this.ctx || !this.engineGain) return;
    const t = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }
    const r = Math.min(1, Math.abs(speedRatio));
    this.engineOsc.frequency.setTargetAtTime(34 + r * 30, t, 0.09);
    this.engineSub.frequency.setTargetAtTime(17 + r * 15, t, 0.09);
    this.engineFilter.frequency.setTargetAtTime(110 + r * 150, t, 0.09);
    this.engineGain.gain.setTargetAtTime(0.055 + r * 0.06, t, 0.09);
  }

  playCannonBoom(isSuperHE = false) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    // Deep 152mm punch sine drop
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isSuperHE ? 140 : 118, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + (isSuperHE ? 0.45 : 0.34));
    oscGain.gain.setValueAtTime(isSuperHE ? 0.95 : 0.78, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + (isSuperHE ? 0.52 : 0.4));
    osc.connect(oscGain);
    oscGain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.55);

    // Filtered blast roar
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isSuperHE ? 1300 : 950, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + 0.48);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isSuperHE ? 0.75 : 0.58, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.master);
    noise.start(t);
    noise.stop(t + 0.52);

    // Metallic breech clank 0.14s after shot
    const clank = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    clank.type = 'triangle';
    clank.frequency.setValueAtTime(420, t + 0.14);
    clank.frequency.exponentialRampToValueAtTime(190, t + 0.24);
    cGain.gain.setValueAtTime(0.0001, t);
    cGain.gain.setValueAtTime(0.16, t + 0.14);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    clank.connect(cGain);
    cGain.connect(this.master);
    clank.start(t + 0.13);
    clank.stop(t + 0.28);
  }

  playReloadReady() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(740, t + 0.055);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playExplosion(scale = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const dur = 0.35 + scale * 0.22;

    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(86 * Math.min(1.4, scale), t);
    osc.frequency.exponentialRampToValueAtTime(22, t + dur);
    oGain.gain.setValueAtTime(Math.min(0.85, 0.45 * scale), t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(oGain);
    oGain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(90, t + dur);
    filter.Q.value = 0.8;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(Math.min(0.75, 0.45 * scale), t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.master);
    noise.start(t);
    noise.stop(t + dur + 0.03);
  }

  playTreeCrunch() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.16);
    filter.Q.value = 2.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(t);
    noise.stop(t + 0.2);
  }

  /**
   * Crisp WWII steel armor RICOCHET ping-twang!
   */
  playRicochet() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const startFreq = 1650 + Math.random() * 450;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.42, t + 0.26);
    gain.gain.setValueAtTime(0.26, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.3);

    // Metallic ring harmonic
    const ring = this.ctx.createOscillator();
    const rGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(2650 + Math.random() * 300, t);
    ring.frequency.exponentialRampToValueAtTime(1100, t + 0.18);
    rGain.gain.setValueAtTime(0.14, t);
    rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    ring.connect(rGain);
    rGain.connect(this.master);
    ring.start(t);
    ring.stop(t + 0.22);
  }

  /**
   * Heavy 52-ton metallic ram-crunch when squashing scout cars!
   */
  playMetalCrunch() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    const thud = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(140, t);
    thud.frequency.exponentialRampToValueAtTime(34, t + 0.22);
    tGain.gain.setValueAtTime(0.36, t);
    tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    thud.connect(tGain);
    tGain.connect(this.master);
    thud.start(t);
    thud.stop(t + 0.26);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, t);
    filter.frequency.exponentialRampToValueAtTime(320, t + 0.2);
    filter.Q.value = 1.6;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.32, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.master);
    noise.start(t);
    noise.stop(t + 0.24);
  }

  playEnemyShot(kind = 'light') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (kind === 'mortar') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.22);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    } else if (kind === 'heavy') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.18);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.09);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    }

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  playFoxYip(type = 'happy') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';

    if (type === 'happy') {
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(1120, t + 0.09);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.15);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    } else {
      // Quick cute "eep!" when ducking into hatch
      osc.frequency.setValueAtTime(840, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.1);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    }

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playPickup() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.055;
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.16, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(st);
      osc.stop(st + 0.18);
    });
  }

  playBossWarning() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const st = t + i * 0.24;
      osc.frequency.setValueAtTime(185, st);
      osc.frequency.setValueAtTime(138, st + 0.11);
      gain.gain.setValueAtTime(0.16, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.21);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(st);
      osc.stop(st + 0.22);
    }
  }

  playVictory() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.095;
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.2, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.32);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(st);
      osc.stop(st + 0.35);
    });
  }

  /**
   * Foxhole HQ Soviet 71-TK-3 radio squelch + crisp double ready chime when a support tier unlocks!
   */
  playRadioReady() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    // Brief radio static burst
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1950, t);
      bp.Q.value = 3.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.09, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      noise.start(t);
      noise.stop(t + 0.08);
    }
    // Crisp rising tactical double-beep
    [740, 988].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const st = t + 0.04 + i * 0.075;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.14, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(st);
      osc.stop(st + 0.16);
    });
  }

  /**
   * Snappy Soviet radio key-down confirmation click when deploying Foxhole HQ support.
   */
  playRadioConfirm() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.setValueAtTime(1180, t + 0.05);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  /**
   * Allied BT-7 45mm 20-K high-velocity gun crack (snappy & distinct from KV-2 152mm boom).
   */
  playAllyShot() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, t);
    osc.frequency.exponentialRampToValueAtTime(68, t + 0.13);
    g.gain.setValueAtTime(0.17, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  /**
   * Il-2M3 Shturmovik low-altitude Mikulin AM-38F V-12 propeller flyby roar with Doppler pitch sweep!
   */
  playIl2Flyby() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const dur = 2.6;

    // Propeller V-12 Doppler sawtooth drone
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(132, t);
    osc.frequency.linearRampToValueAtTime(148, t + 1.1);
    osc.frequency.exponentialRampToValueAtTime(76, t + dur);
    sub.frequency.setValueAtTime(66, t);
    sub.frequency.linearRampToValueAtTime(74, t + 1.1);
    sub.frequency.exponentialRampToValueAtTime(38, t + dur);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, t);
    lp.frequency.linearRampToValueAtTime(780, t + 1.25);
    lp.frequency.exponentialRampToValueAtTime(180, t + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 1.15);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(lp);
    sub.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.05);
    sub.stop(t + dur + 0.05);

    // Sweeping airframe wind rush
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, t);
      bp.frequency.linearRampToValueAtTime(1150, t + 1.2);
      bp.frequency.exponentialRampToValueAtTime(240, t + dur);
      bp.Q.value = 1.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.24, t + 1.2);
      ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      noise.start(t);
      noise.stop(t + dur + 0.05);
    }
  }

  /**
   * Rapid twin 23mm VYa-23 wing cannon thump during Il-2 strafing pass.
   */
  playIl2CannonBurst() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.075);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  /**
   * Iconic WWII BM-13 "Katyusha" ("Stalin's Organ") howling multi-rocket ripple launch!
   */
  playKatyushaSalvo() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const ripples = 10;
    for (let i = 0; i < ripples; i++) {
      const st = t + i * 0.14;
      // Howling rocket rail screech
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const baseF = 340 + (i % 4) * 42;
      osc.frequency.setValueAtTime(baseF, st);
      osc.frequency.exponentialRampToValueAtTime(baseF * 2.15, st + 0.14);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.1, st + 0.34);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, st);
      bp.Q.value = 2.6;

      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.16, st + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.36);

      osc.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      osc.start(st);
      osc.stop(st + 0.38);

      // Rocket motor flame whoosh
      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const nbp = this.ctx.createBiquadFilter();
        nbp.type = 'bandpass';
        nbp.frequency.setValueAtTime(1250, st);
        nbp.frequency.exponentialRampToValueAtTime(450, st + 0.3);
        nbp.Q.value = 1.4;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.14, st);
        ng.gain.exponentialRampToValueAtTime(0.001, st + 0.32);
        noise.connect(nbp);
        nbp.connect(ng);
        ng.connect(this.master);
        noise.start(st);
        noise.stop(st + 0.34);
      }
    }
  }
}
