# Maintaining Stremio (`stremio`)

## Upstream
- Project: Stremio (Smart Code): the web player https://github.com/Stremio/stremio-web (GPL-2.0) and the streaming server (Stremio's prebuilt `server.js`, MIT per its embedded package.json; source not public). Image: `docker.io/tsaridas/stremio-docker` (a community build, MIT, https://github.com/tsaridas/stremio-docker).
- **Why a community image** (official images first, rule 27): Stremio publishes only its streaming server as an image (`docker.io/stremio/server`, no web player); the web player ships only as source and a `stremio-web.zip` release asset. tsaridas/stremio-docker builds the official web player at its release tag and runs the official server unchanged behind nginx on one port. Upstream CasaOS's app store uses the same image. Move to an official image if Stremio ever publishes one with the web player.
- Versions: ours is the image's release (`v1.3.18` → `1.3.18`), `.N` for a YouEye rebuild. Each release's one-line note names the web player and server it bundles: 1.3.18 web 6.2.0, server 4.20.16; 1.3.19 web 6.3.2; 1.3.20 server 4.25.2. The image's own files did not change between these. The server's source and release notes are not public, so test streaming and converting, not only that the page opens.
- Release notes: https://github.com/tsaridas/stremio-docker/releases

## Data that matters
- `/root/.stremio-server`: `server-settings.json` (cache size, transcoding profile, network settings). The torrent cache is outside it, in `/var/cache/stremio/stremio-cache` on the container's own disk (made by `command:`, chosen with the server's `cacheRoot` setting in `setup/gpu.yaml`, which also runs after updates), so it is not in backups and an update empties it.
- `downloads` and `downloads-assets` there (from server 4.25.2) stay empty: the server's downloader is only reachable when `SERVER_IPC_KEY` is set, which Stremio's desktop app does and this image doesn't. If a version switches it on, move them out of the data folder, or films land in the backups.
- The web player keeps the household's add-ons and library in each browser (or in their Stremio account), not on the box.
- Checks: `checks/verify.sh` (a conversion, the cache folder, no downloads in the data folder); the data itself needs no more than the generic checks.

## Updating
- `command:` makes `/run/nginx` (Incus mounts an empty `/run`; nginx's pid file is compiled to `/run/nginx/nginx.pid`) and the cache folder, then runs the image's `stremio-web-service-run.sh` from `/srv/stremio-server` (it uses relative paths). Check the script name and folder on every bump.
- Plain HTTP mode: leave `IPADDRESS`, `DOMAIN`, `CERT_FILE`, `USERNAME` and `PASSWORD` unset. `AUTO_SERVER_URL=1` makes the web player use its own address as the streaming server.
- `health: /heartbeat` (nginx → server); `/stats.json` reaches the web page and answers 200 with the server down.
- `setup/gpu.yaml` runs the server's profiler and sets `vaapi-renderD128` with a GPU, or turns hardware transcoding off without one. The server hard-codes `/dev/dri/renderD128`, which is where YouEye puts the render node. Intel and AMD VA drivers are only in the amd64 image.
- Access is open to the household network (`public_access: true`) by the owner's exception for Stremio: never add a login that TV apps can't pass.
- Licence: the bundled ffmpeg is a GPL build with nonfree parts (fdk-aac).

## Gotchas and past incidents
- 2026-12-09: first version. The server can run out of memory after days of use while nginx stays up (tsaridas/stremio-docker#172); `/heartbeat` catches that.
- 2026-12-28 (1.3.20), an upstream fault since 1.3.18, not fixed here: the image's `loader.js` seeds a new browser with settings in an old format (`localStorage.json`, schema 16) and the web player converts them. When that file arrives after the player has started (seen once with three tabs opened at the same moment on a first visit; always when the file is 2 s late), the old settings stay under the new schema number and every later visit shows "Something went wrong! … missing field `interfaceScale`". The page's own "Clear data" button fixes it for good; normal first visits and returning browsers are fine. Fixing it would mean patching minified code at every start. Look again if a version makes it common.
- 2026-12-28 (1.3.20.1): server 4.25.2 refuses a cache folder that is a link ("Cannot use cache location: Cache directory is a symbolic link", on every request) and used `/tmp/stremio-cache` instead. The link is gone; `cacheRoot` says where the cache is. Page checks can't show this: read the log after playing something.
- The web player can't play a converted film whose first sound track is MP3 (Big Buck Bunny's torrent: "Error occurred when decoding"), with server 4.25.2 in full Chromium; Sintel (AAC) plays. Server 4.20.16 was only tried in Playwright's headless shell, which fails on both servers for any converted film, so whether this is new is open. Test in full Chromium.
