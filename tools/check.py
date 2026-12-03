"""One command for every regression check that needs no database, browser or network.

    python tools/check.py

Run it with a Python that has backend/requirements.txt installed; node must be on PATH. A missing tool is a failure,
not a skip. Database tests skip unless the variables described in backend/README.md are set; DATABASE_URL is removed
so that no check can reach a real database through it.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUARDS = ROOT / "tools" / "guards"
CLOSED_PROXY = "http://127.0.0.1:9"


def environment() -> dict[str, str]:
    env = {key: value for key, value in os.environ.items() if key.upper() != "DATABASE_URL"}
    for name in ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"):
        env[name] = env[name.lower()] = CLOSED_PROXY
    env["NO_PROXY"] = env["no_proxy"] = "127.0.0.1,localhost,::1"
    env["PYTHONPATH"] = os.pathsep.join(filter(None, [str(GUARDS), env.get("PYTHONPATH")]))
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    return env


def javascript_files() -> list[Path]:
    folders = ("src", "tools")
    return sorted(p for folder in folders for p in (ROOT / folder).rglob("*")
                  if p.suffix in (".js", ".mjs") and ".local" not in p.parts and "node_modules" not in p.parts)


def steps(node: str) -> list[tuple[str, list[str], Path]]:
    pytest = [sys.executable, "-m", "pytest", "-p", "netblock", "-p", "no:cacheprovider", "-q"]
    found = [("backend tests", pytest, ROOT / "backend"),
             ("local demo tests", [*pytest, "tools/local-demo/tests"], ROOT),
             ("architecture guard", [node, str(GUARDS / "check-architecture.mjs")], ROOT)]
    found += [(path.name, [node, str(path)], ROOT) for path in sorted((ROOT / "tools" / "api-mock").glob("check-*.mjs"))]
    found += [(f"syntax {path.relative_to(ROOT).as_posix()}", [node, "--check", str(path)], ROOT)
              for path in javascript_files()]
    return found


def main() -> int:
    node = shutil.which("node")
    if node is None:
        print("FAIL node is not on PATH")
        return 1
    env, failed, run = environment(), [], steps(node)
    for name, command, cwd in run:
        result = subprocess.run(command, cwd=cwd, env=env, capture_output=True, text=True, encoding="utf-8",
                                errors="replace", timeout=600)
        if result.returncode != 0:
            failed.append(name)
            print(f"FAIL {name} (exit {result.returncode})")
            print((result.stdout + result.stderr)[-4000:])
        elif not name.startswith("syntax "):
            lines = result.stdout.strip().splitlines()
            print(f"ok   {name}: {lines[-1] if lines else ''}")
    print(f"{len(run) - len(failed)} of {len(run)} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
