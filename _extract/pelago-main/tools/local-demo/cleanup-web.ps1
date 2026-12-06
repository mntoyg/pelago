param([switch]$PlanOnly)

$ErrorActionPreference = 'Stop'
$stateRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '.local'))
if ($PlanOnly) {
    Write-Output 'DRY RUN: clean stopped web-root-<uuid> staging directories only when loopback port 9000 is free.'
    exit 0
}
if (-not (Test-Path -LiteralPath $stateRoot -PathType Container)) {
    Write-Output 'No local web staging directory exists.'
    exit 0
}
$stateItem = Get-Item -LiteralPath $stateRoot
if ($stateItem.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Local state must not be a reparse point.' }
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 9000)
$listenerStarted = $false
try {
    $listener.Start()
    $listenerStarted = $true
    $stages = @(Get-ChildItem -LiteralPath $stateRoot -Directory -Filter 'web-root-*')
    foreach ($stage in $stages) {
        if ($stage.Name -notmatch '^web-root-[0-9a-f]{32}$' -or ($stage.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Unexpected or reparse-point web staging entry; inspect local state manually.'
        }
        $children = Get-ChildItem -LiteralPath $stage.FullName -Force -Recurse
        if ($children | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }) {
            throw 'Web staging contains a nested reparse point; refusing cleanup.'
        }
        [IO.Directory]::Delete($stage.FullName, $true)
    }
    Write-Output "Cleaned $($stages.Count) stopped local web staging directories."
} catch [Net.Sockets.SocketException] {
    throw 'Stop the local web server on port 9000 before cleaning its staging directory.'
} finally {
    if ($listenerStarted) { $listener.Stop() }
}
