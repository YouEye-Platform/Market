# Maintaining qBittorrent (`qbittorrent`)

## Upstream
- Project: https://github.com/qbittorrent/qBittorrent; image: `docker.io/linuxserver/qbittorrent` (built by linuxserver.io)
- Versions: upstream `5.3.1` plus linuxserver.io's build number (`ls490`), then `.N` for a YouEye rebuild (ours `5.3.1.490.3`)
- Release notes: https://github.com/qbittorrent/qBittorrent/releases

## Data that matters
- `/config`: `qBittorrent/qBittorrent.conf` (WebUI password hash, categories, paths), torrent state; `/custom-cont-init.d` holds YouEye's start script
- Shared media folder at `/data`: downloads in `/data/torrents` (incomplete in `/data/torrents/incomplete`), plus `/data/media/tv` and `/data/media/movies`
- Checks: none beyond the generic checks (a snapshot would read `qBittorrent.conf` and the `BT_backup` folder under `/config`, without the password hash value)

## Updating
- The per-start script `10-youeye-webui-credential` writes the WebUI password hash (the generated `admin_password`, also the `api_key` connected apps use), keeps `ServerDomains` current in both forms and makes the download and media folders at every start. `install.yaml` is skipped on a restore, so nothing depends on it.
- Incoming peer port 6881 (TCP and UDP) is declared in `ports:` (needs YouEye 0.6.21) and `TORRENTING_PORT`; qBittorrent announces it, so the box port must be the same number. An update does not open it on an installed copy; the owner opens it in the app's Ports settings.
- No subnet whitelist bypass: the WebUI keeps its own password.

## Gotchas and past incidents
- qBittorrent 5 moved `WebUI\ServerDomains` from `[Preferences]` into a `[WebUI]` section and reads only that: write both forms and read the real config file after the first start of a new major.
- 2026-11-30: a restore (app-only and full) brought app, config and password hash back, but also rolled the shared folder back to the backup time (an engine behaviour, reported).
