import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
POWERSHELL = shutil.which("pwsh") or shutil.which("powershell")


@unittest.skipUnless(POWERSHELL, "PowerShell is required for the local demo scripts")
class FrozenDataScriptPlanTests(unittest.TestCase):
    def test_freeze_dump_is_restorable_by_the_rls_limited_ingest_role(self):
        freeze_script = (ROOT / "tools" / "local-demo" / "freeze.ps1").read_text(encoding="utf-8")
        load_script = (ROOT / "tools" / "local-demo" / "load-frozen.ps1").read_text(encoding="utf-8")

        self.assertIn("'--enable-row-security'", freeze_script)
        self.assertIn("'--inserts'", freeze_script)
        self.assertIn("'pelago_ingest'", load_script)

    def test_docker_helper_accepts_exactly_one_stdin_source(self):
        with tempfile.TemporaryDirectory(prefix="pelago-stdin-test-") as temporary:
            temporary_path = Path(temporary)
            input_file = temporary_path / "input.sql"
            input_file.write_text("file-probe", encoding="utf-8")
            script = temporary_path / "probe.ps1"
            common = ROOT / "tools" / "local-demo" / "common.ps1"
            script.write_text(
                f"""
$ErrorActionPreference = 'Stop'
. '{common.as_posix()}'
$python = '{Path(sys.executable).as_posix()}'
$arguments = @('-c', 'import sys; print(sys.stdin.read(), end="")')
$textResult = Invoke-LocalDemoDocker -DockerPath $python -ArgumentList $arguments -InputText 'text-probe' -TimeoutSeconds 5
if ($textResult.ExitCode -ne 0 -or $textResult.Stdout -ne 'text-probe') {{ throw 'InputText was not forwarded.' }}
$fileResult = Invoke-LocalDemoDocker -DockerPath $python -ArgumentList $arguments -InputFile '{input_file.as_posix()}' -TimeoutSeconds 5
if ($fileResult.ExitCode -ne 0 -or $fileResult.Stdout -ne 'file-probe') {{ throw 'InputFile was not forwarded.' }}
$rejected = $false
try {{ Invoke-LocalDemoDocker -DockerPath $python -ArgumentList $arguments -InputText 'both' -InputFile '{input_file.as_posix()}' -TimeoutSeconds 5 | Out-Null }} catch {{ $rejected = $_.Exception.Message -like '*Specify either InputText or InputFile*' }}
if (-not $rejected) {{ throw 'Both input modes were not rejected.' }}
Write-Output 'stdin modes passed'
""",
                encoding="utf-8",
            )
            process = subprocess.run(
                [POWERSHELL, "-NoProfile", "-File", str(script)],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=15,
                check=False,
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            self.assertIn("stdin modes passed", process.stdout)

    def test_freeze_plan_names_only_selected_area_tables_and_date(self):
        with tempfile.TemporaryDirectory(prefix="pelago-freeze-plan-") as state_dir:
            process = subprocess.run(
                [
                    POWERSHELL,
                    "-NoProfile",
                    "-File",
                    str(ROOT / "tools" / "local-demo" / "freeze.ps1"),
                    "-PlanOnly",
                    "-Date",
                    "2026-11-30",
                    "-StateDirectory",
                    state_dir,
                ],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            for table in ("job_runs", "grid_daily", "cell_mask_daily", "fsi_daily", "recommendations"):
                self.assertIn(table, process.stdout)
            self.assertIn("th-chonburi-coast-2026-11-30.sql", process.stdout)
            self.assertIn("DRY RUN", process.stdout)
            self.assertEqual(list(Path(state_dir).iterdir()), [])

    def test_freeze_rejects_invalid_calendar_date(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(ROOT / "tools" / "local-demo" / "freeze.ps1"), "-PlanOnly", "-Date", "2026-02-30"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )

        self.assertNotEqual(process.returncode, 0)
        self.assertIn("Date must be a valid YYYY-MM-DD date", process.stderr)

    def test_load_plan_computes_confined_selected_date_path_without_restore(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(ROOT / "tools" / "local-demo" / "load-frozen.ps1"), "-PlanOnly", "-Date", "2026-11-30"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )

        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("demo-data/th-chonburi-coast-2026-11-30.sql", process.stdout.replace("\\", "/"))
        self.assertIn("empty run tables", process.stdout)
        self.assertIn("DRY RUN", process.stdout)


if __name__ == "__main__":
    unittest.main()
