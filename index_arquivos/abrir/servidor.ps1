# Abre o site em http://localhost:8777 para os videos tocarem dentro dele.
# So este computador consegue acessar. Fechar a janela encerra.
param([switch]$SemNavegador)
$raiz = [IO.Path]::GetFullPath([IO.Path]::Combine($PSScriptRoot, '..', '..')).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
$url = 'http://localhost:8777/'
$tipos = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.png'='image/png'; '.webp'='image/webp'; '.woff2'='font/woff2'; '.mp4'='video/mp4'; '.webm'='video/webm' }
$s = New-Object Net.HttpListener
$s.Prefixes.Add($url)
try { $s.Start() } catch {
  Write-Host 'O site ja parece estar aberto em outra janela. Abrindo o navegador...'
  if (-not $SemNavegador) { Start-Process $url }
  Start-Sleep 3
  exit
}
Write-Host ''
Write-Host '  SANTOS VIP ONLINE esta aberto em' $url
Write-Host '  Deixe esta janela aberta enquanto assiste. Para encerrar, feche-a.'
if (-not $SemNavegador) { Start-Process $url }
while ($s.IsListening) {
  $c = $s.GetContext()
  $r = $c.Response
  $f = $null
  try {
    $rel = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    if ($rel -eq '') { $rel = 'index.html' }
    $arq = [IO.Path]::GetFullPath([IO.Path]::Combine($raiz, $rel))
    if (-not $arq.StartsWith($raiz) -or -not [IO.File]::Exists($arq)) { $r.StatusCode = 404; continue }
    $tipo = $tipos[[IO.Path]::GetExtension($arq).ToLower()]
    if (-not $tipo) { $tipo = 'application/octet-stream' }
    $r.ContentType = $tipo
    $r.Headers.Add('Cache-Control', 'no-cache')
    $r.Headers.Add('Accept-Ranges', 'bytes')
    $f = [IO.File]::Open($arq, 'Open', 'Read', 'ReadWrite')
    $ini = [long]0
    $fim = $f.Length - 1
    # Videos sao enviados em partes de ate 2 MB, para poder avancar e voltar.
    if ("$($c.Request.Headers['Range'])" -match '^bytes=(\d+)-(\d*)$') {
      $ini = [long]$Matches[1]
      if ($Matches[2]) { $fim = [Math]::Min($fim, [long]$Matches[2]) }
      $fim = [Math]::Min($fim, $ini + 2MB - 1)
      if ($ini -ge $f.Length) { $r.StatusCode = 416; continue }
      $r.StatusCode = 206
      $r.Headers.Add('Content-Range', "bytes $ini-$fim/$($f.Length)")
    }
    $falta = $fim - $ini + 1
    $r.ContentLength64 = $falta
    if ($c.Request.HttpMethod -eq 'HEAD') { continue }
    [void]$f.Seek($ini, 'Begin')
    $b = New-Object byte[] 65536
    while ($falta -gt 0) {
      $n = $f.Read($b, 0, [int][Math]::Min($b.Length, $falta))
      if ($n -le 0) { break }
      $r.OutputStream.Write($b, 0, $n)
      $falta -= $n
    }
  } catch { } finally {
    if ($f) { $f.Dispose() }
    try { $r.Close() } catch { }
  }
}
