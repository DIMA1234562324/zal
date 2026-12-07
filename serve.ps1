# Локальный сервер для приложения «Дневник зала» (только для компьютера).
# Запуск: двойной клик по start.bat. Потом откройте http://localhost:8771/

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8771

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
try { $listener.Start() } catch {
  Write-Host "Порт $port занят — возможно, сервер уже запущен." -ForegroundColor Yellow
  exit 1
}
Write-Host ""
Write-Host "  Дневник зала: http://localhost:$port/" -ForegroundColor Green
Write-Host "  Чтобы остановить — закройте это окно."
Write-Host ""

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.LocalPath).TrimStart('/')
    if ([string]::IsNullOrEmpty($rel) -or $rel.EndsWith('/')) { $rel = $rel + 'index.html' }
    $full = [IO.Path]::GetFullPath((Join-Path $root $rel))
    if (-not $full.StartsWith([IO.Path]::GetFullPath($root))) { $ctx.Response.StatusCode = 403; $ctx.Response.Close(); continue }
    if (Test-Path $full -PathType Leaf) {
      $bytes = [IO.File]::ReadAllBytes($full)
      switch ([IO.Path]::GetExtension($full).ToLower()) {
        '.html' { $ct = 'text/html; charset=utf-8' }
        '.css'  { $ct = 'text/css; charset=utf-8' }
        '.js'   { $ct = 'application/javascript; charset=utf-8' }
        '.webmanifest' { $ct = 'application/manifest+json; charset=utf-8' }
        '.png'  { $ct = 'image/png' }
        default { $ct = 'application/octet-stream' }
      }
      $ctx.Response.ContentType = $ct
      $ctx.Response.Headers.Add('Cache-Control', 'no-cache')
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $ctx.Response.StatusCode = 404 }
    $ctx.Response.Close()
  } catch { }
}
