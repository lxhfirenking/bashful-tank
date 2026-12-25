/**
 * Complete Standard MIDI File (SMF Format 0 & 1) Binary Parser + Band Arranger
 * for Bashful KV-2: Woodland Patrol.
 *
 * Parses real `.mid` / `.kar` binary files (with full running status, multi-tempo
 * map, GM program changes, and channel-10 percussion) into normalized, deduplicated
 * note events ready for our 16-bit Retro MIDI Brass & Accordion Band synth.
 */

function readUint16BE(view, off) {
  return view.getUint16(off, false);
}

function readUint32BE(view, off) {
  return view.getUint32(off, false);
}

function readVLQ(bytes, state) {
  let val = 0;
  while (state.pos < state.end) {
    const b = bytes[state.pos++];
    val = (val << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) break;
  }
  return val;
}

/**
 * Convert GM program + pitch + channel into one of our 4 band roles:
 * 'lead' | 'chords' | 'bass' | 'drums'
 */
function classifyRole(ch, prog, midi, isTopVoice) {
  if (ch === 9) return 'drums';
  // GM Bass / Tuba / Contrabass programs
  if ((prog >= 32 && prog <= 39) || prog === 58 || prog === 43 || midi <= 47) {
    return 'bass';
  }
  // Brass / Woodwind / Solo Lead / Bowed lead / Accordion lead
  if (
    (prog >= 56 && prog <= 87) ||
    (prog >= 21 && prog <= 23) ||
    (prog >= 40 && prog <= 42)
  ) {
    return midi >= 55 ? 'lead' : 'chords';
  }
  // Piano / Guitar / Strings / Ensemble: top voice plays brass lead, lower voices play accordion/chords
  if (isTopVoice && midi >= 58) return 'lead';
  if (midi <= 50) return 'bass';
  return 'chords';
}

/**
 * Parse a Standard MIDI File ArrayBuffer into timed musical events.
 *
 * @param {ArrayBuffer|Uint8Array} input
 * @param {object} [opts]
 * @param {number} [opts.startSec] - Optional slice start time in seconds (for stingers)
 * @param {number} [opts.endSec]   - Optional slice end time in seconds (for stingers)
 * @param {number} [opts.tempoScale=1] - Optional tempo multiplier (>1 faster, <1 slower)
 * @param {number} [opts.transpose=0]  - Optional semitone transpose
 */
export function parseMidi(input, opts = {}) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (bytes.length < 14) {
    throw new Error('MIDI file too short');
  }
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic !== 'MThd') {
    throw new Error(`Invalid MIDI header: "${magic}"`);
  }

  const headerLen = readUint32BE(view, 4);
  const format = readUint16BE(view, 8);
  const numTracks = readUint16BE(view, 10);
  const division = readUint16BE(view, 12);
  if (division & 0x8000) {
    throw new Error('SMPTE time division not supported');
  }
  const ppq = division || 480;

  let pos = 8 + headerLen;
  const tempoEvents = [{ tick: 0, usPerBeat: 500000 }]; // default 120 BPM
  const rawNotes = [];
  const trackNames = [];

  for (let t = 0; t < numTracks && pos + 8 <= bytes.length; t++) {
    const chunkId = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
    const chunkLen = readUint32BE(view, pos + 4);
    pos += 8;
    const end = Math.min(bytes.length, pos + chunkLen);
    if (chunkId !== 'MTrk') {
      pos = end;
      continue;
    }

    const state = { pos, end };
    let tick = 0;
    let runningStatus = 0;
    const chProgram = new Uint8Array(16);
    // Open note stacks per (ch * 128 + pitch)
    const active = new Map();

    while (state.pos < state.end) {
      const delta = readVLQ(bytes, state);
      tick += delta;
      if (state.pos >= state.end) break;

      let status = bytes[state.pos];
      if (status < 0x80) {
        status = runningStatus;
      } else {
        state.pos++;
        if (status < 0xf0) runningStatus = status;
      }

      if (status === 0xff) {
        if (state.pos >= state.end) break;
        const metaType = bytes[state.pos++];
        const metaLen = readVLQ(bytes, state);
        if (metaType === 0x51 && metaLen === 3 && state.pos + 3 <= state.end) {
          const us = (bytes[state.pos] << 16) | (bytes[state.pos + 1] << 8) | bytes[state.pos + 2];
          if (us > 10000 && us < 5000000) {
            tempoEvents.push({ tick, usPerBeat: us });
          }
        } else if (metaType === 0x03 && metaLen > 0 && state.pos + metaLen <= state.end) {
          let name = '';
          for (let i = 0; i < metaLen; i++) {
            const c = bytes[state.pos + i];
            if (c >= 32 && c <= 126) name += String.fromCharCode(c);
          }
          name = name.trim();
          if (name) trackNames.push(name);
        }
        state.pos += metaLen;
      } else if (status === 0xf0 || status === 0xf7) {
        const sysexLen = readVLQ(bytes, state);
        state.pos += sysexLen;
      } else {
        const cmd = status & 0xf0;
        const ch = status & 0x0f;
        if (cmd === 0xc0) {
          if (state.pos < state.end) chProgram[ch] = bytes[state.pos++];
        } else if (cmd === 0xd0) {
          state.pos += 1;
        } else if (cmd === 0x90 || cmd === 0x80) {
          if (state.pos + 2 > state.end) break;
          const pitch = bytes[state.pos++];
          const vel = bytes[state.pos++];
          const key = (ch << 7) | pitch;
          const isOn = cmd === 0x90 && vel > 0;

          if (isOn) {
            // Close any overlapping identical note on same channel
            const prev = active.get(key);
            if (prev) {
              rawNotes.push({
                ...prev,
                endTick: Math.max(prev.startTick + 1, tick),
              });
            }
            active.set(key, {
              startTick: tick,
              pitch,
              vel: vel / 127,
              ch,
              prog: chProgram[ch],
              track: t,
            });
          } else {
            const prev = active.get(key);
            if (prev) {
              active.delete(key);
              rawNotes.push({
                ...prev,
                endTick: Math.max(prev.startTick + 1, tick),
              });
            }
          }
        } else {
          // 0xA0 poly aftertouch, 0xB0 CC, 0xE0 pitch bend -> 2 data bytes
          state.pos += 2;
        }
      }
    }

    // Close any dangling notes at end of track
    for (const prev of active.values()) {
      rawNotes.push({
        ...prev,
        endTick: Math.max(prev.startTick + Math.round(ppq * 0.5), tick),
      });
    }
    pos = end;
  }

  // Build sorted deduplicated tempo map for exact tick -> seconds conversion
  tempoEvents.sort((a, b) => a.tick - b.tick);
  const tempoMap = [];
  for (let i = 0; i < tempoEvents.length; i++) {
    const te = tempoEvents[i];
    if (tempoMap.length && tempoMap[tempoMap.length - 1].tick === te.tick) {
      tempoMap[tempoMap.length - 1] = te;
    } else {
      tempoMap.push(te);
    }
  }

  // Precompute cumulative seconds at each tempo segment boundary
  const tempoScale = opts.tempoScale || 1.0;
  let accSec = 0;
  for (let i = 0; i < tempoMap.length; i++) {
    if (i > 0) {
      const dtTicks = tempoMap[i].tick - tempoMap[i - 1].tick;
      accSec += ((dtTicks / ppq) * (tempoMap[i - 1].usPerBeat / 1e6)) / tempoScale;
    }
    tempoMap[i].sec = accSec;
  }

  function tickToSec(tk) {
    let lo = 0;
    let hi = tempoMap.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (tempoMap[mid].tick <= tk) lo = mid;
      else hi = mid - 1;
    }
    const seg = tempoMap[lo];
    return seg.sec + (((tk - seg.tick) / ppq) * (seg.usPerBeat / 1e6)) / tempoScale;
  }

  // Compute global pitched register so we NEVER scramble relative octaves between tracks!
  // (Previously shifting individual tracks independently could drop a melody track below its chords.)
  const allPitches = [];
  for (const n of rawNotes) {
    if (n.ch !== 9) allPitches.push(n.pitch);
  }
  allPitches.sort((a, b) => a - b);
  const globalMed = allPitches.length ? allPitches[Math.floor(allPitches.length * 0.5)] : 64;
  let globalShift = 0;
  if (globalMed > 84) globalShift = -12;
  else if (globalMed < 46) globalShift = 12;

  const transpose = (opts.transpose || 0) + globalShift;

  // Convert raw notes to seconds (keeping exact relative octaves across all tracks!)
  let timed = rawNotes.map((n) => {
    const startSec = tickToSec(n.startTick);
    const endSec = tickToSec(n.endTick);
    const dur = Math.max(0.035, Math.min(4.0, endSec - startSec));
    let midi = n.ch === 9 ? n.pitch : n.pitch + transpose;
    if (n.ch !== 9) {
      // Gently tame extreme piccolo/sub-bass outliers without scrambling inner voices
      while (midi > 89) midi -= 12;
      while (midi < 28) midi += 12;
    }
    return {
      time: startSec,
      dur,
      midi,
      vel: Math.max(0.12, Math.min(1.0, n.vel)),
      ch: n.ch,
      prog: n.prog,
      track: n.track,
    };
  });

  timed.sort((a, b) => a.time - b.time || b.midi - a.midi);
  if (timed.length === 0) {
    return { events: [], durationSec: 1, bpm: 120, noteCount: 0, trackNames, normGain: 1 };
  }

  // Optional excerpt slicing (for Support Stingers!) or leading-silence trim
  const firstRawTime = timed[0].time;
  const sliceStart = opts.startSec !== undefined ? opts.startSec : firstRawTime;
  const sliceEnd = opts.endSec !== undefined ? opts.endSec : Infinity;

  if (opts.startSec !== undefined || opts.endSec !== undefined) {
    timed = timed
      .filter((n) => n.time >= sliceStart - 0.02 && n.time < sliceEnd)
      .map((n) => ({
        ...n,
        time: Math.max(0, n.time - sliceStart),
        dur: Math.min(n.dur, Math.max(0.05, sliceEnd - n.time + 0.15)),
      }));
  } else {
    // Trim leading silence so tracks kick in immediately
    const trimOffset = Math.max(0, firstRawTime - 0.04);
    if (trimOffset > 0.02) {
      timed = timed.map((n) => ({ ...n, time: Math.max(0, n.time - trimOffset) }));
    }
  }

  // Group into 35ms onset buckets so we can:
  // 1) Deduplicate unison orchestra doublings across 15-22 tracks
  // 2) Keep 1 crisp top melody lead + 1 clean bass + at most 3 mid-register harmony voices (+ drums)
  //    so bloated 14-note chords never drown out the melody or trip the polyphony limit!
  const bucketGroups = new Map();
  for (const n of timed) {
    const bIdx = Math.round(n.time * 28); // ~35ms onset buckets
    let grp = bucketGroups.get(bIdx);
    if (!grp) {
      grp = { pitched: new Map(), drums: new Map() };
      bucketGroups.set(bIdx, grp);
    }
    if (n.ch === 9) {
      const prev = grp.drums.get(n.midi);
      if (!prev || n.vel > prev.vel) {
        grp.drums.set(n.midi, { time: n.time, dur: n.dur, midi: n.midi, vel: n.vel, role: 'drums' });
      }
    } else {
      const prev = grp.pitched.get(n.midi);
      if (prev) {
        prev.vel = Math.max(prev.vel, n.vel);
        prev.dur = Math.max(prev.dur, n.dur);
      } else {
        grp.pitched.set(n.midi, { ...n });
      }
    }
  }

  const events = [];
  for (const grp of bucketGroups.values()) {
    for (const d of grp.drums.values()) events.push(d);

    const pitched = Array.from(grp.pitched.values()).sort((a, b) => b.midi - a.midi);
    if (pitched.length === 0) continue;

    // Top-most pitched note always gets lead brass voice (down to D3/50 when exposed as top voice)
    const top = pitched[0];
    const topRole = top.midi >= 50 ? 'lead' : classifyRole(top.ch, top.prog, top.midi, true);
    events.push({ time: top.time, dur: top.dur, midi: top.midi, vel: top.vel, role: topRole });

    // Lowest note (if distinct and bass-register) gets clean tuba bass voice
    let usedLowIdx = -1;
    if (pitched.length >= 2) {
      const low = pitched[pitched.length - 1];
      if (low.midi <= 54 && top.midi - low.midi >= 5) {
        usedLowIdx = pitched.length - 1;
        events.push({ time: low.time, dur: low.dur, midi: low.midi, vel: low.vel, role: 'bass' });
      }
    }

    // Select up to 3 distinct mid-register harmony notes (skipping redundant octave doublings of top/low)
    let chordCount = 0;
    const topPc = top.midi % 12;
    for (let i = 1; i < pitched.length && chordCount < 3; i++) {
      if (i === usedLowIdx) continue;
      const n = pitched[i];
      // Prefer inner harmony voices with distinct pitch classes over stacked octave doublings
      if (pitched.length > 5 && n.midi % 12 === topPc && Math.abs(top.midi - n.midi) === 12) {
        continue;
      }
      const role = n.midi <= 47 ? 'bass' : 'chords';
      events.push({ time: n.time, dur: n.dur, midi: n.midi, vel: n.vel, role });
      chordCount++;
    }
  }

  events.sort((a, b) => a.time - b.time);

  // Measure duration
  let durationSec = 1;
  for (const ev of events) {
    const endT = ev.time + Math.min(ev.dur, 0.8);
    if (endT > durationSec) durationSec = endT;
  }
  if (opts.endSec !== undefined && opts.startSec !== undefined) {
    durationSec = Math.max(1, opts.endSec - opts.startSec);
  } else {
    durationSec += 0.35; // tiny natural loop breath
  }

  // Gentle game-BGM dynamic range compression so quiet `piano` sections (like the Trio
  // of Preussens Gloria where MIDI velocity drops from 0.32 to 0.15) stay rich and audible
  // in combat while preserving natural phrasing!
  const pitchedVels = [];
  for (const ev of events) {
    if (ev.role !== 'drums') pitchedVels.push(ev.vel);
  }
  pitchedVels.sort((a, b) => a - b);
  const refVel = pitchedVels.length
    ? pitchedVels[Math.floor(pitchedVels.length * 0.75)]
    : 0.7;

  if (refVel > 0.05) {
    for (const ev of events) {
      if (ev.role === 'drums') continue;
      const ratio = ev.vel / refVel;
      if (ratio < 1.0) {
        // Compress downward dips (~2.4:1): 0.45x -> 0.71x (warm musical contrast, never too quiet!)
        ev.vel = Math.min(1.0, refVel * Math.pow(Math.max(0.15, ratio), 0.42));
      } else if (ratio > 1.0) {
        // Gently tame sharp velocity spikes so loud accents stay balanced
        ev.vel = Math.min(1.0, refVel * Math.pow(ratio, 0.7));
      }
    }
  }

  // Broadcast-style loudness normalization (75th-percentile 2-second window RMS)
  // Accounts for BOTH note velocity (e.g. Preussens Gloria avg vel=0.29 vs Katyusha 0.95)
  // AND polyphony/role weights so every single track sits at uniform perceived loudness!
  const ROLE_WEIGHT = { lead: 0.25, bass: 0.28, chords: 0.14 };
  const winSec = 2.0;
  const numWins = Math.max(1, Math.ceil(durationSec / winSec));
  const winEnergy = new Float64Array(numWins);
  let drumVelSum = 0;
  let drumCount = 0;

  for (const ev of events) {
    if (ev.role === 'drums') {
      drumVelSum += ev.vel;
      drumCount++;
      continue;
    }
    const w = ROLE_WEIGHT[ev.role] || 0.16;
    const amp = w * ev.vel;
    const dur = Math.min(ev.dur, 0.75);
    const wi = Math.min(numWins - 1, Math.floor(ev.time / winSec));
    winEnergy[wi] += amp * amp * dur;
  }

  const activeRms = [];
  for (let i = 0; i < numWins; i++) {
    const rms = Math.sqrt(winEnergy[i] / winSec);
    if (rms > 0.005) activeRms.push(rms);
  }
  activeRms.sort((a, b) => a - b);
  const refRms = activeRms.length
    ? activeRms[Math.floor(activeRms.length * 0.75)]
    : 0.22;

  // Target acoustic RMS = 0.26 (calibrated to match Three Tankists / Panzerlied / Katyusha)
  const TARGET_RMS = 0.26;
  const normGain = Math.max(0.45, Math.min(3.2, TARGET_RMS / Math.max(0.05, refRms)));

  // Normalize drums independently so boosting quiet brass melodies never over-drives drums
  const avgDrumVel = drumCount > 0 ? drumVelSum / drumCount : 0.7;
  const drumNormGain = Math.max(0.55, Math.min(1.8, 0.75 / Math.max(0.15, avgDrumVel)));

  const initialBpm = Math.round((60000000 / tempoMap[0].usPerBeat) * tempoScale);

  return {
    format,
    ppq,
    bpm: initialBpm,
    durationSec,
    noteCount: events.length,
    trackNames,
    normGain,
    drumNormGain,
    refRms,
    events,
  };
}
