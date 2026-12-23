# Maintaining Your Spotify (`your-spotify`)

## Upstream
- Project: https://github.com/TheTastyHanuta/your_spotify (the maintained fork; the original by Yooooomi stopped in May 2026); images: `ghcr.io/thetastyhanuta/your_spotify_client` (main, nginx, port 3000) and `ghcr.io/thetastyhanuta/your_spotify_server` (port 8080), built by the fork; sidecar `docker.io/library/mongo`
- Versions: the fork's tags (`1.20.1-fork.9`), with one more part for an update of a helper image alone (`1.20.1-fork.9.1`). The Control Panel reads `1.20.1-fork.9.1` by its numbers (1.20.1.9.1), so a plain `1.20.1-fork.N` would be older and never offered: while the fork stays on 1.20.1, write its next tag `1.20.1-fork.N.0`; from 1.20.2 on, the tag as it is.
- Release notes: https://github.com/TheTastyHanuta/your_spotify/releases

## Data that matters
- MongoDB sidecar (`mongo`, data in `/data/db`): accounts, listens, the JWT key. The server sidecar keeps uploaded history files in `/tmp/imports` so a paused import survives a restart or update.
- Checks: `checks/snapshot.sh` reads the `your_spotify` database through `mongosh` in the mongo sidecar (so the app must be running): each collection's document count and the md5 of its ids, the feature compatibility version; indexes, `migrations` and MongoDB's version are shown, not compared. For content, compare `db.runCommand({dbHash: 1})` by hand.

## Updating
- Needs Spotify Premium and the owner's own Spotify developer app: install asks for its client ID and secret (`inputs:`, YouEye 0.6.21+). Only accounts the owner allowed in that app (at most five) can sign in; the first to sign in becomes admin. Registrations stay open as upstream ships them.
- The client's start command waits for the container's name server, adds `location /api/` to nginx's config once (stops if its anchor `location / {` is missing, so a changed upstream config fails the health check instead of serving a broken app) and runs the image's `run.sh`. Re-read `apps/client/scripts/run/nginx.conf` and `run.sh` at the new tag; keep the `/api` upload limits (up to 50 files of 20 MB).
- The server's `sh` wrapper stays PID 1: node ignores SIGTERM.
- MongoDB (helper, `mongo:8` upstream): a patch release of the same line (8.3.17 → 8.3.18) changes nothing on disk; a new minor or major line raises the feature compatibility version only when told to, so read MongoDB's upgrade page before moving lines. MongoDB 8 needs a CPU with AVX; the WiredTiger cache is capped (0.25 GB). The subdomain is `music-stats` because upstream warns that "spotify" in a domain name can get the whole domain flagged.

## Gotchas and past incidents
- 2026-12-03: tested with placeholder Spotify values only; a real Spotify sign-in, a listening import, backup and restore and arm64 were not verified.
- Upstream's `/api/version` answers 500 when GitHub rate-limits the network's address; harmless.
- 2026-12-09: MongoDB 8.3.17 → 8.3.18 tested as an update with seeded listening history (500 listens, tracks, albums, artists without an account) on the lived-in box: counts, ids and `dbHash` identical. Still no real Spotify sign-in.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, a person's public token works only in the address (`?token=`), and everything else needs the browser's session cookie. Check again when an update changes the API.
