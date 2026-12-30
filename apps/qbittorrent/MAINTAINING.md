# Maintaining qBittorrent (`qbittorrent`)

## Upstream
- Project: https://github.com/qbittorrent/qBittorrent; image: `docker.io/qbittorrentofficial/qbittorrent-nox`, built by the qBittorrent team (https://github.com/qbittorrent/docker-qbittorrent-nox; the official image, decisions rule 27). Tags `<qBittorrent version>-<build>` (`5.3.1-1`); `alpha` is a weekly development build, never pin it. The repository has no git tags: the image's revision label names the commit.
- Versions: up to 5.3.1.490.3 the fourth part was linuxserver.io's build number (`ls490`). The move to the official image needed a higher one, so 5.3.1's official build `-1` is `5.3.1.1001`; a rebuild of it is `5.3.1.1001.N`. Since 5.3.2: the upstream version plus the image build (`5.3.2-1` → `5.3.2.1`), `.N` for a YouEye rebuild. The image comes about half a day after the release, and no tag is the bare version: look for `<version>-<build>`, not the `-lt1-` ones (the older libtorrent 1.2).
- Release notes: https://github.com/qbittorrent/qBittorrent/releases

## Data that matters
- `/config` is qBittorrent's profile (`--profile=/config`): `qBittorrent/config/qBittorrent.conf` (WebUI password hash, paths; `categories.json` and `rss/` beside it) and `qBittorrent/data/` (`BT_backup` torrent state, RSS articles, search plugins, logs). `/custom-cont-init.d` holds YouEye's start script.
- Left over from the linuxserver.io image on copies installed before 5.3.1.1001: the old layout directly in `/config/qBittorrent/` (`qBittorrent.conf`, `BT_backup`, …), copied once into the new one and no longer read (a few MB; kept for a rollback).
- Shared media folder at `/data`: downloads in `/data/torrents` (incomplete in `/data/torrents/incomplete`), plus `/data/media/tv` and `/data/media/movies`
- Checks: none beyond the generic checks (a snapshot would read `qBittorrent.conf` and the `BT_backup` folder under `/config`, without the password hash value)

## Updating
- `command:` runs the start script `/custom-cont-init.d/10-youeye-webui-credential` (POSIX sh plus the image's python3 for the PBKDF2 hash; the image has no `openssl`), which ends with `exec /sbin/tini -g -- /entrypoint.sh`, the image's own ENTRYPOINT: check it on every bump. The script writes the whole configuration (5.x keys only, `MigrationVersion=9999` as the entrypoint writes it) with the hash of the generated `admin_password` (also the `api_key` connected apps use) when there is none, and at every start sets `[WebUI] ServerDomains` and puts the hash back only when it is missing (a password the household changes is kept). It makes the download and media folders at every start. `install.yaml` is skipped on a restore, so nothing depends on it.
- The entrypoint runs qBittorrent through `doas`, which clears the environment: only the `QBT_*` variables arrive (as options). All three must be set, or an empty argument reaches qBittorrent as a torrent to add.
- The image has busybox `udhcpc`, so a connection added while qBittorrent runs comes up without a restart.
- Incoming peer port 6881 (TCP and UDP) is declared in `ports:` (needs YouEye 0.6.21) and `TORRENTING_PORT`; qBittorrent announces it, so the box port must be the same number. An update does not open it on an installed copy; the owner opens it in the app's Ports settings.
- No subnet whitelist bypass: the WebUI keeps its own password.

## Gotchas and past incidents
- 2026-12-27 (5.3.2.1): a bug-fix release on a newer libtorrent 2.1.3 build; entrypoint, settings and data formats unchanged. An automatic look-up found no image, because the tag carries the build number.
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Tools → Options → WebUI → API Key (`src/webui/www/private/views/preferences.html`), is read as a bearer token (`src/webui/webapplication.cpp`) and a wrong one gets 403; `list_torrents` keeps `private=false`, because `magnet_uri` and `tracker` hold the passkey of private trackers.
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-12-09 (5.3.1.1001): moved from linuxserver.io's image to the official one (rule 27). The profile layout differs (`config/` and `data/` under `/config/qBittorrent`); the start script copies the old layout once, so torrents and settings carry over. The owner accepted a fresh start if that had failed.
- qBittorrent 5 moved `WebUI\ServerDomains` from `[Preferences]` into a `[WebUI]` section and reads only that: write both forms and read the real config file after the first start of a new major.
- 2026-11-30: a restore (app-only and full) brought app, config and password hash back, but also rolled the shared folder back to the backup time (an engine behaviour, reported).
- 2026-12-31: AI agents use qBittorrent's API by the rules in `agents.yaml`. qBittorrent has no API description, so `agents-guide.json` is written by hand from `src/webui/api/*controller.cpp` (names of the form fields) and `webapplication.h` (`m_allowedMethod`: which calls are POSTs; a POST reads only its form, never the query). On an update read `WebAPI_Changelog.md` and compare those files with the old tag. Settings, log, API key, cookies, search plugins, trackers and feeds stay out; `only` keeps `shareLimitAction` from removing torrents and files.
