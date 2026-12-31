# Maintaining FreshRSS (`freshrss`)

## Upstream
- Project: https://github.com/FreshRSS/FreshRSS; image: `docker.io/freshrss/freshrss` (built by upstream, the Debian image; the Alpine one lacks mod_auth_openidc, which the YouEye ID sign-in needs)
- Versions: semver (`1.31.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/FreshRSS/FreshRSS/releases

## Data that matters
- `/var/www/FreshRSS/data`: config, per-user folders with a SQLite database each (feeds, articles), `config-user.custom.php`; `/var/www/FreshRSS/extensions`: installed extensions. No shared database.
- Checks: `checks/snapshot.sh` (each person's feeds, categories, labels, starred and read articles and settings; the number of articles is shown, not compared: feeds are fetched every 30 minutes)

## Updating
- The install creates a default user `_youeye` (no password, nobody can sign in as it); FreshRSS treats its default user as an admin. Real users are created by HTTP-auth at their first visit, admins by the `freshrss_role` claim. Do not rename or drop it.
- `setup/url-change.yaml` runs `cli/reconfigure.php` when the box address changes (FreshRSS writes its base URL at install only).
- Keep `config-user.custom.php` at `mode: '0664'`: see the first gotcha.

## Gotchas and past incidents
- 2026-12-25: 1.31.1 has no database or settings migration (upstream removed its unused migration code; `data/applied_migrations.txt` still marks an installed copy, never delete it). The server now refuses an API password under 7 characters (before, only the page's form did), so the `hint` says so; `updatePassword`, which `setup/api-user.yaml` calls, has no such check. The image refuses to start with an odd `OIDC_ENABLED` value (`'1'` is right) or with both `OIDC_CLIENT_SECRET` and `OIDC_CLIENT_SECRET_FILE` set.
- 2026-12-24: per-person keys (`setup/api-user.yaml`) hand out the person's own sign-in value of the Google Reader API, built from their API password's hash as `p/api/greader.php` builds it. FreshRSS keeps no YouEye ID subject, so `config-user.custom.php` now stores it as `youeye_sub` in the settings of each account made by a YouEye ID sign-in; accounts older than 1.31.0.1 have none and add a key by hand. Re-check on updates: `authorizationToUser` (salt + user + `apiPasswordHash`), that `createUser` still includes `config-user.custom.php` with `$new_user_name` in reach, that an unknown setting survives a save, and that `user-info` answers 401 to a wrong value.
- Always: FreshRSS's entrypoint makes `data/` group-writable (0664) on every start. The engine rewrites the manifest's `files:` entry on each update and refuses when the mode on disk differs from the manifest's, so every update was refused until `mode: '0664'` was set.
- Always: `/run/apache2/.keep` is a manifest file because Incus mounts an empty tmpfs on `/run` and Apache needs its directory there.
- 2026-12: 1.31.0 stopped supporting feeds read from local files; feeds on private network addresses need an admin to allow them in the system settings (said in the release notes).
- 2026-12-25, 1.31.1.2 (same image): a link to wallabag (`setup/connect-wallabag.yaml`, `link: true`). It adds one `wallabagv2` entry to every person's `sharing` setting and keeps the address in `data/youeye-wallabag.txt`, from which `config-user.custom.php` gives new accounts the entry. It runs again after every update of either app, so it does nothing while the address is the same: an entry a person removed stays removed. On updates re-check `app/shares.php` (type `wallabagv2`) and that `sharing` is still a list in the user settings.
- 2026-12-31: AI agents (`agents.yaml`): `agents-guide.json` is written by hand from `p/api/greader.php` of 1.31.1;
  upstream has no guide. On updates compare that file: the calls, their values, and that a change still needs no `T`
  value.
