# Maintaining SABnzbd (`sabnzbd`)

## Upstream
- Project: https://github.com/sabnzbd/sabnzbd; image: `docker.io/linuxserver/sabnzbd` (built by linuxserver.io, multi-arch index)
- Versions: upstream semver (`5.1.3`); ours is the upstream version plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/sabnzbd/sabnzbd/releases

## Data that matters
- `/config`: `sabnzbd.ini` (SABnzbd rewrites it constantly), history database, logs; `/custom-cont-init.d` holds YouEye's start script
- Shared media folder at `/data`: downloads in `/data/usenet/{incomplete,complete}`, so imports are moves, not copies
- Checks: none beyond the generic checks (a snapshot would read the queue and history through the API, never the password)

## Updating
- Never template `sabnzbd.ini`. The per-start script edits only YouEye's keys with SABnzbd's own configobj (`/lsiopy`): `api_key` and `host_whitelist` at every start; the login and the usenet folders once (marker `/config/.youeye-credential-ready`). Recovery for a lost password: delete the marker and restart.
- Keep SABnzbd at 5.1.3 or later (2026 authentication-bypass fixes). The script turns `inet_exposure` 5 into 4, because 5 skips the login for every local address, the app network and the gate included.
- SABnzbd is the consumer in its connect files (Sonarr, Radarr, Lidarr, Chaptarr; Cleanuparr gets only the client, no category): it reads its category list, creates or updates the peer's category (`tv`, `movies`, `music`, `audiobooks`/`ebooks`) with its own folder, then registers itself in the peer with `target: peer` (`remove:` deletes it). The category must exist before the peer's client test. Sonarr and Radarr speak `/api/v3`, Lidarr and Chaptarr `/api/v1`.
- Health is `/api?mode=version&output=json` (`/` only redirects).
- Notifications (`notify.env`, YouEye 0.14.0): the start script puts YouEye's `json://` address into the Apprise lists of `failed`, `quota`, `disk_full` and `error`, next to the addresses the household had there, and takes it out again when `YOUEYE_APPRISE_URL` is gone (what each setting was waits in `/config/.youeye-apprise`). A default list changed later in SABnzbd doesn't reach these four. On updates compare the `[apprise]` keys and their defaults in `sabnzbd/cfg.py` (a new kind that is on by default belongs in `others`) and `send_apprise` in `sabnzbd/notifier.py`.

## Gotchas and past incidents
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-11-24: Sonarr's own test made SABnzbd create its default categories after `tv` was set, wiping `tv`'s folder; the connect files now read the list first.
- 2026-11-24: on test boxes a consumer with a connection network card often got its default route via the peer's bridge after a restart (no internet), and uninstalling SABnzbd left its client in Sonarr/Radarr; both are engine matters, check the engine version before blaming the app.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, SABnzbd reads its API key only from the address or the form, and YouEye sends keys only in a header. Check again when an update changes the API.
