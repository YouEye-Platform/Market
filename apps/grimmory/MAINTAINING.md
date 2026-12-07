# Maintaining Grimmory (`grimmory`)

## Upstream
- Project: https://github.com/grimmory-tools/grimmory; image: `ghcr.io/grimmory-tools/grimmory` (built by upstream; the same index is on Docker Hub as `grimmory/grimmory`)
- Versions: semver tags (`v3.5.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/grimmory-tools/grimmory/releases

## Data that matters
- `/app/data` (covers, pictures, fonts, metadata backups, caches), `/books` (library folder, media), `/bookdrop` (watched import folder, media)
- Database: a MariaDB sidecar (`/var/lib/mysql`); MariaDB is the only database upstream supports. Flyway creates and migrates the schema (about 150 migrations on first start); the JWT secret is generated into the database.
- Checks: none beyond the generic checks (a snapshot would read the MariaDB tables and hash `/books`)

## Updating
- Flyway migrates the database at start; health (`/api/v1/healthcheck`) answers only after that, so allow a long first start.
- The MariaDB image stays on the 11.4 LTS line; `MARIADB_AUTO_UPGRADE` handles system-table upgrades.
- Keep the main `command:`: it waits for the sidecar's port 3306 (at most 180 s) and then `exec`s the image's entrypoint and command, so java stays PID 1 and stops on SIGTERM. Re-read the image's `entrypoint.sh` and CMD on each update and keep the command in step.

## Gotchas and past incidents
- 2026-12-01: while no user exists the web app sends every visitor to `/setup`, which makes that visitor the administrator. `setup/install.yaml` creates `admin` with the generated password first (a 403 there means someone already made a user and fails the install).
- YouEye ID sign-in is not possible yet: the web app fetches the issuer's discovery document from the browser and the backend requires the token's `iss` to equal it, which YouEye ID's issuer does not allow. Re-check on each update whether upstream or the platform changed this; the app-format notes in the manifest comments say what a setup file would write.
- Header sign-in (`REMOTE_AUTH_*`) stays off. OPDS, Kobo and KOReader use their own credentials, so public access matters.
