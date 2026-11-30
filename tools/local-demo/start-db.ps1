param(
    [switch]$PlanOnly,
    [string]$StateDirectory
)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$defaultStateDirectory = Join-Path $scriptDirectory '.local'

if ($PlanOnly) {
    if ([string]::IsNullOrWhiteSpace($StateDirectory)) {
        $StateDirectory = $defaultStateDirectory
    }
    Write-Output 'DRY RUN: no files are written and Docker is not invoked.'
    Write-Output 'Image: postgis/postgis:16-3.7'
    Write-Output 'Bind: 127.0.0.1:55432:5432'
    Write-Output "Runtime state directory: $StateDirectory"
    exit 0
}

$resolvedStateDirectory = [System.IO.Path]::GetFullPath($defaultStateDirectory)

$docker = Get-Command docker -ErrorAction SilentlyContinue
if ($null -eq $docker) {
    throw 'Docker CLI is required. Install Docker Desktop, then rerun this script.'
}

$containerName = 'pelago-local-demo-postgis'
$existing = & $docker.Source container inspect $containerName 2>$null
if ($LASTEXITCODE -eq 0) {
    $running = & $docker.Source inspect --format '{{.State.Running}}' $containerName
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not inspect the existing local demo database container.'
    }
    if ($running -eq 'true') {
        Write-Output 'Local demo PostGIS is already running at 127.0.0.1:55432.'
        exit 0
    }
    & $docker.Source start $containerName | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not start the existing local demo database container.'
    }
    Write-Output 'Started local demo PostGIS at 127.0.0.1:55432.'
    exit 0
}

New-Item -ItemType Directory -Path $resolvedStateDirectory -Force | Out-Null
$credentialPath = Join-Path $resolvedStateDirectory 'postgres.env'
if (Test-Path -LiteralPath $credentialPath) {
    throw 'A local database credential file already exists without a container. Review it before continuing.'
}

$randomBytes = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
$password = [Convert]::ToHexString($randomBytes)
[Array]::Clear($randomBytes, 0, $randomBytes.Length)
[System.IO.File]::WriteAllText($credentialPath, "POSTGRES_PASSWORD=$password`n", [System.Text.UTF8Encoding]::new($false))
$password = $null

$dockerArgs = @(
    'run', '--detach', '--name', $containerName, '--rm',
    '--publish', '127.0.0.1:55432:5432',
    '--env-file', $credentialPath,
    '--env', 'POSTGRES_USER=pelago_admin',
    '--env', 'POSTGRES_DB=pelago',
    'postgis/postgis:16-3.7'
)
& $docker.Source @dockerArgs | Out-Null
if ($LASTEXITCODE -ne 0) {
    Remove-Item -LiteralPath $credentialPath -Force -ErrorAction SilentlyContinue
    throw 'Docker could not start PostGIS. No credential file was retained.'
}

Write-Output 'Started local demo PostGIS at 127.0.0.1:55432.'
Write-Output "Runtime credential file: $credentialPath (do not share or commit it)."
