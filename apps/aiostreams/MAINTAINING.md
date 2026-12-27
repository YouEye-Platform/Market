# Maintaining AIOStreams (`aiostreams`)

## Upstream
- Project: https://github.com/Viren070/AIOStreams; image: `ghcr.io/viren070/aiostreams` (built by upstream). Server releases are the tags `vX.Y.Z` (also `vX.Y` and `latest` on the image). The same repository also releases its client apps as `android-vX.Y.Z`, `desktop-vX.Y.Z` and `smart-tv-vX.Y.Z`, and `YYYY.MM.DD.HHMM-nightly` pre-releases: none of those is the server, so only a `vX.Y.Z` tag is an update for this app.
- Versions: upstream's `X.Y.Z`, plus `.N` for a YouEye rebuild of the same one.
- Release notes: https://github.com/Viren070/AIOStreams/releases

## Data that matters
- `/app/data`: `db.sqlite` (saved setups, encrypted with `SECRET_KEY`; the dashboard's runtime settings; local request analytics), `engine/` (2.39.0: the state of the torrent and usenet engine program, `ENGINE_STATE`) and `cache/` (title datasets rebuilt at every start; the engine's usenet and torrent caches; caches up to about 1.5 GB).
- `SECRET_KEY` (`secret_key`, 64 hex characters) encrypts every saved setup and the `<encrypted>` part of every install URL: it must never change, or every household's Stremio add-on breaks.
- Checks: none beyond the generic checks.

## Updating
- Migrations run at start, before the app listens; going back to an older version is refused, so an update is one way (the engine's snapshot covers a rollback).
- Runtime settings live in the database and are edited in the dashboard; an environment variable locks its field. We set only `BASE_URL`, `SECRET_KEY`, `DATABASE_URI`, the logins and the YouEye ID settings. Never set an add-on preset, a built-in add-on, service credentials or a TMDB key (no source shipped or suggested, catalog README rule 10).
- `AIOSTREAMS_AUTH_REQUIRED` is fixed at `true` from the first version: flipping it later makes every install URL saved under the other value answer "Invalid addon password" until each setup is saved again.
- The configure page lists upstream's catalogue of public add-ons and built-in scrapers for the household to pick from; that is the app's own feature (as Prowlarr's indexer list) and stays. Screenshots never show the add-on or service pages or the formatter preview (it names real sources). Since 2.39.0 the configure page first opens a "Set up AIOStreams" dialog whose first card names a debrid service: choose "Set it up myself" before capturing.
- YouEye ID: openid-client 6, `AIOSTREAMS_OIDC_ALLOW_INSECURE_REQUESTS=true` for the http issuer on the app network; groups claim `groups` (YouEye ID's default). No accounts are made in AIOStreams.

## Gotchas and past incidents
- 2026-12-09: first version (2.38.1), SQLite.
- 2026-12-11 (2.39.0): handed over by the update bot because the repository's latest non-nightly tags were the client apps' (`desktop-v0.30.0`), not the server's; see Upstream. Same image config (user 0, port 3000, entrypoint, health check); env and OIDC settings unchanged. Migrations 0051–0059 run at start: new torrent and usenet library tables, and 0058 drops the instance's own community tables (formatters and templates people shared on the box): sharing moved to upstream's site `COMMUNITY_URL` (https://community.aiostreams.org), and media-info lookups there stay off (`COMMUNITY_MEDIA_INFO_LOOKUPS` defaults to false). The classic configure layout is gone, so both screenshots were captured again. New: a qBittorrent service and SABnzbd/qBittorrent-compatible download-client APIs, which need a downloads folder shared with another app (integrations.yaml, waiting).
- 2026-12-14 (2.39.1): handed over by the update bot again for the client apps' tags (`desktop-v0.32.0`); a `vX.Y.Z` tag is the server (see Upstream). Same image config; no migration, no new env; the Dockerfile only moves the engine (v1.2.7 to v1.2.10).
- 2026-12-27 (2.39.3): handed over by the update bot for the client apps' tags again (`desktop-v0.33.0`). Security fix GHSA-f39f-2cqc-39m5: up to 2.39.2, anyone allowed to save a setup could put the encrypted password from another person's install link in as a proxy login and have it sent, decrypted, to an address of their own; from 2.39.3 encrypted values in a setup are never decrypted. A setup that pairs the server's own (forced or default) login with another address shows an error until it is corrected; we set none. No migration, no new required env, same image config; the engine moves to v1.2.12. The configure page's package is unchanged. When testing its API: the user API takes 5 requests in 5 s and 10 new setups an hour per address, so a 429 is not a refusal; the dashboard's API redirects unless the request accepts only JSON.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, its key belongs to a saved setup for TV apps, not to a person. Check again when an update changes the API.
