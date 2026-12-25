# Maintaining ImmichFrame (`immichframe`)

## Upstream
- Project: https://github.com/immichFrame/ImmichFrame; image: `ghcr.io/immichframe/immichframe` (built by upstream, multi-arch index: amd64, arm64, arm/v7)
- Versions: four-part tags with a `v` prefix (v1.0.41.0); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/immichFrame/ImmichFrame/releases
- Docs: https://immichframe.dev (the repo's `docs/`); not affiliated with Immich

## Data that matters
- `/app/Config/immichframe.db` (SQLite, EF Core migrations at start): one settings document (table `SettingsDocuments`, row 1, JSON), with the Immich account and its key. Nothing else is kept. `DownloadImages` (off by default) caches photos in `/app/ImageCache`, inside the image, not on the volume; `/app` belongs to root in the image, so uid 1000 probably can't create it there, as in upstream's own Docker setup (not checked on a box).
- Checks: none beyond the generic checks. A snapshot could hash the settings row with its `apiKey` values removed.

## Updating
- **Settings are not env since 1.0.38.** Only `IMMICHFRAME_ADMIN_PASSWORD`, `IMMICHFRAME_CONFIG_PATH`, `IMMICHFRAME_CONFIG_SOURCE`, `LOG_LEVEL` and `TZ` are read from the environment; everything else is the database, edited at `/admin` or through `GET`/`PUT /api/Admin/Settings` (whole document, applied live). Don't add setting env vars: they are ignored. A file in `/app/Config` is imported only into an empty database.
- `IMMICHFRAME_ADMIN_PASSWORD` must stay set: without it a fresh instance lets its first visitor claim `/admin` (`POST /api/Admin/Setup` is anonymous). It also wins over a password saved at `/admin` (`AdminAuthService.cs`).
- On every update, check that the settings JSON keeps its names (`General`, `Accounts`, camelCase `immichServerUrl`/`apiKey`; `openApi/swagger.json`) and that `ServerSettings.Validate` still accepts an empty `Accounts` list: `setup/connect-immich.yaml` and its `remove:` depend on both.
- Check the minimum Immich version (`Helpers/ImmichServerVersionChecker.cs`, 4.0.0 at 1.0.41.0) against the Market's Immich.
- `/api/Config/Version` is the health route (no sign-in, answers once settings are loaded); check it still exists.
- The image runs as uid 1000 and makes `/app/Config` for that user; a new user or path in the Dockerfile needs a look at the data volume.

## Gotchas and past incidents
- 2026-12-21: first version. The connection to Immich uses the installing person's own Immich key (YouEye 0.11.0, Immich's `setup/api-user.yaml`), so a new install is "Only me". `connect-immich.yaml` replaces the whole `Accounts` list (a setup `set:` can't walk into a list) only when the address or key changed, so a re-run keeps the person's album and people choices.
- 2026-12-26: 1.0.40.0 → 1.0.41.0 tested on Immich 4.0.1: a fresh install with its connection, and an update that kept the settings and the account; all photos, one album and one person each loaded. Upstream says older versions can't read Immich 4 (issue #763), but 1.0.40.0 did on 4.0.1, in all three. 1.0.41.0 doesn't support Immich 3, so Immich is published and updated first.
