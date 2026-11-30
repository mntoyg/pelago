param(
    [switch]$PlanOnly,
    [string]$StateDirectory,
    [string]$RepositoryRoot
)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $scriptDirectory 'common.ps1')
function Remove-WebStage([string]$Path, [string]$StateRoot) {
    $root = [IO.Path]::GetFullPath($StateRoot)
    $target = [IO.Path]::GetFullPath($Path)
    if ([IO.Path]::GetDirectoryName($target) -cne $root -or [IO.Path]::GetFileName($target) -notmatch '^web-root-[0-9a-f]{32}$') { throw 'Web staging cleanup escaped local state.' }
    $item = Get-Item -LiteralPath $target -ErrorAction SilentlyContinue
    if ($null -eq $item) { return }
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Web staging cleanup refuses a reparse point.' }
    $children = Get-ChildItem -LiteralPath $target -Force -Recurse -ErrorAction Stop
    if ($children | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }) { throw 'Web staging cleanup refuses nested reparse points.' }
    [IO.Directory]::Delete($target, $true)
}
$root = if ([string]::IsNullOrWhiteSpace($RepositoryRoot)) { Get-LocalDemoRoot $scriptDirectory } else { [IO.Path]::GetFullPath($RepositoryRoot) }
$defaultState = Join-Path $scriptDirectory '.local'
if ([string]::IsNullOrWhiteSpace($StateDirectory)) { $StateDirectory = $defaultState }
$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if ($null -eq $pythonCommand) { throw 'Python is required to run the threaded local web server.' }
if ($PlanOnly) {
    Write-Output 'DRY RUN: stage tracked static assets; serve only on 127.0.0.1:9000.'
    Write-Output 'URL: http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000'
    exit 0
}
if ([IO.Path]::GetFullPath($StateDirectory) -ne [IO.Path]::GetFullPath($defaultState)) { throw 'Web staging must stay inside tools/local-demo/.local.' }
$webRoot = Join-Path $StateDirectory ("web-root-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $webRoot -Force | Out-Null
try {
    $paths = @('index.html','styles.css') + @(git -C $root ls-files 'src/**')
    if ($LASTEXITCODE -ne 0 -or $paths.Count -lt 3) { throw 'Could not enumerate the tracked static web assets.' }
    foreach ($relative in $paths) {
        $source = Join-Path $root $relative
        if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw 'A tracked static asset is missing.' }
        if ((Get-Item -LiteralPath $source).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Static assets must not be symlinks or reparse points.' }
        $destination = Join-Path $webRoot $relative
        $parent = Split-Path -Parent $destination
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
        Copy-Item -LiteralPath $source -Destination $destination
    }
    Write-Output 'Serving the staged Pelago page at http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000; press Ctrl+C to stop.'
    $startInfo = [Diagnostics.ProcessStartInfo]::new()
    $startInfo.FileName = $pythonCommand.Source
    foreach ($argument in @((Join-Path $scriptDirectory 'serve_web.py'), '--root', $webRoot, '--host', '127.0.0.1', '--port', '9000', '--cleanup-managed-root')) {
        $null = $startInfo.ArgumentList.Add($argument)
    }
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $false
    $webProcess = [Diagnostics.Process]::new()
    $webProcess.StartInfo = $startInfo
    $cancelState = [hashtable]::Synchronized(@{ Requested = $false })
    $cancelHandler = [ConsoleCancelEventHandler] {
        param($sender, $eventArgs)
        $eventArgs.Cancel = $true
        $cancelState.Requested = $true
        if ($null -ne $webProcess -and -not $webProcess.HasExited) { $webProcess.Kill() }
    }
    [Console]::add_CancelKeyPress($cancelHandler)
    try {
        if (-not $webProcess.Start()) { throw 'The local web server could not be started.' }
        $webProcess.WaitForExit()
        if ($webProcess.ExitCode -ne 0 -and -not $cancelState.Requested) { throw 'The local web server exited with an error.' }
    } finally {
        [Console]::remove_CancelKeyPress($cancelHandler)
        if ($null -ne $webProcess -and -not $webProcess.HasExited) { $webProcess.Kill(); $webProcess.WaitForExit() }
        if ($null -ne $webProcess) { $webProcess.Dispose() }
    }
} finally {
    Remove-WebStage -Path $webRoot -StateRoot $StateDirectory
}
