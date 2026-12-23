# Maintaining Calibre-Web Automated (`calibre-web-automated`)

## Upstream
- Project: https://github.com/crocodilestick/Calibre-Web-Automated; image: `docker.io/crocodilestick/calibre-web-automated` (built by upstream, multi-arch index)
- Versions: semver tags (`v4.0.8`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/crocodilestick/Calibre-Web-Automated/releases

## Data that matters
- `/config` (Calibre-Web's `app.db`: users, the `oauthProvider` and `settings` tables that hold the sign-in setup), `/calibre-library` (the Calibre library, `metadata.db` and the books; media), `/cwa-book-ingest` (the import folder)
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/app.db` and hash the library folder)

## Updating
- Setup files do not run on update. The sign-in rows live in `app.db` and survive; check that the YouEye ID button still works and the recovery admin `_youeye` still exists.
- Every new container re-runs Calibre's post-install, so the first start after an update is slow (health timeout is 600 s).
- Keep `OAUTHLIB_INSECURE_TRANSPORT` (the OAuth back channel is plain HTTP on the app network).

## Gotchas and past incidents
- 2026-12-24: not on the household's Books folder (`folders:`), on purpose. It has one library in Calibre's own layout, and its import folder deletes what it takes, so books could only be copied in: two or more copies on the disk, and changes and deletions wouldn't follow. Household folders are for apps that read them in place; the listing says so and names Kavita. Look again only if upstream can read a folder in place.
- 2026-12-24: people add their own Calibre-Web password in YouEye (`api:`, `provision: manual`, scheme basic): there are no API keys, and OPDS takes the account's name and password (`cps/usermanagement.py verify_password`), also while password sign-in on the web page is off. Re-check on updates: that OPDS still takes it, that a new person may set a password on their profile page (role value 338 includes it), that `/opds/stats` answers 401 to a wrong one, and whether API keys arrived. YouEye sends the person's YouEye user name: an account that was matched by email under another name can't be used.
- The image creates `admin/admin123` on first start: `setup/install.yaml` renames it to `_youeye` with the generated password before the route exists. A new upstream default account would need the same treatment.
- Calibre-Web's password policy needs upper, lower, digit and a special character; the generated secret is 47 bytes of base64 and must contain no `:` (`cps.py -s user:password` splits on it).
- Admin follows YouEye ID's admin group at every sign-in, but OAuth-created admins get only the admin bit; new users get read, download and shelf rights (role value 338).
- Kobo sync, OPDS and KOReader sync cannot pass the YouEye gate, so the app installs with public access.
