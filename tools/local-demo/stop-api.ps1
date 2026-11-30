param([switch]$PlanOnly)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$pidPath = Join-Path $scriptDirectory '.local\api.pid'
if ($PlanOnly) { Write-Output 'DRY RUN: stop only the API process recorded by start-api.ps1.'; exit 0 }
if (-not (Test-Path -LiteralPath $pidPath -PathType Leaf)) { Write-Output 'No recorded API process.'; exit 0 }
$text = [IO.File]::ReadAllText($pidPath).Trim()
$processId = 0
if (-not [int]::TryParse($text, [ref]$processId) -or $processId -lt 1) { throw 'The local API PID file is invalid; inspect it manually.' }
$process = Get-Process -Id $processId -ErrorAction SilentlyContinue
if ($null -ne $process) {
    $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction Stop
    if ($null -eq $processInfo -or $processInfo.ExecutablePath -notmatch '\\backend\\\.venv\\Scripts\\uvicorn\.exe$' -or $processInfo.CommandLine -notmatch '127\.0\.0\.1') {
        throw 'Recorded PID does not match the expected local Uvicorn process; refusing to stop it.'
    }
    Stop-Process -Id $processId -ErrorAction Stop
}
Remove-Item -LiteralPath $pidPath -Force
Write-Output 'Stopped the recorded local API process.'
