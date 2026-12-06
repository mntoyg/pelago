param(
    [Parameter(Mandatory)][string]$Date,
    [switch]$PlanOnly,
    [string]$RepositoryRoot,
    [string]$DockerPath,
    [ValidateRange(1, 3600)][int]$TimeoutSeconds = 120
)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $scriptDirectory 'common.ps1')
$null = Test-LocalDemoDate $Date
$root = if ([string]::IsNullOrWhiteSpace($RepositoryRoot)) { Get-LocalDemoRoot $scriptDirectory } else { [IO.Path]::GetFullPath($RepositoryRoot) }
$dataRoot = [IO.Path]::GetFullPath((Join-Path $root 'demo-data'))
$dataRootItem = Get-Item -LiteralPath $dataRoot -ErrorAction SilentlyContinue
if ($null -ne $dataRootItem -and ($dataRootItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'demo-data must not be a symlink or reparse point.' }
$sqlPath = [IO.Path]::GetFullPath((Join-Path $dataRoot "th-chonburi-coast-$Date.sql"))
$attributionPath = [IO.Path]::GetFullPath((Join-Path $dataRoot "th-chonburi-coast-$Date.attribution.md"))
if (-not $sqlPath.StartsWith($dataRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Frozen data path escapes demo-data.' }
if ($PlanOnly) {
    Write-Output "DRY RUN: demo-data/th-chonburi-coast-$Date.sql; require empty run tables before restore."
    exit 0
}
foreach ($path in @($sqlPath, $attributionPath)) {
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw 'Frozen SQL and attribution files are both required.' }
    if ((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Frozen data must not be a symlink or reparse point.' }
}
$expected = Select-String -LiteralPath $attributionPath -Pattern '^Snapshot SHA-256: `([0-9a-f]{64})`$' | Select-Object -First 1
if ($null -eq $expected) { throw 'Attribution sidecar does not contain a valid snapshot hash.' }
$actual = (Get-FileHash -LiteralPath $sqlPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -cne $expected.Matches[0].Groups[1].Value) { throw 'Frozen SQL hash does not match its attribution sidecar.' }
$state = Join-Path $scriptDirectory '.local'
$null = Get-LocalDemoDatabaseUrl $state 'DATABASE_URL_INGEST'
$docker = if ([string]::IsNullOrWhiteSpace($DockerPath)) { Get-LocalDemoDockerPath } else { $DockerPath }
$tables = @('pelago.job_runs', 'pelago.grid_daily', 'pelago.cell_mask_daily', 'pelago.fsi_daily', 'pelago.recommendations')
$emptySql = "SELECT CASE WHEN (SELECT count(*) FROM pelago.regions WHERE region_id='th-chonburi-coast')=1 AND " + (($tables | ForEach-Object { "(SELECT count(*) FROM $_)=0" }) -join ' AND ') + " THEN 'empty' ELSE 'reject' END;"
$check = Invoke-LocalDemoDocker -DockerPath $docker -ArgumentList (Get-LocalDemoPsqlArguments 'pelago-local-demo-postgis' 'pelago_ingest') -InputText $emptySql -TimeoutSeconds $TimeoutSeconds
if ($check.ExitCode -ne 0 -or $check.Stdout.Trim() -ne 'empty') { throw 'Database must have the area seed and empty run tables before restore.' }
$restoreArgs = @('exec', '--interactive', 'pelago-local-demo-postgis', 'psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '--single-transaction', '-U', 'pelago_ingest', '-d', 'pelago', '-f', '-')
$restore = Invoke-LocalDemoDocker -DockerPath $docker -ArgumentList $restoreArgs -InputFile $sqlPath -TimeoutSeconds $TimeoutSeconds
if ($restore.ExitCode -ne 0) { throw 'Frozen data restore failed; its SQL transaction was rolled back.' }
Write-Output "Restored verified frozen data for th-chonburi-coast on $Date."
