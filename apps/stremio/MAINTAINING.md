# Maintaining Stremio (`stremio`)

## Upstream
- Project: Stremio (Smart Code): the web player https://github.com/Stremio/stremio-web (GPL-2.0) and the streaming server (Stremio's prebuilt `server.js`, MIT per its embedded package.json; source not public). Image: `docker.io/tsaridas/stremio-docker` (a community build, MIT, https://github.com/tsaridas/stremio-docker).
- **Why a community image** (official images first, rule 27): Stremio publishes only its streaming server as an image (`docker.io/stremio/server`, no web player); the web player ships only as source and a `stremio-web.zip` release asset. tsaridas/stremio-docker builds the official web player at its release tag and runs the official server unchanged behind nginx on one port. Upstream CasaOS's app store uses the same image. Move to an official image if Stremio ever publishes one with the web player.
- Versions: ours is the image's release (`v1.3.18` → `1.3.18`), `.N` for a YouEye rebuild. Each release names the web player and server it bundles (1.3.18: web 6.2.0, server 4.20.16, Node 24, jellyfin-ffmpeg 4.4.1). The image follows the server version the official desktop app ships, which lags `stremio/server:latest` (4.23.0 on 2026-12-09; upstream issue tsaridas/stremio-docker#174).
- Release notes: https://github.com/tsaridas/stremio-docker/releases

## Data that matters
- `/root/.stremio-server`: `server-settings.json` (cache size, transcoding profile, network settings). The torrent cache `stremio-cache` there is a link to `/var/cache/stremio` on the container's own disk (made by `command:`), so it is not in backups and an update empties it.
- The web player keeps the household's add-ons and library in each browser (or in their Stremio account), not on the box.
- Checks: none beyond the generic checks.

## Updating
- `command:` makes `/run/nginx` (Incus mounts an empty `/run`; nginx's pid file is compiled to `/run/nginx/nginx.pid`) and the cache link, then runs the image's `stremio-web-service-run.sh` from `/srv/stremio-server` (it uses relative paths). Check the script name and folder on every bump.
- Plain HTTP mode: leave `IPADDRESS`, `DOMAIN`, `CERT_FILE`, `USERNAME` and `PASSWORD` unset. `AUTO_SERVER_URL=1` makes the web player use its own address as the streaming server.
- `health: /heartbeat` (nginx → server); `/stats.json` reaches the web page and answers 200 with the server down.
- `setup/gpu.yaml` runs the server's profiler and sets `vaapi-renderD128` with a GPU, or turns hardware transcoding off without one. The server hard-codes `/dev/dri/renderD128`, which is where YouEye puts the render node. Intel and AMD VA drivers are only in the amd64 image.
- Access is open to the household network (`public_access: true`) by the owner's exception for Stremio: never add a login that TV apps can't pass.
- Licence: the bundled ffmpeg is a GPL build with nonfree parts (fdk-aac).

## Gotchas and past incidents
- 2026-12-09: first version. The server can run out of memory after days of use while nginx stays up (tsaridas/stremio-docker#172); `/heartbeat` catches that.
