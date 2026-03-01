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

$pngPath = Join-Path $outputDir 'tool-dashboard.png'
$icoPath = Join-Path $outputDir 'tool-dashboard.ico'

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
    [System.Drawing.ColorTranslator]::FromHtml('#0A101C'),
    [System.Drawing.ColorTranslator]::FromHtml('#1779B3'),
    32.0
)
$bgBlend = New-Object System.Drawing.Drawing2D.ColorBlend
$bgBlend.Colors = @(
    [System.Drawing.ColorTranslator]::FromHtml('#0A101C'),
    [System.Drawing.ColorTranslator]::FromHtml('#13203D'),
    [System.Drawing.ColorTranslator]::FromHtml('#1A3B64'),
    [System.Drawing.ColorTranslator]::FromHtml('#1D8EC2')
)
$bgBlend.Positions = @(0.0, 0.34, 0.74, 1.0)
$bgBrush.InterpolationColors = $bgBlend
$graphics.FillPath($bgBrush, $cardPath)

$topGlow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 202, 237, 255))
$graphics.FillEllipse(
    $topGlow,
    [float]($Size * 0.10),
    [float]($Size * 0.05),
    [float]($Size * 0.64),
    [float]($Size * 0.24)
)

$panelBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(44, 230, 244, 255))
$panelStroke = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 245, 252, 255), [float]($Size * 0.006))

$panelA = New-Object System.Drawing.RectangleF([float]($Size * 0.18), [float]($Size * 0.28), [float]($Size * 0.28), [float]($Size * 0.24))
$panelB = New-Object System.Drawing.RectangleF([float]($Size * 0.52), [float]($Size * 0.28), [float]($Size * 0.28), [float]($Size * 0.24))
$panelC = New-Object System.Drawing.RectangleF([float]($Size * 0.18), [float]($Size * 0.56), [float]($Size * 0.62), [float]($Size * 0.19))

foreach ($panel in @($panelA, $panelB, $panelC)) {
    $panelPath = New-RoundedRectPath -Rect $panel -Radius ([float]($Size * 0.035))
    $graphics.FillPath($panelBrush, $panelPath)
    $graphics.DrawPath($panelStroke, $panelPath)
    $panelPath.Dispose()
}

$barBrush1 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(190, 130, 243, 255))
$barBrush2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(210, 255, 215, 121))
$barBrush3 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(210, 171, 255, 235))

$graphics.FillRectangle($barBrush1, [float]($Size * 0.24), [float]($Size * 0.39), [float]($Size * 0.04), [float]($Size * 0.08))
$graphics.FillRectangle($barBrush2, [float]($Size * 0.31), [float]($Size * 0.35), [float]($Size * 0.04), [float]($Size * 0.12))
$graphics.FillRectangle($barBrush3, [float]($Size * 0.38), [float]($Size * 0.33), [float]($Size * 0.04), [float]($Size * 0.14))

$lineGlowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(130, 255, 226, 164), [float]($Size * 0.035))
$lineGlowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$lineGlowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$linePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(240, 255, 230, 170), [float]($Size * 0.014))
$linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

$linePath = New-Object System.Drawing.Drawing2D.GraphicsPath
$linePath.AddBezier(
    [float]($Size * 0.58), [float]($Size * 0.46),
    [float]($Size * 0.64), [float]($Size * 0.34),
    [float]($Size * 0.70), [float]($Size * 0.46),
    [float]($Size * 0.76), [float]($Size * 0.33)
)
$graphics.DrawPath($lineGlowPen, $linePath)
$graphics.DrawPath($linePen, $linePath)

$dotBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
$graphics.FillEllipse($dotBrush, [float]($Size * 0.56), [float]($Size * 0.445), [float]($Size * 0.024), [float]($Size * 0.024))
$graphics.FillEllipse($dotBrush, [float]($Size * 0.656), [float]($Size * 0.386), [float]($Size * 0.024), [float]($Size * 0.024))
$graphics.FillEllipse($dotBrush, [float]($Size * 0.748), [float]($Size * 0.315), [float]($Size * 0.024), [float]($Size * 0.024))

$timelinePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, 232, 246, 255), [float]($Size * 0.008))
for ($i = 0; $i -lt 4; $i++) {
    $y = [float]($Size * (0.61 + ($i * 0.035)))
    $graphics.DrawLine($timelinePen, [float]($Size * 0.22), $y, [float]($Size * 0.76), $y)
}

$sparkPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 255, 211, 122), [float]($Size * 0.016))
$sparkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$sparkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$graphics.DrawLine(
    $sparkPen,
    [float]($Size * 0.81),
    [float]($Size * 0.15),
    [float]($Size * 0.90),
    [float]($Size * 0.15)
)
$graphics.DrawLine(
    $sparkPen,
    [float]($Size * 0.855),
    [float]($Size * 0.105),
    [float]($Size * 0.855),
    [float]($Size * 0.195)
)

$borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(170, 255, 255, 255), [float]($Size * 0.008))
$graphics.DrawPath($borderPen, $cardPath)

$bitmap.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)
Save-IcoFromBitmap -SourceBitmap $bitmap -IcoPath $icoPath

$borderPen.Dispose()
$sparkPen.Dispose()
$timelinePen.Dispose()
$dotBrush.Dispose()
$linePath.Dispose()
$linePen.Dispose()
$lineGlowPen.Dispose()
$barBrush3.Dispose()
$barBrush2.Dispose()
$barBrush1.Dispose()
$panelStroke.Dispose()
$panelBrush.Dispose()
$topGlow.Dispose()
$bgBrush.Dispose()
$cardPath.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Host 'Tool Dashboard icon files created:'
Write-Host $pngPath
Write-Host $icoPath
