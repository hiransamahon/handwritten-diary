# Draws the Diary icon (a cloth-bound book with a red ribbon) and writes icon.png + icon.ico
Add-Type -AssemblyName System.Drawing
$here = Split-Path -Parent $MyInvocation.MyCommand.Path

function New-BookBitmap([int]$s) {
  $bmp = New-Object System.Drawing.Bitmap $s, $s
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $u = $s / 256.0

  function RoundRect($x, $y, $w, $h, $r) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $p.AddArc($x, $y, $d, $d, 180, 90)
    $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
  }

  # page block peeking out on the right
  $pages = RoundRect (52*$u) (30*$u) (172*$u) (200*$u) (10*$u)
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 221, 210, 186))), $pages)
  $pages2 = RoundRect (48*$u) (26*$u) (168*$u) (200*$u) (10*$u)
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 246, 239, 223))), $pages2)

  # cloth cover
  $cover = RoundRect (32*$u) (18*$u) (176*$u) (208*$u) (14*$u)
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 45, 58, 49))), $cover)

  # spine band
  $g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 36, 48, 40))), (32*$u + 14*$u), (18*$u), (14*$u), (208*$u))

  # label on the cover
  $label = RoundRect (88*$u) (64*$u) (92*$u) (44*$u) (6*$u)
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 246, 239, 223))), $label)
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(140, 31, 44, 77)), ([Math]::Max(1, 3*$u))
  $g.DrawLine($pen, (100*$u), (80*$u), (168*$u), (80*$u))
  $g.DrawLine($pen, (100*$u), (93*$u), (150*$u), (93*$u))

  # ribbon hanging from the top, forked tail below the book
  $rb = New-Object System.Drawing.Drawing2D.GraphicsPath
  $x = 150*$u; $w = 18*$u
  $rb.AddPolygon(@(
    (New-Object System.Drawing.PointF $x, (18*$u)),
    (New-Object System.Drawing.PointF ($x+$w), (18*$u)),
    (New-Object System.Drawing.PointF ($x+$w), (248*$u)),
    (New-Object System.Drawing.PointF ($x+$w/2), (236*$u)),
    (New-Object System.Drawing.PointF $x, (248*$u))
  ))
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 155, 42, 36))), $rb)

  $g.Dispose()
  return $bmp
}

function Get-PngBytes($bmp) {
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  return ,$ms.ToArray()
}

$sizes = 16, 24, 32, 48, 64, 128, 256
$images = @()
foreach ($s in $sizes) {
  $b = New-BookBitmap $s
  $images += ,(Get-PngBytes $b)
  if ($s -eq 256) { $b.Save((Join-Path $here 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png) }
  $b.Dispose()
}

# ICO container holding PNG frames
$out = New-Object System.IO.MemoryStream
$w = New-Object System.IO.BinaryWriter $out
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $s = $sizes[$i]; $len = $images[$i].Length
  $dim = if ($s -ge 256) { 0 } else { $s }
  $w.Write([byte]$dim); $w.Write([byte]$dim); $w.Write([byte]0); $w.Write([byte]0)
  $w.Write([UInt16]1); $w.Write([UInt16]32)
  $w.Write([UInt32]$len); $w.Write([UInt32]$offset)
  $offset += $len
}
foreach ($img in $images) { $w.Write($img) }
$w.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $here 'icon.ico'), $out.ToArray())
Write-Output "Wrote icon.png and icon.ico"
