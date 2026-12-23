# Maintaining Jellyfin (`jellyfin`)

## Upstream
- Project: https://github.com/jellyfin/jellyfin; image: `docker.io/jellyfin/jellyfin` (built by upstream)
- Versions: upstream semver (`12.4.0`); ours is the upstream version plus `.N` for a YouEye rebuild. The next version must be above 12.4.0.15 (12.4.0.13 and 12.4.0.14 were only ever on a test lane).
- Release notes: https://github.com/jellyfin/jellyfin/releases

## Data that matters
- `/config`: database, settings, plugins (SSO-Auth), and since 12.x the cache (`JELLYFIN_CACHE_DIR=/config/cache`, on disk); `/cache` is declared (an update cannot change data paths) and left empty
- Household folders, each read-only at its old path: `/data/media/movies`, `/data/media/tv`, `/data/media/music`, `/data/media/books/ebooks`, `/data/media/books/audiobooks`
- `/config/youeye/`: `start.sh` and its markers (`scanned-*`, `music-library`)
- Checks: none beyond the generic checks (a snapshot would read the SQLite files under `/config/data`)

## Updating
- 10.11 to 12 was a reinstall, not an in-place update. From 12 on, updates keep the data.
- Use `Authorization: MediaBrowser` headers only. Connected apps sign in as "YouEye Admin" with the generated admin password (`api_key` is that secret; Jellyfin cannot take a chosen API key).
- Sign-in with YouEye ID uses the SSO-Auth plugin (the newest MaxRink fork build that matches Jellyfin's ABI, deliberately not pinned: Jellyfin's own daily task updates it). Start sign-in at `/sso/OID/start/<slug>` or the tile; the admin role comes from the `adminRoles: [admin]` group claim.
- `setup/gpu.yaml` picks Quick Sync (Intel) or VA-API (AMD); needs YouEye 0.6.22.

## Gotchas and past incidents
- 2026-12-24: per-person keys (`setup/api-user.yaml`) are Jellyfin access tokens made through Quick Connect, which YouEye Admin approves for the person; Jellyfin's API keys are admin-wide and never used for this. Re-check on updates: Quick Connect (`/QuickConnect/Initiate`, `Authorize?userId=`, `/Users/AuthenticateWithQuickConnect`) and its on switch, `Authorization: MediaBrowser Token="…"`, and how the SSO plugin writes `CanonicalLinks` in `/config/plugins/configurations/SSO-Auth.xml` (`<item><key><string>subject</string></key><value><guid>user id</guid></value></item>`). `OID/Add` in `setup/sso.yaml` clears those links, so after sign-in is toggled or the address changes a new key needs one more YouEye ID sign-in by the person; keys already made go on working.
- 2026-12-23: from the whole media folder to read-only household folders. `start.sh` keeps a library on a folder that is gone (a scan deletes the entries of a missing folder, not of an empty one), turns `SaveSubtitlesWithMedia` off for libraries in `/data` (no fallback in `SubtitleManager.cs`), and starts one scan when a folder first holds something (an empty folder is skipped and its change reports dropped). `setup/gpu.yaml` adds the Music library once on updated copies, because it is the only setup file that runs after an update.
- Jellyfin 12 refuses to start with under 2 GiB free in its cache folder; the RAM-sized `/cache` made a 4 GB box fail, hence the cache on the config volume. A fresh install on 4 GB RAM can still fail the health check.
- Health and setup waits use `/Branding/Configuration`: the startup server answers `/health` and `/System/Info/Public` with 200 while the API and sign-in still answer 503.
- A pinned SSO plugin version re-installed on a toggle, address change or restore loaded two versions and broke sign-in (fixed in 12.4.0.8 by not pinning).
- 2026-12-07: 12.4.0.12 makes the Movies and Shows folders with a hidden `.youeye-library` file in each: Jellyfin skips an empty library folder at scan time, so Sonarr's and Radarr's first import reports were dropped until the 12-hour scan.
