# Maintaining Byparr (`byparr`)

## Upstream
- Project: https://github.com/ThePhaseless/Byparr; image: `ghcr.io/thephaseless/byparr` (built by upstream)
- Versions: semver (`3.1.1`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/ThePhaseless/Byparr/releases

## Data that matters
- None: Byparr keeps nothing and declares no `data:`. `/cache` holds the browser built into the image and must stay the image's own (a volume there makes it download the browser at every start).
- Checks: none beyond the generic checks

## Updating
- It is a FlareSolverr-compatible helper on port 8191; Prowlarr connects to it (see `integrations.yaml`/Prowlarr's connect file) and registers it as an indexer proxy.
- No web page of its own: `listing.web_page: false` (needs YouEye 0.6.21). Its address, behind the YouEye sign-in, shows only the API documentation.

## Gotchas and past incidents
- 2026-12-07: the image runs as uid 1000 whose passwd entry has `HOME=/home/ubuntu`; `env` sets `HOME=/home/byparr` and `XDG_CACHE_HOME=/cache`, where its files are. Check these again if upstream changes the user or paths.
- 2026-12-07: health is `/docs` (timeout 300 s), not `/health`: `/health` starts a browser and fetches google.com. The port opens only after a GeoIP database download (`INVISIBLE_DOWNLOAD_DEADLINE=120` caps it).
