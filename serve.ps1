param(
  [int]$Port = 8080,
  [switch]$NoOpen
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = New-Object System.Net.HttpListener

$boundPort = $null
for ($p = $Port; $p -lt ($Port + 20); $p++) {
  try {
    $testListener = New-Object System.Net.HttpListener
    $testListener.Prefixes.Add("http://localhost:$p/")
    $testListener.Start()
    $listener = $testListener
    $boundPort = $p
    break
  } catch {
    # try next port
  }
}

if (-not $boundPort) {
  Write-Error "Could not bind to any port in range $Port..$($Port + 19)."
  exit 1
}

$url = "http://localhost:$boundPort/"
Write-Host "Bashful KV-2: Woodland Patrol server running at $url" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop." -ForegroundColor DarkGray

if (-not $NoOpen) {
  try {
    Start-Process "chrome.exe" $url -ErrorAction Stop
  } catch {
    Start-Process $url
  }
}

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".ico"  = "image/x-icon"
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    $relPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = "index.html" }

    $safePath = Join-Path $Root ($relPath -replace '/', '\')
    $fullRoot = [System.IO.Path]::GetFullPath($Root)
    $fullTarget = [System.IO.Path]::GetFullPath($safePath)

    if (-not $fullTarget.StartsWith($fullRoot) -or -not (Test-Path -LiteralPath $fullTarget -PathType Leaf)) {
      $response.StatusCode = 404
      $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
      $response.Close()
      continue
    }

    $ext = [System.IO.Path]::GetExtension($fullTarget).ToLowerInvariant()
    $response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
    $response.Headers.Add("Cache-Control", "no-store")
    $bytes = [System.IO.File]::ReadAllBytes($fullTarget)
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
    $response.Close()
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
