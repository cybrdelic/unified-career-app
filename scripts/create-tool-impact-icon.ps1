param(
    [int]$Size = 1024
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function New-RoundedRectPath {
    param(
        [Parameter(Mandatory = $true)]
        [System.Drawing.RectangleF]$Rect,
        [Parameter(Mandatory = $true)]
        [float]$Radius
    )

    $diameter = $Radius * 2
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($Rect.X, $Rect.Y, $diameter, $diameter, 180, 90)
    $path.AddArc($Rect.Right - $diameter, $Rect.Y, $diameter, $diameter, 270, 90)
    $path.AddArc($Rect.Right - $diameter, $Rect.Bottom - $diameter, $diameter, $diameter, 0, 90)
    $path.AddArc($Rect.X, $Rect.Bottom - $diameter, $diameter, $diameter, 90, 90)
    $path.CloseFigure()
    return $path
}

function Save-IcoFromBitmap {
    param(
        [Parameter(Mandatory = $true)]
        [System.Drawing.Bitmap]$SourceBitmap,
        [Parameter(Mandatory = $true)]
        [string]$IcoPath
    )

    $iconSize = 256
    $iconBitmap = New-Object System.Drawing.Bitmap(
        $iconSize,
        $iconSize,
        [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
    )
    $iconGraphics = [System.Drawing.Graphics]::FromImage($iconBitmap)
    $iconGraphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $iconGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $iconGraphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $iconGraphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $iconGraphics.Clear([System.Drawing.Color]::Transparent)
    $iconGraphics.DrawImage($SourceBitmap, 0, 0, $iconSize, $iconSize)

    $pngStream = New-Object System.IO.MemoryStream
    $iconBitmap.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngBytes = $pngStream.ToArray()

    $fileStream = [System.IO.File]::Open(
        $IcoPath,
        [System.IO.FileMode]::Create,
        [System.IO.FileAccess]::Write,
        [System.IO.FileShare]::None
    )
    $writer = New-Object System.IO.BinaryWriter($fileStream)

    $writer.Write([UInt16]0)
    $writer.Write([UInt16]1)
    $writer.Write([UInt16]1)

    $writer.Write([Byte]0)
    $writer.Write([Byte]0)
    $writer.Write([Byte]0)
    $writer.Write([Byte]0)
    $writer.Write([UInt16]1)
    $writer.Write([UInt16]32)
    $writer.Write([UInt32]$pngBytes.Length)
    $writer.Write([UInt32]22)
    $writer.Write($pngBytes)
    $writer.Flush()

    $writer.Dispose()
    $fileStream.Dispose()
    $pngStream.Dispose()
    $iconGraphics.Dispose()
    $iconBitmap.Dispose()
}

$repoRoot = Split-Path -Parent $PSScriptRoot
$outputDir = Join-Path $repoRoot 'assets\icons'
if (-not (Test-Path -LiteralPath $outputDir)) {
    New-Item -Path $outputDir -ItemType Directory -Force | Out-Null
}

$pngPath = Join-Path $outputDir 'tool-impact-dashboard.png'
$icoPath = Join-Path $outputDir 'tool-impact-dashboard.ico'

$bitmap = New-Object System.Drawing.Bitmap(
    $Size,
    $Size,
    [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
$graphics.Clear([System.Drawing.Color]::Transparent)

$margin = [float]($Size * 0.055)
$cardRect = New-Object System.Drawing.RectangleF(
    $margin,
    $margin,
    [float]($Size - (2 * $margin)),
    [float]($Size - (2 * $margin))
)
$cardPath = New-RoundedRectPath -Rect $cardRect -Radius ([float]($Size * 0.22))

$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $cardRect,
    [System.Drawing.ColorTranslator]::FromHtml('#130E22'),
    [System.Drawing.ColorTranslator]::FromHtml('#5E1534'),
    34.0
)
$bgBlend = New-Object System.Drawing.Drawing2D.ColorBlend
$bgBlend.Colors = @(
    [System.Drawing.ColorTranslator]::FromHtml('#130E22'),
    [System.Drawing.ColorTranslator]::FromHtml('#2A1545'),
    [System.Drawing.ColorTranslator]::FromHtml('#5E1534'),
    [System.Drawing.ColorTranslator]::FromHtml('#B64624')
)
$bgBlend.Positions = @(0.0, 0.36, 0.74, 1.0)
$bgBrush.InterpolationColors = $bgBlend
$graphics.FillPath($bgBrush, $cardPath)

$glowTop = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 240, 198, 255))
$graphics.FillEllipse(
    $glowTop,
    [float]($Size * 0.14),
    [float]($Size * 0.04),
    [float]($Size * 0.54),
    [float]($Size * 0.24)
)

$impactX = [float]($Size * 0.66)
$impactY = [float]($Size * 0.36)

$trailGlowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(118, 255, 227, 150), [float]($Size * 0.090))
$trailGlowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$trailGlowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$trailPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(236, 255, 235, 176), [float]($Size * 0.032))
$trailPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$trailPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

$trailPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$trailPath.AddBezier(
    [float]($Size * 0.18), [float]($Size * 0.72),
    [float]($Size * 0.30), [float]($Size * 0.62),
    [float]($Size * 0.48), [float]($Size * 0.54),
    $impactX, $impactY
)
$graphics.DrawPath($trailGlowPen, $trailPath)
$graphics.DrawPath($trailPen, $trailPath)

$ringGlowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(106, 255, 170, 103), [float]($Size * 0.034))
$ringPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 255, 193, 126), [float]($Size * 0.012))
$graphics.DrawEllipse(
    $ringGlowPen,
    [float]($impactX - $Size * 0.16),
    [float]($impactY - $Size * 0.16),
    [float]($Size * 0.32),
    [float]($Size * 0.32)
)
$graphics.DrawEllipse(
    $ringPen,
    [float]($impactX - $Size * 0.105),
    [float]($impactY - $Size * 0.105),
    [float]($Size * 0.21),
    [float]($Size * 0.21)
)

$burstPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 255, 214, 138), [float]($Size * 0.015))
$burstPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$burstPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
for ($i = 0; $i -lt 8; $i++) {
    $angle = [double](($i * 45) * [Math]::PI / 180.0)
    $x1 = [float]($impactX + [Math]::Cos($angle) * $Size * 0.07)
    $y1 = [float]($impactY + [Math]::Sin($angle) * $Size * 0.07)
    $x2 = [float]($impactX + [Math]::Cos($angle) * $Size * 0.13)
    $y2 = [float]($impactY + [Math]::Sin($angle) * $Size * 0.13)
    $graphics.DrawLine($burstPen, $x1, $y1, $x2, $y2)
}

$dotGlow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(130, 255, 255, 255))
$dotCore = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 232, 176))
$graphics.FillEllipse($dotGlow, [float]($impactX - $Size * 0.06), [float]($impactY - $Size * 0.06), [float]($Size * 0.12), [float]($Size * 0.12))
$graphics.FillEllipse($dotCore, [float]($impactX - $Size * 0.03), [float]($impactY - $Size * 0.03), [float]($Size * 0.06), [float]($Size * 0.06))

$nodeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(236, 147, 255, 245))
$graphics.FillEllipse($nodeBrush, [float]($Size * 0.17), [float]($Size * 0.71), [float]($Size * 0.065), [float]($Size * 0.065))

$sparkPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 255, 194, 118), [float]($Size * 0.016))
$sparkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$sparkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$graphics.DrawLine(
    $sparkPen,
    [float]($Size * 0.80),
    [float]($Size * 0.15),
    [float]($Size * 0.90),
    [float]($Size * 0.15)
)
$graphics.DrawLine(
    $sparkPen,
    [float]($Size * 0.85),
    [float]($Size * 0.10),
    [float]($Size * 0.85),
    [float]($Size * 0.20)
)

$borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(165, 255, 255, 255), [float]($Size * 0.008))
$graphics.DrawPath($borderPen, $cardPath)

$bitmap.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)
Save-IcoFromBitmap -SourceBitmap $bitmap -IcoPath $icoPath

$borderPen.Dispose()
$sparkPen.Dispose()
$nodeBrush.Dispose()
$dotCore.Dispose()
$dotGlow.Dispose()
$burstPen.Dispose()
$ringPen.Dispose()
$ringGlowPen.Dispose()
$trailPath.Dispose()
$trailPen.Dispose()
$trailGlowPen.Dispose()
$glowTop.Dispose()
$bgBrush.Dispose()
$cardPath.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Host 'Tool Impact icon files created:'
Write-Host $pngPath
Write-Host $icoPath
