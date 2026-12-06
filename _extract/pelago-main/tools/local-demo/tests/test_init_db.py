import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
SCRIPT = ROOT / "tools" / "local-demo" / "init-db.ps1"
POWERSHELL = shutil.which("pwsh") or shutil.which("powershell")


@unittest.skipUnless(POWERSHELL, "PowerShell is required for the local demo scripts")
class InitializeDatabasePlanTests(unittest.TestCase):
    def test_plan_has_expected_schema_roles_and_loopback_without_writing(self):
        with tempfile.TemporaryDirectory(prefix="pelago-init-db-plan-") as state_dir:
            process = subprocess.run(
                [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-PlanOnly", "-StateDirectory", state_dir],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            self.assertIn("127.0.0.1:55432", process.stdout)
            self.assertIn("backend/db/schema.sql", process.stdout)
            self.assertIn("pelago_api", process.stdout)
            self.assertIn("pelago_ingest", process.stdout)
            self.assertIn("DRY RUN", process.stdout)
            self.assertIn("Preinstalled PostGIS reset: disabled", process.stdout)
            self.assertNotIn("PASSWORD=", process.stdout)
            self.assertNotIn("DATABASE_URL=", process.stdout)
            self.assertEqual(list(Path(state_dir).iterdir()), [])

    def test_runtime_rejects_credentials_outside_ignored_local_directory(self):
        with tempfile.TemporaryDirectory(prefix="pelago-init-db-runtime-") as state_dir:
            process = subprocess.run(
                [
                    POWERSHELL,
                    "-NoProfile",
                    "-File",
                    str(SCRIPT),
                    "-StateDirectory",
                    state_dir,
                    "-RepositoryRoot",
                    str(ROOT),
                    "-DockerPath",
                    "unused-unless-guard-is-missing",
                ],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )

            self.assertNotEqual(process.returncode, 0)
            self.assertIn("Runtime credentials must stay inside", process.stderr)
            self.assertEqual(list(Path(state_dir).iterdir()), [])

    def test_postgis_reset_is_explicit_in_plan_mode(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(SCRIPT), "-PlanOnly", "-RecreatePostgisExtension"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )

        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("explicitly allowed (RESTRICT only)", process.stdout)


class InitializeDatabaseRoleTests(unittest.TestCase):
    """init-db.ps1 sends schema.sql and its own statements to one PostgreSQL server; no database is needed here."""

    SCHEMA = ROOT / "backend" / "db" / "schema.sql"
    CREATE_ROLE = re.compile(r"^CREATE ROLE (\w+)", re.MULTILINE)

    def test_init_script_never_recreates_a_role_the_schema_creates(self):
        from_schema = set(self.CREATE_ROLE.findall(self.SCHEMA.read_text(encoding="utf-8")))
        from_script = set(self.CREATE_ROLE.findall(SCRIPT.read_text(encoding="utf-8")))

        self.assertIn("pelago_api", from_schema)
        self.assertEqual(from_schema & from_script, set(), "a second CREATE ROLE aborts the whole initialization")

    def test_every_runtime_role_is_given_its_generated_password(self):
        script = SCRIPT.read_text(encoding="utf-8")
        for role, variable in (("pelago_api", "apiPassword"), ("pelago_ingest", "ingestPassword")):
            with self.subTest(role=role):
                self.assertRegex(script, rf"(?m)^(?:CREATE|ALTER) ROLE {role} [^;]*PASSWORD '\${variable}';")


if __name__ == "__main__":
    unittest.main()
