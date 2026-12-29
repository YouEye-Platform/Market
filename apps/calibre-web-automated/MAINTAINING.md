# Maintaining Calibre-Web Automated (`calibre-web-automated`)

## Upstream
- Project: https://github.com/crocodilestick/Calibre-Web-Automated; image: `docker.io/crocodilestick/calibre-web-automated` (built by upstream, multi-arch index)
- Versions: semver tags (`v5.0.0`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/crocodilestick/Calibre-Web-Automated/releases, and https://calibre-web-automated.org/docs/start/upgrading/ for a major version

## Data that matters
- `/config` (Calibre-Web's `app.db`: users, the `oauthProvider` and `settings` tables that hold the sign-in setup), `/calibre-library` (the Calibre library, `metadata.db` and the books; media), `/cwa-book-ingest` (the import folder). Since 5.0 `/config/originals` is a second import folder that copies and never deletes
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/app.db` and hash the library folder)

## Updating
- Setup files do not run on update. The sign-in rows live in `app.db` and survive; check that the YouEye ID button still works and the recovery admin `_youeye` still exists.
- Migrations add columns and tables to `app.db` and `cwa.db` (checked for 4.0.8 → 5.0.0). That one also turned `settings.schedule_metadata_backup` on, once, and dropped `cwa_settings.kindle_epub_fixer_aggressive` (a setting upstream removed); every other old value stayed. To check one, compare every old column's values before and after: a hash of whole rows always differs.
- **Each person's key** (`setup/api-user.yaml`) writes a sync password into the app's own database. Re-read at every update: `cps/progress_syncing/sync_password.py` (`add_sync_password`, `ALPHABET`, `LENGTH`, `_stored_form`, `verify_sync_password`), `cps/progress_syncing/models.py` (`KOSyncAppPassword`), `cps/usermanagement.py` (`_check_password`, `_sync_password_matches`), `cps/progress_syncing/settings.py` (`koreader_sync_enabled` in `cwa.db`'s `cwa_settings`) and the `OAuth` table in `cps/ub.py` (`flask_dance_oauth`: `provider` is the id of the `generic` row in `oauthProvider`, `provider_user_id` the YouEye ID subject). Then make a key for two people and open `/opds/shelfindex` with each.
- The setup files run `s6-setuidgid`, `python3` and `sqlite3` inside the container. Since 5.0 the image starts with tini and its own supervisor and only keeps s6 as a fallback, "planned for removal": when `/command/s6-setuidgid` goes, use `setpriv --reuid=abc --regid=abc --init-groups`.
- Keep `OAUTHLIB_INSECURE_TRANSPORT` (the OAuth back channel is plain HTTP on the app network).

## Gotchas and past incidents
- 2026-12-24: not on the household's Books folder (`folders:`), on purpose. It has one library in Calibre's own layout, and its import folder deletes what it takes, so books could only be copied in: two or more copies on the disk, and changes and deletions wouldn't follow. Household folders are for apps that read them in place; the listing says so and names Kavita. Look again only if upstream can read a folder in place.
- 2026-12-30 (5.0.0): a new web app replaced the classic pages. `/me`, `/ajax/...`, `/admin/view` and `POST /login` are gone; who is signed in is `/api/v1/auth/me`. The JSON API takes only the browser's session, so the tools stay on OPDS.
- 2026-12-30 (5.0.0): a person can't set a first password any more (`cps/api/profile.py` asks for the current one, and an account made by YouEye ID has none), so the old hint "set a password on your profile" stopped working and YouEye makes a sync password instead. Passwords set on 4.x still open OPDS.
- 2026-12-30 (5.0.0): the image's entrypoint changed from `/init` (s6) to `/usr/local/bin/cwa-entrypoint` (tini and the app's own supervisor). An update keeps the old image's start command unless the manifest has a `command:`, so ours names the image's entrypoint: compare it with the `ENTRYPOINT` in the Dockerfile at every update. Without it the updated copy ran on the s6 fallback while a fresh install did not.
- 2026-12-30: sync passwords work only while the server-wide switch "KOReader sync" is on. Upstream ships it off; `setup/install.yaml` turns it on. On a copy installed before 5.0.0 an admin turns it on once, and until then the key recipe fails with a sentence that says so: a person's key must not change a setting for everyone.
- The image creates `admin/admin123` on first start: `setup/install.yaml` renames it to `_youeye` with the generated password before the route exists. A new upstream default account would need the same treatment.
- Calibre-Web's password policy needs upper, lower, digit and a special character; the generated secret is 47 bytes of base64 and must contain no `:` (`cps.py -s user:password` splits on it).
- Admin follows YouEye ID's admin group at every sign-in, but OAuth-created admins get only the admin bit (no Read or Download button until they tick those rights for themselves in Settings → Users; the listing says so); new users get read, download and shelf rights (role value 338). An admin that matches a YouEye ID account only by name is refused by 5.0 unless group management is on or standard sign-in is off; `setup/sso.yaml` sets both.
- Kobo sync, OPDS and KOReader sync cannot pass the YouEye gate, so the app installs with public access.
