<#
.SYNOPSIS
  Standard MIDI File (.mid) binary inspector for Bashful KV-2's WWII MIDI Music pipeline.
.DESCRIPTION
  Verifies MThd header, track count, note count, initial BPM, estimated duration,
  MIDI channels (including ch=9 drums), opening melody note names, optional 10-second
  dynamic velocity & pitch-range curves (-Dynamics), and exact note onset timestamps
  inside a slice window (-WindowStart / -WindowEnd) for stinger cutting.
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-midi-music\scripts\inspect-midi.ps1" -Path "d:\AGY\fox-tank\assets\midi"
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-midi-music\scripts\inspect-midi.ps1" -Path "d:\AGY\fox-tank\assets\midi\preussens_gloria.mid" -Dynamics
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File "d:\AGY\fox-tank\.agents\skills\wwii-midi-music\scripts\inspect-midi.ps1" -Path "d:\AGY\fox-tank\assets\midi\stinger_il2.mid" -WindowStart 0 -WindowEnd 7
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$Path,
  [switch]$Dynamics,
  [double]$WindowStart = -1,
  [double]$WindowEnd = -1,
  [int]$OpeningNotes = 20
)

$ErrorActionPreference = 'Stop'
$noteNames = @('C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B')

function Midi-ToName([int]$n) {
  return "$($noteNames[$n % 12])$([Math]::Floor($n / 12) - 1)"
}

function Read-VLQ([byte[]]$bytes, [ref]$pos) {
  [int]$val = 0
  while ($pos.Value -lt $bytes.Length) {
    [int]$b = $bytes[$pos.Value]
    $pos.Value++
    $val = ($val -shl 7) -bor ($b -band 0x7F)
    if (($b -band 0x80) -eq 0) { break }
  }
  return $val
}

function Inspect-MidiFile([System.IO.FileInfo]$file) {
  $b = [System.IO.File]::ReadAllBytes($file.FullName)
  if ($b.Length -lt 14) {
    Write-Host "FAIL $($file.Name): file too short ($($b.Length) bytes)" -ForegroundColor Red
    return
  }
  $magic = [System.Text.Encoding]::ASCII.GetString($b, 0, 4)
  if ($magic -ne 'MThd') {
    Write-Host "FAIL $($file.Name): invalid MIDI header '$magic'" -ForegroundColor Red
    return
  }

  [int]$fmt = ([int]$b[8] -shl 8) -bor [int]$b[9]
  [int]$ntrks = ([int]$b[10] -shl 8) -bor [int]$b[11]
  [int]$ppq = ([int]$b[12] -shl 8) -bor [int]$b[13]
  $pos = 14

  $tempoEvents = @([PSCustomObject]@{ tick = 0; us = 500000 })
  $rawNotes = New-Object System.Collections.ArrayList
  $channels = New-Object System.Collections.Generic.HashSet[int]
  $trackNames = @()
  $maxTick = 0

  for ($t = 0; $t -lt $ntrks -and $pos + 8 -le $b.Length; $t++) {
    $hdr = [System.Text.Encoding]::ASCII.GetString($b, $pos, 4)
    [int]$len = ([int]$b[$pos+4] -shl 24) -bor ([int]$b[$pos+5] -shl 16) -bor ([int]$b[$pos+6] -shl 8) -bor [int]$b[$pos+7]
    $pos += 8
    $end = [Math]::Min($b.Length, $pos + $len)
    if ($hdr -ne 'MTrk') { $pos = $end; continue }

    $tick = 0
    $running = 0
    while ($pos -lt $end) {
      $tick += Read-VLQ $b ([ref]$pos)
      if ($pos -ge $end) { break }
      [int]$st = $b[$pos]
      if ($st -lt 0x80) {
        $st = $running
      } else {
        $pos++
        if ($st -lt 0xF0) { $running = $st }
      }

      if ($st -eq 0xFF) {
        if ($pos -ge $end) { break }
        [int]$mt = $b[$pos]; $pos++
        $ml = Read-VLQ $b ([ref]$pos)
        if ($mt -eq 0x03 -and $ml -gt 0 -and $pos + $ml -le $end) {
          $txt = ([System.Text.Encoding]::ASCII.GetString($b, $pos, $ml) -replace '[^\x20-\x7E]','').Trim()
          if ($txt) { $trackNames += $txt }
        } elseif ($mt -eq 0x51 -and $ml -eq 3 -and $pos + 3 -le $end) {
          [int]$us = ([int]$b[$pos] -shl 16) -bor ([int]$b[$pos+1] -shl 8) -bor [int]$b[$pos+2]
          if ($us -gt 10000) { $tempoEvents += [PSCustomObject]@{ tick = $tick; us = $us } }
        }
        $pos += $ml
      } elseif ($st -eq 0xF0 -or $st -eq 0xF7) {
        $pos += Read-VLQ $b ([ref]$pos)
      } else {
        $cmd = $st -band 0xF0
        $ch = $st -band 0x0F
        if ($cmd -eq 0xC0 -or $cmd -eq 0xD0) {
          $pos += 1
        } else {
          if ($cmd -eq 0x90 -and $pos + 1 -lt $end -and $b[$pos+1] -gt 0) {
            [void]$channels.Add($ch)
            [void]$rawNotes.Add([PSCustomObject]@{
              tick  = $tick
              pitch = [int]$b[$pos]
              vel   = ([int]$b[$pos+1] / 127.0)
              ch    = $ch
            })
          }
          $pos += 2
        }
      }
    }
    if ($tick -gt $maxTick) { $maxTick = $tick }
    $pos = $end
  }

  $tmap = $tempoEvents | Sort-Object tick
  $us0 = $tmap[0].us
  $bpm0 = [Math]::Round(60000000.0 / $us0, 1)
  $estSec = if ($ppq -gt 0) { [Math]::Round(($maxTick / $ppq) * ($us0 / 1e6), 1) } else { 0 }

  $pitched = $rawNotes | Where-Object { $_.ch -ne 9 }
  $avgVel = if ($pitched.Count) { [Math]::Round(($pitched | Measure-Object vel -Average).Average, 2) } else { 0 }
  $minP = if ($pitched.Count) { ($pitched | Measure-Object pitch -Minimum).Minimum } else { 0 }
  $maxP = if ($pitched.Count) { ($pitched | Measure-Object pitch -Maximum).Maximum } else { 0 }
  $rangeStr = if ($pitched.Count) { "$(Midi-ToName $minP)..$(Midi-ToName $maxP)" } else { '-' }
  $chStr = (($channels | Sort-Object) -join ',')

  Write-Host ("OK  {0,-26} | fmt={1} trk={2,2} | notes={3,5} | bpm={4,5} | ~{5,5}s | avgVel={6,4} | range={7,-9} | ch=[{8}]" -f $file.Name, $fmt, $ntrks, $rawNotes.Count, $bpm0, $estSec, $avgVel, $rangeStr, $chStr) -ForegroundColor Green

  if ($OpeningNotes -gt 0 -and $pitched.Count -gt 0) {
    $mel = $pitched | Group-Object tick | Sort-Object { [int]$_.Name } | Select-Object -First $OpeningNotes | ForEach-Object {
      Midi-ToName (($_.Group | Sort-Object pitch -Descending | Select-Object -First 1).pitch)
    }
    Write-Host ("    mel: {0}" -f ($mel -join ' '))
  }

  # Warn on common pitfalls automatically!
  if ($avgVel -gt 0 -and $avgVel -lt 0.40) {
    Write-Host "    WARN: Low AvgVel ($avgVel) — RMS normalization will boost pitched gain (verify Trio/quiet sections with -Dynamics)." -ForegroundColor Yellow
  }
  if ($pitched.Count -gt 0 -and $maxP -lt 60) {
    Write-Host "    WARN: Low max pitch ($(Midi-ToName $maxP)) — consider transpose: 12 so melody stays in Lead Brass register!" -ForegroundColor Yellow
  }

  if ($Dynamics -and $pitched.Count -gt 0) {
    Write-Host "    --- 10s Dynamics & Pitch Register Curve ---"
    $timed = $pitched | ForEach-Object {
      [PSCustomObject]@{ sec = ($_.tick / $ppq) * ($us0 / 1e6); pitch = $_.pitch; vel = $_.vel }
    }
    $maxW = [Math]::Ceiling($estSec / 10.0) * 10
    for ($w = 0; $w -lt $maxW; $w += 10) {
      $seg = $timed | Where-Object { $_.sec -ge $w -and $_.sec -lt ($w + 10) }
      if (-not $seg) { continue }
      $sAvgV = [Math]::Round(($seg | Measure-Object vel -Average).Average, 3)
      $sMinP = ($seg | Measure-Object pitch -Minimum).Minimum
      $sMaxP = ($seg | Measure-Object pitch -Maximum).Maximum
      $flag = if ($sMaxP -lt 58) { '  <-- LOW REGISTER (Tuba trap!)' } elseif ($sAvgV -lt ($avgVel * 0.6)) { '  <-- QUIET SECTION (Dynamic dip!)' } else { '' }
      Write-Host ("    {0,3}-{1,3}s | notes={2,4} | avgVel={3,5} | range={4,3}..{5,-3}{6}" -f $w, ($w+10), $seg.Count, $sAvgV, (Midi-ToName $sMinP), (Midi-ToName $sMaxP), $flag)
    }
  }

  if ($WindowStart -ge 0 -and $WindowEnd -gt $WindowStart -and $pitched.Count -gt 0) {
    Write-Host "    --- Exact Onsets [$WindowStart..$WindowEnd s] ---"
    $winNotes = $pitched | ForEach-Object {
      [PSCustomObject]@{ sec = [Math]::Round(($_.tick / $ppq) * ($us0 / 1e6), 3); pitch = $_.pitch }
    } | Where-Object { $_.sec -ge $WindowStart -and $_.sec -le $WindowEnd }
    $winNotes | Group-Object sec | Sort-Object { [double]$_.Name } | ForEach-Object {
      $ps = ($_.Group | Sort-Object pitch -Descending | ForEach-Object { Midi-ToName $_.pitch }) -join '+'
      Write-Host ("    {0,6}s: {1}" -f $_.Name, $ps)
    }
  }
}

$item = Get-Item -LiteralPath $Path
if ($item.PSIsContainer) {
  Get-ChildItem -LiteralPath $item.FullName -Filter '*.mid' | Sort-Object Name | ForEach-Object { Inspect-MidiFile $_ }
} else {
  Inspect-MidiFile $item
}
