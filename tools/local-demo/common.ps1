function Get-LocalDemoDockerPath {
    $command = Get-Command docker -ErrorAction SilentlyContinue
    if ($null -eq $command) {
        throw 'Docker CLI is required. Install Docker Desktop, then rerun this script.'
    }
    return $command.Source
}

function Get-LocalDemoRoot([string]$ScriptDirectory) {
    return (Resolve-Path -LiteralPath (Join-Path $ScriptDirectory '..\..')).Path
}

function Test-LocalDemoDate([string]$Date) {
    $parsedDate = [datetime]::MinValue
    $validDate = [datetime]::TryParseExact(
        $Date,
        'yyyy-MM-dd',
        [Globalization.CultureInfo]::InvariantCulture,
        [Globalization.DateTimeStyles]::None,
        [ref]$parsedDate
    )
    if (-not $validDate) {
        throw 'Date must be a valid YYYY-MM-DD date.'
    }
    return $parsedDate
}

function Get-LocalDemoPsqlArguments([string]$ContainerName, [string]$DatabaseUser) {
    if ($ContainerName -cne 'pelago-local-demo-postgis' -or $DatabaseUser -notin @('pelago_admin', 'pelago_api', 'pelago_ingest')) {
        throw 'Unexpected local database identity.'
    }
    return @('exec', '--interactive', $ContainerName, 'psql', '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-U', $DatabaseUser, '-d', 'pelago')
}

function Invoke-LocalDemoDocker {
    param(
        [Parameter(Mandatory)][string]$DockerPath,
        [Parameter(Mandatory)][string[]]$ArgumentList,
        [string]$InputText,
        [string]$InputFile,
        [string]$OutputFile,
        [Parameter(Mandatory)][ValidateRange(1, 86400)][int]$TimeoutSeconds
    )

    $hasInputText = $PSBoundParameters.ContainsKey('InputText') -and $null -ne $InputText
    $hasInputFile = $PSBoundParameters.ContainsKey('InputFile') -and $null -ne $InputFile
    if ($hasInputText -and $hasInputFile) {
        throw 'Specify either InputText or InputFile, not both.'
    }
    $startInfo = [System.Diagnostics.ProcessStartInfo]::new()
    $startInfo.FileName = $DockerPath
    foreach ($argument in $ArgumentList) {
        $null = $startInfo.ArgumentList.Add($argument)
    }
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = ($hasInputText -or $hasInputFile)
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = $startInfo
    $started = $false
    $outputStream = $null
    try {
        if (-not $process.Start()) {
            throw 'Docker could not be started.'
        }
        $started = $true
        $stderrTask = $process.StandardError.ReadToEndAsync()
        if ([string]::IsNullOrWhiteSpace($OutputFile)) {
            $stdoutTask = $process.StandardOutput.ReadToEndAsync()
        } else {
            $outputStream = [System.IO.File]::Open($OutputFile, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
            $stdoutTask = $process.StandardOutput.BaseStream.CopyToAsync($outputStream)
        }
        if ($hasInputText) {
            $process.StandardInput.Write($InputText)
            $process.StandardInput.Close()
        } elseif ($hasInputFile) {
            $inputStream = [System.IO.File]::OpenRead($InputFile)
            try {
                $inputStream.CopyTo($process.StandardInput.BaseStream)
                $process.StandardInput.Close()
            } finally {
                $inputStream.Dispose()
            }
        }
        if (-not $process.WaitForExit($TimeoutSeconds * 1000)) {
            $process.Kill()
            $process.WaitForExit()
            return [pscustomobject]@{ ExitCode = 124; Stdout = ''; Stderr = '' }
        }
        $process.WaitForExit()
        if ($null -ne $outputStream) {
            $stdoutTask.GetAwaiter().GetResult()
            $stdout = ''
        } else {
            $stdout = $stdoutTask.GetAwaiter().GetResult()
        }
        return [pscustomobject]@{
            ExitCode = $process.ExitCode
            Stdout = $stdout
            Stderr = $stderrTask.GetAwaiter().GetResult()
        }
    } finally {
        if ($started -and -not $process.HasExited) {
            $process.Kill()
            $process.WaitForExit()
        }
        if ($null -ne $outputStream) {
            $outputStream.Dispose()
        }
        $process.Dispose()
    }
}

function Get-LocalDemoDatabaseUrl([string]$StateDirectory, [ValidateSet('DATABASE_URL', 'DATABASE_URL_INGEST')][string]$Name) {
    $expectedRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '.local'))
    $resolvedState = [System.IO.Path]::GetFullPath($StateDirectory)
    if ($resolvedState -ne $expectedRoot) {
        throw 'Runtime credentials must stay inside tools/local-demo/.local.'
    }
    $credentialPath = Join-Path $resolvedState 'database.env'
    if (-not (Test-Path -LiteralPath $credentialPath -PathType Leaf)) {
        throw 'Local database settings are missing. Run init-db.ps1 first.'
    }
    $line = Get-Content -LiteralPath $credentialPath | Where-Object { $_ -match "^$Name=" } | Select-Object -First 1
    if ([string]::IsNullOrWhiteSpace($line)) {
        throw 'Local database settings are invalid; review database.env without sharing it.'
    }
    $value = $line.Substring($Name.Length + 1)
    $role = if ($Name -eq 'DATABASE_URL') { 'pelago_api' } else { 'pelago_ingest' }
    $urlPattern = '^postgresql://' + [regex]::Escape($role) + ':[0-9a-f]{64}@' + [regex]::Escape('127.0.0.1:55432/pelago') + '$'
    if ($value -notmatch $urlPattern) {
        throw 'The local database URL has an unexpected format; review local demo initialization.'
    }
    return $value
}

# Ports the demo already uses for other services; the API must never take them.
$script:LocalDemoWebPort = 9000
$script:LocalDemoDatabasePort = 55432

# The API port must be an unprivileged TCP port that is not the web page or the database.
function Assert-LocalDemoApiPort([int]$Port) {
    if ($Port -lt 1024 -or $Port -gt 65535) { throw 'The API port must be between 1024 and 65535.' }
    if ($Port -eq $script:LocalDemoWebPort -or $Port -eq $script:LocalDemoDatabasePort) { throw "Port $Port belongs to the web page or the database; pick another API port." }
}

# 'free' when 127.0.0.1:<Port> can be bound, 'in-use' when another program holds it, 'reserved' when Windows keeps it
# out of reach for every program (an excluded port range, often set up after the database container starts).
function Get-LocalDemoPortState([int]$Port) {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
    try {
        $listener.Start()
        return 'free'
    } catch [System.Net.Sockets.SocketException] {
        if ($_.Exception.SocketErrorCode -eq [Net.Sockets.SocketError]::AccessDenied) { return 'reserved' }
        return 'in-use'
    } finally {
        $listener.Stop()
    }
}
