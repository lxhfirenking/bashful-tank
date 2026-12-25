/**
 * High-level MusicManager for Bashful KV-2: Woodland Patrol.
 * Coordinates randomized Patrol background music, randomized Boss battle themes,
 * and one-shot Foxhole HQ Support Stingers using real Standard MIDI (.mid) files.
 */

import { MusicEngine } from './musicEngine.js';
import {
  PATROL_TRACKS,
  SUPPORT_STINGERS,
  SUPPORT_STINGER_MAP,
  BOSS_TRACKS,
  VICTORY_TRACKS,
  VICTORY_TRACK_MAP,
  ALL_TRACKS,
} from './tracks/catalog.js';

const TRACK_BY_ID = new Map(ALL_TRACKS.map((t) => [t.id, t]));

export class MusicManager {
  constructor() {
    this.engine = new MusicEngine();
    this._lastPatrolId = null;
    this._lastBossId = null;
  }

  get muted() {
    return this.engine.muted;
  }

  get volume() {
    return this.engine.volume;
  }

  unlock(externalCtx = null) {
    return this.engine.unlock(externalCtx);
  }

  setMuted(muted) {
    this.engine.setMuted(muted);
  }

  toggleMute() {
    return this.engine.toggleMute();
  }

  setVolume(vol01) {
    this.engine.setVolume(vol01);
  }

  setPaused(paused) {
    this.engine.setPaused(paused);
  }

  async preloadTrack(track) {
    return this.engine.loadTrack(track);
  }

  playCustomMidiBuffer(arrayBuffer, title, externalCtx = null) {
    return this.engine.playCustomMidiBuffer(arrayBuffer, title, externalCtx);
  }

  _pickRandomAvoidingRepeat(list, lastId) {
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    const pool = list.filter((t) => t.id !== lastId);
    return pool[Math.floor(Math.random() * pool.length)] || list[0];
  }

  playRandomPatrol(externalCtx = null) {
    const track = this._pickRandomAvoidingRepeat(PATROL_TRACKS, this._lastPatrolId);
    if (!track) return null;
    this._lastPatrolId = track.id;
    this.engine.playBgm(track, externalCtx);
    return track;
  }

  playRandomBoss(externalCtx = null, options = {}) {
    const track = this._pickRandomAvoidingRepeat(BOSS_TRACKS, this._lastBossId);
    if (!track) return null;
    this._lastBossId = track.id;
    // Dramatic battle phase transition when switching from Patrol -> Boss:
    // 1.4s Soviet fade-out -> 1.0s tense silence -> 1.2s German Boss fade-in!
    this.engine.playBgm(track, externalCtx, {
      mode: 'dramatic',
      transitionKind: 'boss',
      fadeOutSec: 1.4,
      silenceSec: 1.0,
      fadeInSec: 1.2,
      ...options,
    });
    return track;
  }

  playInterstageVictory(externalCtx = null, options = {}) {
    const track = VICTORY_TRACK_MAP.interstage;
    if (!track) return null;
    // Boss fade-out (0.9s) + 0.6s fanfare breathing room (~1.5s total while playVictory() rings) -> 1.1s smooth fade-in!
    this.engine.playBgm(track, externalCtx, {
      mode: 'dramatic',
      transitionKind: 'victory',
      forceDelay: true,
      clearStinger: true,
      fadeOutSec: 0.9,
      silenceSec: 0.6,
      idleDelaySec: 1.2,
      fadeInSec: 1.1,
      ...options,
    });
    return track;
  }

  playFinalVictory(externalCtx = null, options = {}) {
    const track = VICTORY_TRACK_MAP.final;
    if (!track) return null;
    this.engine.playBgm(track, externalCtx, {
      mode: 'dramatic',
      transitionKind: 'victory',
      forceDelay: true,
      clearStinger: true,
      fadeOutSec: 0.9,
      silenceSec: 0.6,
      idleDelaySec: 1.2,
      fadeInSec: 1.1,
      ...options,
    });
    return track;
  }

  playSupportStinger(supportKey, externalCtx = null) {
    const track = SUPPORT_STINGER_MAP[supportKey];
    if (!track) return null;
    this.engine.playStinger(track, externalCtx);
    return track;
  }

  fadeOutSupportStinger(supportKey = null, fadeOutSec = 0.95, bgmFadeBackSec = 1.45) {
    return this.engine.fadeOutStinger(supportKey, fadeOutSec, bgmFadeBackSec);
  }

  playTrackById(id, externalCtx = null, options = {}) {
    const track = TRACK_BY_ID.get(id);
    if (!track) return null;
    if (track.category === 'support') {
      this.engine.playStinger(track, externalCtx);
    } else {
      const currentBgm = this.engine.currentBgmTrack;
      const isPatrolToBoss =
        track.category === 'boss' &&
        currentBgm &&
        currentBgm.category === 'patrol' &&
        this.engine.bgmPlayer &&
        this.engine.bgmPlayer.running;
      const opts = isPatrolToBoss
        ? { mode: 'dramatic', fadeOutSec: 1.4, silenceSec: 1.0, fadeInSec: 1.2, ...options }
        : options;
      this.engine.playBgm(track, externalCtx, opts);
    }
    return track;
  }

  stopBgm() {
    this.engine.stopBgm();
  }

  stopStinger() {
    this.engine.stopStinger();
  }

  stopAll() {
    this.engine.stopAll();
  }

  fadeOutAndStop(durSec = 0.85) {
    this.engine.fadeOutAndStop(durSec);
  }

  getStatus() {
    return this.engine.getStatus();
  }
}

export { PATROL_TRACKS, SUPPORT_STINGERS, BOSS_TRACKS, VICTORY_TRACKS, ALL_TRACKS };
