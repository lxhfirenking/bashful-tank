/**
 * Historic Battle 2-Voice Narration & Tactical Radio Manager for Bashful KV-2.
 *
 * Cast for Battle of Prokhorovka (July 12, 1943):
 *   - Papa Bear (HQ Commander & Story Narrator): CLEAN warm studio audio (NO radio static!)
 *     for Briefing Intro, Phase transitions, and the Hill 252.2 Victory Orbit.
 *   - Comrade Vixen (Guards Signals Officer): 1943 Soviet 9-RM tank-headset radio DSP
 *     (bandpass EQ, warm carbon-mic saturation, PTT squelch & gentle static bed)
 *     for live tactical battle dispatches & F5/F6/F7 division order acknowledgments.
 */

export const PROKHOROVKA_VOICE_CLIPS = {
  // === PAPA BEAR (Clean Native 24kHz Gemini 3.8 Flash TTS Studio — NO Radio Chatter) ===
  briefing: {
    speaker: 'Papa Bear (5th Guards HQ)',
    url: 'assets/audio/voice/prokhorovka/pb_briefing.wav',
    radioFx: false,
    studioEq: false,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 2,
    gain: 0.98,
  },
  phase2: {
    speaker: 'Papa Bear (5th Guards HQ)',
    url: 'assets/audio/voice/prokhorovka/pb_phase2.wav',
    radioFx: false,
    studioEq: false,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 2,
    gain: 0.98,
  },
  phase3: {
    speaker: 'Papa Bear (5th Guards HQ)',
    url: 'assets/audio/voice/prokhorovka/pb_phase3.wav',
    radioFx: false,
    studioEq: false,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 2,
    gain: 1.0,
  },
  victory: {
    speaker: 'Papa Bear (5th Guards HQ)',
    url: 'assets/audio/voice/prokhorovka/pb_victory.wav',
    radioFx: false,
    studioEq: false,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 2,
    gain: 1.0,
  },

  // === COMRADE VIXEN (Tactical Radio — 1943 9-RM Tank Intercom EQ + Squelch) ===
  katyusha: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_katyusha.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 4,
    gain: 0.95,
  },
  das_reich: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_das_reich.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 6,
    gain: 0.98,
  },
  hq_attack: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_hq_attack.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 2,
    cooldownSec: 13,
    gain: 0.98,
  },
  village_lost: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_village_lost.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 2,
    cooldownSec: 14,
    gain: 0.96,
  },
  artillery: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_artillery.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 2,
    cooldownSec: 12,
    gain: 0.94,
  },
  stuka: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_stuka.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 2,
    cooldownSec: 12,
    gain: 0.96,
  },
  ditch_breach: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_ditch_breach.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 8,
    gain: 0.96,
  },
  reserves_done: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_reserves_done.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 8,
    gain: 0.96,
  },
  hold_summit: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_hold_summit.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 3,
    cooldownSec: 12,
    gain: 0.98,
  },
  order_push: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_order_push.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 2.0,
    gain: 0.88,
  },
  order_rally: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_order_rally.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 2.0,
    gain: 0.88,
  },
  order_hq: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_order_hq.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 2.0,
    gain: 0.88,
  },
  select_light: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_light.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
  select_medium: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_medium.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
  select_heavy: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_heavy.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
  select_all: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_all.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
  select_light_empty: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_light_empty.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
  select_medium_empty: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_medium_empty.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
  select_heavy_empty: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_heavy_empty.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
  select_all_empty: {
    speaker: 'Comrade Vixen (Radio)',
    url: 'assets/audio/voice/prokhorovka/vx_select_all_empty.wav',
    radioFx: true,
    playbackRate: 1.0,
    priority: 1,
    cooldownSec: 0.8,
    gain: 0.88,
  },
};

export class VoiceManager {
  constructor({ music = null, sfx = null } = {}) {
    this.music = music;
    this.sfx = sfx;
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.46;
    this.muted = false;

    this._noiseBuffer = null;
    this._radioCurve = null;
    this._bufferCache = new Map();
    this._inflightFetches = new Map();
    this._lastPlayedAt = new Map();

    this._activeSource = null;
    this._activeStatic = null;
    this._activePriority = 0;
    this._playToken = 0;
  }

  unlock(externalCtx = null) {
    this._ensureAudio(externalCtx);
  }

  _ensureAudio(externalCtx = null) {
    if (!this.ctx) {
      this.ctx = externalCtx || this.sfx?.ctx || new (window.AudioContext || window.webkitAudioContext)();
    } else if (externalCtx && this.ctx !== externalCtx && !this._activeSource && this._bufferCache.size === 0) {
      this.ctx = externalCtx;
      this.masterGain = null;
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this._buildNoiseBuffer();
      this._radioCurve = this._makeSoftClipCurve(1.7);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
    if (this.muted) this.stop();
  }

  _buildNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buf;
  }

  _makeSoftClipCurve(drive = 2.2) {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
    }
    return curve;
  }

  async _loadClipBuffer(url) {
    if (this._bufferCache.has(url)) return this._bufferCache.get(url);
    if (this._inflightFetches.has(url)) return this._inflightFetches.get(url);

    const ctx = this._ensureAudio();
    if (!ctx) return null;
    const p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
      .then((buf) => {
        if (buf) this._bufferCache.set(url, buf);
        this._inflightFetches.delete(url);
        return buf;
      })
      .catch(() => {
        this._inflightFetches.delete(url);
        return null;
      });

    this._inflightFetches.set(url, p);
    return p;
  }

  /**
   * Silently preloads key battle clips so opening dispatches fire instantaneously.
   */
  preloadKeys(keys = ['briefing', 'katyusha', 'phase2', 'das_reich', 'order_push', 'order_rally', 'order_hq', 'select_light', 'select_medium', 'select_heavy_empty', 'select_all']) {
    for (const k of keys) {
      const clip = PROKHOROVKA_VOICE_CLIPS[k];
      if (clip) this._loadClipBuffer(clip.url);
    }
  }

  _playSquelch(kind = 'in') {
    const ctx = this.ctx;
    if (!ctx || !this._noiseBuffer || this.muted || this.sfx?.muted) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = kind === 'in' ? 1950 : 1450;
    bp.Q.value = 2.6;

    const g = ctx.createGain();
    const dur = kind === 'in' ? 0.075 : 0.055;
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.16, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.01);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'in' ? 980 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'in' ? 1230 : 510, now + 0.05);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(0.055, now + 0.01);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  _startStaticBed() {
    this._stopStaticBed();
    const ctx = this.ctx;
    if (!ctx || !this._noiseBuffer || this.muted || this.sfx?.muted) return;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 1.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.02, ctx.currentTime + 0.12);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start();
    this._activeStatic = { src, gain: g };
  }

  _stopStaticBed() {
    if (!this._activeStatic || !this.ctx) return;
    const { src, gain } = this._activeStatic;
    this._activeStatic = null;
    try {
      const now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      src.stop(now + 0.1);
    } catch (_) {}
  }

  stop() {
    this._playToken++;
    this._activePriority = 0;
    if (this._activeSource) {
      try {
        this._activeSource.onended = null;
        this._activeSource.stop();
      } catch (_) {}
      this._activeSource = null;
    }
    this._stopStaticBed();
    if (this.music && this.music.setVoiceDuck) {
      this.music.setVoiceDuck(false);
    }
  }

  /**
   * Plays a named Prokhorovka voice clip respecting priority & anti-spam cooldowns.
   * Clean studio audio for Papa Bear; 1943 9-RM tank radio DSP for Comrade Vixen!
   */
  async play(clipKey, { force = false } = {}) {
    const clip = PROKHOROVKA_VOICE_CLIPS[clipKey];
    if (!clip) return false;
    if (this.muted || this.sfx?.muted) return false;

    const nowMs = performance.now();
    const lastMs = this._lastPlayedAt.get(clipKey);
    if (!force && clip.cooldownSec && lastMs !== undefined && nowMs - lastMs < clip.cooldownSec * 1000) {
      return false;
    }

    // Never let lower-priority chatter cut off a high-priority story beat or active urgent warning!
    if (!force && this._activeSource && clip.priority < this._activePriority) {
      return false;
    }
    if (!force && this._activeSource && clip.priority === 1 && this._activePriority >= 1) {
      // For rapid order clicks, replace cleanly so the newest order speaks
    } else if (!force && this._activeSource && clip.priority === 2 && this._activePriority === 2) {
      return false;
    }

    const ctx = this._ensureAudio();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (_) {}
    }

    this._lastPlayedAt.set(clipKey, nowMs);
    const myToken = ++this._playToken;
    const buffer = await this._loadClipBuffer(clip.url);
    if (!buffer || myToken !== this._playToken || this.muted || this.sfx?.muted) {
      return false;
    }

    // Stop any previous lower-priority line cleanly
    if (this._activeSource) {
      try {
        this._activeSource.onended = null;
        this._activeSource.stop();
      } catch (_) {}
      this._activeSource = null;
    }
    this._stopStaticBed();

    this._activePriority = clip.priority;
    if (this.music && this.music.setVoiceDuck) {
      this.music.setVoiceDuck(true);
    }

    if (clip.radioFx) {
      this._playSquelch('in');
      this._startStaticBed();
    }

    const startDelay = clip.radioFx ? 0.08 : 0.01;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = clip.playbackRate || 1.0;
    this._activeSource = src;

    const outGain = ctx.createGain();
    outGain.gain.value = (clip.gain || 1.0) * (clip.radioFx ? 0.82 : 0.92);

    if (clip.radioFx) {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 300;
      hp.Q.value = 0.8;

      const midPeak = ctx.createBiquadFilter();
      midPeak.type = 'peaking';
      midPeak.frequency.value = 1750;
      midPeak.Q.value = 1.1;
      midPeak.gain.value = 2.8;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3650;
      lp.Q.value = 0.9;

      const shaper = ctx.createWaveShaper();
      shaper.curve = this._radioCurve;
      shaper.oversample = '2x';

      src.connect(hp);
      hp.connect(midPeak);
      midPeak.connect(lp);
      lp.connect(shaper);
      shaper.connect(outGain);
    } else if (clip.studioEq) {
      // Clean warm studio broadcast polish (NO radio static/distortion):
      // gentle low-end chest warmth + smooth 6.2kHz roll-off to remove VITS vocoder shimmer.
      const subHp = ctx.createBiquadFilter();
      subHp.type = 'highpass';
      subHp.frequency.value = 75;
      subHp.Q.value = 0.7;

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.value = 210;
      warmth.gain.value = 2.6;

      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 2400;
      presence.Q.value = 0.9;
      presence.gain.value = 1.2;

      const deBuzzLp = ctx.createBiquadFilter();
      deBuzzLp.type = 'lowpass';
      deBuzzLp.frequency.value = 6200;
      deBuzzLp.Q.value = 0.65;

      src.connect(subHp);
      subHp.connect(warmth);
      warmth.connect(presence);
      presence.connect(deBuzzLp);
      deBuzzLp.connect(outGain);
    } else {
      src.connect(outGain);
    }

    outGain.connect(this.masterGain);

    src.onended = () => {
      if (this._activeSource === src) {
        this._activeSource = null;
        this._activePriority = 0;
      }
      if (clip.radioFx) {
        this._stopStaticBed();
        this._playSquelch('out');
      }
      if (this.music && this.music.setVoiceDuck) {
        this.music.setVoiceDuck(false);
      }
    };

    src.start(ctx.currentTime + startDelay);
    return true;
  }
}
