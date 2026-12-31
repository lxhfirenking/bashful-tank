# Third-Party Notices & License Exclusions

This repository distributes **Bashful KV-2: Woodland Patrol** under a dual open-source license:

- **Original Source Code** (`src/`, `index.html`, `styles.css`, `tank-preview.html`, `music-preview.html`, `voice-preview.html`, `serve.ps1`, `play.bat`, `.agents/skills/`): **GNU General Public License v3.0 (GPL-3.0)** — see [LICENSE](./LICENSE).
- **Original Creative Assets** (`assets/portraits/`, `assets/audio/voice/`): **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** — see [LICENSE-ASSETS](./LICENSE-ASSETS).

The third-party library and historical MIDI files listed below are **not** authored by this project and are governed by their own respective licenses or rights.

---

## 1. Vendored Library — Three.js (MIT License)

- **File:** `vendor/three.module.min.js`
- **Project:** [Three.js](https://threejs.org/) (`https://github.com/mrdoob/three.js`)
- **Copyright:** `Copyright © 2010–2024 Three.js Authors`
- **License:** MIT License (`SPDX-License-Identifier: MIT`)

```text
The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

---

## 2. Excluded Third-Party MIDI Files (`assets/midi/*.mid`)

All 14 Standard MIDI Files under `assets/midi/` are third-party arrangements of historical marches and songs sourced from public online MIDI archives (also documented in [src/audio/tracks/catalog.js](./src/audio/tracks/catalog.js)).

**License Exclusion:** The files in `assets/midi/` are **explicitly excluded** from this repository's `GPL-3.0` and `CC BY-SA 4.0` licenses. Underlying musical compositions (particularly 20th-century works) and individual MIDI arrangements remain subject to the copyright, moral rights, or public-domain status applicable in your jurisdiction and at their respective sources. Downstream redistributors—especially commercial ones—are responsible for verifying rights or replacing `assets/midi/*.mid` with their own scores.

| File (`assets/midi/`) | Title | Source Archive |
| :--- | :--- | :--- |
| `march_soviet_tankmen.mid` | March of the Soviet Tankmen (*Марш советских танкистов*) | [OnlineSequencer #1504632](https://onlinesequencer.net/1504632) |
| `three_tankists.mid` | Three Tankists (*Три танкиста*) | [GitHub: Raylative/SS14MIDI_Collection](https://github.com/Raylative/SS14MIDI_Collection) |
| `across_the_field.mid` | Across the Field Tanks Thundered (*На поле танки грохотали*) | [MIDIfind](https://midifind.com/files/n/narodnye_pesni_na_pole_tanki_grokhotali/208-1-0-4071) |
| `farewell_slavianka.mid` | Farewell of Slavianka (*Прощание славянки*) | [GitHub: Wohlstand/MyMusic](https://github.com/Wohlstand/MyMusic) |
| `polyushko_polye.mid` | Polyushko-Polye (*Полюшко-поле*) | [GitHub: Pattis77/ss14-midi-dump](https://github.com/Pattis77/ss14-midi-dump) |
| `stinger_bt7.mid` | March of the Red Cavalry (*Марш Будённого*) | [OnlineSequencer #4177576](https://onlinesequencer.net/4177576) |
| `stinger_il2.mid` | March of the Soviet Air Force (*Авиамарш*) | [FurbNET](https://www.furbnet.com/midi91046_Russian-Aerospace-Forces.html) |
| `stinger_katyusha.mid` | Katyusha (*Катюша*) | [GitHub: Pattis77/ss14-midi-dump](https://github.com/Pattis77/ss14-midi-dump) |
| `panzerlied.mid` | Panzerlied (*Das Panzerlied*) | [GitHub: Pattis77/ss14-midi-dump](https://github.com/Pattis77/ss14-midi-dump) |
| `erika.mid` | Erika (*Auf der Heide blüht ein kleines Blümelein*) | [Ingeb.org (aufderhe.mid)](https://ingeb.org/Lieder/aufderhe.html) |
| `preussens_gloria.mid` | Preußens Gloria (Piefke, 1871) | [OnlineSequencer #2248359](https://onlinesequencer.net/2248359) |
| `koniggratzer.mid` | Königgrätzer Marsch (Piefke, 1866) | [GitHub: Pattis77/ss14-midi-dump](https://github.com/Pattis77/ss14-midi-dump) |
| `cossacks_in_berlin.mid` | Cossacks in Berlin (*Казаки в Берлине*) | [OnlineSequencer #4683938](https://onlinesequencer.net/4683938) |
| `victory_day.mid` | Victory Day (*День Победы*) | [OnlineSequencer #3993312](https://onlinesequencer.net/3993312) |

If you are a rightsholder for any third-party file in `assets/midi/` and would like it credited differently or removed, please open an issue on this repository.
