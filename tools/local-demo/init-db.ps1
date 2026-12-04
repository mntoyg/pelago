param(
    [switch]$PlanOnly,
    [switch]$RecreatePostgisExtension,
    [string]$StateDirectory,
    [string]$RepositoryRoot,
    [string]$DockerPath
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
$schemaPath = Join-Path $RepositoryRoot 'backend\db\schema.sql'
$areaConfigPath = Join-Path $RepositoryRoot 'backend\config\areas\th-chonburi-coast.json'

if ($PlanOnly) {
    Write-Output 'DRY RUN: no database connection, files, or role changes.'
    Write-Output 'Schema: backend/db/schema.sql'
    Write-Output 'Database: 127.0.0.1:55432/pelago'
    Write-Output 'Roles: pelago_api (read-only), pelago_ingest (job writer)'
    Write-Output "Preinstalled PostGIS reset: $(if ($RecreatePostgisExtension) { 'explicitly allowed (RESTRICT only)' } else { 'disabled' })"
    exit 0
}

if (-not (Test-Path -LiteralPath $schemaPath -PathType Leaf) -or
    -not (Test-Path -LiteralPath $areaConfigPath -PathType Leaf)) {
    throw 'The repository schema or Chonburi area configuration is missing.'
}

if ([string]::IsNullOrWhiteSpace($DockerPath)) {
    $dockerCommand = Get-Command docker -ErrorAction SilentlyContinue
    if ($null -eq $dockerCommand) {
        throw 'Docker CLI is required. Install Docker Desktop, then rerun this script.'
    }
    $DockerPath = $dockerCommand.Source
}
$credentialPath = Join-Path ([System.IO.Path]::GetFullPath($StateDirectory)) 'postgres.env'
if ([System.IO.Path]::GetFullPath($StateDirectory) -ne [System.IO.Path]::GetFullPath($defaultStateDirectory)) {
    throw 'Runtime credentials must stay inside tools/local-demo/.local.'
}
$databaseCredentialPath = Join-Path $StateDirectory 'database.env'
if (Test-Path -LiteralPath $databaseCredentialPath) {
    throw 'Database roles are already initialized. Review the local demo state; do not rotate its credentials automatically.'
}
if (-not (Test-Path -LiteralPath $credentialPath -PathType Leaf)) {
    throw 'Local database credentials are missing. Run start-db.ps1 first.'
}

$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if ($null -eq $pythonCommand) {
    throw 'Python 3.11 or newer is required to load the validated area configuration.'
}
$configScript = @'
import hashlib, json
from pathlib import Path
from ingest.config import load_area
area = load_area("th-chonburi-coast")
print(json.dumps({"area_id": area.area_id, "country_code": area.country_code,
                  "timezone": area.timezone, "bbox": area.bbox, "sha256": area.sha256}))
'@
$backendRoot = Join-Path $RepositoryRoot 'backend'
Push-Location -LiteralPath $backendRoot
try {
    $configOutput = & $pythonCommand.Source -c $configScript 2>$null
    $configExitCode = $LASTEXITCODE
} finally {
    Pop-Location
}
if ($configExitCode -ne 0 -or $null -eq $configOutput) {
    throw 'Could not load the validated Chonburi area configuration; run from an installed backend environment.'
}
try {
    $area = ($configOutput -join "`n") | ConvertFrom-Json -ErrorAction Stop
} catch {
    throw 'The area configuration loader returned an invalid result.'
}
if ($area.area_id -ne 'th-chonburi-coast' -or $area.sha256 -notmatch '^[0-9a-f]{64}$' -or
    $area.bbox.Count -ne 4) {
    throw 'The validated area configuration does not match the expected area contract.'
}

$randomApi = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
$randomIngest = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
$apiPassword = [Convert]::ToHexString($randomApi).ToLowerInvariant()
$ingestPassword = [Convert]::ToHexString($randomIngest).ToLowerInvariant()
[Array]::Clear($randomApi, 0, $randomApi.Length)
[Array]::Clear($randomIngest, 0, $randomIngest.Length)

function ConvertTo-SqlLiteral([string]$Value) {
    return "'" + $Value.Replace("'", "''") + "'"
}

function Invoke-DockerProcess([string]$Arguments, [string]$InputText, [int]$TimeoutSeconds) {
    $startInfo = [System.Diagnostics.ProcessStartInfo]::new()
    $startInfo.FileName = $DockerPath
    $startInfo.Arguments = $Arguments
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = -not [string]::IsNullOrEmpty($InputText)
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = $startInfo
    $started = $false
    try {
        if (-not $process.Start()) {
            throw 'Docker could not be started.'
        }
        $started = $true
        $stdoutTask = $process.StandardOutput.ReadToEndAsync()
        $stderrTask = $process.StandardError.ReadToEndAsync()
        if (-not [string]::IsNullOrEmpty($InputText)) {
            $process.StandardInput.Write($InputText)
            $process.StandardInput.Close()
        }
        if (-not $process.WaitForExit($TimeoutSeconds * 1000)) {
            $process.Kill()
            $process.WaitForExit()
            return [pscustomobject]@{ ExitCode = 124; Stdout = ''; Stderr = '' }
        }
        return [pscustomobject]@{
            ExitCode = $process.ExitCode
            Stdout = $stdoutTask.GetAwaiter().GetResult()
            Stderr = $stderrTask.GetAwaiter().GetResult()
        }
    } finally {
        if ($started -and -not $process.HasExited) {
            $process.Kill()
            $process.WaitForExit()
        }
        $process.Dispose()
    }
}

try {
    $containerName = 'pelago-local-demo-postgis'
    $formatArgument = '"{{.State.Running}}"'
    $containerState = Invoke-DockerProcess -Arguments "container inspect --format $formatArgument $containerName" -InputText '' -TimeoutSeconds 10
    if ($containerState.ExitCode -ne 0 -or $containerState.Stdout.Trim() -ne 'true') {
        throw 'The owner-started local PostGIS container is not running; no database changes were made.'
    }

    $psqlArguments = "exec --interactive $containerName psql -X -q -t -A -v ON_ERROR_STOP=1 -U pelago_admin -d pelago"
    $readinessSql = @"
SELECT current_database() = 'pelago',
       EXISTS (SELECT 1 FROM pg_catalog.pg_namespace WHERE nspname = 'pelago'),
       EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname IN ('pelago_api', 'pelago_ingest')),
       EXISTS (
         SELECT 1 FROM pg_catalog.pg_class c
         JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
           AND n.nspname NOT LIKE 'pg_toast%'
           AND c.relkind IN ('r', 'v', 'm', 'f', 'p', 'S')
           AND NOT EXISTS (
             SELECT 1 FROM pg_catalog.pg_depend d
             WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid
               AND d.refclassid = 'pg_extension'::regclass AND d.deptype = 'e'
           )
       ),
       COALESCE((SELECT n.nspname FROM pg_catalog.pg_extension e
                 JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace
                 WHERE e.extname = 'postgis'), ''),
       COALESCE((SELECT string_agg(child.extname, ',' ORDER BY child.extname)
                 FROM pg_catalog.pg_depend d
                 JOIN pg_catalog.pg_extension parent ON parent.oid = d.refobjid
                 JOIN pg_catalog.pg_extension child ON child.oid = d.objid
                 WHERE d.classid = 'pg_extension'::regclass
                   AND d.refclassid = 'pg_extension'::regclass
                   AND d.deptype = 'n' AND parent.extname = 'postgis'), '');
"@
    $readiness = Invoke-DockerProcess -Arguments $psqlArguments -InputText $readinessSql -TimeoutSeconds 10
    if ($readiness.ExitCode -ne 0) {
        throw 'Could not verify that the local database is empty; no database changes were made.'
    }
    $readinessFields = $readiness.Stdout.Trim().Split('|')
    if ($readinessFields.Count -ne 6 -or $readinessFields[0] -ne 't') {
        throw 'The local database readiness result was invalid; no database changes were made.'
    }
    if ($readinessFields[1] -eq 't' -or $readinessFields[2] -eq 't' -or $readinessFields[3] -eq 't') {
        throw 'The database contains a Pelago schema, role, or non-extension relation; refusing initialization.'
    }
    $postgisSchema = $readinessFields[4]
    $postgisDependents = if ([string]::IsNullOrEmpty($readinessFields[5])) { @() } else { @($readinessFields[5].Split(',')) }
    $resetPostgis = $false
    if (-not [string]::IsNullOrEmpty($postgisSchema) -and $postgisSchema -ne 'extensions') {
        if (-not $RecreatePostgisExtension) {
            throw 'PostGIS is preinstalled outside schema extensions. Review the disposable DB, then pass -RecreatePostgisExtension to reset it with DROP RESTRICT.'
        }
        $unsupportedDependents = @($postgisDependents | Where-Object { $_ -ne 'postgis_topology' })
        if ($unsupportedDependents.Count -gt 0) {
            throw 'PostGIS has dependent extensions that this initializer does not know how to recreate safely.'
        }
        if ($postgisDependents -contains 'postgis_topology') {
            $topologyCounts = Invoke-DockerProcess -Arguments $psqlArguments `
                -InputText 'SELECT (SELECT count(*) FROM topology.topology), (SELECT count(*) FROM topology.layer);' `
                -TimeoutSeconds 10
            if ($topologyCounts.ExitCode -ne 0 -or $topologyCounts.Stdout.Trim() -ne '0|0') {
                throw 'PostGIS topology contains data or could not be verified; refusing extension reset.'
            }
        }
        $resetPostgis = $true
    }

    $areaIdSql = ConvertTo-SqlLiteral ([string]$area.area_id)
    $countrySql = ConvertTo-SqlLiteral ([string]$area.country_code)
    $timezoneSql = ConvertTo-SqlLiteral ([string]$area.timezone)
    $hashSql = ConvertTo-SqlLiteral ([string]$area.sha256)
    $bbox = @($area.bbox | ForEach-Object { [System.Convert]::ToDouble($_, [Globalization.CultureInfo]::InvariantCulture).ToString('0.####', [Globalization.CultureInfo]::InvariantCulture) })
    $regionSql = @"
INSERT INTO pelago.regions (region_id, country_code, timezone, min_lon, min_lat, max_lon, max_lat, config_sha256)
VALUES ($areaIdSql, $countrySql, $timezoneSql, $($bbox[0]), $($bbox[1]), $($bbox[2]), $($bbox[3]), $hashSql)
ON CONFLICT (region_id) DO UPDATE SET country_code = EXCLUDED.country_code, timezone = EXCLUDED.timezone,
  min_lon = EXCLUDED.min_lon, min_lat = EXCLUDED.min_lat, max_lon = EXCLUDED.max_lon,
  max_lat = EXCLUDED.max_lat, config_sha256 = EXCLUDED.config_sha256, updated_at = now();
"@
    $schemaSql = [System.IO.File]::ReadAllText($schemaPath)
    $schemaLines = [regex]::Split($schemaSql, "`r?`n")
    $beginLines = @($schemaLines | Where-Object { $_ -ceq 'BEGIN;' })
    $commitLines = @($schemaLines | Where-Object { $_ -ceq 'COMMIT;' })
    if ($beginLines.Count -ne 1 -or $commitLines.Count -ne 1) {
        throw 'The schema transaction boundaries changed; refusing to compose the local initializer.'
    }
    $schemaBody = @($schemaLines | Where-Object { $_ -cne 'BEGIN;' -and $_ -cne 'COMMIT;' }) -join "`n"
    $postgisBootstrap = ''
    if ($resetPostgis) {
        $topologyDrop = ''
        $topologyCreate = ''
        if ($postgisDependents -contains 'postgis_topology') {
            $topologyDrop = "DROP EXTENSION postgis_topology RESTRICT;`n"
            $topologyCreate = "CREATE SCHEMA IF NOT EXISTS topology;`nCREATE EXTENSION postgis_topology WITH SCHEMA topology;`n"
        }
        $postgisBootstrap = @"
$topologyDrop
DROP EXTENSION postgis RESTRICT;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION postgis WITH SCHEMA extensions;
$topologyCreate
"@
    }
    $sql = @"
BEGIN;
SET LOCAL statement_timeout = '30s';
SET LOCAL lock_timeout = '5s';
$postgisBootstrap
$schemaBody

-- schema.sql above already creates pelago_api, without a password, as the applied cloud migration does.
ALTER ROLE pelago_api WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS PASSWORD '$apiPassword';
CREATE ROLE pelago_ingest LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS PASSWORD '$ingestPassword';
GRANT CONNECT ON DATABASE pelago TO pelago_api, pelago_ingest;
GRANT USAGE ON SCHEMA pelago, extensions TO pelago_api, pelago_ingest;
GRANT SELECT ON ALL TABLES IN SCHEMA pelago TO pelago_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pelago TO pelago_ingest;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pelago, extensions TO pelago_api, pelago_ingest;
DO `$policy`$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['regions', 'job_runs', 'grid_daily', 'cell_mask_daily', 'fsi_daily', 'recommendations'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS local_demo_api_read ON pelago.%I', table_name);
    EXECUTE format('CREATE POLICY local_demo_api_read ON pelago.%I FOR SELECT TO pelago_api USING (true)', table_name);
    EXECUTE format('DROP POLICY IF EXISTS local_demo_ingest_all ON pelago.%I', table_name);
    EXECUTE format('CREATE POLICY local_demo_ingest_all ON pelago.%I FOR ALL TO pelago_ingest USING (true) WITH CHECK (true)', table_name);
  END LOOP;
END
`$policy`$;
$regionSql
DO `$verify`$
BEGIN
  BEGIN
    SET LOCAL ROLE pelago_api;
    UPDATE pelago.regions SET updated_at = updated_at WHERE region_id = $areaIdSql;
    RAISE EXCEPTION 'local_demo_readonly_write_check_failed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
`$verify`$;
COMMIT;
"@
    $bootstrap = Invoke-DockerProcess -Arguments $psqlArguments -InputText $sql -TimeoutSeconds 60
    if ($bootstrap.ExitCode -ne 0) {
        $diagnostics = @($bootstrap.Stderr -split "`r?`n" | Where-Object { $_ -match '^(ERROR|FATAL):' })
        foreach ($diagnostic in $diagnostics) {
            $safeDiagnostic = $diagnostic.Replace($apiPassword, '[REDACTED]').Replace($ingestPassword, '[REDACTED]')
            Write-Output "PostgreSQL: $safeDiagnostic"
        }
        throw 'Database initialization or API write-denial verification failed. No role credentials were saved.'
    }

    $escapedApiPassword = [uri]::EscapeDataString($apiPassword)
    $escapedIngestPassword = [uri]::EscapeDataString($ingestPassword)
    $credentialOutput = Join-Path ([System.IO.Path]::GetFullPath($StateDirectory)) 'database.env'
    New-Item -ItemType Directory -Path ([System.IO.Path]::GetDirectoryName($credentialOutput)) -Force | Out-Null
    $credentialText = "DATABASE_URL=postgresql://pelago_api:$escapedApiPassword@127.0.0.1:55432/pelago`nDATABASE_URL_INGEST=postgresql://pelago_ingest:$escapedIngestPassword@127.0.0.1:55432/pelago`n"
    [System.IO.File]::WriteAllText($credentialOutput, $credentialText, [System.Text.UTF8Encoding]::new($false))
    Write-Output 'Database initialized for th-chonburi-coast.'
    Write-Output 'Read-only API role write-denial check passed inside the initialization transaction.'
    Write-Output "Local database settings saved in $credentialOutput (do not share or commit it)."
} finally {
    $apiPassword = $null
    $ingestPassword = $null
    $sql = $null
}
