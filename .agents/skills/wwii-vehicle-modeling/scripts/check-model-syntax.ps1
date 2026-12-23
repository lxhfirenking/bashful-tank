<#
.SYNOPSIS
  Fast static syntax, delimiter balance, and Bashful KV-2 material-gotcha checker
  for Three.js vehicle model ES modules (pure PowerShell — zero Node/Python required).

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File ".agents/skills/wwii-vehicle-modeling/scripts/check-model-syntax.ps1" -Path "src/models/allies/bt7.js"
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$Path
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $Path)) {
  Write-Error "File not found: $Path"
  exit 1
}

$raw = Get-Content -LiteralPath $Path -Raw
$lines = Get-Content -LiteralPath $Path
$issues = New-Object System.Collections.Generic.List[string]
$warnings = New-Object System.Collections.Generic.List[string]

# 1. Strip single-line comments, block comments, and quoted strings before counting delimiters
$stripped = [regex]::Replace($raw, '/\*[\s\S]*?\*/', '')
$stripped = [regex]::Replace($stripped, '//[^\r\n]*', '')
$strPattern = @'
'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`
'@
$stripped = [regex]::Replace($stripped, $strPattern.Trim(), '""')

$pairs = @(
  @{ Name = 'Braces {}'; Open = '\{'; Close = '\}' },
  @{ Name = 'Parens ()'; Open = '\('; Close = '\)' },
  @{ Name = 'Brackets []'; Open = '\['; Close = '\]' }
)

Write-Host "=== Vehicle Model Check: $Path ===" -ForegroundColor Cyan
foreach ($pair in $pairs) {
  $o = ([regex]::Matches($stripped, $pair.Open)).Count
  $c = ([regex]::Matches($stripped, $pair.Close)).Count
  $status = if ($o -eq $c) { "OK ($o/$c)" } else { "MISMATCH ($o/$c)" }
  Write-Host ("  {0,-14}: {1}" -f $pair.Name, $status)
  if ($o -ne $c) {
    $issues.Add("$($pair.Name) unbalanced: open=$o close=$c")
  }
}

# 2. Check for known Bashful KV-2 material gotchas (makeStyledMaterial drops map & side!)
for ($i = 0; $i -lt $lines.Count; $i++) {
  $ln = $lines[$i]
  $num = $i + 1
  if ($ln -match 'makeStyledMaterial\([^)]*\b(map|side)\s*:') {
    $issues.Add("Line ${num}: makeStyledMaterial() ignores 'map'/'side' (causes solid white or single-sided mesh). Use new THREE.MeshStandardMaterial(...) instead.")
  }
  if ($ln -match 'lookAt\(\s*camera\.position\s*\)') {
    $warnings.Add("Line ${num}: Calling lookAt(camera.position) inside a yaw-rotated tank root tilts HP bars diagonally. Prefer hpBarGroup.rotation.y = -this.yaw.")
  }
}

# Also catch multi-line makeStyledMaterial({ ... map: ... }) blocks
$multiMatches = [regex]::Matches($raw, 'makeStyledMaterial\s*\([\s\S]{0,240}?\)')
foreach ($m in $multiMatches) {
  if ($m.Value -match '\b(map|side)\s*:') {
    $lineNum = ($raw.Substring(0, $m.Index) -split "`n").Count
    $msg = "Line ${lineNum}: multi-line makeStyledMaterial() passes 'map' or 'side' (silently ignored by scene.js!)."
    if (-not $issues.Contains($msg)) {
      $issues.Add($msg)
    }
  }
}

# 3. Check required rigging symbols for vehicle builders
$hasMuzzle = ($raw -match '\bmuzzle\b') -or ($raw -match '\btwinMuzzles\b') -or ($raw -match '\bmuzzleFlashes\b')
$hasBarrel = ($raw -match '\bbarrelGroup\b') -or ($raw -match '\bairframe\b')
if (-not $hasMuzzle) {
  $warnings.Add("No 'muzzle' / 'twinMuzzles' / 'muzzleFlashes' anchor found — verify shells/flashes originate from exact barrel tips.")
}
if (-not $hasBarrel) {
  $warnings.Add("No 'barrelGroup' found — verify gun barrel recoil animation is rigged.")
}

if ($warnings.Count -gt 0) {
  Write-Host "`nWarnings:" -ForegroundColor Yellow
  foreach ($w in $warnings) { Write-Host "  [WARN] $w" -ForegroundColor Yellow }
}

if ($issues.Count -gt 0) {
  Write-Host "`nFAILED ($($issues.Count) issue(s)):" -ForegroundColor Red
  foreach ($e in $issues) { Write-Host "  [ERR]  $e" -ForegroundColor Red }
  exit 1
}

Write-Host "`nPASSED: Syntax balanced and zero known material/rigging gotchas detected." -ForegroundColor Green
exit 0
