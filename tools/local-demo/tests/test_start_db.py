import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
SCRIPT = ROOT / "tools" / "local-demo" / "start-db.ps1"
POWERSHELL = shutil.which("pwsh") or shutil.which("powershell")


@unittest.skipUnless(POWERSHELL, "PowerShell is required for the local demo scripts")
class StartDatabasePlanTests(unittest.TestCase):
    def test_plan_is_loopback_only_and_does_not_create_or_print_credentials(self):
        with tempfile.TemporaryDirectory(prefix="pelago-start-db-plan-") as state_dir:
            env = os.environ.copy()
            process = subprocess.run(
                [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-PlanOnly", "-StateDirectory", state_dir],
                cwd=ROOT,
                env=env,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            self.assertIn("127.0.0.1:55432:5432", process.stdout)
            self.assertIn("postgis/postgis:16-3.7", process.stdout)
            self.assertIn("DRY RUN", process.stdout)
            self.assertNotIn("POSTGRES_PASSWORD=", process.stdout)
            self.assertNotIn("DATABASE_URL", process.stdout)
            self.assertEqual(list(Path(state_dir).iterdir()), [])


if __name__ == "__main__":
    unittest.main()
