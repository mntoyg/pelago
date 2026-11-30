import shutil
import subprocess
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
SCRIPT = ROOT / "tools" / "local-demo" / "package.ps1"
POWERSHELL = shutil.which("pwsh") or shutil.which("powershell")


@unittest.skipUnless(POWERSHELL, "PowerShell is required for the local demo scripts")
class PackageSafetyTests(unittest.TestCase):
    def test_package_cleanup_is_confined_and_rejects_reparse_points(self):
        source = SCRIPT.read_text(encoding="utf-8")
        self.assertIn("Remove-PackageTemporaryPath", source)
        self.assertIn("Temporary package cleanup escaped local state", source)
        self.assertIn("Temporary package cleanup refuses reparse points", source)
        self.assertNotIn("Remove-Item -Recurse -Force", source)

    def test_selected_sql_and_attribution_are_accepted(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-ValidateEntriesOnly", "-EntryNames", "demo-data/th-chonburi-coast-2026-11-30.sql,demo-data/th-chonburi-coast-2026-11-30.attribution.md"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )

        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("2 package entries are safe", process.stdout)

    def test_secret_virtualenv_and_worktree_names_are_rejected(self):
        for entry in (
            "config/.env",
            "config/.env.example",
            "private/database.env",
            "certs/service.pem",
            "keys/id_ed25519",
            "backend/.venv/Scripts/python.exe",
            ".worktrees/other/source.py",
            "tools/local-demo/.local/database.env",
            r"..\private\password.txt",
            r"C:\private\secrets.json",
        ):
            with self.subTest(entry=entry):
                process = subprocess.run(
                    [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-ValidateEntriesOnly", "-EntryNames", entry],
                    cwd=ROOT,
                    capture_output=True,
                    text=True,
                    timeout=10,
                    check=False,
                )
                self.assertNotEqual(process.returncode, 0, entry)
                self.assertIn("forbidden", process.stderr.lower(), entry)


if __name__ == "__main__":
    unittest.main()
