# Maintaining Stirling PDF (`stirling-pdf`)

## Upstream
- Project: https://github.com/Stirling-Tools/Stirling-PDF; image: `docker.io/stirlingtools/stirling-pdf` (built by upstream, multi-arch index)
- Versions: semver tags (`3.6.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Branding: keep the unmodified mark from https://www.stirling.com/brand, not a third-party redraw.
- Release notes: https://github.com/Stirling-Tools/Stirling-PDF/releases

## Data that matters
- `/configs` (settings and the account database), `/usr/share/tessdata` (OCR languages), `/customFiles`, `/pipeline`
- Server-side file storage is off (`STORAGE_ENABLED=false`), so no user files are kept.
- Checks: none beyond the generic checks (a snapshot would read the account database under `/configs`)

## Updating
- Every setting is an environment variable; `settings.yml` beats env once it exists, so check on a bump that no setting moved into it.
- The generated bootstrap admin (`SECURITY_INITIALLOGIN_*`) is created once with its own password; later accounts live in Stirling's own database.

## Gotchas and past incidents
- No YouEye ID sign-in, by decision: OIDC is free since 3.0, but the free tier allows 5 accounts and maps no admin role from the token. The household's users are created in Stirling's Admin Settings.
- 3.x: server-side file storage defaults on and sits outside the data path (files would be lost on update), so it is forced off; the first-launch analytics question is answered no (`SYSTEM_ENABLEANALYTICS=false`).
- 3.4 added a first-run setup wizard. It does not appear here: Stirling marks setup done itself when the initial admin is created.
- 2026-12-14, 3.6.0: the first image without LibreOffice, Calibre, WeasyPrint, OpenCV and ImageMagick (base 1.2.0); conversions run in-process (Office Convert). Same entrypoint, init scripts, port, health route and config keys; no database change. At first start it rewrites only old default values in `settings.yml` (legal links, MCP hosts). The update bot handed it over only because dev held a comment-only commit main lacked.
- 2026-12-15, 3.6.1: the OAuth token exchange fix does not change normal login, the database or settings. The update runner saw 3.5.0 instead of 3.6.0 before the update. Refresh the source and check the installed version and the startup banner before comparing data.
- 2026-12-19, 3.6.2: the image config matches 3.6.1 (same entrypoint, port, user, no volumes) and nothing in the database or config keys changed; only the default AI model names in `settings.yml.template` moved (the AI engine is not set up here). The update bot handed it over because its test box could not install 3.6.1 ("Control Panel restarted", "Failed to deploy"), a box problem, not the app.
- 2026-12-24, 3.6.2.1: people paste their own API key (`api.auth`, `provision: manual`, YouEye 0.11.0). On updates re-check `UserAuthenticationFilter` (header `X-API-KEY`, 401 for a wrong key), `/api/v1/auth/me`, and the words in the hint (Settings → Preferences → API Keys; `settings.developer.apiKeys` in the en-US translation).
- 2026-12-27, 3.6.3: same image config, no change to the database tables or to a setting used here (`system.tempFileManagement.maxAgeHours` is gone, `premium.proFeatures.microsoft.rightsManagement` is new and off). `/api/v1/security/redact` was removed for `/redact-execute`, which matters to people's own scripts. A signed-in person's last activity is now a row in `sessions` (`activity:<user id>`), so that table grows after an update. The update runner handed it over because its test box ran a YouEye older than this app's `requires`.
- `/usr/share/tessdata` is empty on a new install and that is right: the image has its own OCR languages in `/usr/share/tesseract-ocr/5/tessdata`, and `init.sh` copies added ones there at every start.
