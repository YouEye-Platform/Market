# Maintaining AirTrail (`airtrail`)

## Upstream
- Project: https://github.com/johanohly/AirTrail; image: `docker.io/johly/airtrail` (built by upstream, multi-arch OCI index)
- Versions: semver with a `v` tag prefix (v3.14.0); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/johanohly/AirTrail/releases

## Data that matters
- The shared PostgreSQL holds everything except uploaded airline icons in `/app/uploads`. No Redis.
- Checks: none beyond the generic checks. A snapshot could read the shared PostgreSQL database read-only (flights, users) and hash `/app/uploads`.

## Updating
- `entrypoint.sh` runs as root, chowns `UPLOAD_LOCATION`, re-executes as uid 1000 with `setpriv`, applies the SQL migrations and `exec node ./build`. Migrations create the trusted extension `unaccent`.
- The role mapping (rule: userinfo `groups` contains `admin` gives Administrator, evaluated at every OAuth login) lives only in the database. `setup/install.yaml` writes it at install through the image's own `pg` module; an update does not rewrite it. If a release changes the table (`oauth-role-mapping.ts`, RBAC since 3.12), an installed copy needs the rows fixed by hand.
- Check that flights and roles are unchanged after the update. A test with real data: tracks, a date-limited share and an uploaded airline icon cover what recent migrations touched.
- `OAUTH_ROLE_MAPPING_MODE`, `OAUTH_ROLE_CLAIM`, `OAUTH_ROLE_MAPPINGS` (3.15.0) would write the mapping from the environment at every start and replace an administrator's own rules: leave them unset while the install's database rule does the job.

## Gotchas and past incidents
- 2026-12-01: the owner is made by `POST /api/users/setup`, a SvelteKit form post: it needs an `Origin` equal to `ORIGIN` and success is HTTP 303 with a JSON body (no Location header). Recovery: `airtrail-admin reset-password` in the container.
- The first start loads about 86,000 airports, airlines and aircraft from GitHub (needs the internet) and takes minutes, mostly the image pull.
- `OAUTH_ALLOW_INSECURE_HTTP` is needed because YouEye ID's issuer is http on the app network. Map tiles (OpenFreeMap) load in the browser; AeroDataBox, Planespotters and OpenAIP are optional and set by an admin.
- 2026-12-14, 3.15.0: the update bot stopped only because dev held a comment-only manifest commit main lacked (it went to main with the update). Five additive migrations; date-limited shares become `flight_selection` custom; flight track distances are measured in the background after the first start (log "Measured the flown distance of N flight tracks"). `/api/users/setup` now refuses once any user exists (400 "AirTrail is already set up"); the install still makes the owner. Uploads are served with a sandboxing CSP. The app's update restarts it once (second start: "No pending migrations").
- 3.15.1 has the same database schema and entrypoint as 3.15.0. The first start retries a failed reference data download in the background. Browser sign-in cookies still work on the app's own pages and are ignored on cross-origin API, MCP and OAuth token routes.
- 2026-12-25, 3.16.0: three additive migrations (runway columns, `oauth_client.approved`, `user_recap`). Public shares number their flights 1, 2, … instead of sending database ids: check it as a visitor with `/share/<slug>/__data.json`. The airport map data moved to `/airport-overlay.pmtiles`, linked from `build/client`: `/airport-overlay.pmtiles` must answer a range request with 206. The key code and the role-mapping tables are unchanged since 3.15.1.
- 2026-12-24, 3.15.1.1: per-person API keys (`setup/api-user.yaml`, YouEye 0.11.0). AirTrail makes a key only for the signed-in person, so the recipe writes the `api_key` row the way `createApiKey` does. On updates re-check `src/lib/server/utils/auth.ts` (`createApiKey`), `hashSha256` in `utils/hash.ts` (base64 SHA-256), the table's columns, the scope names in `src/lib/api/v1/scopes.ts`, `"user".oauth_id` as the YouEye ID subject, `/api/v1/me`, and the words in the hint.
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is `src/lib/api/v1/openapi.yaml` of our tag as JSON, with clearer summaries (the app serves it at `/api/v1/openapi.yaml`, as YAML only). On updates compare that file and `src/routes/api/v1`.
