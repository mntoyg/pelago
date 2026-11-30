#!/usr/bin/env python3
"""Serve an explicitly selected static directory on a loopback interface."""

import argparse
import ipaddress
import re
import shutil
import stat
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
LOCAL_DEMO_STATE_ROOT = Path(__file__).resolve().parent / ".local"
PRIVATE_ROOT_NAMES = {".ai", ".claude", ".codex", ".git", ".venv", "backend", "node_modules"}


class StaticDemoServer(ThreadingHTTPServer):
    """Threaded static server with a larger accept backlog and daemon workers."""

    request_queue_size = 64
    daemon_threads = True
    allow_reuse_address = True


def _validate_root(root: Path) -> Path:
    resolved = root.expanduser().resolve(strict=True)
    if not resolved.is_dir():
        raise ValueError("static root must be an existing directory")
    if resolved == REPOSITORY_ROOT or resolved in REPOSITORY_ROOT.parents:
        raise ValueError("static root must not be the repository root or one of its parents")

    private_roots = [REPOSITORY_ROOT / name for name in PRIVATE_ROOT_NAMES]
    if any(resolved == private or private in resolved.parents for private in private_roots):
        raise ValueError("static root must not be a private project directory")
    return resolved


def _validate_host(host: str) -> ipaddress.IPv4Address:
    if not isinstance(host, str):
        raise ValueError("host must be an IPv4 loopback IP address")
    try:
        address = ipaddress.ip_address(host)
    except ValueError as exc:
        raise ValueError("host must be an IPv4 loopback IP address") from exc
    if not isinstance(address, ipaddress.IPv4Address) or not address.is_loopback:
        raise ValueError("host must be an IPv4 loopback IP address")
    return address


def _is_reparse_point(path: Path) -> bool:
    metadata = path.lstat()
    reparse_flag = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x400)
    return stat.S_ISLNK(metadata.st_mode) or bool(getattr(metadata, "st_file_attributes", 0) & reparse_flag)


def remove_managed_stage(root: Path) -> None:
    """Remove only the launcher-created web root after validating its exact local location."""
    state_root = LOCAL_DEMO_STATE_ROOT
    if not state_root.exists() or _is_reparse_point(state_root):
        raise ValueError("local state must be an existing directory without reparse points")
    resolved_state = state_root.resolve(strict=True)
    stage = Path(root).absolute()
    if not re.fullmatch(r"web-root-[0-9a-f]{32}", stage.name) or stage.parent.resolve(strict=True) != resolved_state:
        raise ValueError("managed stage must be a UUID directory directly under local state")
    if not stage.exists():
        return
    if _is_reparse_point(stage):
        raise ValueError("managed stage contains a reparse point")
    for child in stage.rglob("*"):
        if _is_reparse_point(child):
            raise ValueError("managed stage contains a reparse point")
    shutil.rmtree(stage)


def create_server(root: Path, host: str = "127.0.0.1", port: int = 8000) -> StaticDemoServer:
    """Create a loopback-only server without starting its serving thread."""
    address = _validate_host(host)
    if isinstance(port, bool) or not isinstance(port, int) or not 0 <= port <= 65535:
        raise ValueError("port must be an integer between 0 and 65535")

    static_root = _validate_root(Path(root))

    class StaticRequestHandler(SimpleHTTPRequestHandler):
        server_version = "PelagoLocalDemo/1.0"
        sys_version = ""
        timeout = 10

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(static_root), **kwargs)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def list_directory(self, path):
            self.send_error(404, "Not Found")
            return None

        def translate_path(self, path):
            try:
                encoded_path = urlsplit(path).path
                decoded_path = unquote(encoded_path, errors="strict")
                if (
                    not decoded_path.startswith("/")
                    or decoded_path.startswith("//")
                    or "\\" in decoded_path
                    or "\x00" in decoded_path
                ):
                    return ""

                components = decoded_path.split("/")[1:]
                if components and components[-1] == "":
                    components.pop()
                if any(
                    component in ("", ".", "..")
                    or component.startswith(".")
                    or ":" in component
                    or component.casefold() in PRIVATE_ROOT_NAMES
                    for component in components
                ):
                    return ""

                candidate = static_root.joinpath(*components).resolve(strict=False)
                candidate.relative_to(static_root)
                return str(candidate)
            except (OSError, RuntimeError, UnicodeDecodeError, ValueError):
                return ""

    return StaticDemoServer((str(address), port), StaticRequestHandler)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True, type=Path, help="existing directory containing public static files")
    parser.add_argument("--host", default="127.0.0.1", help="IPv4 loopback address (default: 127.0.0.1)")
    parser.add_argument("--port", default=8000, type=int, help="TCP port from 0 to 65535 (default: 8000)")
    parser.add_argument("--cleanup-managed-root", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args(argv)

    try:
        server = create_server(args.root, host=args.host, port=args.port)
    except (OSError, ValueError) as exc:
        parser.error(str(exc))

    address, port = server.server_address[:2]
    print(f"Serving {Path(args.root).resolve()} at http://{address}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        if args.cleanup_managed_root:
            remove_managed_stage(args.root)
    return 0


if __name__ == "__main__":
    sys.exit(main())
