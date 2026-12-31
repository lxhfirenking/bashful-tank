# Locked 2D Character Portrait Style Guide (Option B)

All Historic Battles character portraits in `Bashful KV-2` share a unified **Option B — Crisp 2D Tactical Strategy Portrait** style so every commander, radio operator, and future ally/rival looks like part of the exact same cast.

---

## 1. Visual Style Spec (Anchored to Locked Cast)

Always pass our locked portraits as visual references to `image-generator` subagents:
- `d:\AGY\fox-tank\assets\portraits\papa_bear.jpg` (Warm 2D cel-shaded grandfather bear, gold rim light)
- `d:\AGY\fox-tank\assets\portraits\comrade_vixen.jpg` (Crisp 2D cel-shaded fox signals officer, radio-green rim light)

### Non-Negotiable Visual Rules
- **Art Style:** Crisp 2D tactical strategy game portrait (*Advance Wars* / modern bold-ink cartoon). Clean bold dark ink outlines, vibrant flat-plus-cel shading, sharp readable silhouette even shrunk to `60×60` px (`56×56` px inner image) in the top HUD.
- **No Style Mixing:** NO photorealism, NO soft painterly gouache blur, NO 3D render shine, NO plush felt stitching textures.
- **Framing:** Centered `1:1` square head-and-shoulders bust portrait, facing slightly three-quarter toward camera with an expressive, readable face.
- **Background:** Solid dark olive-slate backdrop (matching `.radio-avatar-wrap`'s `#1a241b` fallback) with a subtle rim highlight behind the shoulders matching the character's HUD role color:
  - Soviet HQ / Story Commander: Warm Gold (`#ffd166`)
  - Soviet Tactical Radio / Signals: Crisp Radio Green (`#72de84`)
  - Soviet Air / Artillery Support: Warm Sky Amber or Ice Blue (pick a distinct color per new role)
  - Axis / Enemy Commander (if ever added): Steel Crimson or Gunmetal Amber
- **Clean Output:** Zero embedded text, zero drawn UI frames/borders, zero watermarks (CSS handles rounded borders and ON-AIR dots cleanly in HTML).

---

## 2. Prompt Template for `image-generator` Subagents

Run **2–3 variants in parallel** (varying expression, headwear, or age nuance) using this prompt template:

```text
Generate a 1:1 square character portrait avatar icon of <CHARACTER NAME> for our stylized WWII cartoon tank game ("Bashful KV-2") that pairs seamlessly with our locked cast portraits.

STYLE REFERENCE IMAGES (inspect for exact art style cohesion):
1. d:\AGY\fox-tank\assets\portraits\papa_bear.jpg
2. d:\AGY\fox-tank\assets\portraits\comrade_vixen.jpg
Match THIS exact crisp 2D tactical strategy game portrait style: bold clean dark ink outlines, vibrant flat-plus-cel shading, high contrast and super readable even shrunk down to 56x56 pixels in a game HUD (NO plush stitching, NO soft gouache blur, NO 3D render shading).

SUBJECT — <Character Name> (<Age, Gender, Role & Animal Species>):
- <Facial features, fur color, age cues like beard/eyebrows/whiskers, eye color, and specific expression for Variant N>
- <Historically inspired WWII headwear, radio gear/goggles, uniform collar tabs, insignia>
- Centered head-and-shoulders bust portrait matching the exact framing and scale of the reference portraits.
- Solid dark olive-slate background with a subtle <ROLE COLOR> rim highlight around the silhouette (no text, no UI borders, no watermarks).

Save as a square image in the artifacts directory and reply with the exact saved file path.
```

---

## 3. Side-by-Side A/B Review Artifact Format

1. Inspect every generated candidate via `read_file` first (verify clean anatomy, correct WWII insignia, crisp 2D linework, zero text/borders).
2. Write `portrait_options.md` in the conversation artifact directory presenting each variant **next to Papa Bear and Comrade Vixen** in a Markdown table so the user evaluates cast consistency directly:
   ```markdown
   | New Character (Variant 1) | Papa Bear (Locked) | Comrade Vixen (Locked) |
   | :---: | :---: | :---: |
   | ![Variant 1](<artifact-path>) | ![Papa Bear](<copied-artifact-path>) | ![Comrade Vixen](<copied-artifact-path>) |
   ```
   *(Remember: copy repo portraits to the artifact dir before embedding in a markdown artifact.)*
3. If the user asks to combine elements (e.g., Variant C's warmth in Option B's 2D ink style + older beard), run a focused 2-variant redraw passing BOTH the trait reference and `comrade_vixen.jpg` as style anchor.

---

## 4. Exporting the Locked `256×256` Portrait Asset

Once the user locks a portrait, resize it with high-quality bicubic resampling to `256×256` JPEG (`quality = 90`, typically ~`14–22 KB` for instant zero-lag HUD loading):

```powershell
Add-Type -AssemblyName System.Drawing
$srcPath = "<selected-artifact-image-path>"
$dstPath = "d:\AGY\fox-tank\assets\portraits\<speaker_key>.jpg"

$src = [System.Drawing.Image]::FromFile($srcPath)
$bmp = New-Object System.Drawing.Bitmap(256, 256)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.DrawImage($src, 0, 0, 256, 256)

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 90L)
$bmp.Save($dstPath, $codec, $ep)

$g.Dispose(); $bmp.Dispose(); $src.Dispose()
Write-Host "Exported: $dstPath ($((Get-Item $dstPath).Length) B)"
```

---

## 5. HUD & CSS Integration Checklist

1. **`src/ui/hud.js` (`showRadioDispatch`):**
   - Add `'speaker-<speaker_key>'` to `this.radioDispatch.classList.remove(...)`.
   - Add `<speaker_key>: { src: 'assets/portraits/<speaker_key>.jpg', alt: '<Display Name>' }` to `portraitMap`.
2. **`styles.css`:**
   - Add `.radio-dispatch.speaker-<speaker_key>` (border color + glow), `.radio-dispatch.speaker-<speaker_key> .radio-avatar-wrap`, `.radio-dispatch.speaker-<speaker_key> .radio-sender`, and optionally `.radio-onair-dot { display: block; animation: radioPulseDot 1.05s ease-in-out infinite; }` if the character speaks over tactical radio (`radioFx: true`).
3. **`voice-preview.html` & `assets/audio/voice/VOICE_BIBLE.md`:**
   - Reference `assets/portraits/<speaker_key>.jpg` in both the locked Cast Studio and the canonical Voice Bible.
