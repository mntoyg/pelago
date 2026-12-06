param(
    [switch]$PlanOnly,
    [string]$RepositoryRoot,
    [int]$StartupTimeoutSeconds = 30,
    [int]$Port = 8000
)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $scriptDirectory 'common.ps1')
Assert-LocalDemoApiPort $Port
$root = if ([string]::IsNullOrWhiteSpace($RepositoryRoot)) { Get-LocalDemoRoot $scriptDirectory } else { [IO.Path]::GetFullPath($RepositoryRoot) }
$python = Join-Path $root 'backend\.venv\Scripts\python.exe'
if ($PlanOnly) {
    Write-Output "DRY RUN: API binds to 127.0.0.1:$Port; web origin allowed: http://127.0.0.1:9000."
    exit 0
}
if ($StartupTimeoutSeconds -lt 1 -or $StartupTimeoutSeconds -gt 120) { throw 'StartupTimeoutSeconds must be between 1 and 120.' }
if (-not (Test-Path -LiteralPath $python -PathType Leaf)) { throw 'backend/.venv/Scripts/python.exe is required.' }
$state = Join-Path $scriptDirectory '.local'
$databaseUrl = Get-LocalDemoDatabaseUrl $state 'DATABASE_URL'
$portState = Get-LocalDemoPortState $Port
if ($portState -eq 'in-use') { throw "Port $Port is already in use by another program; stop it or pick another port with -Port." }
if ($portState -eq 'reserved') { throw "Port $Port is reserved by Windows (excluded port range), so no program can use it. Pick another port with -Port, for example 8500, and open the page with ?api=http%3A%2F%2F127.0.0.1%3A<port>. Check with: netsh interface ipv4 show excludedportrange protocol=tcp" }
$previousUrl = $env:DATABASE_URL
$previousCors = $env:CORS_ALLOW_ORIGINS
$env:DATABASE_URL = $databaseUrl
$env:CORS_ALLOW_ORIGINS = 'http://127.0.0.1:9000'
$id = [guid]::NewGuid().ToString('N')
$stdout = Join-Path $state "api-$id.stdout"
$stderr = Join-Path $state "api-$id.stderr"
$process = $null
try {
    $process = Start-Process -FilePath (Join-Path $root 'backend\.venv\Scripts\uvicorn.exe') -ArgumentList @('api.main:app','--host','127.0.0.1','--port',[string]$Port,'--no-access-log') -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $ready = $false
    for ($attempt = 0; $attempt -lt ($StartupTimeoutSeconds * 2); $attempt++) {
        if ($process.HasExited) { throw 'API process exited during startup; inspect its local log files.' }
        $client = [Net.Sockets.TcpClient]::new()
        try { $client.Connect('127.0.0.1', $Port); $ready = $true; break } catch [System.Net.Sockets.SocketException] { Start-Sleep -Milliseconds 500 } finally { $client.Dispose() }
    }
    if (-not $ready) { throw 'API did not become ready before the timeout.' }
    [IO.File]::WriteAllText((Join-Path $state 'api.pid'), [string]$process.Id, [Text.UTF8Encoding]::new($false))
    Write-Output "API ready at http://127.0.0.1:$Port; stop it with stop-api.ps1."
} catch {
    if ($null -ne $process -and -not $process.HasExited) { $process.Kill(); $process.WaitForExit() }
    throw
} finally {
    $env:DATABASE_URL = $previousUrl
    $env:CORS_ALLOW_ORIGINS = $previousCors
    $databaseUrl = $null
}
