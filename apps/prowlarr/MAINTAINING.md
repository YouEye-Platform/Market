# Maintaining Prowlarr (`prowlarr`)

## Upstream
- Project: https://github.com/Prowlarr/Prowlarr; image: `docker.io/linuxserver/prowlarr` (built by linuxserver.io)
- Versions: upstream four-part (`3.1.0.5799`); linuxserver.io adds a build number (`ls170`) that is not in our version; ours is the upstream version plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Prowlarr/Prowlarr/releases

## Data that matters
- `/config`: `config.xml`, the SQLite databases (indexers, applications, history), logs; `/config/youeye-start.sh` is YouEye's start script
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/prowlarr.db`)

## Updating
- The settings YouEye owns come from Prowlarr's environment overrides (`PROWLARR__AUTH__METHOD=Forms`, `__AUTH__APIKEY`, `__SERVER__...`), not a `config.xml` template (which reset the household's settings). Prowlarr turns Basic into Forms itself.
- Prowlarr never seeds a user from `config.xml`, and an update cannot add a data path, so `command: [/init, /bin/bash, /config/youeye-start.sh]` keeps s6-overlay's `/init` as PID 1 (Incus runs only `/init`, `/sbin/init`, `/s6-init`, `/usr/bin/init` as PID 1; a script that does `exec /init` fails and the update rolls back) and runs the script as s6's CMD. It waits for `/ping`, makes `config.xml` say Forms, and once (marker `/config/.youeye-admin-ready`) PUTs `/api/v1/config/host/1` with admin and the key only if there is no user. It must never exit: it ends in `sleep`.
- Recovery for the login: delete the marker and restart the app.
- Connect files (Byparr as FlareSolverr proxy, Chaptarr, and qBittorrent and SABnzbd as download clients for Prowlarr's own search, category `prowlarr`; the SABnzbd file creates that category in SABnzbd first) are in `setup/`; Sonarr, Radarr and Lidarr register themselves in Prowlarr.
- Notifications (`setup/notify.yaml`, YouEye 0.14.0): one ntfy connection "YouEye notifications", for health errors only (not warnings, not grabs). Saving with an event on sends a test message at a create, never at an update with `forceSave=true`, so it is made without events and gets them in a second call. On updates compare `NzbDrone.Core/Notifications/Ntfy` (the events, the address, the token) and `CreateProvider`/`UpdateProvider` in `Provider(s)/ProviderControllerBase.cs`.

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Settings → General → Security (`frontend/src/Settings/General/SecuritySettings`), is read from `X-Api-Key` (`ApiKeyAuthenticationHandler.cs`) and `/api/v1/system/status` answers 401 to a wrong one; the tools use `/api/v1` indexerstats and health. Never add a search tool while its download links contain the app's key (`DownloadMappingService.ConvertToProxyLink`).
- 2026-11-24: base64 API keys with `+` read as a space in `?apikey=` and every call from Sonarr, Radarr and Lidarr got 401; new installs get a hex key, installed copies keep their key.
- Prowlarr's application-registration test asks the app to call back into a Prowlarr indexer: with no indexer yet it could answer 400. The connect files of Sonarr, Radarr and Lidarr no longer allow failure (2026-11-30); if a connection "succeeds" but lists no apps, add an indexer and re-run it.
- 2026-12-31: AI agents use Prowlarr's API by the rules in `agents.yaml`. Prowlarr serves no guide, so `agents-guide.json` is a copy of `src/Prowlarr.Api.V1/openapi.json` at our tag with summaries added. On an update take the new file, carry the summaries over and look at every new or changed call; also the task names of `POST /api/v1/command` (`only`), and whether a search answer still holds the API key in `downloadUrl` (why searching is under `never`).
