# Mini servidor local: so atende este computador. Necessario para o YouTube tocar dentro do site.
param([switch]$SemNavegador)
$raiz = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$sep = [IO.Path]::DirectorySeparatorChar
$tipos = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.gif'='image/gif'; '.webp'='image/webp'; '.mp4'='video/mp4'; '.m4v'='video/mp4'; '.mov'='video/mp4'; '.webm'='video/webm'; '.ogv'='video/ogg' }

$servidor = $null
foreach ($porta in 8765..8775) {
  $s = New-Object System.Net.HttpListener
  $s.Prefixes.Add("http://localhost:$porta/")
  try { $s.Start(); $servidor = $s; break } catch { }
}
if (-not $servidor) { Write-Host 'Nao foi possivel iniciar. Reinicie o computador e tente de novo.'; exit 1 }

Write-Host ''
Write-Host "  Site aberto em http://localhost:$porta/"
Write-Host '  Deixe esta janela aberta enquanto assiste. Feche para desligar.'
if (-not $SemNavegador) { Start-Process "http://localhost:$porta/" }

while ($servidor.IsListening) {
  $c = $servidor.GetContext()
  $r = $c.Response
  $arq = $null
  try {
    $caminho = [Uri]::UnescapeDataString($c.Request.RawUrl.Split('?')[0]).TrimStart('/')
    if ($caminho -eq '') { $caminho = 'index.html' }
    $f = [IO.Path]::GetFullPath([IO.Path]::Combine($raiz, $caminho.Replace('/', $sep)))
    $dentro = $f.StartsWith($raiz.TrimEnd($sep) + $sep, [StringComparison]::OrdinalIgnoreCase)
    if (-not $dentro -or -not [IO.File]::Exists($f)) { $r.StatusCode = 404; continue }
    $tipo = $tipos[[IO.Path]::GetExtension($f).ToLower()]
    if (-not $tipo) { $tipo = 'application/octet-stream' }
    $r.ContentType = $tipo
    $r.Headers.Add('Cache-Control', 'no-cache')
    $r.Headers.Add('Accept-Ranges', 'bytes')
    $arq = New-Object IO.FileStream($f, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    $total = $arq.Length
    $de = [long]0
    $tam = $total
    # videos sao enviados em partes, para o site nao travar
    if ($c.Request.Headers['Range'] -match '^bytes=(\d+)-(\d*)$') {
      $de = [long]$Matches[1]
      if ($de -ge $total) { $r.StatusCode = 416; $r.Headers.Add('Content-Range', "bytes */$total"); continue }
      $ate = $total - 1
      if ($Matches[2]) { $ate = [Math]::Min([long]$Matches[2], $ate) }
      $ate = [Math]::Min($ate, $de + 2097151)
      $tam = $ate - $de + 1
      $r.StatusCode = 206
      $r.Headers.Add('Content-Range', "bytes $de-$ate/$total")
    }
    $r.ContentLength64 = $tam
    if ($c.Request.HttpMethod -ne 'HEAD') {
      [void]$arq.Seek($de, [IO.SeekOrigin]::Begin)
      $b = New-Object byte[] 65536
      while ($tam -gt 0) {
        $n = $arq.Read($b, 0, [int][Math]::Min($b.Length, $tam))
        if ($n -le 0) { break }
        $r.OutputStream.Write($b, 0, $n)
        $tam -= $n
      }
    }
  } catch { }
  finally {
    if ($arq) { $arq.Dispose() }
    try { $r.Close() } catch { }
  }
}
