param(
    [string]$Date = 'today',
    [switch]$AllowEezDownload,
    [switch]$PlanOnly,
    [string]$StateDirectory,
    [string]$RepositoryRoot,
    [int]$TimeoutSeconds = 3600
)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$defaultStateDirectory = Join-Path $scriptDirectory '.local'
if ([string]::IsNullOrWhiteSpace($StateDirectory)) {
    $StateDirectory = $defaultStateDirectory
}
if ([string]::IsNullOrWhiteSpace($RepositoryRoot)) {
    $RepositoryRoot = (Resolve-Path (Join-Path $scriptDirectory '..\..')).Path
}
if ($Date -ne 'today') {
    $parsedDate = [datetime]::MinValue
    $validDate = [datetime]::TryParseExact(
        $Date,
        'yyyy-MM-dd',
        [Globalization.CultureInfo]::InvariantCulture,
        [Globalization.DateTimeStyles]::None,
        [ref]$parsedDate
    )
    if (-not $validDate) {
        throw 'Date must be today or a valid YYYY-MM-DD date.'
    }
}
if ($TimeoutSeconds -lt 1 -or $TimeoutSeconds -gt 86400) {
    throw 'TimeoutSeconds must be between 1 and 86400.'
}

$areaConfigPath = Join-Path $RepositoryRoot 'backend\config\areas\th-chonburi-coast.json'
$layerDirectory = Join-Path $RepositoryRoot 'backend\config\layers\th-chonburi-coast'
$eezPath = Join-Path $layerDirectory 'eez.geojson'
if (-not (Test-Path -LiteralPath $areaConfigPath -PathType Leaf)) {
    throw 'Chonburi area configuration is missing.'
}
try {
    $area = Get-Content -LiteralPath $areaConfigPath -Raw | ConvertFrom-Json -ErrorAction Stop
} catch {
    throw 'Chonburi area configuration is invalid JSON.'
}
if ($area.area_id -ne 'th-chonburi-coast' -or $area.bbox.Count -ne 4) {
    throw 'Chonburi area configuration has an unexpected identity or bounding box.'
}
$bboxValues = @($area.bbox | ForEach-Object { [System.Convert]::ToDouble($_, [Globalization.CultureInfo]::InvariantCulture) })
if ($bboxValues | Where-Object { [double]::IsNaN($_) -or [double]::IsInfinity($_) }) {
    throw 'Chonburi area configuration has a non-finite bounding box.'
}
if ($bboxValues[0] -lt -180 -or $bboxValues[0] -ge $bboxValues[2] -or $bboxValues[2] -gt 180 -or
    $bboxValues[1] -lt -90 -or $bboxValues[1] -ge $bboxValues[3] -or $bboxValues[3] -gt 90) {
    throw 'Chonburi area configuration has an invalid bounding box.'
}

function Invoke-LocalPython([string]$ArgumentLine, [string]$WorkingDirectory, [int]$Timeout) {
    $runId = [guid]::NewGuid().ToString('N')
    $stdoutPath = Join-Path $StateDirectory ("run-day-$runId.stdout")
    $stderrPath = Join-Path $StateDirectory ("run-day-$runId.stderr")
    $process = $null
    try {
        $process = Start-Process -FilePath $pythonPath -ArgumentList $ArgumentLine -WorkingDirectory $WorkingDirectory `
            -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
        if (-not $process.WaitForExit($Timeout * 1000)) {
            $process.Kill()
            $process.WaitForExit()
            return [pscustomobject]@{ ExitCode = 124; Stdout = @(); Stderr = @() }
        }
        $stdoutLines = if (Test-Path -LiteralPath $stdoutPath) { @(Get-Content -LiteralPath $stdoutPath) } else { @() }
        $stderrLines = if (Test-Path -LiteralPath $stderrPath) { @(Get-Content -LiteralPath $stderrPath) } else { @() }
        return [pscustomobject]@{ ExitCode = $process.ExitCode; Stdout = $stdoutLines; Stderr = $stderrLines }
    } finally {
        if ($null -ne $process -and -not $process.HasExited) {
            $process.Kill()
            $process.WaitForExit()
        }
        Remove-Item -LiteralPath $stdoutPath, $stderrPath -Force -ErrorAction SilentlyContinue
    }
}

if ($PlanOnly) {
    Write-Output 'DRY RUN: no database connection or child process is started.'
    Write-Output "Area: $($area.area_id)"
    Write-Output "Date: $Date"
    Write-Output "EEZ download: $(if ($AllowEezDownload) { 'enabled by explicit switch' } else { 'disabled' })"
    Write-Output "Daily command: python -m backend.jobs.run_daily --area $($area.area_id) --date $Date"
    exit 0
}

if ([System.IO.Path]::GetFullPath($StateDirectory) -ne [System.IO.Path]::GetFullPath($defaultStateDirectory)) {
    throw 'Runtime settings must stay inside tools/local-demo/.local.'
}
$pythonPath = Join-Path $RepositoryRoot 'backend\.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $pythonPath -PathType Leaf)) {
    throw 'backend/.venv/Scripts/python.exe is required; create the backend virtual environment first.'
}
if (-not (Test-Path -LiteralPath $eezPath -PathType Leaf)) {
    if (-not $AllowEezDownload) {
        throw 'The EEZ layer is missing. Review the requested download, then rerun with -AllowEezDownload.'
    }
    $bbox = @($area.bbox | ForEach-Object {
        [System.Convert]::ToDouble($_, [Globalization.CultureInfo]::InvariantCulture).ToString('0.####', [Globalization.CultureInfo]::InvariantCulture)
    })
    $fetchArguments = "-I backend/masks/fetch_eez.py --bbox $($bbox -join ' ') --out-dir backend/config/layers/th-chonburi-coast"
    $fetchResult = Invoke-LocalPython -ArgumentLine $fetchArguments -WorkingDirectory $RepositoryRoot -Timeout $TimeoutSeconds
    if ($fetchResult.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $eezPath -PathType Leaf)) {
        throw 'EEZ data download failed; no daily ingest was started.'
    }
    Write-Output 'EEZ layer download completed.'
}

$databaseCredentialPath = Join-Path ([System.IO.Path]::GetFullPath($StateDirectory)) 'database.env'
if (-not (Test-Path -LiteralPath $databaseCredentialPath -PathType Leaf)) {
    throw 'Local database settings are missing. Run init-db.ps1 first.'
}
$ingestLine = Get-Content -LiteralPath $databaseCredentialPath | Where-Object { $_ -match '^DATABASE_URL_INGEST=' } | Select-Object -First 1
if ([string]::IsNullOrWhiteSpace($ingestLine)) {
    throw 'Local database settings are invalid; review database.env without sharing it.'
}
$databaseUrl = $ingestLine.Substring('DATABASE_URL_INGEST='.Length)
if ($databaseUrl -notmatch '^postgresql://pelago_ingest:[0-9a-f]{64}@127\.0\.0\.1:55432/pelago$') {
    throw 'The ingest database URL has an unexpected format; review local demo initialization.'
}
$previousDatabaseUrl = $env:DATABASE_URL_INGEST
try {
    $env:DATABASE_URL_INGEST = $databaseUrl
    $safeDate = $Date
    $dailyResult = Invoke-LocalPython -ArgumentLine "-m backend.jobs.run_daily --area th-chonburi-coast --date $safeDate" -WorkingDirectory $RepositoryRoot -Timeout $TimeoutSeconds
    foreach ($line in $dailyResult.Stdout) {
        Write-Output $line
    }
    if ($dailyResult.ExitCode -ne 0) {
        foreach ($line in $dailyResult.Stderr) {
            if ($line -match '^(ERROR|WARNING) [a-zA-Z0-9_.-]+: [a-zA-Z0-9_ ,:-]+$') {
                Write-Error -Message $line -ErrorAction Continue
            }
        }
        throw 'Daily job failed; inspect the named ingest, FSI, mask, or pick stage above before retrying.'
    }
} finally {
    $env:DATABASE_URL_INGEST = $previousDatabaseUrl
}
