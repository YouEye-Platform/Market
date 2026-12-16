# Maintaining Pingvin Share X (`pingvin-share`)

## Upstream
- Project: https://github.com/smp46/pingvin-share-x (a maintained fork of Pingvin Share); image: `docker.io/smp46/pingvin-share-x` (built by the fork, multi-arch index)
- Versions: semver tags (`v2.2.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/smp46/pingvin-share-x/releases

## Data that matters
- `/opt/app/backend/data` (SQLite `pingvin-share.db` and `uploads/`), `/opt/app/frontend/public/img` (logo and pictures), `/opt/app/config` (the config files YouEye writes)
- Checks: `checks/snapshot.sh` (the SQLite database, with `Config` and `_prisma_migrations` shown, not compared; hashes of `uploads`)

## Updating
- `config.yaml` is built before every start by `/opt/app/config/youeye-config.mjs` (run as root by `command:`) from `youeye-base.yaml`, `youeye-init-user.yaml` and, while sign-in is on, `youeye-oidc.yaml` (written by `setup/sso.yaml`). It never appends: a second `oauth:` key makes Pingvin silently drop the whole file.
- Pingvin refuses config changes from its admin UI while `CONFIG_FILE` is set.
- The `files:` are written again on update; the OIDC file is not, so sign-in survives. Check the snapshot (data identical) and both sign-ins after an update.

## Gotchas and past incidents
- Up to 2.1.1: the config volume root was mode 0700 and Pingvin (uid 100) could not read `config.yaml`, so it ran with no config at all: no `appUrl`, no admin (the first sign-up became admin), no YouEye ID. Fixed in 2.2.0 with `dir_mode: '0711'`; keep it.
- 2026-11-30: `initUser` is added only while no admin and no `admin@example.invalid` exists, because upstream `migrateInitUser` skips it only when exactly one admin exists; with a second admin it recreates the user, hits the unique e-mail and stops.
- No automatic link by e-mail: a local account links YouEye ID from My account. Sign-up and password login stay as upstream ships them.
- The init script needs the image's non-root `caddy` account (uid 100, `PUID`) so the entrypoint's `adduser` never prompts for a password.
- 2026-12-16, 2.3.0: Prisma adds `Share.legacyS3Keys` and marks existing S3 shares so their object keys still use filenames. New S3 shares use file IDs. When comparing the 2.2.1 to 2.3.0 snapshots, project the `Share` rows onto their old columns and check the new flag separately. The entrypoint also adds missing web app icons to the images volume.
