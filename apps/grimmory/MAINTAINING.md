# Maintaining Grimmory (`grimmory`)

## Upstream
- Project: https://github.com/grimmory-tools/grimmory; image: `ghcr.io/grimmory-tools/grimmory` (built by upstream; the same index is on Docker Hub as `grimmory/grimmory`)
- Versions: semver tags (`v3.6.0`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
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
- 2026-12-24: people add an OPDS user's password in YouEye (`api:`, `provision: manual`, scheme basic). Grimmory's main API takes only the web app's short-lived token, and the Komga API is marked for removal, so OPDS is the one way in that lasts. Re-check on updates: whether real API keys arrived (then use them), Settings → OPDS → Add User (`OpdsUserV2Service`), the OPDS Server switch (off by default, 403 while off, `OpdsEnabledInterceptor`), and that `/api/v1/opds` answers 401 to a wrong password. YouEye sends the person's YouEye user name, so the OPDS user must have the same name.
- 2026-12-01: while no user exists the web app sends every visitor to `/setup`, which makes that visitor the administrator. `setup/install.yaml` creates `admin` with the generated password first (a 403 there means someone already made a user and fails the install).
- YouEye ID sign-in is not possible yet: the web app fetches the issuer's discovery document from the browser and the backend requires the token's `iss` to equal it, which YouEye ID's issuer does not allow. Re-check on each update whether upstream or the platform changed this; the app-format notes in the manifest comments say what a setup file would write.
- Header sign-in (`REMOTE_AUTH_*`) stays off. OPDS, Kobo and KOReader use their own credentials, so public access matters.
- 2026-12-13 (3.6.0): the update bot handed the update over only because dev held a comment-only commit main lacked; both lanes now carry the same `apps/grimmory`. 3.6.0 adds Flyway V149 (drops the Kobo/KOReader two-way sync switches) and V150 (Douban columns), and a start-up migration that stores refresh tokens by their JWT ID (sessions survive). The screenshots and logo come from grimmory-docs and the repo's `assets/logo.svg`: both changed for 3.6.0, so check them on every minor release.
- 2026-12-21 (3.7.0): a security release (nine advisories on library access checks, cover CSP, a rename path traversal). No new Flyway migration (still V150), no new start-up migration, the same image config. The update bot could not test it: its box installed a stale 3.5.1 baseline (runner issue). Logo and grimmory-docs screenshots unchanged since 3.6.0.
