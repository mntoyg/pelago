import concurrent.futures
import http.client
import importlib.util
import os
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import urlopen

SERVER_PATH = Path(__file__).resolve().parents[1] / "serve_web.py"
SERVER_SPEC = importlib.util.spec_from_file_location("serve_web", SERVER_PATH)
if SERVER_SPEC is None or SERVER_SPEC.loader is None:
    raise ImportError(f"Cannot load server module from {SERVER_PATH}")
serve_web = importlib.util.module_from_spec(SERVER_SPEC)
SERVER_SPEC.loader.exec_module(serve_web)


class ServeWebTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self.temp_dir.name) / "site"
        self.root.mkdir()
        (self.root / "index.html").write_text("<h1>local</h1>", encoding="utf-8")

    def tearDown(self):
        self.temp_dir.cleanup()

    def start_server(self, root=None):
        server = serve_web.create_server(root or self.root, port=0)
        thread = threading.Thread(target=server.serve_forever)
        thread.start()
        self.addCleanup(self.stop_server, server, thread)
        return server

    @staticmethod
    def stop_server(server, thread):
        server.shutdown()
        thread.join(timeout=3)
        if thread.is_alive():
            raise AssertionError("server thread did not stop")
        server.server_close()

    def test_serves_file_without_caching(self):
        server = self.start_server()
        host, port = server.server_address

        with urlopen(f"http://{host}:{port}/index.html", timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(response.headers.get("Cache-Control"), "no-store")
            self.assertEqual(response.read(), b"<h1>local</h1>")

    def test_error_response_is_not_cached(self):
        server = self.start_server()
        host, port = server.server_address

        with self.assertRaises(HTTPError) as raised:
            urlopen(f"http://{host}:{port}/missing.html", timeout=3)

        self.assertEqual(raised.exception.code, 404)
        self.assertEqual(raised.exception.headers.get("Cache-Control"), "no-store")

    def test_rejects_non_loopback_bind_and_repository_root(self):
        for host in ("0.0.0.0", "::", "::1", "localhost", None):
            with self.subTest(host=host), self.assertRaisesRegex(ValueError, "loopback"):
                serve_web._validate_host(host)

        with self.assertRaisesRegex(ValueError, "static root"):
            serve_web.create_server(Path(__file__).resolve().parents[3], port=0)
        with self.assertRaisesRegex(ValueError, "static root"):
            serve_web.create_server(Path(__file__).resolve().parents[3].parent, port=0)

    def test_rejects_invalid_ports(self):
        for port in (-1, 65536, True):
            with self.subTest(port=port), self.assertRaisesRegex(ValueError, "port"):
                serve_web.create_server(self.root, port=port)

    def test_managed_stage_cleanup_removes_only_local_uuid_directory(self):
        with tempfile.TemporaryDirectory(prefix="pelago-stage-cleanup-") as temporary:
            state_root = Path(temporary) / ".local"
            state_root.mkdir()
            stage = state_root / ("web-root-" + "a" * 32)
            stage.mkdir()
            (stage / "index.html").write_text("local", encoding="utf-8")
            previous_root = serve_web.LOCAL_DEMO_STATE_ROOT
            try:
                serve_web.LOCAL_DEMO_STATE_ROOT = state_root
                serve_web.remove_managed_stage(stage)
            finally:
                serve_web.LOCAL_DEMO_STATE_ROOT = previous_root
            self.assertFalse(stage.exists())

    def test_managed_stage_cleanup_rejects_outside_directory(self):
        with tempfile.TemporaryDirectory(prefix="pelago-stage-outside-") as temporary:
            outside = Path(temporary) / ("web-root-" + "b" * 32)
            outside.mkdir()
            previous_root = serve_web.LOCAL_DEMO_STATE_ROOT
            try:
                serve_web.LOCAL_DEMO_STATE_ROOT = Path(temporary) / ".local"
                with self.assertRaisesRegex(ValueError, "local state"):
                    serve_web.remove_managed_stage(outside)
            finally:
                serve_web.LOCAL_DEMO_STATE_ROOT = previous_root
            self.assertTrue(outside.is_dir())

    @unittest.skipUnless(hasattr(os, "symlink"), "symlink creation is unavailable")
    def test_managed_stage_cleanup_rejects_nested_symlink(self):
        with tempfile.TemporaryDirectory(prefix="pelago-stage-symlink-") as temporary:
            state_root = Path(temporary) / ".local"
            state_root.mkdir()
            target = Path(temporary) / "target"
            target.mkdir()
            stage = state_root / ("web-root-" + "c" * 32)
            stage.mkdir()
            link = stage / "escape"
            try:
                link.symlink_to(target, target_is_directory=True)
            except OSError as exc:
                self.skipTest(f"symlink creation unavailable: {exc}")
            previous_root = serve_web.LOCAL_DEMO_STATE_ROOT
            try:
                serve_web.LOCAL_DEMO_STATE_ROOT = state_root
                with self.assertRaisesRegex(ValueError, "reparse point"):
                    serve_web.remove_managed_stage(stage)
            finally:
                serve_web.LOCAL_DEMO_STATE_ROOT = previous_root
            self.assertTrue(stage.is_dir())
            self.assertTrue(target.is_dir())

    def test_request_queue_exceeds_default_backlog(self):
        server = self.start_server()
        self.assertIsInstance(server, ThreadingHTTPServer)
        self.assertGreater(server.request_queue_size, 5)

    def test_parallel_requests_are_served_concurrently(self):
        server = self.start_server()
        barrier = threading.Barrier(2)
        parent_handler = server.RequestHandlerClass

        class BarrierHandler(parent_handler):
            def do_GET(self):
                if self.path == "/barrier":
                    barrier.wait(timeout=2)
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b"ok")

        server.RequestHandlerClass = BarrierHandler
        host, port = server.server_address

        def fetch():
            with urlopen(f"http://{host}:{port}/barrier", timeout=3) as response:
                return response.status, response.read()

        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(lambda _: fetch(), range(2)))

        self.assertEqual(responses, [(200, b"ok"), (200, b"ok")])

    def test_rejects_encoded_traversal(self):
        server = self.start_server()
        host, port = server.server_address
        connection = http.client.HTTPConnection(host, port, timeout=3)
        self.addCleanup(connection.close)

        connection.request("GET", "/%2e%2e/secret.txt")
        response = connection.getresponse()

        self.assertEqual(response.status, 404)

    def test_rejects_private_names_and_invalid_utf8(self):
        private_dir = self.root / "backend"
        private_dir.mkdir()
        (private_dir / "secret.txt").write_text("private", encoding="utf-8")
        (self.root / ".hidden").write_text("private", encoding="utf-8")
        server = self.start_server()
        host, port = server.server_address

        for path in ("/backend/secret.txt", "/.hidden", "/%FF", "/%00secret", "/%5c..%5csecret"):
            with self.subTest(path=path), self.assertRaises(HTTPError) as raised:
                urlopen(f"http://{host}:{port}{path}", timeout=3)
            self.assertEqual(raised.exception.code, 404)

    def test_serves_unicode_file_name(self):
        filename = "ปลา-日本.txt"
        (self.root / filename).write_text("ok", encoding="utf-8")
        server = self.start_server()
        host, port = server.server_address

        with urlopen(f"http://{host}:{port}/{quote(filename)}", timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(response.read(), b"ok")

    def test_rejects_symlink_escape(self):
        outside = Path(self.temp_dir.name) / "outside.txt"
        outside.write_text("private", encoding="utf-8")
        link = self.root / "link.txt"
        try:
            link.symlink_to(outside)
        except (NotImplementedError, OSError) as exc:
            self.skipTest(f"symlinks are unavailable: {exc}")

        server = self.start_server()
        host, port = server.server_address
        with self.assertRaises(HTTPError) as raised:
            urlopen(f"http://{host}:{port}/link.txt", timeout=3)

        self.assertEqual(raised.exception.code, 404)


if __name__ == "__main__":
    unittest.main()
