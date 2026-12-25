# Verified MIDI Sourcing & Catalog Reference

## 1. Proven Public MIDI Sources

| Source | Best For | Access Notes |
|---|---|---|
| `github.com/Pattis77/ss14-midi-dump` | German marches (`THEME - GERMAN`), Soviet classics (`THEME - REV`) | Direct raw `.mid` via `raw.githubusercontent.com` |
| `github.com/Raylative/SS14MIDI_Collection` | Large curated 7,800+ MIDI repo (e.g. `Tri Tankista`) | Direct raw `.mid`; always inspect notes to avoid same-name collisions |
| `github.com/Wohlstand/MyMusic` | High-craft 18-track GM Russian band covers (e.g. `Proschanie slav'anki GM.mid`) | Direct raw `.mid` |
| `github.com/KiyoEditz/Maestro` | Clean piano/solo `.mid` backups (`Katyusha.mid`, `Erika.mid`) | Direct raw `.mid` |
| `ingeb.org/Lieder/` | Clean historical German marches (`aufderhe.mid`, `obssturm.mid`, `aufansba.mid`) | Direct HTTP `.mid`; check melody (`preussen.mid` is *Preußenlied*, not *Preußens Gloria*) |
| `onlinesequencer.net` | Rare Soviet marches & multi-track band scores (`#1504632`, `#4177576`, `#2248359`) | Free, no login; exports `.mid` via client-side `blob:` button in browser |
| `midifind.com` | Russian war & folk songs (`voennye_pesni`, `narodnye_pesni`) | Search in **Cyrillic**; use real `.mid` link inside `#download_midi` (ignore ad buttons) |
| `furbnet.com` | Multi-track military band `.mid` files (e.g. 13-track *Aviamarch*) | Direct `.mid` download |
| `musescore.com` / `imslp.org` | **Visual sheet music verification** (Page 1 staff screenshots) | Free to view Page 1 in browser without login; inspect with `read_file` |

### Search Tip for Hard-to-Find Soviet & German Marches
- Always query across **English + Native + Chinese/Transliterated** names when hunting rare marches:
  - *March of the Soviet Tankmen* / `Марш советских танкистов` / `Броня крепка` / `Soviet Tankists` / `苏联坦克兵进行曲`
  - *Across the Field Tanks Thundered* / `На поле танки грохотали` / `na_pole_tanki_grohotali`
  - *March of the Red Cavalry* / `Марш Будённого` / `Budyonny` / `Konarmeyskaya` / `布琼尼骑兵进行曲`
  - *March of the Soviet Air Force* / `Авиамарш` / `Всё выше` / `Aviamarch` / `Russian Aerospace Forces` / `斯大林空军进行曲`

---

## 2. `src/audio/tracks/catalog.js` Entry Schema

```js
{
  id: 'unique_track_id',
  title: 'Display Title',
  nativeTitle: 'Original Language Title / Composer',
  category: 'patrol' | 'support' | 'boss',
  supportKey: 'bt7' | 'il2' | 'katyusha',   // support tracks only
  hotkey: '1' | '2' | '3',                  // support tracks only
  midiUrl: './assets/midi/file_name.mid',
  sourceLabel: 'Human-readable provenance',
  sourceUrl: 'https://verified-source-page',
  loop: true,                               // false for one-shot support stingers
  leadPreset: 'trumpet' | 'bayanBrass' | 'heavyBrass',
  startSec: 0.0,                            // optional: skip muddy intro or jump to chorus
  endSec: 5.75,                             // optional: crisp stinger cutoff on resolution/climax
  transpose: 0,                             // optional: +12 if whole MIDI is written in octave 3
  tempoScale: 1.0,                          // optional: e.g. 0.90 if MIDI plays slightly brisk
  gainScale: 1.0,                           // optional fine trim (±0.05) on top of auto-RMS
  description: 'Short description shown on music-preview.html card.',
}
```

### Lead Preset Guide
- `'trumpet'` — Crisp bright 16-bit military cornet/trumpet (`March of the Soviet Tankmen`, `Farewell of Slavianka`, `Preußens Gloria`, `BT-7`, `Il-2`).
- `'bayanBrass'` — Slightly wider musette detune (`±9 cents`) for soulful Russian accordion/bayan warmth (`Three Tankists`, `Across the Field Tanks Thundered`, `Polyushko-Polye`, `Katyusha`).
- `'heavyBrass'` — Dual sawtooth with warmer lowpass (`2150 Hz → 1280 Hz`) for heavy German armor weight (`Panzerlied`, `Erika`, `Königgrätzer Marsch`).

---

## 3. Current 14-Track Benchmark Roster

| Category | Track | File | Key Tuning | Notes / Length |
|---|---|---|---|---|
| Patrol | March of the Soviet Tankmen | `march_soviet_tankmen.mid` | `transpose: 12`, `trumpet` | 271 notes · `60.4 s` |
| Patrol | Three Tankists | `three_tankists.mid` | `bayanBrass` | 1,609 notes · `112.3 s` |
| Patrol | Across the Field Tanks Thundered | `across_the_field.mid` | `startSec: 19.20`, `bayanBrass` | 359 notes · `53.1 s` |
| Patrol | Farewell of Slavianka | `farewell_slavianka.mid` | 18-track GM band, `trumpet` | 3,668 notes · `167.1 s` |
| Patrol | Polyushko-Polye | `polyushko_polye.mid` | 22-track GM band, `bayanBrass` | 2,620 notes · `110.8 s` |
| Support `[1]` | March of the Red Cavalry | `stinger_bt7.mid` | `0.0–25.15 s`, `trumpet` | 252 notes · `25.1 s` |
| Support `[2]` | March of the Soviet Air Force | `stinger_il2.mid` | `0.0–5.75 s`, `trumpet` | 196 notes · `5.8 s` |
| Support `[3]` | Katyusha | `stinger_katyusha.mid` | `6.90–13.85 s`, `bayanBrass` | 105 notes · `6.9 s` |
| Boss | Panzerlied | `panzerlied.mid` | 6-track + drums, `heavyBrass` | 456 notes · `64.8 s` |
| Boss | Erika | `erika.mid` | `tempoScale: 0.90`, `heavyBrass` | 798 notes · `142.7 s` |
| Boss | Preußens Gloria | `preussens_gloria.mid` | 17-track D♭ band, `trumpet` | 3,844 notes · `133.0 s` |
| Boss | Königgrätzer Marsch | `koniggratzer.mid` | `heavyBrass` | 1,101 notes · `75.9 s` |
| Victory (Interstage) | Cossacks in Berlin | `cossacks_in_berlin.mid` | `tempoScale: 0.92`, `bayanBrass`, 6-trk + drums | 1,325 notes · `75.0 s` |
| Victory (Final) | Victory Day | `victory_day.mid` | `startSec: 1.55`, `trumpet`, full brass fanfare | 2,088 notes · `157.8 s` |
