# Maintaining VERT (`vert`)

## Upstream
- Project: https://github.com/VERT-sh/VERT, image `ghcr.io/vert-sh/vert`; video converter https://github.com/VERT-sh/vertd, image `ghcr.io/vert-sh/vertd`. Both official, amd64 and arm64.
- No releases or version numbers: images are built from `main`, each also as `sha-<commit>`. Our `version:` is the date of the newer pinned commit of the two (`2026.11.21`); a second one of the same day gets a fourth number.
- What changed: https://github.com/VERT-sh/VERT/commits/main and https://github.com/VERT-sh/vertd/commits/main
- Upstream's multi-arch build takes hours and is cancelled by the next commit, so a commit on `main` often has no image yet.

## Data that matters
- None. Settings are in each person's browser. vertd deletes a video when the browser has the result, after an hour, and at every start.
- Checks: none beyond the generic checks (nothing to snapshot).

## Updating
- Move both images together when both have a new one: the site and vertd speak a protocol of their own.
- `nginx.conf` replaces the image's `nginx/default.conf`: compare the two.
- The lines it puts into every page depend on names in VERT's code. Compare: `vertdInstance` and `{"type":"custom"}` (`src/lib/sections/settings/vertdSettings.svelte.ts`), `settings` with `vertdURL` (`src/lib/sections/settings/index.svelte.ts`), upstream's default address `https://vertd.vert.sh` (`PUB_VERTD_URL` in the Docker build), and `<head>` in `build/index.html`. If one changes, videos go to the makers' public servers and nothing fails, so look: in a new browser Settings must say "Custom" with the app's own address and "available", and the page must call no `vertd.vert.sh`.
- Convert a video the browser can't do (an old AVI with MPEG-4 to WebM) and check that it went through `/api/upload`.
- vertd's environment: `VERTD_FORCE_GPU`, `CORS_ORIGINS`. `ADMIN_PASSWORD`, `WEBHOOK_URL` and `PUBLIC_URL` stay unset (they collect failed videos for its developers).
- `screenshots/home.png` is our own picture: upstream's says that videos are converted on "our servers", which is not so here. Take upstream's when it has a new one.

## Gotchas and past incidents
- 2026-12-27: upstream's settings are built into the site (`PUB_*`), so the container's environment changes nothing.
- 2026-12-27: the Settings page asked the public servers for their speed before VERT had read its saved choice, so the page's `fetch` refuses them while "Custom" is chosen.
- 2026-12-27: VERT gets its isolation headers from a service worker, so its fast image engine was off on the first visit. nginx sends them now.
- 2026-12-27: on a machine without a graphics chip vertd needs `VERTD_FORCE_GPU=cpu`.
