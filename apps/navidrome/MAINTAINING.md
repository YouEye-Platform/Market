# Maintaining Navidrome (`navidrome`)

## Upstream
- Project: https://github.com/navidrome/navidrome; image: `docker.io/navidrome/navidrome` (built by upstream)
- Versions: semver (`0.65.0`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/navidrome/navidrome/releases

## Data that matters
- `/data`: SQLite database (users, stars, play counts, ratings, playlists, shares), cache, and YouEye's `youeye-start.sh` and marker `/data/.youeye-admin-ready`
- `/music`: the music library (media folder)
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/data/navidrome.db`: row counts of user, playlist, annotation tables)

## Updating
- Navidrome has no OIDC (checked at 0.65.0). Its ExtAuth trusts a login header, so no `ND_EXTAUTH_*` is set at all; sharing stays at upstream's default.
- Passwords are stored reversibly encrypted, so no script can write one. `youeye-start.sh` (the container's `command:`) runs once: renames a household account `admin` to `admin-old` (data kept, references use the id), deletes the `InitialSetup` row if no `admin` exists, runs Navidrome once on 127.0.0.1:4599 at log level error with `DevAutoCreateAdminPassword` until `InitialSetup` is set (upstream logs that password at Warn), stops it, checks `admin` is an administrator, names it Administrator, then `exec /app/navidrome` without the password. With no user at all it exits, so no visitor is offered a first-admin page. Recovery: delete the marker and restart.
- Re-check on a bump: `server/initial_setup.go` (flag name and what it does), and that migrations read `InitialSetup` only to print a notice.
- Accounts made earlier by the header sign-in keep their data but have random passwords; the admin sets them in Settings, Users.

## Gotchas and past incidents
- 2026-11-30: 0.65.0 brought ten security fixes and six SQL migrations (album `birth_time`, `created_at` = first scan; per-library PID, old album PID kept for existing libraries); an update on a test box with data kept every row except the migrated fields.
- 2026-11-26: the own-login update kept stars, plays, ratings and playlists with the same ids and added `admin`.
