param(
    [switch]$PlanOnly,
    [string]$Date,
    [string]$StateDirectory,
    [string]$RepositoryRoot,
    [int]$ApiPort = 8000
)

$ErrorActionPreference = 'Stop'
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $scriptDirectory 'common.ps1')
Assert-LocalDemoApiPort $ApiPort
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
function Get-StaticWebPaths([string]$ProjectRoot) {
    $sourceRoot = Join-Path $ProjectRoot 'src'
    foreach ($required in @('index.html', 'styles.css')) {
        if (-not (Test-Path -LiteralPath (Join-Path $ProjectRoot $required) -PathType Leaf)) {
            throw 'The project root is missing a required static web asset.'
        }
    }
    if (-not (Test-Path -LiteralPath $sourceRoot -PathType Container)) {
        throw 'The project root is missing its src directory.'
    }

    $paths = @('index.html', 'styles.css')
    $gitCommand = Get-Command git -ErrorAction SilentlyContinue
    $gitPaths = @()
    $gitExitCode = 1
    if ($null -ne $gitCommand) {
        $gitPaths = @(& $gitCommand.Source -C $ProjectRoot ls-files -- 'src/**' 2>$null)
        $gitExitCode = $LASTEXITCODE
    }
    if ($gitExitCode -eq 0 -and $gitPaths.Count -gt 0) {
        $paths += $gitPaths
    } else {
        $sourceMetadata = Get-Item -LiteralPath $sourceRoot -ErrorAction Stop
        if ($sourceMetadata.Attributes -band [IO.FileAttributes]::ReparsePoint) {
            throw 'The src directory must not be a symlink or reparse point.'
        }
        $directories = @(Get-ChildItem -LiteralPath $sourceRoot -Directory -Recurse -ErrorAction Stop)
        if ($directories | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }) {
            throw 'Static asset directories must not contain symlinks or reparse points.'
        }
        $files = @(Get-ChildItem -LiteralPath $sourceRoot -File -Recurse -ErrorAction Stop)
        if ($files.Count -eq 0) { throw 'The project src directory contains no static web assets.' }
        $paths += @($files | ForEach-Object { [IO.Path]::GetRelativePath($ProjectRoot, $_.FullName) })
    }
    if ($paths.Count -lt 3) { throw 'Could not enumerate the static web assets.' }
    return $paths
}
$root = if ([string]::IsNullOrWhiteSpace($RepositoryRoot)) { Get-LocalDemoRoot $scriptDirectory } else { [IO.Path]::GetFullPath($RepositoryRoot) }
$defaultState = Join-Path $scriptDirectory '.local'
if ([string]::IsNullOrWhiteSpace($StateDirectory)) { $StateDirectory = $defaultState }
$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if ($null -eq $pythonCommand) { throw 'Python is required to run the threaded local web server.' }
$frontendRoot = Join-Path $root 'frontend'
$paths = @(Get-StaticWebPaths $frontendRoot)
$snapshotDate = $null
if ($PSBoundParameters.ContainsKey('Date')) {
    $snapshotDate = (Test-LocalDemoDate $Date).ToString('yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
} else {
    $snapshotDirectory = Join-Path $root 'demo-data'
    $snapshots = @()
    if (Test-Path -LiteralPath $snapshotDirectory -PathType Container) {
        $snapshots = @(Get-ChildItem -LiteralPath $snapshotDirectory -File -ErrorAction Stop | Where-Object {
            $_.Name -match '^th-chonburi-coast-(\d{4}-\d{2}-\d{2})\.sql$'
        })
    }
    if ($snapshots.Count -gt 1) {
        throw 'Multiple frozen Chonburi snapshots were found; pass -Date to select one.'
    }
    if ($snapshots.Count -eq 1) {
        $snapshotMatch = [regex]::Match($snapshots[0].Name, '^th-chonburi-coast-(\d{4}-\d{2}-\d{2})\.sql$')
        $snapshotDate = (Test-LocalDemoDate $snapshotMatch.Groups[1].Value).ToString('yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
    }
}
$demoUrl = "http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A$ApiPort"
if ($null -ne $snapshotDate) { $demoUrl += "&date=$snapshotDate" }
$noSnapshotMessage = "No frozen Chonburi snapshot was found in demo-data; the page will ask for today's data."
if ($PlanOnly) {
    Write-Output 'DRY RUN: stage static web assets; serve only on 127.0.0.1:9000.'
    Write-Output "Static web assets: $($paths.Count)"
    Write-Output "URL: $demoUrl"
    if ($null -eq $snapshotDate) { Write-Output $noSnapshotMessage }
    exit 0
}
if ([IO.Path]::GetFullPath($StateDirectory) -ne [IO.Path]::GetFullPath($defaultState)) { throw 'Web staging must stay inside tools/local-demo/.local.' }
$webRoot = Join-Path $StateDirectory ("web-root-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $webRoot -Force | Out-Null
try {
    foreach ($relative in $paths) {
        $source = Join-Path $frontendRoot $relative
        if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw 'A tracked static asset is missing.' }
        if ((Get-Item -LiteralPath $source).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Static assets must not be symlinks or reparse points.' }
        $destination = Join-Path $webRoot $relative
        $parent = Split-Path -Parent $destination
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
        Copy-Item -LiteralPath $source -Destination $destination
    }
    Write-Output "Serving the staged Pelago page at $demoUrl; press Ctrl+C to stop."
    if ($null -eq $snapshotDate) { Write-Output $noSnapshotMessage }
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
