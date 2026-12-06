import hashlib
import shutil
import subprocess
import tempfile
import unittest
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
SCRIPT = ROOT / "tools" / "local-demo" / "package.ps1"
POWERSHELL = shutil.which("pwsh") or shutil.which("powershell")


@unittest.skipUnless(POWERSHELL, "PowerShell is required for the local demo scripts")
class PackageSafetyTests(unittest.TestCase):
    def test_package_extracts_without_an_external_tar(self):
        source = SCRIPT.read_text(encoding="utf-8")
        self.assertIn("[IO.Compression.ZipFile]::ExtractToDirectory($sourceArchive, $staging)", source)
        self.assertNotIn("tar.exe -", source)
        self.assertNotIn("Get-Command tar", source)

    def test_package_succeeds_under_a_long_project_path(self):
        # At 190 characters the temporary archive and staging paths pass 260; the fixture's own files stay below it.
        state_root = ROOT / "tools" / "local-demo" / ".local"
        state_root.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="long-", dir=state_root) as temp:
            padding = 190 - len(temp) - len("project") - 2
            if padding < 1:
                self.skipTest("the checkout path is already too long to build this fixture")
            project = Path(temp) / ("p" * padding) / "project"
            self._create_package_fixture(project)
            process = subprocess.run(
                [POWERSHELL, "-NoProfile", "-File", str(project / "tools" / "local-demo" / "package.ps1"),
                 "-Date", "2001-02-03"],
                cwd=project, capture_output=True, text=True, timeout=90, check=False,
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            archive = project / "tools" / "local-demo" / ".local" / "package" / "pelago-local-demo-2001-02-03.zip"
            with zipfile.ZipFile(archive) as package:
                entries = {name.replace("\\", "/") for name in package.namelist()}
            self.assertTrue({"frontend/index.html", "frontend/src/main.js", "backend/api/main.py"} <= entries, sorted(entries))

    def test_package_archive_contains_root_page_and_stylesheet(self):
        state_root = ROOT / "tools" / "local-demo" / ".local"
        state_root.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="package-archive-", dir=state_root) as temp:
            project = Path(temp) / "project"
            self._create_package_fixture(project)
            process = subprocess.run(
                [POWERSHELL, "-NoProfile", "-File", str(project / "tools" / "local-demo" / "package.ps1"),
                 "-Date", "2001-02-03"],
                cwd=project,
                capture_output=True,
                text=True,
                timeout=30,
                check=False,
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            archive = project / "tools" / "local-demo" / ".local" / "package" / "pelago-local-demo-2001-02-03.zip"
            self.assertTrue(archive.is_file(), process.stdout)
            with zipfile.ZipFile(archive) as package:
                entries = set(package.namelist())
            self.assertIn("frontend/index.html", entries)
            self.assertIn("frontend/styles.css", entries)
            self.assertIn("frontend/src/main.js", entries)
            self.assertNotIn("index.html", entries)

    def _create_package_fixture(self, project):
        required_paths = (
            "AGENTS.md", "ARCHITECTURE.md", "API.md", "CLAUDE.md", "CURSOR.md", "PRD.md", "README.md",
            "TASK.md", ".github/copilot-instructions.md", "frontend/index.html", "frontend/styles.css",
            "tools/local-demo/.gitignore", "tools/local-demo/common.ps1", "tools/local-demo/start-db.ps1",
            "tools/local-demo/init-db.ps1", "tools/local-demo/run-day.ps1", "tools/local-demo/freeze.ps1",
            "tools/local-demo/load-frozen.ps1", "tools/local-demo/start-api.ps1", "tools/local-demo/stop-api.ps1",
            "tools/local-demo/serve-web.ps1", "tools/local-demo/cleanup-web.ps1", "tools/local-demo/serve_web.py",
            "tools/local-demo/package.ps1",
        )
        for relative in required_paths:
            destination = project / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            if relative.endswith("package.ps1"):
                shutil.copyfile(SCRIPT, destination)
            elif relative.endswith("common.ps1"):
                shutil.copyfile(ROOT / "tools" / "local-demo" / "common.ps1", destination)
            else:
                destination.write_text("fixture\n", encoding="utf-8")

        source_file = project / "frontend" / "src" / "main.js"
        source_file.parent.mkdir(parents=True)
        source_file.write_text("export {};\n", encoding="utf-8")
        backend_file = project / "backend" / "api" / "main.py"
        backend_file.parent.mkdir(parents=True)
        backend_file.write_text("app = None\n", encoding="utf-8")
        snapshot = project / "demo-data" / "th-chonburi-coast-2001-02-03.sql"
        snapshot.parent.mkdir(parents=True)
        snapshot_bytes = b"-- package test fixture\n"
        snapshot.write_bytes(snapshot_bytes)
        digest = hashlib.sha256(snapshot_bytes).hexdigest()
        (snapshot.parent / "th-chonburi-coast-2001-02-03.attribution.md").write_text(
            f"Snapshot SHA-256: `{digest}`\n", encoding="utf-8"
        )

        subprocess.run(["git", "init", "--quiet", str(project)], check=True, timeout=10)
        subprocess.run(["git", "-C", str(project), "add", "--", "frontend/src", "backend"], check=True, timeout=10)
        subprocess.run(
            ["git", "-C", str(project), "-c", "user.name=Pelago Test", "-c",
             "user.email=pelago-test@example.invalid", "commit", "--quiet", "-m", "Create package test fixture"],
            check=True,
            timeout=10,
        )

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

    def test_parent_traversal_without_credential_name_is_rejected(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-ValidateEntriesOnly", "-EntryNames", "../x.txt"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
        self.assertIn("forbidden package entry", process.stderr.lower(),
                      f"parent traversal path was accepted: {process.stdout}")

    def test_password_path_without_parent_traversal_is_rejected(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-ValidateEntriesOnly",
             "-EntryNames", "config/password.txt"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
        self.assertIn("forbidden package entry", process.stderr.lower(),
                      f"password/credential path was accepted: {process.stdout}")


if __name__ == "__main__":
    unittest.main()
