# Maintaining FreshRSS (`freshrss`)

## Upstream
- Project: https://github.com/FreshRSS/FreshRSS; image: `docker.io/freshrss/freshrss` (built by upstream, the Debian image; the Alpine one lacks mod_auth_openidc, which the YouEye ID sign-in needs)
- Versions: semver (`1.31.0`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/FreshRSS/FreshRSS/releases

## Data that matters
- `/var/www/FreshRSS/data`: config, per-user folders with a SQLite database each (feeds, articles), `config-user.custom.php`; `/var/www/FreshRSS/extensions`: installed extensions. No shared database.
- Checks: none beyond the generic checks (a snapshot would read each user's SQLite file under `/var/www/FreshRSS/data/users/`)

## Updating
- The install creates a default user `_youeye` (no password, nobody can sign in as it); FreshRSS treats its default user as an admin. Real users are created by HTTP-auth at their first visit, admins by the `freshrss_role` claim. Do not rename or drop it.
- `setup/url-change.yaml` runs `cli/reconfigure.php` when the box address changes (FreshRSS writes its base URL at install only).
- Keep `config-user.custom.php` at `mode: '0664'`: see the first gotcha.

## Gotchas and past incidents
- Always: FreshRSS's entrypoint makes `data/` group-writable (0664) on every start. The engine rewrites the manifest's `files:` entry on each update and refuses when the mode on disk differs from the manifest's, so every update was refused until `mode: '0664'` was set.
- Always: `/run/apache2/.keep` is a manifest file because Incus mounts an empty tmpfs on `/run` and Apache needs its directory there.
- 2026-12: 1.31.0 stopped supporting feeds read from local files; feeds on private network addresses need an admin to allow them in the system settings (said in the release notes).
