param(
    [string]$Date,
    [switch]$ValidateEntriesOnly,
    [string]$EntryNames
)

$ErrorActionPreference = 'Stop'
function Test-SafePackageEntry([string]$Entry) {
    $Entry = $Entry.Replace([string][char]92, '/')
    $normalized = $Entry.Replace('\', '/')
    if ([string]::IsNullOrWhiteSpace($normalized) -or $normalized.StartsWith('/') -or $normalized -match '^[A-Za-z]:' -or $normalized.Split('/') -contains '..') { return $false }
    foreach ($segment in $normalized.Split('/')) {
        if ($segment -match '^\.env($|\.)' -or $segment -match '(?i)(^|\.)((id_ed25519|id_rsa|secrets?\.json|database\.env|postgres\.env))$' -or $segment -match '(?i)(password|credential)' -or
            $segment -match '(?i)\.(pem|key|p12|pfx)$' -or $segment -match '^(\.venv|venv|\.worktrees|\.scratch|\.local|\.git|node_modules|__pycache__)$' -or $segment -match '\.py[co]$') { return $false }
    }
    return $true
}
function Assert-NoReparsePath([string]$BasePath, [string]$RelativePath) {
    $current = $BasePath
    foreach ($segment in $RelativePath.Replace('/', [IO.Path]::DirectorySeparatorChar).Split([IO.Path]::DirectorySeparatorChar)) {
        $current = Join-Path $current $segment
        $item = Get-Item -LiteralPath $current -ErrorAction Stop
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Package inputs must not contain symlinks or reparse points.' }
    }
}
function Remove-PackageTemporaryPath([string]$Path, [string]$StateRoot) {
    $root = [IO.Path]::GetFullPath($StateRoot)
    $target = [IO.Path]::GetFullPath($Path)
    if ([IO.Path]::GetDirectoryName($target) -cne $root -or $target -ceq $root) { throw 'Temporary package cleanup escaped local state.' }
    $item = Get-Item -LiteralPath $target -ErrorAction SilentlyContinue
    if ($null -eq $item) { return }
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Temporary package cleanup refuses reparse points.' }
    if ($item.PSIsContainer) {
        $children = Get-ChildItem -LiteralPath $target -Force -Recurse -ErrorAction Stop
        if ($children | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }) { throw 'Temporary package cleanup refuses nested reparse points.' }
        [IO.Directory]::Delete($target, $true)
    } else {
        [IO.File]::Delete($target)
    }
}
if ($ValidateEntriesOnly) {
    $entriesToValidate = @($EntryNames -split ',') | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
    foreach ($entry in $entriesToValidate) { if (-not (Test-SafePackageEntry $entry)) { throw "Forbidden package entry: $entry" } }
    Write-Output "$($entriesToValidate.Count) package entries are safe."
    exit 0
}
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $scriptDirectory 'common.ps1')
if ([string]::IsNullOrWhiteSpace($Date)) { throw 'Specify the frozen data date with -Date YYYY-MM-DD.' }
$null = Test-LocalDemoDate $Date
$root = Get-LocalDemoRoot $scriptDirectory
$dataDirectory = Join-Path $root 'demo-data'
$sql = Join-Path $dataDirectory "th-chonburi-coast-$Date.sql"
$attribution = Join-Path $dataDirectory "th-chonburi-coast-$Date.attribution.md"
foreach ($file in @($sql,$attribution)) { if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw 'Selected frozen SQL and attribution files are both required.' } }
$expected = Select-String -LiteralPath $attribution -Pattern '^Snapshot SHA-256: `([0-9a-f]{64})`$' | Select-Object -First 1
if ($null -eq $expected -or (Get-FileHash -LiteralPath $sql -Algorithm SHA256).Hash.ToLowerInvariant() -cne $expected.Matches[0].Groups[1].Value) { throw 'Frozen data attribution hash validation failed.' }
$localScripts = @('tools/local-demo/.gitignore','tools/local-demo/common.ps1','tools/local-demo/start-db.ps1','tools/local-demo/init-db.ps1','tools/local-demo/run-day.ps1','tools/local-demo/freeze.ps1','tools/local-demo/load-frozen.ps1','tools/local-demo/start-api.ps1','tools/local-demo/stop-api.ps1','tools/local-demo/serve-web.ps1','tools/local-demo/cleanup-web.ps1','tools/local-demo/serve_web.py','tools/local-demo/package.ps1')
$files = @('AGENTS.md','ARCHITECTURE.md','API.md','CLAUDE.md','CURSOR.md','PRD.md','README.md','TASK.md','.github/copilot-instructions.md','frontend/index.html','frontend/styles.css') + @(git -C $root ls-files 'frontend/src/**','backend/**') + $localScripts + @("demo-data/th-chonburi-coast-$Date.sql","demo-data/th-chonburi-coast-$Date.attribution.md")
foreach ($file in $files) { if (-not (Test-SafePackageEntry $file)) { throw "Forbidden package entry: $file" } }
$missing = @($files | Where-Object { -not (Test-Path -LiteralPath (Join-Path $root $file) -PathType Leaf) })
if ($missing.Count -gt 0) { throw 'A required source or documentation file is missing.' }
$state = Join-Path $scriptDirectory '.local'
$packageDir = Join-Path $state 'package'
New-Item -ItemType Directory -Path $packageDir -Force | Out-Null
$archive = Join-Path $packageDir "pelago-local-demo-$Date.zip"
if (Test-Path -LiteralPath $archive) { throw 'Package output exists; refusing to overwrite.' }
$staging = Join-Path $state ("package-stage-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $staging | Out-Null
$sourceArchive = Join-Path $state ("package-source-" + [guid]::NewGuid().ToString('N') + '.tar')
try {
    & git -C $root archive --format=tar "--output=$sourceArchive" HEAD -- frontend/src backend
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the tracked source archive.' }
    $tar = "$env:SystemRoot\System32\tar.exe"
    if ([string]::IsNullOrWhiteSpace($env:SystemRoot) -or -not (Test-Path -LiteralPath $tar -PathType Leaf)) { throw 'Windows System32 tar.exe is required to unpack the tracked source archive.' }
    & $tar -xf $sourceArchive -C $staging
    if ($LASTEXITCODE -ne 0) { throw 'Could not extract the tracked source archive into package staging.' }
    foreach ($file in $files) {
        $source = Join-Path $root $file
        Assert-NoReparsePath $root $file
        $destination = Join-Path $staging $file
        New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
        Copy-Item -LiteralPath $source -Destination $destination
    }
    Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $archive -CompressionLevel Optimal
    $zip = [IO.Compression.ZipFile]::OpenRead($archive)
    try {
        $names = @($zip.Entries | ForEach-Object { $_.FullName })
        foreach ($name in $names) { if (-not (Test-SafePackageEntry $name)) { throw "Archive contains forbidden entry: $name" } }
        if ($names -notcontains "demo-data/th-chonburi-coast-$Date.sql" -or $names -notcontains "demo-data/th-chonburi-coast-$Date.attribution.md") { throw 'Archive does not contain selected frozen data and attribution.' }
    } finally { $zip.Dispose() }
    Write-Output "Created and verified $archive with $($files.Count) selected entries."
} finally {
    Remove-PackageTemporaryPath -Path $sourceArchive -StateRoot $state
    Remove-PackageTemporaryPath -Path $staging -StateRoot $state
}
