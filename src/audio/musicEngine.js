/**
 * 16-Bit Retro MIDI Brass & Accordion Band Synthesizer + Standard MIDI (.mid) Player
 * for Bashful KV-2: Woodland Patrol.
 *
 * Fetches & parses genuine Standard MIDI Files (`.mid`) via `midiParser.js` and
 * performs them in real time through our 4-channel procedural Web Audio military band:
 *   1. Lead Brass (warm detuned cornet / heavy German brass / Russian bayan-brass)
 *   2. Accordion / Bayan Chords (soft reed harmony accompaniment)
 *   3. Tuba / March Bass (deep rounded low brass)
 *   4. March Percussion (GM channel-10 snare, bass drum, toms, cymbals, hi-hats)
 *
 * Features smooth BGM <-> Foxhole HQ Support Stinger ducking (0.25s fade-out,
 * 0.8s fade-back), auto-leveling across 2-track to 22-track arrangements, and
 * drag-and-drop `.mid` auditioning in the preview studio.
 */

import { parseMidi } from './midiParser.js';

const STORAGE_MUTE_KEY = 'bashful_kv2_music_muted_v1';

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class MidiTrackPlayer {
  constructor(engine, parsed, trackMeta, outputNode, { loop = true, onEnded = null, onPreEnd = null, preEndLeadSec = 0 } = {}) {
    this.engine = engine;
    this.parsed = parsed;
    this.trackMeta = trackMeta;
    this.outputNode = outputNode;
    this.loop = loop;
    this.onEnded = onEnded;
    this.onPreEnd = onPreEnd;
    this.preEndLeadSec = preEndLeadSec;

    this.running = false;
    this.loopStartTime = 0;
    this.eventIndex = 0;
    this.endedNotified = false;
    this.preEndNotified = false;
    this.scheduledNodes = new Set();
    this.ownGain = null;
  }

  start(when) {
    this.running = true;
    this.loopStartTime = when;
    this.eventIndex = 0;
    this.endedNotified = false;
    this.preEndNotified = false;
  }

  stop() {
    this.running = false;
    const now = this.engine.ctx ? this.engine.ctx.currentTime : 0;
    for (const stopFn of this.scheduledNodes) {
      try {
        stopFn(now);
      } catch {
        // already stopped
      }
    }
    this.scheduledNodes.clear();
    if (this.ownGain) {
      try {
        this.ownGain.disconnect();
      } catch {
        // ignore
      }
      this.ownGain = null;
    }
  }

  getProgress(now) {
    if (!this.running || !this.parsed.durationSec) return 0;
    const elapsed = Math.max(0, now - this.loopStartTime);
    if (this.loop) {
      return (elapsed % this.parsed.durationSec) / this.parsed.durationSec;
    }
    return Math.min(1, elapsed / this.parsed.durationSec);
  }

  schedule(now, horizon) {
    if (!this.running) return;
    const { events, durationSec, normGain, drumNormGain } = this.parsed;
    if (!events.length) return;

    let safety = 0;
    while (safety++ < 4) {
      while (this.eventIndex < events.length) {
        const ev = events[this.eventIndex];
        const evTime = this.loopStartTime + ev.time;
        if (evTime > horizon) break;
        if (evTime >= now - 0.04) {
          // Guard against polyphony spike while NEVER dropping lead melody or tuba bass!
          const isEssential = ev.role === 'lead' || ev.role === 'bass';
          if (isEssential || this.scheduledNodes.size < 44) {
            this.engine._triggerMidiEvent(
              ev,
              evTime,
              normGain,
              drumNormGain ?? normGain,
              this.trackMeta,
              this.outputNode,
              this.scheduledNodes
            );
          }
        }
        this.eventIndex++;
      }

      const nextLoopTime = this.loopStartTime + durationSec;
      if (!this.loop && this.onPreEnd && !this.preEndNotified && this.preEndLeadSec > 0) {
        if (now >= nextLoopTime - this.preEndLeadSec) {
          this.preEndNotified = true;
          this.onPreEnd();
        }
      }
      if (nextLoopTime <= horizon) {
        if (this.loop) {
          this.loopStartTime = nextLoopTime;
          this.eventIndex = 0;
        } else {
          if (!this.endedNotified && now >= nextLoopTime - 0.04) {
            this.endedNotified = true;
            this.running = false;
            if (this.onEnded) this.onEnded();
          }
          break;
        }
      } else {
        break;
      }
    }
  }
}

export class MusicEngine {
  constructor() {
    this.ctx = null;
    this.musicMaster = null;
    this.bgmBus = null;
    this.bgmDuckGain = null;
    this.stingerBus = null;
    this.compressor = null;
    this.warmFilter = null;
    this.noiseBuffer = null;

    this.muted = this._loadMutedPref();
    this.volume = 0.30; // Default sits gently under SFX master (0.42)
    this.paused = false;
    this.duckTarget = 1.0;

    this.bgmPlayer = null;
    this.fadingBgmPlayers = [];
    this.stingerPlayer = null;
    this.currentBgmTrack = null;
    this.currentStingerTrack = null;
    this._bgmRequestId = 0;
    this._stingerRequestId = 0;
    this._fadeStopTimer = null;
    this._bgmTransitionTimer = null;
    this._stingerFadeTimer = null;
    this._pendingBossTransition = false;
    this._pendingTransitionKind = null;

    // Cache parsed MIDI objects by cacheKey
    this._parsedCache = new Map();

    this._timerId = null;
    this._lookaheadSec = 0.14;
    this._tickMs = 25;

    // Live 4-channel VU meters for preview studio
    this.meters = { lead: 0, chords: 0, bass: 0, drums: 0 };
    this.lastMeterDecay = performance.now();
  }

  _loadMutedPref() {
    try {
      return window.localStorage && window.localStorage.getItem(STORAGE_MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  _saveMutedPref(muted) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_MUTE_KEY, muted ? '1' : '0');
      }
    } catch {
      // ignore
    }
  }

  unlock(externalCtx = null) {
    if (!this.ctx) {
      if (externalCtx) {
        this.ctx = externalCtx;
      } else {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
      }

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -18;
      this.compressor.knee.value = 14;
      this.compressor.ratio.value = 4.0;
      this.compressor.attack.value = 0.006;
      this.compressor.release.value = 0.15;

      this.warmFilter = this.ctx.createBiquadFilter();
      this.warmFilter.type = 'lowpass';
      this.warmFilter.frequency.value = 5200;
      this.warmFilter.Q.value = 0.55;

      this.musicMaster = this.ctx.createGain();
      this.musicMaster.gain.value = this._effectiveMasterGain();

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = 1.0;

      this.bgmDuckGain = this.ctx.createGain();
      this.bgmDuckGain.gain.value = this.duckTarget;

      this.stingerBus = this.ctx.createGain();
      this.stingerBus.gain.value = 1.15;

      this.bgmBus.connect(this.bgmDuckGain);
      this.bgmDuckGain.connect(this.musicMaster);
      this.stingerBus.connect(this.musicMaster);
      this.musicMaster.connect(this.warmFilter);
      this.warmFilter.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this._createNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._ensureScheduler();
    return true;
  }

  _effectiveMasterGain() {
    if (this.muted) return 0;
    let g = Math.max(0, Math.min(1, this.volume)) * 0.34;
    // Soften gently to ~25% when the game is paused rather than hard-stopping
    if (this.paused) g *= 0.25;
    // Gently duck WWII marches while Historic Battle voice narration / radio speaks!
    if (this.voiceDucked) g *= 0.6;
    return g;
  }

  _applyMasterGain(rampSec = 0.06) {
    if (!this.ctx || !this.musicMaster) return;
    const now = this.ctx.currentTime;
    const target = this._effectiveMasterGain();
    this.musicMaster.gain.cancelScheduledValues(now);
    this.musicMaster.gain.setTargetAtTime(target, now, Math.max(0.015, rampSec * 0.35));
  }

  setMuted(muted) {
    this.muted = !!muted;
    this._saveMutedPref(this.muted);
    this._applyMasterGain(0.06);
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setVolume(vol01) {
    this.volume = Math.max(0, Math.min(1, Number(vol01) || 0));
    this._applyMasterGain(0.04);
  }

  setPaused(paused) {
    this.paused = !!paused;
    this._applyMasterGain(0.12);
  }

  setVoiceDuck(ducked) {
    this.voiceDucked = !!ducked;
    this._applyMasterGain(ducked ? 0.16 : 0.42);
  }

  _createNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 1.0);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  _ensureScheduler() {
    if (this._timerId !== null) return;
    this._timerId = window.setInterval(() => this._tick(), this._tickMs);
  }

  _stopSchedulerIfIdle() {
    if (!this.bgmPlayer && !this.stingerPlayer && this.fadingBgmPlayers.length === 0 && this._timerId !== null) {
      window.clearInterval(this._timerId);
      this._timerId = null;
    }
  }

  _tick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const horizon = now + this._lookaheadSec;

    if (this.bgmPlayer && this.bgmPlayer.running) {
      this.bgmPlayer.schedule(now, horizon);
    }
    for (let i = this.fadingBgmPlayers.length - 1; i >= 0; i--) {
      const fp = this.fadingBgmPlayers[i];
      if (fp.running) {
        fp.schedule(now, horizon);
      } else {
        this.fadingBgmPlayers.splice(i, 1);
      }
    }
    if (this.stingerPlayer && this.stingerPlayer.running) {
      this.stingerPlayer.schedule(now, horizon);
    }
  }

  /**
   * Fetch and parse a track's `.mid` file (with caching).
   */
  async loadTrack(track) {
    const cacheKey = `${track.id}:${track.midiUrl}:${track.startSec ?? ''}:${track.endSec ?? ''}:${track.tempoScale ?? 1}:${track.transpose ?? 0}`;
    if (this._parsedCache.has(cacheKey)) {
      return this._parsedCache.get(cacheKey);
    }
    const resp = await fetch(track.midiUrl);
    if (!resp.ok) {
      throw new Error(`Failed to fetch MIDI ${track.midiUrl} (HTTP ${resp.status})`);
    }
    const buf = await resp.arrayBuffer();
    const parsed = parseMidi(buf, {
      startSec: track.startSec,
      endSec: track.endSec,
      tempoScale: track.tempoScale || 1.0,
      transpose: track.transpose || 0,
    });
    this._parsedCache.set(cacheKey, parsed);
    return parsed;
  }

  /**
   * Play a custom ArrayBuffer `.mid` directly (e.g., drag-and-drop in preview studio).
   */
  playCustomMidiBuffer(arrayBuffer, title = 'Custom MIDI', externalCtx = null) {
    this.unlock(externalCtx);
    if (!this.ctx) return null;
    const parsed = parseMidi(arrayBuffer);
    const track = {
      id: 'custom_midi',
      title,
      nativeTitle: `${parsed.noteCount} notes • ${parsed.bpm} BPM • ${parsed.durationSec.toFixed(1)}s`,
      category: 'patrol',
      leadPreset: 'trumpet',
      loop: true,
    };
    this._startParsedBgm(parsed, track);
    return parsed;
  }

  async playBgm(track, externalCtx = null, options = {}) {
    if (!track || !track.midiUrl) return null;
    this.unlock(externalCtx);
    if (!this.ctx) return null;

    const reqId = ++this._bgmRequestId;
    try {
      const parsed = await this.loadTrack(track);
      if (reqId !== this._bgmRequestId) return null; // superseded by newer call
      this._startParsedBgm(parsed, track, options);
      return parsed;
    } catch (err) {
      console.error('[MusicEngine] playBgm failed:', err);
      return null;
    }
  }

  _cancelPendingStingerFade() {
    if (this._stingerFadeTimer !== null) {
      window.clearTimeout(this._stingerFadeTimer);
      this._stingerFadeTimer = null;
    }
  }

  _cancelPendingFadeStop() {
    this._cancelPendingStingerFade();
    if (this._fadeStopTimer !== null) {
      window.clearTimeout(this._fadeStopTimer);
      this._fadeStopTimer = null;
    }
    if (this._bgmTransitionTimer !== null) {
      window.clearTimeout(this._bgmTransitionTimer);
      this._bgmTransitionTimer = null;
    }
    this._pendingBossTransition = false;
    this._pendingTransitionKind = null;
  }

  _fadeOutPlayer(outgoing, fadeOutSec, now) {
    if (!outgoing) return;
    if (outgoing.ownGain) {
      outgoing.ownGain.gain.cancelScheduledValues(now);
      outgoing.ownGain.gain.setValueAtTime(Math.max(0.0001, outgoing.ownGain.gain.value), now);
      outgoing.ownGain.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);
    }
    this.fadingBgmPlayers.push(outgoing);
    window.setTimeout(() => {
      outgoing.stop();
      const idx = this.fadingBgmPlayers.indexOf(outgoing);
      if (idx >= 0) this.fadingBgmPlayers.splice(idx, 1);
      this._stopSchedulerIfIdle();
    }, Math.ceil((fadeOutSec + 0.12) * 1000));
  }

  _startParsedBgm(parsed, track, options = {}) {
    this._cancelPendingFadeStop();
    const now = this.ctx.currentTime;
    const hadPreviousBgm = !!(this.bgmPlayer && this.bgmPlayer.running);

    // Dramatic phase transition (Soviet Patrol -> German Boss Roll-In, OR Boss Defeat -> Victory Fanfare -> Victory Score):
    // 1) Smoothly fade out active BGM (if playing)
    // 2) Hold silence/SFX breathing room so Boss warning siren or Victory Fanfare rings out cleanly
    // 3) Swell incoming score in smoothly!
    if (options.mode === 'dramatic' && (hadPreviousBgm || options.forceDelay)) {
      const fadeOutSec = options.fadeOutSec ?? 1.4;
      const silenceSec = options.silenceSec ?? 1.0;
      const fadeInSec = options.fadeInSec ?? 1.2;
      const reqSnapshot = this._bgmRequestId;

      if (hadPreviousBgm) {
        const outgoing = this.bgmPlayer;
        this.bgmPlayer = null;
        this._fadeOutPlayer(outgoing, fadeOutSec, now);
      } else {
        this.stopBgm(true);
      }
      if (options.clearStinger && this.stingerPlayer) {
        this.stopStinger();
      }
      this.currentBgmTrack = { ...track, _parsed: parsed };
      this._pendingBossTransition = (options.transitionKind || 'boss') === 'boss';
      this._pendingTransitionKind = options.transitionKind || 'boss';

      const waitSec = hadPreviousBgm ? (fadeOutSec + silenceSec) : (options.idleDelaySec ?? (fadeOutSec + silenceSec));
      const delayMs = Math.round(waitSec * 1000);
      this._bgmTransitionTimer = window.setTimeout(() => {
        this._bgmTransitionTimer = null;
        this._pendingBossTransition = false;
        this._pendingTransitionKind = null;
        if (this._bgmRequestId !== reqSnapshot || !this.ctx) return;
        const t = this.ctx.currentTime;
        this.bgmBus.gain.cancelScheduledValues(t);
        this.bgmBus.gain.setValueAtTime(1.0, t);

        const trackGain = this.ctx.createGain();
        trackGain.gain.setValueAtTime(0.0001, t);
        trackGain.gain.linearRampToValueAtTime(1.0, t + fadeInSec);
        trackGain.connect(this.bgmBus);

        this.currentBgmTrack = { ...track, _parsed: parsed };
        this.bgmPlayer = new MidiTrackPlayer(this, parsed, track, trackGain, { loop: true });
        this.bgmPlayer.ownGain = trackGain;
        this.bgmPlayer.start(t + 0.04);
        this._ensureScheduler();
        this._tick();
      }, delayMs);
      return;
    }

    const crossfadeSec = hadPreviousBgm ? (options.crossfadeSec ?? 1.15) : (options.fadeInSec ?? 0.75);

    // Smoothly fade out any outgoing BGM track on its own gain node (true dual-track crossfade!)
    if (hadPreviousBgm) {
      const outgoing = this.bgmPlayer;
      this.bgmPlayer = null;
      this._fadeOutPlayer(outgoing, crossfadeSec, now);
    } else {
      this.stopBgm(true);
    }

    // Ensure master bgmBus is open (1.0) — individual per-track gain nodes handle crossfades!
    this.bgmBus.gain.cancelScheduledValues(now);
    this.bgmBus.gain.setValueAtTime(1.0, now);

    const trackGain = this.ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, now);
    trackGain.gain.linearRampToValueAtTime(1.0, now + crossfadeSec);
    trackGain.connect(this.bgmBus);

    this.currentBgmTrack = { ...track, _parsed: parsed };
    this.bgmPlayer = new MidiTrackPlayer(this, parsed, track, trackGain, { loop: true });
    this.bgmPlayer.ownGain = trackGain;
    this.bgmPlayer.start(now + 0.04);
    this._ensureScheduler();
    this._tick();
  }

  stopBgm(immediate = false) {
    this._cancelPendingFadeStop();
    this._bgmRequestId++;
    if (this.bgmPlayer) {
      this.bgmPlayer.stop();
      this.bgmPlayer = null;
    }
    for (const fp of this.fadingBgmPlayers) {
      fp.stop();
    }
    this.fadingBgmPlayers = [];
    this.currentBgmTrack = null;
    if (this.ctx && this.bgmBus && !immediate) {
      const now = this.ctx.currentTime;
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setTargetAtTime(0.0001, now, 0.05);
    }
    this._stopSchedulerIfIdle();
  }

  async playStinger(track, externalCtx = null) {
    if (!track || !track.midiUrl) return null;
    this.unlock(externalCtx);
    if (!this.ctx) return null;

    const reqId = ++this._stingerRequestId;
    try {
      const parsed = await this.loadTrack(track);
      if (reqId !== this._stingerRequestId) return null;

      if (this.stingerPlayer) {
        this.stingerPlayer.stop();
        this.stingerPlayer = null;
      }

      this._cancelPendingStingerFade();
      this._cancelPendingFadeStop();
      this.currentStingerTrack = { ...track, _parsed: parsed };
      const now = this.ctx.currentTime;

      // Smooth cinematic BGM <-> Support Stinger crossfade:
      // 1) Fade active BGM out gently over 0.90s
      // 2) Swell incoming stinger in over 0.85s (starting +0.18s)
      // 3) Fade stinger tail out over final 0.95s while BGM fades back in over 1.45s!
      const bgmFadeOutSec = 0.90;
      const stingerStartOffset = 0.18;
      const stingerFadeInSec = 0.85;
      const stingerTailFadeSec = 0.95;
      const bgmFadeBackLeadSec = 0.70;
      const bgmFadeBackSec = 1.45;

      this.duckTarget = 0.0001;
      this.bgmDuckGain.gain.cancelScheduledValues(now);
      this.bgmDuckGain.gain.setValueAtTime(Math.max(0.0001, this.bgmDuckGain.gain.value), now);
      this.bgmDuckGain.gain.linearRampToValueAtTime(0.0001, now + bgmFadeOutSec);

      const stingerDur = parsed.durationSec;
      const stingerStart = now + stingerStartOffset;
      this.stingerBus.gain.cancelScheduledValues(now);
      this.stingerBus.gain.setValueAtTime(0.0001, now);
      this.stingerBus.gain.setValueAtTime(0.0001, stingerStart);
      this.stingerBus.gain.linearRampToValueAtTime(1.12, stingerStart + stingerFadeInSec);
      if (stingerDur > 1.8) {
        const tailStart = Math.max(stingerStart + stingerFadeInSec + 0.15, stingerStart + stingerDur - stingerTailFadeSec);
        this.stingerBus.gain.setValueAtTime(1.12, tailStart);
        this.stingerBus.gain.linearRampToValueAtTime(0.0001, stingerStart + stingerDur + 0.05);
      }

      const thisStingerReq = reqId;
      this.stingerPlayer = new MidiTrackPlayer(this, parsed, track, this.stingerBus, {
        loop: false,
        preEndLeadSec: bgmFadeBackLeadSec,
        onPreEnd: () => {
          if (this._stingerRequestId === thisStingerReq) {
            this._restoreBgmFromDuck(bgmFadeBackSec);
          }
        },
        onEnded: () => {
          this.stingerPlayer = null;
          this.currentStingerTrack = null;
          if (this._stingerRequestId === thisStingerReq && this.duckTarget < 0.5) {
            this._restoreBgmFromDuck(bgmFadeBackSec);
          }
          this._stopSchedulerIfIdle();
        },
      });
      this.stingerPlayer.start(stingerStart);
      this._ensureScheduler();
      this._tick();
      return parsed;
    } catch (err) {
      console.error('[MusicEngine] playStinger failed:', err);
      return null;
    }
  }

  fadeOutStinger(supportKey = null, fadeOutSec = 0.95, bgmFadeBackSec = 1.45) {
    if (!this.ctx || !this.stingerPlayer || !this.stingerPlayer.running) return false;
    if (supportKey && (!this.currentStingerTrack || this.currentStingerTrack.supportKey !== supportKey)) {
      return false;
    }
    if (this._stingerFadeTimer !== null) return true; // already fading out

    const fadeReq = ++this._stingerRequestId;
    const now = this.ctx.currentTime;
    const d = Math.max(0.15, fadeOutSec);

    if (this.stingerBus) {
      this.stingerBus.gain.cancelScheduledValues(now);
      this.stingerBus.gain.setValueAtTime(Math.max(0.0001, this.stingerBus.gain.value), now);
      this.stingerBus.gain.linearRampToValueAtTime(0.0001, now + d);
    }
    this._restoreBgmFromDuck(bgmFadeBackSec);

    this._stingerFadeTimer = window.setTimeout(() => {
      this._stingerFadeTimer = null;
      if (this._stingerRequestId !== fadeReq) return;
      if (this.stingerPlayer) {
        this.stingerPlayer.stop();
        this.stingerPlayer = null;
      }
      this.currentStingerTrack = null;
      this._stopSchedulerIfIdle();
    }, Math.ceil((d + 0.08) * 1000));
    return true;
  }

  stopStinger() {
    this._cancelPendingStingerFade();
    this._stingerRequestId++;
    if (this.stingerPlayer) {
      this.stingerPlayer.stop();
      this.stingerPlayer = null;
    }
    this.currentStingerTrack = null;
    this._restoreBgmFromDuck();
    this._stopSchedulerIfIdle();
  }

  _restoreBgmFromDuck(durSec = 1.45) {
    this.duckTarget = 1.0;
    if (!this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setValueAtTime(Math.max(0.0001, this.bgmDuckGain.gain.value), now);
    this.bgmDuckGain.gain.linearRampToValueAtTime(1.0, now + durSec);
  }

  /**
   * Smoothly fade out all active BGM & stingers (for Stage Clear / Victory / Game Over / Title).
   */
  fadeOutAndStop(durSec = 0.85) {
    this._cancelPendingFadeStop();
    this._bgmRequestId++;
    this._stingerRequestId++;
    if (!this.ctx || (!this.bgmPlayer && !this.stingerPlayer)) {
      this.stopAll();
      return;
    }
    const now = this.ctx.currentTime;
    const d = Math.max(0.1, durSec);
    if (this.bgmBus) {
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setValueAtTime(Math.max(0.0001, this.bgmBus.gain.value), now);
      this.bgmBus.gain.linearRampToValueAtTime(0.0001, now + d);
    }
    if (this.stingerBus) {
      this.stingerBus.gain.cancelScheduledValues(now);
      this.stingerBus.gain.setValueAtTime(Math.max(0.0001, this.stingerBus.gain.value), now);
      this.stingerBus.gain.linearRampToValueAtTime(0.0001, now + d);
    }
    this._fadeStopTimer = window.setTimeout(() => {
      this._fadeStopTimer = null;
      this.stopAll();
    }, Math.ceil((d + 0.06) * 1000));
  }

  stopAll() {
    this._cancelPendingFadeStop();
    this.stopStinger();
    this.stopBgm(true);
    this.duckTarget = 1.0;
    if (this.ctx && this.bgmDuckGain) {
      const now = this.ctx.currentTime;
      this.bgmDuckGain.gain.cancelScheduledValues(now);
      this.bgmDuckGain.gain.setValueAtTime(1.0, now);
    }
  }

  getStatus() {
    const nowPerf = performance.now();
    const dt = Math.min(0.1, (nowPerf - this.lastMeterDecay) / 1000);
    this.lastMeterDecay = nowPerf;
    const decay = Math.exp(-dt * 7.5);
    this.meters.lead *= decay;
    this.meters.chords *= decay;
    this.meters.bass *= decay;
    this.meters.drums *= decay;

    const nowAudio = this.ctx ? this.ctx.currentTime : 0;
    const bgmProgress = this.bgmPlayer && this.bgmPlayer.running
      ? this.bgmPlayer.getProgress(nowAudio)
      : 0;
    const stingerProgress = this.stingerPlayer && this.stingerPlayer.running
      ? this.stingerPlayer.getProgress(nowAudio)
      : 0;

    return {
      muted: this.muted,
      volume: this.volume,
      paused: this.paused,
      bgmTrack: this.currentBgmTrack,
      bgmPlaying: !!(this.bgmPlayer && this.bgmPlayer.running),
      bossTransitioning: this._pendingBossTransition,
      transitionKind: this._pendingTransitionKind || null,
      bgmProgress,
      stingerTrack: this.currentStingerTrack,
      stingerPlaying: !!(this.stingerPlayer && this.stingerPlayer.running),
      stingerProgress,
      duckGain: this.bgmDuckGain ? this.bgmDuckGain.gain.value : 1.0,
      meters: { ...this.meters },
    };
  }

  _pulseMeter(channel, amount) {
    if (this.muted || this.paused) return;
    this.meters[channel] = Math.min(1, Math.max(this.meters[channel], amount));
  }

  _triggerMidiEvent(ev, startTime, normGain, drumNormGain, trackMeta, destNode, stopSet) {
    const isAudibleBus = (destNode === this.stingerBus) || (this.duckTarget > 0.25);
    const scale = normGain * (trackMeta.gainScale || 1.0);

    if (ev.role === 'drums') {
      const drumScale = drumNormGain * (trackMeta.gainScale || 1.0);
      this._playGmDrum(ev.midi, startTime, ev.vel * 0.30 * drumScale, destNode, stopSet);
      if (isAudibleBus) this._pulseMeter('drums', Math.min(1, 0.4 + ev.vel * 0.55));
      return;
    }

    const freq = midiToFreq(ev.midi);
    if (ev.role === 'lead') {
      this._playBrassLead(
        freq,
        startTime,
        ev.dur,
        ev.vel * 0.25 * scale,
        trackMeta.leadPreset || 'trumpet',
        destNode,
        stopSet
      );
      if (isAudibleBus) this._pulseMeter('lead', Math.min(1, 0.48 + ev.vel * 0.5));
    } else if (ev.role === 'chords') {
      this._playAccordionVoice(
        freq,
        startTime,
        ev.dur,
        ev.vel * 0.14 * scale,
        destNode,
        stopSet
      );
      if (isAudibleBus) this._pulseMeter('chords', Math.min(1, 0.35 + ev.vel * 0.45));
    } else {
      this._playTubaBass(
        freq,
        startTime,
        ev.dur,
        ev.vel * 0.28 * scale,
        destNode,
        stopSet
      );
      if (isAudibleBus) this._pulseMeter('bass', Math.min(1, 0.45 + ev.vel * 0.48));
    }
  }

  /**
   * 16-bit Retro MIDI Brass Lead (Trumpet / Heavy German Brass / Bayan-Brass).
   */
  _playBrassLead(freq, startTime, durSec, gainAmt, preset, destNode, stopSet) {
    const ctx = this.ctx;
    const playDur = Math.max(0.04, Math.min(2.6, durSec * 0.92));
    const release = Math.min(0.11, playDur * 0.3 + 0.04);
    const endTime = startTime + playDur + release;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    let detune = 5.5;
    let peakCut = 2750;
    let susCut = 1600;
    let attack = 0.018;

    if (preset === 'heavyBrass') {
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      detune = 7.0;
      peakCut = 2150;
      susCut = 1280;
      attack = 0.022;
    } else if (preset === 'bayanBrass') {
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      detune = 9.0; // warm Russian bayan musette detune
      peakCut = 2850;
      susCut = 1750;
      attack = 0.015;
    } else {
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
    }

    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq, startTime);
    osc1.detune.setValueAtTime(-detune, startTime);
    osc2.detune.setValueAtTime(detune, startTime);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.3, startTime);
    filter.frequency.setValueAtTime(700, startTime);
    filter.frequency.linearRampToValueAtTime(peakCut, startTime + attack + 0.03);
    filter.frequency.exponentialRampToValueAtTime(susCut, startTime + Math.min(playDur, 0.22));

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainAmt, startTime + attack);
    env.gain.setValueAtTime(gainAmt * 0.82, startTime + Math.max(attack + 0.01, playDur));
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(destNode);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(endTime + 0.02);
    osc2.stop(endTime + 0.02);

    const stopper = (t) => {
      env.gain.cancelScheduledValues(t);
      env.gain.setTargetAtTime(0.0001, t, 0.015);
      osc1.stop(t + 0.05);
      osc2.stop(t + 0.05);
    };
    stopSet.add(stopper);
    osc1.onended = () => stopSet.delete(stopper);
  }

  /**
   * 16-bit Bayan / Accordion accompaniment reed voice (single oscillator + warm filter
   * for crisp polyphony without CPU spikes on full orchestral MIDIs).
   */
  _playAccordionVoice(freq, startTime, durSec, gainAmt, destNode, stopSet) {
    const ctx = this.ctx;
    const playDur = Math.max(0.035, Math.min(2.0, durSec * 0.85));
    const release = 0.065;
    const endTime = startTime + playDur + release;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, startTime);
    filter.Q.setValueAtTime(0.75, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainAmt, startTime + 0.014);
    env.gain.setValueAtTime(gainAmt * 0.72, startTime + Math.max(0.02, playDur));
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc.connect(filter);
    filter.connect(env);
    env.connect(destNode);

    osc.start(startTime);
    osc.stop(endTime + 0.02);

    const stopper = (t) => {
      env.gain.cancelScheduledValues(t);
      env.gain.setTargetAtTime(0.0001, t, 0.015);
      osc.stop(t + 0.05);
    };
    stopSet.add(stopper);
    osc.onended = () => stopSet.delete(stopper);
  }

  /**
   * Deep rounded Marching Tuba / Low-Brass Bass voice.
   */
  _playTubaBass(freq, startTime, durSec, gainAmt, destNode, stopSet) {
    const ctx = this.ctx;
    const playDur = Math.max(0.04, Math.min(1.8, durSec * 0.85));
    const release = 0.075;
    const endTime = startTime + playDur + release;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startTime);
    filter.frequency.exponentialRampToValueAtTime(220, startTime + Math.min(0.18, playDur));

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainAmt, startTime + 0.015);
    env.gain.setValueAtTime(gainAmt * 0.76, startTime + Math.max(0.02, playDur));
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc.connect(filter);
    filter.connect(env);
    env.connect(destNode);

    osc.start(startTime);
    osc.stop(endTime + 0.02);

    const stopper = (t) => {
      env.gain.cancelScheduledValues(t);
      env.gain.setTargetAtTime(0.0001, t, 0.015);
      osc.stop(t + 0.05);
    };
    stopSet.add(stopper);
    osc.onended = () => stopSet.delete(stopper);
  }

  /**
   * Standard General MIDI Channel-10 Drum Kit mapper -> crisp military march percussion!
   */
  _playGmDrum(note, startTime, gainAmt, destNode, stopSet) {
    if (note === 35 || note === 36) {
      this._drumKick(startTime, gainAmt * 1.15, destNode, stopSet);
    } else if (note === 38 || note === 40 || note === 37 || note === 39) {
      this._drumSnare(startTime, gainAmt * 0.82, 0.11, destNode, stopSet);
    } else if (note === 49 || note === 52 || note === 55 || note === 57) {
      this._drumCymbal(startTime, gainAmt * 0.42, destNode, stopSet);
    } else if (note === 42 || note === 44 || note === 46 || note === 51 || note === 53 || note === 59) {
      this._drumHat(startTime, gainAmt * 0.28, destNode, stopSet);
    } else if (note >= 41 && note <= 50) {
      // Toms / timpani hits
      const tomFreq = 85 + (note - 41) * 14;
      this._drumTom(startTime, tomFreq, gainAmt * 0.75, destNode, stopSet);
    } else {
      this._drumHat(startTime, gainAmt * 0.22, destNode, stopSet);
    }
  }

  _drumKick(startTime, gainAmt, destNode, stopSet) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(124, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.13);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainAmt, startTime + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.19);
    osc.connect(env);
    env.connect(destNode);
    osc.start(startTime);
    osc.stop(startTime + 0.21);
    const stopper = (t) => { env.gain.cancelScheduledValues(t); env.gain.setTargetAtTime(0.0001, t, 0.01); osc.stop(t + 0.04); };
    stopSet.add(stopper);
    osc.onended = () => stopSet.delete(stopper);
  }

  _drumTom(startTime, baseFreq, gainAmt, destNode, stopSet) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.25, startTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.7, startTime + 0.14);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainAmt, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.18);
    osc.connect(env);
    env.connect(destNode);
    osc.start(startTime);
    osc.stop(startTime + 0.2);
    const stopper = (t) => { env.gain.cancelScheduledValues(t); env.gain.setTargetAtTime(0.0001, t, 0.01); osc.stop(t + 0.04); };
    stopSet.add(stopper);
    osc.onended = () => stopSet.delete(stopper);
  }

  _drumSnare(startTime, gainAmt, decaySec, destNode, stopSet) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, startTime);
    bp.Q.setValueAtTime(1.1, startTime);
    const nEnv = ctx.createGain();
    nEnv.gain.setValueAtTime(0.0001, startTime);
    nEnv.gain.linearRampToValueAtTime(gainAmt, startTime + 0.004);
    nEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + decaySec);
    src.connect(bp);
    bp.connect(nEnv);
    nEnv.connect(destNode);
    src.start(startTime);
    src.stop(startTime + decaySec + 0.02);
    const stopper = (t) => { nEnv.gain.cancelScheduledValues(t); nEnv.gain.setTargetAtTime(0.0001, t, 0.01); src.stop(t + 0.04); };
    stopSet.add(stopper);
    src.onended = () => stopSet.delete(stopper);
  }

  _drumCymbal(startTime, gainAmt, destNode, stopSet) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3400, startTime);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainAmt, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.42);
    src.connect(hp);
    hp.connect(env);
    env.connect(destNode);
    src.start(startTime);
    src.stop(startTime + 0.45);
    const stopper = (t) => { env.gain.cancelScheduledValues(t); env.gain.setTargetAtTime(0.0001, t, 0.015); src.stop(t + 0.05); };
    stopSet.add(stopper);
    src.onended = () => stopSet.delete(stopper);
  }

  _drumHat(startTime, gainAmt, destNode, stopSet) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(4800, startTime);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gainAmt, startTime);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045);
    src.connect(hp);
    hp.connect(env);
    env.connect(destNode);
    src.start(startTime);
    src.stop(startTime + 0.06);
    const stopper = (t) => { env.gain.cancelScheduledValues(t); env.gain.setTargetAtTime(0.0001, t, 0.01); src.stop(t + 0.03); };
    stopSet.add(stopper);
    src.onended = () => stopSet.delete(stopper);
  }
}
