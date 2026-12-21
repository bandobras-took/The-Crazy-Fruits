# Serves this folder at http://localhost:8000 using only what Windows already has.
# Only this computer can reach it. Close the window (or press Ctrl+C) to stop.
param([int]$Port = 8000, [switch]$NoBrowser)

$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\') + '\'
$address = "http://localhost:$Port/"
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json'; '.webmanifest' = 'application/manifest+json'
  '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'
  '.mp3' = 'audio/mpeg'; '.ogg' = 'audio/ogg'; '.wav' = 'audio/wav'; '.md' = 'text/plain; charset=utf-8'
}

$server = New-Object System.Net.HttpListener
$server.Prefixes.Add($address)
try { $server.Start() }
catch {
  Write-Host "Could not start on $address - the game may already be running there."
  Write-Host $_.Exception.Message
  exit 1
}
Write-Host "The Crazy Fruits is running at $address"
Write-Host 'Close this window to stop it.'
if (-not $NoBrowser) { Start-Process $address }

try {
  while ($server.IsListening) {
    # Wait in short steps so Ctrl+C works
    $pending = $server.GetContextAsync()
    while (-not $pending.Wait(250)) { }
    $context = $pending.Result
    $response = $context.Response
    try {
      $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
      $file = [IO.Path]::GetFullPath((Join-Path $root $relative))
      if ([IO.Directory]::Exists($file)) { $file = Join-Path $file 'index.html' }
      $inside = $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)
      if ($inside -and $file -notmatch '\\\.git(\\|$)' -and [IO.File]::Exists($file)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $type = $types[[IO.Path]::GetExtension($file).ToLower()]
        if (-not $type) { $type = 'application/octet-stream' }
        $response.ContentType = $type
        $response.Headers['Cache-Control'] = 'no-store'
        $response.ContentLength64 = $bytes.Length
        if ($context.Request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
      } else { $response.StatusCode = 404 }
    } catch { Write-Host "Request failed: $($_.Exception.Message)" }
    finally { try { $response.Close() } catch { } }
  }
} finally { $server.Close() }
