# Maintaining Lidarr (`lidarr`)

## Upstream
- Project: https://github.com/Lidarr/Lidarr; image: `docker.io/linuxserver/lidarr` (built by linuxserver.io)
- Versions: upstream four-part (`3.1.6.5079`); linuxserver.io adds a build number (`ls49`) that is not in our version; ours is the upstream version plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Lidarr/Lidarr/releases

## Data that matters
- `/config`: `config.xml` (host settings, rewritten by Lidarr), the SQLite databases, logs; `/custom-cont-init.d` holds YouEye's start scripts
- Shared media folder at `/data`: music in `/data/media/music`, downloads in `/data/torrents`
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/lidarr.db`)

## Updating
- `config.xml` is not a `files:` template (it would reset theme, log level and so on). The per-start script `20-youeye-lidarr-config` edits only bind address, port, no TLS, no URL base, the API key and the login (Forms unless the household picked Forms or Basic; Enabled unless DisabledForLocalAddresses).
- It also writes `<Username>admin</Username><Password>` (the api key), which Lidarr reads only while its Users table is empty and then deletes, so the account is created once and later changes are kept.
- The API keeps taking `X-Api-Key` whatever the login, so connect files, Prowlarr and Cleanuparr work; `/ping` is anonymous (health).
- `setup/install.yaml` makes the Music root folder, metadata profile 1 (Standard) and quality profile 1 (Any).
- Notifications (`setup/notify.yaml`, YouEye 0.14.0): one ntfy connection "YouEye notifications", for health errors (not warnings) and import failures. Saving with an event on sends a test message at a create, never at an update with `forceSave=true`, so it is made without events and gets them in a second call. On updates compare `NzbDrone.Core/Notifications/Ntfy` (the events, the address, the token) and `CreateProvider`/`UpdateProvider` in `Provider(s)/ProviderControllerBase.cs`.

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Settings → General → Security (`frontend/src/Settings/General/SecuritySettings`), is read from `X-Api-Key` (`ApiKeyAuthenticationHandler.cs`) and `/api/v1/system/status` answers 401 to a wrong one; the tools use `/api/v1` artist lookup, calendar, queue and wanted/missing.
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-11-26: the own-login update on test boxes briefly left the default route on Prowlarr's bridge; the engine's guard restored it at `instance-started` (a 0.6.20-alpha issue). Check the route if an update test shows no internet.
- 2026-11-30: `connect-prowlarr` runs without `allow_failure`: Prowlarr's save test needs no indexer, so a failure there is a real broken link.
- 2026-12-31: AI agents use Lidarr's API by the rules in `agents.yaml`. Lidarr serves no guide, so `agents-guide.json` is a copy of `src/Lidarr.Api.V1/openapi.json` at our tag with summaries added. On an update take the new file, carry the summaries over and look at every new or changed call; also that `POST /api/v1/command` still names its tasks so (`only`: the `*Command.cs` classes; the Retag tasks stay out, they overwrite the tags in the files).
