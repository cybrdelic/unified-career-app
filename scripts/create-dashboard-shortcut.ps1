$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$launcherPath = Join-Path $PSScriptRoot 'launch-dashboard.ps1'

if (-not (Test-Path -LiteralPath $launcherPath)) {
    throw "Launcher script not found at: $launcherPath"
}

$iconPath = Join-Path $repoRoot 'assets\icons\unified-career-app.ico'
$pwshPath = Join-Path $PSHOME 'pwsh.exe'
$windowsPsPath = Join-Path $PSHOME 'powershell.exe'

if (Test-Path -LiteralPath $pwshPath) {
    $shellExe = $pwshPath
} elseif (Test-Path -LiteralPath $windowsPsPath) {
    $shellExe = $windowsPsPath
} else {
    $shellExe = 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'
}

$desktopCandidates = @(
    [Environment]::GetFolderPath('Desktop'),
    (Join-Path $env:USERPROFILE 'Desktop'),
    (Join-Path $env:USERPROFILE 'OneDrive\Desktop')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -Unique

$shell = New-Object -ComObject WScript.Shell

if (-not $desktopCandidates -or $desktopCandidates.Count -eq 0) {
    throw 'No Desktop folder found for current user.'
}

foreach ($desktopPath in $desktopCandidates) {
    $shortcutPath = Join-Path $desktopPath 'Unified Career App.lnk'
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $shellExe
    $shortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$launcherPath`""
    $shortcut.WorkingDirectory = $repoRoot
    $shortcut.Description = 'Launch Unified Career App'
    if (Test-Path -LiteralPath $iconPath) {
        $shortcut.IconLocation = "$iconPath,0"
    } else {
        $shortcut.IconLocation = "$shellExe,0"
    }
    $shortcut.Save()
    Write-Host "Desktop shortcut created:"
    Write-Host $shortcutPath
}
