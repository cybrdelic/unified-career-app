$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$iconPath = Join-Path $repoRoot 'assets\icons\tool-impact-dashboard.ico'
if (-not (Test-Path -LiteralPath $iconPath)) {
    throw "Icon file not found: $iconPath"
}

$desktopCandidates = @(
    [Environment]::GetFolderPath('Desktop'),
    (Join-Path $env:USERPROFILE 'Desktop'),
    (Join-Path $env:USERPROFILE 'OneDrive\Desktop')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -Unique

if (-not $desktopCandidates -or $desktopCandidates.Count -eq 0) {
    throw 'No Desktop folder found for current user.'
}

$shell = New-Object -ComObject WScript.Shell
$updated = @()
foreach ($desktopPath in $desktopCandidates) {
    $shortcutPath = Join-Path $desktopPath 'Tool Impact Dashboard.lnk'
    if (-not (Test-Path -LiteralPath $shortcutPath)) {
        continue
    }

    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.IconLocation = "$iconPath,0"
    $shortcut.Save()
    $updated += $shortcutPath
}

if (-not $updated.Count) {
    throw 'Tool Impact Dashboard shortcut was not found on detected desktop paths.'
}

Write-Host 'Updated Tool Impact Dashboard shortcut icon:'
$updated | ForEach-Object { Write-Host $_ }
