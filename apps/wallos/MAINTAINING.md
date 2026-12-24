# Maintaining Wallos (`wallos`)

## Upstream
- Project: https://github.com/ellite/Wallos; image: `docker.io/bellamy/wallos` (built by upstream, multi-arch index)
- Versions: semver (5.13.1); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/ellite/Wallos/releases

## Data that matters
- `/var/www/html/db`: the SQLite database `wallos.db`. `/var/www/html/images/uploads/logos`: uploaded and searched logos and avatars. `startup.sh` chmods both at every start, so there is no `files:` on them.
- Checks: `checks/snapshot.sh` (the SQLite database `/var/www/html/db/wallos.db`, rows hashed per table, and the logos folder).

## Updating
- Migrations run at start, before nginx (since 5.12). Compare every table row for row; a migration that rebuilds a table must keep ids (5.13.1 rebuilt `user` with AUTOINCREMENT and added `ical_token`; everyone signs in again once).
- Wallos' admin is user id 1 only. `setup/install.yaml` registers `admin` and adds exactly `id.youeye:3002` to the admin's SSRF allowlist in the database (not via `SSRF_ALLOWLIST`, which would replace the admin's own list). Check on update that the guard still accepts that entry, or YouEye ID sign-in breaks.
- `sso.callback` is `/`, not `/index.php`: Wallos sends it as `post_logout_redirect_uri` and YouEye ID accepts only the app root.

## Gotchas and past incidents
- 2026-11-24: a transient "database is locked" within a minute of the first start (startup jobs); a retry is fine. The same happens when two people save (or sign in for the first time) at the same instant, seen on 6.1.0 and 6.2.0: one save is refused with that message, or one person gets no account until they sign in again; nothing is left half made. Checks work one person at a time.
- Registration closes after the install's first account (upstream default); password login stays on because the admin needs it.
- No `ai:` block: Wallos keeps AI settings per user in its database.
- 2026-12-10, 6.0.1: four migrations at start (000075–000078): `subscriptions.anchor_date` (the billing day for month-end renewals), a new `app_sign_in_codes` table (mobile-app sign-in), "No category" dropped from subscriptions that have another category (the primary category moves to the next), and `total_yearly_cost` deduplicated per user and day (the image's crontab was installed twice before 6.0.1, so every job ran twice). The crontab moved to `/etc/wallos/cronjobs`. A snapshot comparison shows `subscriptions`, `subscription_categories` and `total_yearly_cost` changed for this update only.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, Wallos reads its API key only from the address, and YouEye sends keys only in a header. Check again when an update changes the API.
- 2026-12-24, 6.2.0: no migrations. Registration moved to `includes/register_user.php`, shared by `/registration.php` (what `setup/install.yaml` posts) and the new `/api/users/register.php`, which needs no key: like the page it takes the first account of an empty server, later ones only while registrations are open. It now refuses an unknown or missing `main_currency`. On update check that it answers `registration_closed`. API keys: still none for YouEye; the `X-API-Key` header works only on the endpoints that go through `includes/api_bridge.php` (mostly changes), while reading subscriptions, settings or the account takes the key only as a parameter.
