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

  playRandomBoss(externalCtx = null) {
    const track = this._pickRandomAvoidingRepeat(BOSS_TRACKS, this._lastBossId);
    if (!track) return null;
    this._lastBossId = track.id;
    this.engine.playBgm(track, externalCtx);
    return track;
  }

  playSupportStinger(supportKey, externalCtx = null) {
    const track = SUPPORT_STINGER_MAP[supportKey];
    if (!track) return null;
    this.engine.playStinger(track, externalCtx);
    return track;
  }

  playTrackById(id, externalCtx = null) {
    const track = TRACK_BY_ID.get(id);
    if (!track) return null;
    if (track.category === 'support') {
      this.engine.playStinger(track, externalCtx);
    } else {
      this.engine.playBgm(track, externalCtx);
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

export { PATROL_TRACKS, SUPPORT_STINGERS, BOSS_TRACKS, ALL_TRACKS };
