Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'build'
New-Item -ItemType Directory -Force -Path $out | Out-Null

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Draw-Icon([int]$size, [string]$file, [bool]$withBackground) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::Transparent)
  $scale = $size / 108.0
  $g.ScaleTransform($scale, $scale)

  $blue = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#5B9DFF'))
  $green = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#3DDC97'))
  $dark = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#0B0F14'))

  if ($withBackground) {
    $bg = New-RoundedPath 0 0 108 108 24
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#0B0F14'))
    $g.FillPath($bgBrush, $bg)
    $ring = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#223044'), 2.0)
    $g.DrawPath($ring, $bg)
  }

  $body = New-RoundedPath 26 27 56 42 7
  $g.FillPath($blue, $body)
  $screen = New-RoundedPath 31 32 46 32 4
  $g.FillPath($dark, $screen)
  $g.FillRectangle($green, 50, 69, 8, 9)
  $base = New-RoundedPath 39 77 30 7 3.5
  $g.FillPath($blue, $base)

  $pen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#3DDC97'), 3.6)
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $g.DrawArc($pen, 44.0, 38.0, 20.0, 20.0, 305, 290)
  $g.DrawLine($pen, [float]54, [float]37, [float]54, [float]48)

  $pen.Dispose()
  $blue.Dispose(); $green.Dispose(); $dark.Dispose()
  $g.Dispose()
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

Draw-Icon 512 (Join-Path $out 'icon.png') $true
Draw-Icon 32 (Join-Path $out 'tray.png') $false
Write-Output ('icon: ' + (Join-Path $out 'icon.png'))
Write-Output ('tray: ' + (Join-Path $out 'tray.png'))
