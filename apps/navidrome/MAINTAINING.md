# Maintaining Navidrome (`navidrome`)

## Upstream
- Project: https://github.com/navidrome/navidrome; image: `docker.io/navidrome/navidrome` (built by upstream)
- Versions: semver (`0.66.0`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/navidrome/navidrome/releases

## Data that matters
- `/data`: SQLite database (users, stars, play counts, ratings, playlists, shares), cache, and YouEye's `youeye-start.sh` and marker `/data/.youeye-admin-ready`
- `/music`: the music library (media folder)
- Checks: `checks/snapshot.sh` (the rows of `/data/navidrome.db`; tables that a start-up scan or a sign-in rewrites are shown, not compared)

## Updating
- Navidrome has no OIDC of its own (checked at 0.66.0; since then the separate OIDC Login plugin can add a sign-in button, not shipped here). Its ExtAuth trusts a login header, so no `ND_EXTAUTH_*` is set at all; sharing stays at upstream's default.
- Passwords are stored reversibly encrypted, so no script can write one. `youeye-start.sh` (the container's `command:`) runs once: renames a household account `admin` to `admin-old` (data kept, references use the id), deletes the `InitialSetup` row if no `admin` exists, runs Navidrome once on 127.0.0.1:4599 at log level error with `DevAutoCreateAdminPassword` until `InitialSetup` is set (upstream logs that password at Warn), stops it, checks `admin` is an administrator, names it Administrator, then `exec /app/navidrome` without the password. With no user at all it exits, so no visitor is offered a first-admin page. Recovery: delete the marker and restart.
- Re-check on a bump: `server/initial_setup.go` (flag name and what it does), and that migrations read `InitialSetup` only to print a notice.
- Accounts made earlier by the header sign-in keep their data but have random passwords; the admin sets them in Settings, Users.

- `setup/connect-audiomuse-ai.yaml` (connection to AudioMuse-AI) downloads AudioMuse-AI's plugin (`audiomuseai.ndp`, pinned by its checksum) to `/data/plugins`, finds it with `POST /api/plugin/rescan`, and writes its settings and turns it on with `PUT /api/plugin/audiomuseai` as `admin`. When AudioMuse-AI or Navidrome moves on, look for a newer plugin release, move the pin and test Instant Mix; an installed copy gets the new file when the connection is made again. `ND_AGENTS` is upstream's default list with the plugin first: compare the default (`conf/configuration.go`) on a bump.
- `api_key` is the admin password: AudioMuse-AI signs in with it. The first release with it is 0.66.0.2.

## Gotchas and past incidents
- 2026-12-23: 0.66.0.1 adds the library "Household music" (`/household/music`, read-only) once, from `youeye-start.sh` by SQL while Navidrome is off; the property row `YouEyeHouseholdMusic` remembers it, so one an admin deletes stays deleted. Re-check the `library` and `user_library` columns on a bump.
- 2026-12-23: 0.66.0 brought nine security fixes and ten migrations. One rewrites every date column from text to Unix milliseconds (UTC), so a snapshot from before 0.66.0 differs from one after it in every table with a date: compare the instants, not the text. Upstream recommends a full scan afterwards; it is optional and the update doesn't start one. Versions before 0.66.0 can't read the converted database.
- 2026-11-30: 0.65.0 brought ten security fixes and six SQL migrations (album `birth_time`, `created_at` = first scan; per-library PID, old album PID kept for existing libraries); an update on a test box with data kept every row except the migrated fields.
- 2026-11-26: the own-login update kept stars, plays, ratings and playlists with the same ids and added `admin`.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, Navidrome reads its API key only from the address (`?apiKey=`), and YouEye sends keys only in a header. Check again when an update changes the API.
