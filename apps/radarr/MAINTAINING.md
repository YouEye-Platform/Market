# Maintaining Radarr (`radarr`)

## Upstream
- Project: https://github.com/Radarr/Radarr; image: `docker.io/linuxserver/radarr` (built by linuxserver.io)
- Versions: upstream four-part (`7.0.3.10918`); linuxserver.io adds a build number (`ls328`) that is not in our version; ours is the upstream version plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Radarr/Radarr/releases

## Data that matters
- `/config`: `config.xml` (host settings, rewritten by Radarr), the SQLite databases, logs; `/custom-cont-init.d` holds YouEye's start scripts
- Shared media folder at `/data` (movies in `/data/media/movies`, downloads in `/data/torrents`)
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/radarr.db`)

## Updating
- `config.xml` is not a `files:` template. The per-start script `20-youeye-radarr-config` edits only bind address, port, no TLS, no URL base, the API key and the login (Forms unless the household picked Forms, Basic or OIDC; Enabled unless DisabledForLocalAddresses). Radarr 7 itself turns Basic into Forms.
- It writes `<Username>admin</Username><Password>` (the api key), which Radarr seeds only while its Users table is empty and then deletes; later changes by the household are kept.
- `X-Api-Key` keeps working whatever the login, so connect files, Prowlarr, Bazarr and Seerr work; `/ping` is anonymous (health).
- Connect files: Prowlarr, qBittorrent, Jellyfin, Cleanuparr (in `setup/`).
- Notifications (`setup/notify.yaml`, YouEye 0.14.0): one ntfy connection "YouEye notifications", for health errors (not warnings) and "manual interaction required". Saving with an event on sends a test message at a create, never at an update with `forceSave=true`, so it is made without events and gets them in a second call. On updates compare `NzbDrone.Core/Notifications/Ntfy` (the events, the address, the token) and `CreateProvider`/`UpdateProvider` in `Provider(s)/ProviderControllerBase.cs`.

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Settings → General → Security (`frontend/src/Settings/General/SecuritySettings`), is read from `X-Api-Key` (`ApiKeyAuthenticationHandler.cs`) and `/api/v3/system/status` answers 401 to a wrong one; the tools use `/api/v3` movie lookup, calendar, queue and wanted/missing.
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-11-26: after the own-login update on test boxes the default route sat briefly on Prowlarr's bridge until the engine's guard restored it at `instance-started`; check it if an update shows no internet.
- 2026-11-30: `connect-prowlarr` has no `allow_failure` (Prowlarr's save test needs no indexer), so a failure there is a real broken link.
- 2026-12-31: AI agents use Radarr's API by the rules in `agents.yaml`. Radarr serves no guide, so `agents-guide.json` is a copy of `src/Radarr.Api.V3/openapi.json` at our tag with summaries added. On an update take the new file, carry the summaries over and look at every new or changed call; also that `POST /api/v3/command` still names its tasks so (`only`: the `*Command.cs` classes).
