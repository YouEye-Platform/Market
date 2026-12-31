# Maintaining Miniflux (`miniflux`)

## Upstream
- Project: https://github.com/miniflux/v2; image: `docker.io/miniflux/miniflux` (built by upstream, multi-arch)
- Versions: semver (`2.3.7`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/miniflux/v2/releases

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`); the app has no data folder.
- Checks: none beyond the generic checks (a snapshot would read the database with `pg_snapshot`: users, feeds, entries, API keys)

## Updating
- `RUN_MIGRATIONS=1`: Miniflux migrates its own schema at start. Check that feeds, entries and users are identical afterwards.
- `CREATE_ADMIN` creates the `admin` account (generated password) at first start only; it stays as a recovery admin next to the YouEye ID admins, whose role follows the `groups` claim at every sign-in (`OAUTH2_ADMIN_GROUP`, 2.3.5+).
- Existing API keys and Fever keys must keep working across an update.

## Gotchas and past incidents
- 2026-12-24: 2.3.7's migration adds `feeds.gotify_enabled` and `feeds.gotify_token`, and turns Gotify on for every feed of a person who already uses it. JSON calls to the API without `Content-Type: application/json` now get 415; `api.tools` only read (GET), so they are not affected: a tool that writes must send it. The release's username fix concerns `AUTH_PROXY_HEADER`, which we don't set.
- 2026-12-24: people add their own Miniflux API key in YouEye (`api:`, `provision: manual`): Miniflux makes keys only for the signed-in person, stores only their SHA-256, and its database is the box's PostgreSQL, which a setup file can't reach. Re-check on updates: Settings → API Keys, the `X-Auth-Token` header, that `/v1/me` answers 401 to a wrong key, and whether an admin can make a key for someone else (then YouEye could make it).
- 2026-12-01: 2.3.6's migration converts the stored API keys and the Fever key to SHA-256 digests. Tested on a test box with keys, feeds and entries: all identical and the old keys still worked. Said in the release notes.
- 2026-12-01: 2.3.6 caps request bodies at 15 MiB, which limits OPML imports; blocks more private addresses for feeds.
- `OAUTH2_OIDC_DISCOVERY_ENDPOINT` takes the issuer, not a discovery URL (go-oidc discovers itself), despite its name.
- 2026-12-26, 2.3.7.1: `FETCHER_ALLOW_PRIVATE_NETWORKS=1` and `INTEGRATION_ALLOW_PRIVATE_NETWORKS=1`, so people can follow feeds of and save articles to other apps on the box (decided for this app; it overrides upstream's default). `FETCHER_ALLOW_PRIVATE_FEED_PROXY` stays off. On updates look for a narrower form (a list of hosts) in `internal/config/options.go`, and keep the metrics endpoint off: these switches open loopback too.
- Notifications: each person enters their own YouEye address under Settings → Integrations → Ntfy and ticks the feeds (the listing says how), so the manifest has no `notify:`. On updates compare `internal/integration/ntfy/ntfy.go` (JSON at the server's root, Bearer token), `internal/integration/integration.go` (both the person's and the feed's switch), and the names of the fields. Private addresses need `INTEGRATION_ALLOW_PRIVATE_NETWORKS`, which is set.
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is written by hand; Miniflux has none. On updates compare the routes in `internal/api/api.go` and the request structs in `internal/model` (feed, category, entry).
