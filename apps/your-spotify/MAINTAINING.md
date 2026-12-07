# Maintaining Your Spotify (`your-spotify`)

## Upstream
- Project: https://github.com/TheTastyHanuta/your_spotify (the maintained fork; the original by Yooooomi stopped in May 2026); images: `ghcr.io/thetastyhanuta/your_spotify_client` (main, nginx, port 3000) and `ghcr.io/thetastyhanuta/your_spotify_server` (port 8080), built by the fork; sidecar `docker.io/library/mongo`
- Versions: the fork's tags (`1.20.1-fork.9`), used as they are
- Release notes: https://github.com/TheTastyHanuta/your_spotify/releases

## Data that matters
- MongoDB sidecar (`mongo`, data in `/data/db`): accounts, listens, the JWT key. The server sidecar keeps uploaded history files in `/tmp/imports` so a paused import survives a restart or update.
- Checks: none beyond the generic checks (a snapshot would count documents per collection in the `your_spotify` database through `mongosh`)

## Updating
- Needs Spotify Premium and the owner's own Spotify developer app: install asks for its client ID and secret (`inputs:`, YouEye 0.6.21+). Only accounts the owner allowed in that app (at most five) can sign in; the first to sign in becomes admin. Registrations stay open as upstream ships them.
- The client's start command waits for the container's name server, adds `location /api/` to nginx's config once (stops if its anchor `location / {` is missing, so a changed upstream config fails the health check instead of serving a broken app) and runs the image's `run.sh`. Re-read `apps/client/scripts/run/nginx.conf` and `run.sh` at the new tag; keep the `/api` upload limits (up to 50 files of 20 MB).
- The server's `sh` wrapper stays PID 1: node ignores SIGTERM.
- MongoDB 8 needs a CPU with AVX; the WiredTiger cache is capped (0.25 GB). The subdomain is `music-stats` because upstream warns that "spotify" in a domain name can get the whole domain flagged.

## Gotchas and past incidents
- 2026-12-03: tested with placeholder Spotify values only; a real Spotify sign-in, a listening import, backup and restore and arm64 were not verified.
- Upstream's `/api/version` answers 500 when GitHub rate-limits the network's address; harmless.
