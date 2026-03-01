param(
    [string]$Url = 'http://localhost:3580',
    [int]$StartupTimeoutSeconds = 45
)

$ErrorActionPreference = 'Stop'

function Test-AppOnline {
    param(
        [Parameter(Mandatory = $true)]
        [string]$TargetUrl
    )

    try {
        Invoke-WebRequest -Uri $TargetUrl -UseBasicParsing -TimeoutSec 2 | Out-Null
        return $true
    } catch {
        return $false
    }
}

$repoRoot = Split-Path -Parent $PSScriptRoot
$isAlreadyRunning = Test-AppOnline -TargetUrl $Url

if (-not $isAlreadyRunning) {
    $escapedRepoRoot = $repoRoot.Replace("'", "''")
    $startupCommand = "Set-Location -LiteralPath '$escapedRepoRoot'; npm start"
    $pwshPath = Join-Path $PSHOME 'pwsh.exe'
    $windowsPsPath = Join-Path $PSHOME 'powershell.exe'
    $shellExe = if (Test-Path -LiteralPath $pwshPath) {
        $pwshPath
    } elseif (Test-Path -LiteralPath $windowsPsPath) {
        $windowsPsPath
    } else {
        'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'
    }

    Start-Process -FilePath $shellExe -WorkingDirectory $repoRoot -ArgumentList @(
        '-NoExit',
        '-Command',
        $startupCommand
    ) | Out-Null

    $deadline = (Get-Date).AddSeconds($StartupTimeoutSeconds)
    do {
        Start-Sleep -Milliseconds 800
        $isAlreadyRunning = Test-AppOnline -TargetUrl $Url
    } until ($isAlreadyRunning -or (Get-Date) -ge $deadline)
}

if (-not $isAlreadyRunning) {
    Write-Warning "The app did not respond at $Url within $StartupTimeoutSeconds seconds."
}

Start-Process -FilePath $Url | Out-Null
