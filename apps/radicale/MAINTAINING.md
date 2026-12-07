# Maintaining Radicale (`radicale`)

## Upstream
- Project: https://github.com/Kozea/Radicale; image: `ghcr.io/kozea/radicale` (built by upstream, multi-arch index). Never `latest`: it is the nightly build; pin the release tag's digest.
- Versions: semver (3.9.3); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Kozea/Radicale/releases (and `CHANGELOG.md` in the repository)

## Data that matters
- `/var/lib/radicale`: `collections/` (calendars and address books as plain files), `users` (the htpasswd file, bcrypt, mode 0600) and `etc/config`.
- Checks: none beyond the generic checks. A snapshot could hash the files under `/var/lib/radicale/collections` and compare the DAV listing of a probe account.

## Updating
- Collections must be byte-identical afterwards, and the `users` file untouched. `command:` creates the htpasswd file only when it is missing, from stdin (the password is never in argv).
- `etc/config` is written by `files:` on every update (Radicale never edits it, so that is safe); it sits in `etc/` with `dir_mode: "0755"` because YouEye sets the file's folder to `dir_mode` and the volume root must stay writable for uid 1000.
- Auth is htpasswd with one household account `family` (DAV clients cannot use OIDC, and YouEye ID has no password grant); rights stay `owner_only`.

## Gotchas and past incidents
- 2026-12-05: the 3.9.3 update was tested with a throw-away `probe` account (a calendar with recurring and non-ASCII events and a to-do, an address book), removed afterwards while its collections stayed as data for the next update. For the next update add `probe` again with `htpasswd -i -B` (a new local password) and compare the DAV reads and file hashes.
- 3.9.x logs a warning that the built-in server is for testing; it stays the upstream default (the image has no cheroot or hypercorn).
- The health check is `/.web/`, which answers 200 without sign-in; `/` only redirects.
