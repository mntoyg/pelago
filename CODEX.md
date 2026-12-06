# CODEX.md: notes for Codex sessions

Codex reads [`AGENTS.md`](AGENTS.md) automatically. The rules, remotes, conventions, verification steps and report format
there apply to you, and [`TASK.md`](TASK.md) has the current plan. This file covers only what is specific to Codex.

## Environment

- Windows 11 with PowerShell. The project path contains a space (`D:\Hackathon\CodeAgis 2026\Project`), so quote it.
- Use `git`, `node` (`node --check <file>` for syntax), `python` (`python -m http.server <port>` in `frontend/` serves the page) and
  `tar` (`git archive <sha> | tar -x -C <dir>`).
- Tests: `python -m pytest` in `backend/`, `python -m pytest tools/local-demo/tests`, and the
  `node tools/api-mock/check-*.mjs` scripts. Database tests skip without a database; report the skip count.
- The front end has no build step, and `frontend/package.json` holds one dev dependency (Playwright). Ask the owner before adding another, a bundler or a
  dependency.

## Working rules

1. Keep context small. Read the "Project structure" section of [`README.md`](README.md), then only the files you need.
2. Verify your own work. A test that asserts "refused" or "no error" proves nothing if several guards give the same
   result, so remove the guard you added, watch the check fail, restore it from a saved copy, and say so in the report.
3. Your sandbox may block the network. The page's live calls (NASA GIBS, Esri, NOAA ERDDAP, Open-Meteo) then fail, and
   `fetchSpotSignal` records the failed source in `sourceStatus` without throwing. Report checks you could not run as not
   run.
4. Localhost sockets may be blocked too. If you cannot serve and load the page, report "not tested: page load" and still
   run `node --check` and the inline-handler check.
5. Commit on your own branch with English messages, push with the remote named (`git push origin <branch>`) and report
   `git ls-remote origin <branch>`. Never push to `upstream` or `main`, never force-push, never bypass hooks.
6. Stage files by name. Keep scratch files, logs, raw model output, `.env` files and anything under a user profile folder
   out of commits.
7. A finding outside your task goes in the report with `file:line` and a severity, not into the diff.

## Report

Use the format in `AGENTS.md` section 8: branch, pushed SHA, commits, what changed, evidence labelled MEASURED, RECORDED
or REPORTED, findings not fixed, and what you did not test. Report to the owner in Thai; keep code and identifiers in
English.
