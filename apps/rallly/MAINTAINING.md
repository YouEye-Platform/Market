# Maintaining Rallly (`rallly`)

## Upstream
- Project: https://github.com/lukevella/rallly; image: `docker.io/lukevella/rallly` (built by upstream, multi-arch index); sidecar `s3`: `docker.io/rclone/rclone` running `rclone serve s3`
- Versions: semver (4.18.0); GitHub tags are `v4.18.0`, Docker tags `4.18.0`. Ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/lukevella/rallly/releases

## Data that matters
- The shared PostgreSQL holds all of Rallly's state (polls, votes, users). The `s3` sidecar's `/data` holds uploads (profile pictures, space logos); the bucket is the directory `rallly`, objects are plain files.
- Checks: none beyond the generic checks. A snapshot could read the shared PostgreSQL database read-only and hash the files under the sidecar's `/data`.

## Updating
- `command:` replaces the image's `docker-start.sh` with the same steps plus `exec` (the script runs node without `exec`, which would leave `/bin/sh` as PID 1 and every stop would time out). On an update, re-read `scripts/docker-start.sh` (and `apps/web/Dockerfile`) at the new tag and keep `command:` in step: `./node_modules/.bin/prisma migrate deploy`, then node.
- `command:` also runs `YOUEYE_FIRST_ADMIN_SQL` in a loop until an admin exists: the earliest YouEye ID account (provider `oidc`, not guest or banned) becomes admin. Rallly's own path is only `INITIAL_ADMIN_EMAIL`, and it requests no groups claim.
- Uploads go through Rallly (`/api/storage/...`), so the sidecar stays on the app network; the S3 keys are given to rclone as env (`RCLONE_AUTH_KEY`), not argv.

## Gotchas and past incidents
- 2026-11-24: the free edition allows one account: a second user shows "exceeded the limits of your license". A paid key lifts it; the manifest leaves the check untouched, and the listing says so. Guests still vote by link.
- Garage (upstream's own bundled store) cannot run: its image has no shell, which every YouEye container needs. That is why the store is rclone.
- A box that had an earlier build of the app without the `s3` sidecar cannot update to it (a new container): reinstall; this only concerned test boxes.
- `SUPPORT_EMAIL` is required and must be an email; `command:` swaps in the box's mail sender when there is one. SMTP was not tested on a test box.
- 2026-12-10 (4.17.2.1): rclone 1.76.0 → 1.76.1 (security and bug-fix patch; serve s3 fixes a copy from an empty bucket reading the serve root, and multipart InvalidPart). Image config unchanged. Helper-only updates add a fourth part to the version; the next Rallly release goes back to its own tag.
- 2026-12-10 (4.17.2.1): `requires: {youeye: ">=0.6.24"}` added under the same version: the database holds citext and pgcrypto, and an engine before 0.6.24 refuses the update of an app whose database holds extensions; a 0.6.23 box now lists the update as needing 0.6.24. Drop it once no box runs below 0.6.24.
- 2026-12-15 (4.18.0): upstream's start script calls the image's own Prisma CLI (`./node_modules/.bin/prisma`) instead of `npx prisma` (which fetched from the npm registry at start), and the image sets `CHECKPOINT_DISABLE=1`; `command:` follows for both the migration and the first-admin loop. 12 migrations at first start, two touching data: polls with timed options and no time zone get `floating = true`, and `accounts.access_token`/`refresh_token` are cleared (sign-in unaffected). The press kit's `voting.png` and `review-results.png` changed with the rebuilt pages (the latter now shows the host's poll Overview).
- 2026-12-15 (4.18.0): tested as an update with seeded data (polls with a time zone, floating times and all-day; guest votes, comments, an avatar): every 4.17 row kept, `floating` set only on the timed poll without a time zone, tokens cleared, CSV export prefixes `=1+1` with `'`. First sign-in now stops on YouEye ID's consent page (Continue); the 4.18 vote page's submit button is "Confirm" and its radios need focus + Space in Playwright. The finished first-admin loop leaves one zombie `sh` under node (node does not reap it; harmless, same since 4.17.2).
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, the API is off on self-hosted copies. Check again when an update changes the API.
