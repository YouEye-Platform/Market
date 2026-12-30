# Maintaining Sonarr (`sonarr`)

## Upstream
- Project: https://github.com/Sonarr/Sonarr; image: `docker.io/linuxserver/sonarr` (built by linuxserver.io)
- Versions: upstream four-part (`4.0.20.3014`); linuxserver.io adds a build number (`ls6`); ours is `4.0.20.3014.6`, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/Sonarr/Sonarr/releases

## Data that matters
- `/config`: `config.xml` (host settings, rewritten by Sonarr), the SQLite databases, logs; `/custom-cont-init.d` holds YouEye's start scripts
- Shared media folder at `/data` (series in `/data/media/tv`, downloads in `/data/torrents`)
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/sonarr.db`)

## Updating
- `config.xml` is not a `files:` template (it reset the household's theme and other settings on every update). The per-start script `20-youeye-sonarr-config` (busybox awk) sets only BindAddress, Port, EnableSsl, UrlBase, ApiKey, the login (Forms unless the household picked Forms or Basic; Enabled unless DisabledForLocalAddresses) and writes `<Username>admin</Username><Password>` (the api key).
- Sonarr seeds that user only while its Users table is empty and then deletes the values (`UserService`, `ConfigFileProvider.DeleteOldValues`), so the account is created once and later changes are kept. Re-read both at the new version.
- `X-Api-Key` keeps working whatever the login, so connect files, Prowlarr and Bazarr work; `/ping` is anonymous (health).
- Connect files: Prowlarr, qBittorrent, Jellyfin, Cleanuparr (in `setup/`).
- Notifications (`setup/notify.yaml`, YouEye 0.14.0): one ntfy connection "YouEye notifications", for health errors (not warnings) and "manual interaction required". Saving with an event on sends a test message at a create, never at an update with `forceSave=true`, so it is made without events and gets them in a second call. On updates compare `NzbDrone.Core/Notifications/Ntfy` (the events, the address, the token) and `CreateProvider`/`UpdateProvider` in `Provider(s)/ProviderControllerBase.cs`.
- AI agents (`agents.yaml`, docs/agents.md): `agents-guide.json` is `src/Sonarr.Api.V3/openapi.json` of our version plus our summaries (upstream has none). On updates take the new file, put our summaries of the common calls back, run `node scripts/arr-guide-words.mjs apps/sonarr/agents-guide.json` for the rest, and look for new calls that change settings or reach the key.

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Settings → General → Security (`frontend/src/Settings/General/SecuritySettings`), is read from `X-Api-Key` (`ApiKeyAuthenticationHandler.cs`) and `/api/v3/system/status` answers 401 to a wrong one; the tools use `/api/v3` series lookup, calendar, queue and wanted/missing.
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-11-26: after the own-login update on test boxes the default route sat briefly on Prowlarr's bridge until the engine's guard restored it; an uninstall on 0.6.20-alpha.4 failed and left data volumes that a reinstall silently reused (engine issues, reported).
- 2026-11-30: `connect-prowlarr` has no `allow_failure` (Prowlarr's save test needs no indexer), so a failure there is a real broken link.
