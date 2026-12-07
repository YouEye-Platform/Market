# Maintaining Stirling PDF (`stirling-pdf`)

## Upstream
- Project: https://github.com/Stirling-Tools/Stirling-PDF; image: `docker.io/stirlingtools/stirling-pdf` (built by upstream, multi-arch index)
- Versions: semver tags (`3.5.0`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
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
