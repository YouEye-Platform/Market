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
- 2026-12-27, 6.2.1 (security release): no migrations. A change of email address, a new API key (page and API) and two-factor sign-in on or off now need the current Wallos password (`includes/local_password.php`). Accounts made through YouEye ID have none (`user.local_password_set` 0) and get "Your password is managed by your identity provider." until they set one with "Reset password" (shown when mail works). A person's own mail server on a private address needs the allowlist and `allow_standard_users_local_webhooks`; the box's mail (reset and verification jobs) doesn't go through that check. The OIDC guard (`validate_oidc_endpoint_url`) still takes `id.youeye:3002`.
- 2026-12-27: the update test failed on a table `notifications` that appeared with the update. It is no part of the update: the first start drops it, each later start makes it again, empty. `checks/snapshot.sh` leaves it out.
- 2026-12-27, sign-out right after a sign-in: Wallos preloads all its pages once per tab, and each opens a database read (`includes/checkuser.php`) before it waits for the session. A sign-out in that second holds the session and waits for the database, gives up after 5 seconds with "database is locked" and leaves the person signed in; the next click works. Same code in 6.2.0 and 6.2.1. Tests: wait for the preload before signing out.
- Notifications (`notify:`, YouEye 0.14.0): people paste their own YouEye address into Wallos; `setup/notify.yaml` adds YouEye's `host:port` to the Webhook Allowlist and turns on "Allow standard users to use the Webhook Allowlist" through the admin API. On updates compare `includes/ssrf_helper.php` (is the switch still needed?), `api/users/login.php`, `api/admin/get_admin_settings.php` and `set_admin_settings.php`, and `endpoints/notifications/savegotifynotifications.php`: once it takes an empty server, the instance Gotify server can carry the address and people enter only their token.
