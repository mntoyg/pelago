import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
SCRIPT = ROOT / "tools" / "local-demo" / "run-day.ps1"
POWERSHELL = shutil.which("pwsh") or shutil.which("powershell")


@unittest.skipUnless(POWERSHELL, "PowerShell is required for the local demo scripts")
class RunDayPlanTests(unittest.TestCase):
    def test_plan_names_area_date_and_does_not_enable_network(self):
        with tempfile.TemporaryDirectory(prefix="pelago-run-day-plan-") as state_dir:
            process = subprocess.run(
                [
                    POWERSHELL,
                    "-NoProfile",
                    "-File",
                    str(SCRIPT),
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
            self.assertIn("th-chonburi-coast", process.stdout)
            self.assertIn("2026-11-30", process.stdout)
            self.assertIn("EEZ download: disabled", process.stdout)
            self.assertIn("DRY RUN", process.stdout)
            self.assertEqual(list(Path(state_dir).iterdir()), [])

    def test_invalid_date_is_rejected_in_plan_mode(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-PlanOnly", "-Date", "2026-02-30"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )

        self.assertNotEqual(process.returncode, 0)
        self.assertIn("Date must be today or a valid YYYY-MM-DD date", process.stderr)


if __name__ == "__main__":
    unittest.main()
