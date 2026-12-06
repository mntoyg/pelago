param(
    [Parameter(Mandatory)][string]$Date,
    [switch]$PlanOnly,
    [string]$StateDirectory,
    [string]$RepositoryRoot,
    [string]$DockerPath,
    [ValidateRange(1, 3600)][int]$TimeoutSeconds = 120
)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $scriptDirectory 'common.ps1')
try { $parsedDate = Test-LocalDemoDate $Date } catch { throw }
$root = if ([string]::IsNullOrWhiteSpace($RepositoryRoot)) { Get-LocalDemoRoot $scriptDirectory } else { [IO.Path]::GetFullPath($RepositoryRoot) }
$dataDirectory = Join-Path $root 'demo-data'
$dataDirectoryItem = Get-Item -LiteralPath $dataDirectory -ErrorAction SilentlyContinue
if ($null -ne $dataDirectoryItem -and ($dataDirectoryItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'demo-data must not be a symlink or reparse point.' }
$baseName = "th-chonburi-coast-$Date"
$sqlPath = Join-Path $dataDirectory "$baseName.sql"
$attributionPath = Join-Path $dataDirectory "$baseName.attribution.md"
$tables = @('pelago.job_runs', 'pelago.grid_daily', 'pelago.cell_mask_daily', 'pelago.fsi_daily', 'pelago.recommendations')
if ([string]::IsNullOrWhiteSpace($StateDirectory)) { $StateDirectory = Join-Path $scriptDirectory '.local' }
if ($PlanOnly) {
    Write-Output "DRY RUN: freeze $Date for th-chonburi-coast; selected tables: $($tables -join ', '); output: demo-data/$baseName.sql"
    exit 0
}
if ((Test-Path -LiteralPath $sqlPath) -or (Test-Path -LiteralPath $attributionPath)) { throw 'Frozen data already exists for this date; refusing to overwrite.' }
$state = [IO.Path]::GetFullPath($StateDirectory)
$null = Get-LocalDemoDatabaseUrl $state 'DATABASE_URL_INGEST'
$docker = if ([string]::IsNullOrWhiteSpace($DockerPath)) { Get-LocalDemoDockerPath } else { $DockerPath }
$checkSql = "SELECT CASE WHEN EXISTS (SELECT 1 FROM pelago.grid_daily WHERE region_id='th-chonburi-coast' AND run_date='$Date') AND EXISTS (SELECT 1 FROM pelago.cell_mask_daily WHERE region_id='th-chonburi-coast' AND run_date='$Date') AND EXISTS (SELECT 1 FROM pelago.fsi_daily WHERE region_id='th-chonburi-coast' AND run_date='$Date') AND EXISTS (SELECT 1 FROM pelago.recommendations WHERE region_id='th-chonburi-coast' AND run_date='$Date') AND EXISTS (SELECT 1 FROM pelago.job_runs WHERE region_id='th-chonburi-coast' AND run_date='$Date') AND NOT EXISTS (SELECT 1 FROM pelago.job_runs WHERE region_id <> 'th-chonburi-coast' OR run_date <> '$Date') AND NOT EXISTS (SELECT 1 FROM pelago.grid_daily WHERE region_id <> 'th-chonburi-coast' OR run_date <> '$Date') AND NOT EXISTS (SELECT 1 FROM pelago.cell_mask_daily WHERE region_id <> 'th-chonburi-coast' OR run_date <> '$Date') AND NOT EXISTS (SELECT 1 FROM pelago.fsi_daily WHERE region_id <> 'th-chonburi-coast' OR run_date <> '$Date') AND NOT EXISTS (SELECT 1 FROM pelago.recommendations WHERE region_id <> 'th-chonburi-coast' OR run_date <> '$Date') THEN 'ready' ELSE 'reject' END;"
$check = Invoke-LocalDemoDocker -DockerPath $docker -ArgumentList (Get-LocalDemoPsqlArguments 'pelago-local-demo-postgis' 'pelago_admin') -InputText $checkSql -TimeoutSeconds $TimeoutSeconds
if ($check.ExitCode -ne 0 -or $check.Stdout.Trim() -ne 'ready') { throw 'Database must contain only the selected area/date outputs before freezing.' }
New-Item -ItemType Directory -Path $dataDirectory -Force | Out-Null
$temp = Join-Path $state "$baseName.sql"
$attributionTemp = Join-Path $state "$baseName.attribution.md"
if ((Test-Path -LiteralPath $temp) -or (Test-Path -LiteralPath $attributionTemp)) { throw 'A prior temporary freeze file exists; inspect local state before retrying.' }
$sqlPublished = $false
try {
    $arguments = @('exec', '--interactive', 'pelago-local-demo-postgis', 'pg_dump', '-U', 'pelago_admin', '-d', 'pelago', '--data-only', '--enable-row-security', '--inserts', '--no-owner', '--no-privileges', '--table=pelago.job_runs', '--table=pelago.grid_daily', '--table=pelago.cell_mask_daily', '--table=pelago.fsi_daily', '--table=pelago.recommendations')
    $dump = Invoke-LocalDemoDocker -DockerPath $docker -ArgumentList $arguments -OutputFile $temp -TimeoutSeconds $TimeoutSeconds
    if ($dump.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $temp) -or (Get-Item -LiteralPath $temp).Length -lt 100) { throw 'Database dump failed validation.' }
    $hash = (Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash.ToLowerInvariant()
    $attribution = @'
# Frozen demo data attribution

This selected area/date snapshot contains Pelago outputs derived from the configured public data sources. Review the source-specific terms in `backend/config/areas/th-chonburi-coast.json` and `backend/README.md` before redistribution. Dataset availability and commercial-use permissions have not been independently re-verified as part of CX-5.

Marine boundaries: Flanders Marine Institute (VLIZ), Maritime Boundaries Geodatabase (Marine Regions), CC BY 4.0. Coastline: Natural Earth (public domain). Satellite and weather inputs are configured through NOAA CoastWatch ERDDAP and Open-Meteo. Attribution wording and redistribution terms for derived outputs still require maintainer review.

Snapshot SHA-256: `HASH_PLACEHOLDER`
Area: `th-chonburi-coast`
Date: `DATE_PLACEHOLDER`
'@.Replace('HASH_PLACEHOLDER', $hash).Replace('DATE_PLACEHOLDER', $Date)
    [IO.File]::WriteAllText($attributionTemp, $attribution, [Text.UTF8Encoding]::new($false))
    [IO.File]::Move($temp, $sqlPath)
    $sqlPublished = $true
    [IO.File]::Move($attributionTemp, $attributionPath)
    Write-Output "Frozen one area/date snapshot: demo-data/$baseName.sql (SHA-256 $hash)."
} catch {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
    if (Test-Path -LiteralPath $attributionTemp) { Remove-Item -LiteralPath $attributionTemp -Force }
    if ($sqlPublished -and (Test-Path -LiteralPath $sqlPath)) { Remove-Item -LiteralPath $sqlPath -Force }
    throw
}
