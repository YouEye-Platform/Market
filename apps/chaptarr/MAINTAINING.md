# Maintaining Chaptarr (`chaptarr`)

## Upstream
- Project: https://github.com/Chaptarr/chaptarr (a Readarr fork, beta); image: `docker.io/chaptarr/chaptarr` (built by upstream)
- Versions: `0.9.NNNN` build numbers (`0.9.1000`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Chaptarr/chaptarr/releases

## Data that matters
- `/config`: `config.xml`, `chaptarr.db` (SQLite), logs, covers and Chaptarr's own backups; `/config/youeye/start.sh` is YouEye's start script
- Shared media folder at `/data`; root folders Audiobooks `/data/media/books/audiobooks` and Ebooks `/data/media/books/ebooks`
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/chaptarr.db`)

## Updating
- The API key comes from the environment (`Chaptarr__Auth__ApiKey`), so it is known to YouEye and never regenerated; keep it that way.
- `start.sh` writes `config.xml` (Forms login) only when it does not exist, so the household's later choices are kept, then hands over to the image's own entrypoint. Check the image's `ENTRYPOINT`/`CMD` and the `-nobrowser -data=/config` arguments after a bump.
- The admin is made at install by `setup/install.yaml` (PUT of the host settings, admin password generated); OIDC needs an https issuer, so no YouEye ID sign-in.
- Notifications (`setup/notify.yaml`, YouEye 0.14.0): one Gotify connection "YouEye notifications", for health errors (not warnings) and import failures (its ntfy has no import failures at 0.9.1000). Saving with an event on sends a test message at a create, never at an update with `forceSave=true`, so it is made without events and gets them in a second call. On updates compare `NzbDrone.Core/Notifications/Gotify` (the events, the address, the token) and `CreateProvider`/`UpdateProvider` in `Provider(s)/ProviderControllerBase.cs`.

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Settings → General → Security (`frontend/src/Settings/General/SecuritySettings`), is read from `X-Api-Key` (`ApiKeyAuthenticationHandler.cs`) and `/api/v1/system/status` answers 401 to a wrong one; the tools use `/api/v1` calendar, queue and wanted/missing.
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-12-07: the image has no DHCP client (no `udhcpc`, `dhclient` or `ip`), so it cannot bring up a connection's network card: it had no `connects:` of its own. Prowlarr, qBittorrent and SABnzbd connect to it. Re-check each image on a bump.
- 2026-12-09 (0.9.1000.2): Chaptarr connects to Cleanuparr (`requires >=0.6.24`: the Control Panel restarts a consumer without a DHCP client once to bring the card up). Cleanuparr's instance type is `chaptarr`, version `0.9` (frontend `arr-app-meta.ts`).
- 2026-12-07: importing a Project Gutenberg EPUB was checked on a test box.
- 2026-12-31: AI agents use Chaptarr's API by the rules in `agents.yaml`. Chaptarr serves no guide, so `agents-guide.json` is a copy of `src/Chaptarr.Api.V1/openapi.json` at our tag with summaries added. On an update take the new file, carry the summaries over and look at every new or changed call; also the task names of `POST /api/v1/command` (`only`), and that the POSTs under `look` still only look (`BookFileController`, `AuthorController`, `NamingPatternController`).
