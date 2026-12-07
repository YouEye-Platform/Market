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
- Check that flights and roles are unchanged after the update.

## Gotchas and past incidents
- 2026-12-01: the owner is made by `POST /api/users/setup`, a SvelteKit form post: it needs an `Origin` equal to `ORIGIN` and success is HTTP 303 with a JSON body (no Location header). Recovery: `airtrail-admin reset-password` in the container.
- The first start loads about 86,000 airports, airlines and aircraft from GitHub (needs the internet) and takes minutes, mostly the image pull.
- `OAUTH_ALLOW_INSECURE_HTTP` is needed because YouEye ID's issuer is http on the app network. Map tiles (OpenFreeMap) load in the browser; AeroDataBox, Planespotters and OpenAIP are optional and set by an admin.
