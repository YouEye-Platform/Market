# Maintaining Wallos (`wallos`)

## Upstream
- Project: https://github.com/ellite/Wallos; image: `docker.io/bellamy/wallos` (built by upstream, multi-arch index)
- Versions: semver (5.13.1); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/ellite/Wallos/releases

## Data that matters
- `/var/www/html/db`: the SQLite database `wallos.db`. `/var/www/html/images/uploads/logos`: uploaded and searched logos and avatars. `startup.sh` chmods both at every start, so there is no `files:` on them.
- Checks: none beyond the generic checks. A snapshot would read the SQLite file `/var/www/html/db/wallos.db` (table row counts).

## Updating
- Migrations run at start, before nginx (since 5.12). Compare every table row for row; a migration that rebuilds a table must keep ids (5.13.1 rebuilt `user` with AUTOINCREMENT and added `ical_token`; everyone signs in again once).
- Wallos' admin is user id 1 only. `setup/install.yaml` registers `admin` and adds exactly `id.youeye:3002` to the admin's SSRF allowlist in the database (not via `SSRF_ALLOWLIST`, which would replace the admin's own list). Check on update that the guard still accepts that entry, or YouEye ID sign-in breaks.
- `sso.callback` is `/`, not `/index.php`: Wallos sends it as `post_logout_redirect_uri` and YouEye ID accepts only the app root.

## Gotchas and past incidents
- 2026-11-24: a transient "database is locked" within a minute of the first start (startup jobs); a retry is fine.
- Registration closes after the install's first account (upstream default); password login stays on because the admin needs it.
- No `ai:` block: Wallos keeps AI settings per user in its database.
