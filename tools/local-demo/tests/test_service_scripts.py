import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
POWERSHELL = shutil.which("pwsh") or shutil.which("powershell")


@unittest.skipUnless(POWERSHELL, "PowerShell is required for the local demo scripts")
class LocalServicePlanTests(unittest.TestCase):
    def _run_web_plan_from_unzipped_package(self, snapshot_names=(), extra_arguments=()):
        with tempfile.TemporaryDirectory(prefix="web-unzipped-package-") as temporary:
            project = Path(temporary) / "package"
            script_directory = project / "tools" / "local-demo"
            script_directory.mkdir(parents=True)
            shutil.copy2(ROOT / "tools" / "local-demo" / "serve-web.ps1", script_directory / "serve-web.ps1")
            shutil.copy2(ROOT / "tools" / "local-demo" / "common.ps1", script_directory / "common.ps1")
            web = project / "frontend"
            (web / "src").mkdir(parents=True)
            (web / "index.html").write_text("<!doctype html>\n", encoding="utf-8")
            (web / "styles.css").write_text("body {}\n", encoding="utf-8")
            (web / "src" / "main.js").write_text("export {};\n", encoding="utf-8")
            (project / "demo-data").mkdir()
            for name in snapshot_names:
                (project / "demo-data" / name).write_text("-- fixture only\n", encoding="utf-8")
            self.assertFalse((project / ".git").exists())
            return subprocess.run(
                [POWERSHELL, "-NoProfile", "-File", str(script_directory / "serve-web.ps1"),
                 "-PlanOnly", "-RepositoryRoot", str(project), *extra_arguments],
                cwd=project,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )

    def test_web_plan_uses_the_only_frozen_snapshot_date_from_clean_package(self):
        process = self._run_web_plan_from_unzipped_package((
            "th-chonburi-coast-2026-11-30.sql",
            "th-chonburi-coast-not-a-date.sql",
        ))
        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("URL: http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30", process.stdout)

    def test_web_plan_refuses_to_guess_between_multiple_snapshots(self):
        process = self._run_web_plan_from_unzipped_package((
            "th-chonburi-coast-2026-11-29.sql",
            "th-chonburi-coast-2026-11-30.sql",
        ))
        self.assertNotEqual(process.returncode, 0, process.stdout)
        self.assertIn("pass -Date", process.stderr)

    def test_web_plan_without_snapshots_warns_that_api_uses_today(self):
        process = self._run_web_plan_from_unzipped_package()
        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("URL: http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000", process.stdout)
        self.assertNotIn("&date=", process.stdout)
        self.assertIn("No frozen Chonburi snapshot was found", process.stdout)
        self.assertIn("page will ask for today's data", process.stdout)

    def test_web_plan_rejects_invalid_explicit_date(self):
        process = self._run_web_plan_from_unzipped_package(
            ("th-chonburi-coast-2026-11-30.sql",),
            ("-Date", "2026-02-30"),
        )
        self.assertNotEqual(process.returncode, 0, process.stdout)
        self.assertIn("valid YYYY-MM-DD date", process.stderr)

    def test_web_plan_explicit_date_wins_over_multiple_snapshots(self):
        process = self._run_web_plan_from_unzipped_package((
            "th-chonburi-coast-2026-11-29.sql",
            "th-chonburi-coast-2026-11-30.sql",
        ), ("-Date", "2026-11-28"))
        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("URL: http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-28", process.stdout)

    def test_init_step_documents_postgis_extension_reset_preconditions(self):
        guide = (ROOT / "README.md").read_text(encoding="utf-8")
        init_step = next(line for line in guide.splitlines() if line.startswith("2. Initialize schema"))
        self.assertIn("init-db.ps1 -RecreatePostgisExtension", init_step)
        self.assertIn("empty, disposable database", init_step)
        self.assertIn("DROP EXTENSION postgis_topology RESTRICT", init_step)
        self.assertIn("DROP EXTENSION postgis RESTRICT", init_step)
        self.assertIn("`RESTRICT` only", init_step)
        self.assertIn("never uses `CASCADE`", init_step)

    def test_demo_guides_describe_the_printed_snapshot_url(self):
        guide = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("serve-web.ps1 [-Date YYYY-MM-DD]", guide)
        self.assertIn("Open the URL printed by `serve-web.ps1`", guide)
        self.assertIn("pass the same date used with `load-frozen.ps1`", guide)
        self.assertNotIn("This needs the date-override change", guide)

        demo = (ROOT / "TASK.md").read_text(encoding="utf-8").split("## 8. Demo script and run sheet")[1]
        self.assertNotIn("serve-web.ps1` prints the URL **without** the date", demo)
        self.assertNotIn("Make `serve-web.ps1` print the URL with the date", demo)

    def test_restart_rehearsal_documents_fresh_database_restore(self):
        guide = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("container and its data are gone", guide)
        self.assertIn("tools/local-demo/.local/postgres.env", guide)
        self.assertIn("tools/local-demo/.local/database.env", guide)
        self.assertIn("tools/local-demo/load-frozen.ps1 -Date YYYY-MM-DD", guide)

    def test_web_stage_cleanup_is_confined_and_rejects_reparse_points(self):
        source = (ROOT / "tools" / "local-demo" / "serve-web.ps1").read_text(encoding="utf-8")
        self.assertIn("^web-root-[0-9a-f]{32}$", source)
        self.assertIn("Web staging cleanup escaped local state", source)
        self.assertIn("Web staging cleanup refuses nested reparse points", source)
        self.assertIn("--cleanup-managed-root", source)
        self.assertIn("add_CancelKeyPress", source)
        self.assertIn("remove_CancelKeyPress", source)
        self.assertNotIn("Remove-Item -Recurse -Force", source)

    def test_runtime_database_urls_accept_only_the_expected_loopback_roles(self):
        with tempfile.TemporaryDirectory(prefix="pelago-db-url-") as temp_dir:
            script_dir = Path(temp_dir) / "tools" / "local-demo"
            state_dir = script_dir / ".local"
            state_dir.mkdir(parents=True)
            shutil.copy(ROOT / "tools" / "local-demo" / "common.ps1", script_dir / "common.ps1")
            api_url = "postgresql://pelago_api:" + "a" * 64 + "@127.0.0.1:55432/pelago"
            ingest_url = "postgresql://pelago_ingest:" + "b" * 64 + "@127.0.0.1:55432/pelago"
            (state_dir / "database.env").write_text(
                f"DATABASE_URL={api_url}\nDATABASE_URL_INGEST={ingest_url}\n",
                encoding="utf-8",
            )
            check_script = Path(temp_dir) / "check.ps1"
            check_script.write_text(
                f". '{script_dir / 'common.ps1'}'\n"
                f"$api = Get-LocalDemoDatabaseUrl '{state_dir}' 'DATABASE_URL'\n"
                f"$ingest = Get-LocalDemoDatabaseUrl '{state_dir}' 'DATABASE_URL_INGEST'\n"
                "if ($api -and $ingest) { 'valid' } else { exit 1 }\n",
                encoding="utf-8",
            )
            process = subprocess.run(
                [POWERSHELL, "-NoProfile", "-File", str(check_script)],
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )
            self.assertEqual(process.returncode, 0, process.stderr)
            self.assertIn("valid", process.stdout)
            self.assertNotIn("postgresql://", process.stdout)

    def test_api_plan_is_loopback_only_and_never_prints_credentials(self):
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(ROOT / "tools" / "local-demo" / "start-api.ps1"), "-PlanOnly"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )

        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("127.0.0.1:8000", process.stdout)
        self.assertIn("http://127.0.0.1:9000", process.stdout)
        self.assertIn("DRY RUN", process.stdout)
        self.assertNotIn("DATABASE_URL=", process.stdout)
        self.assertNotIn("PASSWORD=", process.stdout)

    def _run_ps(self, *arguments, timeout=30):
        return subprocess.run(
            [POWERSHELL, "-NoProfile", *arguments],
            cwd=ROOT, capture_output=True, text=True, timeout=timeout, check=False,
        )

    def test_api_plan_follows_the_port_parameter(self):
        script = str(ROOT / "tools" / "local-demo" / "start-api.ps1")
        process = self._run_ps("-File", script, "-PlanOnly", "-Port", "8500")

        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("127.0.0.1:8500", process.stdout)
        self.assertNotIn("127.0.0.1:8000", process.stdout)
        self.assertIn("http://127.0.0.1:9000", process.stdout)

    def test_api_refuses_ports_it_must_not_use(self):
        script = str(ROOT / "tools" / "local-demo" / "start-api.ps1")
        for port in ("0", "80", "1023", "9000", "55432", "65536"):
            with self.subTest(port=port):
                process = self._run_ps("-File", script, "-PlanOnly", "-Port", port)
                self.assertNotEqual(process.returncode, 0, process.stdout)
                self.assertNotIn("DRY RUN", process.stdout)

    def test_web_plan_url_follows_the_api_port(self):
        with tempfile.TemporaryDirectory(prefix="pelago-web-plan-port-") as state_dir:
            process = self._run_ps(
                "-File", str(ROOT / "tools" / "local-demo" / "serve-web.ps1"),
                "-PlanOnly", "-StateDirectory", state_dir, "-ApiPort", "8500",
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            self.assertIn("api=http%3A%2F%2F127.0.0.1%3A8500", process.stdout)
            self.assertNotIn("%3A8000", process.stdout)

    def _port_state(self, port):
        common = str(ROOT / "tools" / "local-demo" / "common.ps1")
        process = self._run_ps("-Command", f". '{common}'; Get-LocalDemoPortState {port}")
        self.assertEqual(process.returncode, 0, process.stderr)
        return process.stdout.strip()

    def test_port_state_tells_a_used_port_from_a_free_one(self):
        import socket

        holder = socket.socket()
        holder.bind(("127.0.0.1", 0))
        holder.listen(1)
        port = holder.getsockname()[1]
        try:
            self.assertEqual(self._port_state(port), "in-use")
        finally:
            holder.close()
        self.assertEqual(self._port_state(port), "free")

    def test_port_state_reports_a_port_that_windows_reserved(self):
        netsh = shutil.which("netsh")
        if not netsh:
            self.skipTest("netsh is required to find a reserved port range")
        listing = subprocess.run(
            [netsh, "interface", "ipv4", "show", "excludedportrange", "protocol=tcp"],
            capture_output=True, text=True, timeout=15, check=False,
        ).stdout
        reserved = None
        for line in listing.splitlines():
            parts = line.replace("*", " ").split()
            if len(parts) == 2 and all(part.isdigit() for part in parts) and int(parts[0]) >= 1024:
                reserved = int(parts[0])
                break
        if reserved is None:
            self.skipTest("this machine has no reserved port range above 1023")
        self.assertEqual(self._port_state(reserved), "reserved")

    def test_web_plan_is_loopback_only_and_does_not_stage_files(self):
        with tempfile.TemporaryDirectory(prefix="pelago-web-plan-") as state_dir:
            process = subprocess.run(
                [
                    POWERSHELL,
                    "-NoProfile",
                    "-File",
                    str(ROOT / "tools" / "local-demo" / "serve-web.ps1"),
                    "-PlanOnly",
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
            self.assertIn("127.0.0.1:9000", process.stdout)
            self.assertIn("api=http%3A%2F%2F127.0.0.1%3A8000", process.stdout)
            self.assertIn("DRY RUN", process.stdout)
            self.assertEqual(list(Path(state_dir).iterdir()), [])

    def test_web_plan_enumerates_assets_from_clean_archive_without_git_metadata(self):
        state_root = ROOT / "tools" / "local-demo" / ".local"
        state_root.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="web-clean-copy-", dir=state_root) as temp:
            project = Path(temp)
            web = project / "frontend"
            web.mkdir()
            (web / "index.html").write_text("<!doctype html>", encoding="utf-8")
            (web / "styles.css").write_text("body {}", encoding="utf-8")
            source = web / "src"
            source.mkdir()
            (source / "main.js").write_text("export {};", encoding="utf-8")
            process = subprocess.run(
                [
                    POWERSHELL,
                    "-NoProfile",
                    "-File",
                    str(ROOT / "tools" / "local-demo" / "serve-web.ps1"),
                    "-PlanOnly",
                    "-RepositoryRoot",
                    str(project),
                ],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )

            self.assertEqual(process.returncode, 0, process.stderr)
            self.assertIn("Static web assets: 3", process.stdout)

    def test_web_plan_rejects_src_junction_escape(self):
        state_root = ROOT / "tools" / "local-demo" / ".local"
        state_root.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="web-junction-", dir=state_root) as temp:
            parent = Path(temp)
            project = parent / "project"
            outside = parent / "outside"
            project.mkdir()
            outside.mkdir()
            web = project / "frontend"
            web.mkdir()
            (web / "index.html").write_text("<!doctype html>", encoding="utf-8")
            (web / "styles.css").write_text("body {}", encoding="utf-8")
            (outside / "main.js").write_text("export {};", encoding="utf-8")
            junction = web / "src"
            create_junction = subprocess.run(
                [
                    POWERSHELL,
                    "-NoProfile",
                    "-Command",
                    "New-Item -ItemType Junction -Path $env:PELAGO_TEST_JUNCTION -Target $env:PELAGO_TEST_JUNCTION_TARGET | Out-Null",
                ],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
                env={
                    **os.environ,
                    "PELAGO_TEST_JUNCTION": str(junction),
                    "PELAGO_TEST_JUNCTION_TARGET": str(outside),
                },
            )
            if create_junction.returncode != 0:
                self.skipTest(f"the current Windows token cannot create a junction: {create_junction.stderr.strip()}")
            process = subprocess.run(
                [
                    POWERSHELL,
                    "-NoProfile",
                    "-File",
                    str(ROOT / "tools" / "local-demo" / "serve-web.ps1"),
                    "-PlanOnly",
                    "-RepositoryRoot",
                    str(project),
                ],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )

            self.assertNotEqual(process.returncode, 0, process.stdout)
            self.assertIn("src directory must not be a symlink", process.stderr)

    def test_web_cleanup_plan_is_non_destructive_and_checks_the_server_port(self):
        script = ROOT / "tools" / "local-demo" / "cleanup-web.ps1"
        process = subprocess.run(
            [POWERSHELL, "-NoProfile", "-File", str(script), "-PlanOnly"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("port 9000 is free", process.stdout)
        source = script.read_text(encoding="utf-8")
        self.assertIn("Stop the local web server on port 9000", source)
        self.assertIn("^web-root-[0-9a-f]{32}$", source)
        self.assertIn("refusing cleanup", source)


if __name__ == "__main__":
    unittest.main()
