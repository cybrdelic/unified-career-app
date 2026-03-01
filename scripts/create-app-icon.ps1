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

    # ICONDIR
    $writer.Write([UInt16]0)
    $writer.Write([UInt16]1)
    $writer.Write([UInt16]1)

    # ICONDIRENTRY (PNG payload starts at byte 22)
    $writer.Write([Byte]0) # width: 256
    $writer.Write([Byte]0) # height: 256
    $writer.Write([Byte]0) # color count
    $writer.Write([Byte]0) # reserved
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

$pngPath = Join-Path $outputDir 'unified-career-app.png'
$icoPath = Join-Path $outputDir 'unified-career-app.ico'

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
    [System.Drawing.ColorTranslator]::FromHtml('#080E22'),
    [System.Drawing.ColorTranslator]::FromHtml('#139FD8'),
    38.0
)
$bgBlend = New-Object System.Drawing.Drawing2D.ColorBlend
$bgBlend.Colors = @(
    [System.Drawing.ColorTranslator]::FromHtml('#080E22'),
    [System.Drawing.ColorTranslator]::FromHtml('#14264E'),
    [System.Drawing.ColorTranslator]::FromHtml('#1A4F88'),
    [System.Drawing.ColorTranslator]::FromHtml('#14A7CD')
)
$bgBlend.Positions = @(0.0, 0.34, 0.70, 1.0)
$bgBrush.InterpolationColors = $bgBlend
$graphics.FillPath($bgBrush, $cardPath)

$topBloom = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(28, 180, 226, 255))
$graphics.FillEllipse(
    $topBloom,
    [float]($Size * 0.12),
    [float]($Size * 0.05),
    [float]($Size * 0.60),
    [float]($Size * 0.26)
)

$bottomBloom = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(20, 16, 236, 206))
$graphics.FillEllipse(
    $bottomBloom,
    [float]($Size * 0.26),
    [float]($Size * 0.60),
    [float]($Size * 0.62),
    [float]($Size * 0.28)
)

$gridPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(18, 255, 255, 255), [float]($Size * 0.003))
for ($i = 0; $i -lt 9; $i++) {
    $y = [float]($Size * (0.22 + ($i * 0.07)))
    $graphics.DrawLine($gridPen, [float]($Size * 0.08), $y, [float]($Size * 0.92), [float]($y - $Size * 0.09))
}

$haloPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(82, 180, 240, 255), [float]($Size * 0.034))
$graphics.DrawEllipse(
    $haloPen,
    [float]($Size * 0.22),
    [float]($Size * 0.24),
    [float]($Size * 0.56),
    [float]($Size * 0.56)
)

$innerHaloPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(50, 255, 255, 255), [float]($Size * 0.012))
$graphics.DrawEllipse(
    $innerHaloPen,
    [float]($Size * 0.28),
    [float]($Size * 0.30),
    [float]($Size * 0.44),
    [float]($Size * 0.44)
)

$orbitPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$orbitPath.AddBezier(
    [float]($Size * 0.20), [float]($Size * 0.62),
    [float]($Size * 0.38), [float]($Size * 0.74),
    [float]($Size * 0.58), [float]($Size * 0.42),
    [float]($Size * 0.76), [float]($Size * 0.30)
)

$orbitBounds = New-Object System.Drawing.RectangleF(
    [float]($Size * 0.20),
    [float]($Size * 0.28),
    [float]($Size * 0.58),
    [float]($Size * 0.46)
)
$trailBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $orbitBounds,
    [System.Drawing.Color]::FromArgb(210, 112, 239, 255),
    [System.Drawing.Color]::FromArgb(245, 255, 218, 145),
    14.0
)
$trailPen = New-Object System.Drawing.Pen($trailBrush, [float]($Size * 0.072))
$trailPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$trailPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$graphics.DrawPath($trailPen, $orbitPath)

$corePath = New-Object System.Drawing.Drawing2D.GraphicsPath
$corePath.AddBezier(
    [float]($Size * 0.22), [float]($Size * 0.60),
    [float]($Size * 0.40), [float]($Size * 0.72),
    [float]($Size * 0.56), [float]($Size * 0.42),
    [float]($Size * 0.72), [float]($Size * 0.32)
)
$corePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 244, 252, 255), [float]($Size * 0.030))
$corePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$corePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$graphics.DrawPath($corePen, $corePath)

$nodeBrush1 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 214, 122))
$nodeBrush2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 122, 244, 255))
$nodeBrush3 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
$nodeGlow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(86, 255, 255, 255))

$graphics.FillEllipse($nodeGlow, [float]($Size * 0.16), [float]($Size * 0.58), [float]($Size * 0.10), [float]($Size * 0.10))
$graphics.FillEllipse($nodeBrush1, [float]($Size * 0.18), [float]($Size * 0.60), [float]($Size * 0.06), [float]($Size * 0.06))

$graphics.FillEllipse($nodeGlow, [float]($Size * 0.48), [float]($Size * 0.48), [float]($Size * 0.09), [float]($Size * 0.09))
$graphics.FillEllipse($nodeBrush2, [float]($Size * 0.50), [float]($Size * 0.50), [float]($Size * 0.05), [float]($Size * 0.05))

$graphics.FillEllipse($nodeGlow, [float]($Size * 0.70), [float]($Size * 0.28), [float]($Size * 0.10), [float]($Size * 0.10))
$graphics.FillEllipse($nodeBrush3, [float]($Size * 0.72), [float]($Size * 0.30), [float]($Size * 0.06), [float]($Size * 0.06))

$sparkPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(216, 255, 205, 120), [float]($Size * 0.018))
$sparkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$sparkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$graphics.DrawLine(
    $sparkPen,
    [float]($Size * 0.79),
    [float]($Size * 0.15),
    [float]($Size * 0.90),
    [float]($Size * 0.15)
)
$graphics.DrawLine(
    $sparkPen,
    [float]($Size * 0.845),
    [float]($Size * 0.095),
    [float]($Size * 0.845),
    [float]($Size * 0.205)
)

$borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(165, 255, 255, 255), [float]($Size * 0.008))
$graphics.DrawPath($borderPen, $cardPath)

$bitmap.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)
Save-IcoFromBitmap -SourceBitmap $bitmap -IcoPath $icoPath

$borderPen.Dispose()
$sparkPen.Dispose()
$nodeGlow.Dispose()
$nodeBrush3.Dispose()
$nodeBrush2.Dispose()
$nodeBrush1.Dispose()
$corePen.Dispose()
$corePath.Dispose()
$trailPen.Dispose()
$trailBrush.Dispose()
$orbitPath.Dispose()
$innerHaloPen.Dispose()
$haloPen.Dispose()
$gridPen.Dispose()
$bottomBloom.Dispose()
$topBloom.Dispose()
$bgBrush.Dispose()
$cardPath.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Host 'Icon files created:'
Write-Host $pngPath
Write-Host $icoPath
