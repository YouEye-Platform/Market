# Maintaining Radicale (`radicale`)

## Upstream
- Project: https://github.com/Kozea/Radicale; image: `ghcr.io/kozea/radicale` (built by upstream, multi-arch index). Never `latest`: it is the nightly build; pin the release tag's digest.
- Versions: semver (3.9.4); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Kozea/Radicale/releases (and `CHANGELOG.md` in the repository)

## Data that matters
- `/var/lib/radicale`: `collections/` (calendars and address books as plain files), `users` (the htpasswd file, bcrypt, mode 0600) and `etc/config`.
- Checks: `checks/snapshot.sh` (hashes of every file under `/var/lib/radicale`, without Radicale's own cache and lock files).

## Updating
- Collections must be byte-identical afterwards, and the `users` file untouched. `command:` creates the htpasswd file only when it is missing, from stdin (the password is never in argv).
- `etc/config` is written by `files:` on every update (Radicale never edits it, so that is safe); it sits in `etc/` with `dir_mode: "0755"` because YouEye sets the file's folder to `dir_mode` and the volume root must stay writable for uid 1000.
- Auth is htpasswd with one household account `family` (DAV clients cannot use OIDC, and YouEye ID has no password grant); rights stay `owner_only`.

## Gotchas and past incidents
- Test data: a throw-away `probe` account (added with `htpasswd -i -B` and a new local password, removed afterwards) with calendars and an address book; compare the DAV reads and `checks/snapshot.sh`. Its collections stay as data for the next update.
- 2026-12-23, 3.9.4: files on the volume byte-identical after the update. A stored event with `INTERVAL=0` (3.9.3 accepted it) is skipped as a broken item: its own address answers 404 and calendars no longer list it; the file stays and the rest of the calendar is unaffected.
- 3.9.x logs a warning that the built-in server is for testing; it stays the upstream default (`[server] type = builtin`). The image carries cheroot and hypercorn since 3.9.4, unused.
- 3.9.4 refuses `htpasswd` entries that look like a hash it doesn't support, and bcrypt entries longer than 60 characters. Ours is a 60-character `$2y$` entry (`htpasswd -B`), which it accepts.
- The health check is `/.web/`, which answers 200 without sign-in; `/` only redirects.
- 3.9.4.1: `family_password` is also what Radicale hands other apps as its key (`api_key`), so Home Assistant's CalDAV integration can sign in as `family`. The same Radicale; nothing in the container changed.
