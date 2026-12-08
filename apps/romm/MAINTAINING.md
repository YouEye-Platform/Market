# Maintaining RomM (`romm`)

## Upstream
- Project: https://github.com/rommapp/romm; image: `docker.io/rommapp/romm` (built by upstream, multi-arch index)
- Versions: semver tags (`5.4.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/rommapp/romm/releases

## Data that matters
- `/romm` (one volume, media: library, resources and covers, assets such as saves and states, `config.yml`), `/redis-data` (the internal Valkey's dump: sessions and task history)
- Database: the shared YouEye PostgreSQL (`database: postgres`), user and database `romm`; about 146 alembic migrations on first start
- Checks: `checks/snapshot.sh` (the PostgreSQL database with `alembic_version` and `audit_events` shown, not compared; hashes of `/romm/library` and `/romm/assets`)

## Updating
- Keep `ROMM_AUTH_SECRET_KEY` generated and set: without it everyone is signed out at every start.
- Migrations run at start; health (`/api/heartbeat`) reads the database, so a 2xx means nginx, gunicorn and PostgreSQL are up.
- Check the image's init system on every bump. Since 5.5.0 its s6-overlay must be PID 1: `command: [/init]` with the entrypoint as `S6_STAGE2_HOOK` (5.5.1 also makes `/run` world-writable so s6 boots without capabilities).
- RomM's own migrations add `pg_trgm` to its database. Before YouEye 0.6.24 the engine refuses the update of an installed copy whose database holds an extension (`dedicated-ownership-unproven`), so 5.5.x says `requires: {youeye: ">=0.6.24"}`: older boxes list it as needing 0.6.24, keep 5.4.1 and are offered no update. Keep it on every later version: no older YouEye can update this database.

## Gotchas and past incidents
- 2026-11-24: the image's entrypoint turns every `*_FILE` env into a value, so YouEye's `SSL_CERT_FILE` (the 220 KB trust bundle) became an environment value too long to exec and RomM never started. The `command:` runs the entrypoint under `env -u SSL_CERT_FILE`.
- While RomM has no admin, `POST /api/users` creates any account without authentication and the setup wizard is open, so `setup/install.yaml` creates `_youeye_admin` first. It sends a dummy Basic `Authorization` header because RomM's CSRF check refuses every cookie-less POST otherwise.
- YouEye ID: admin from the `groups` claim (`OIDC_ROLE_ADMIN`), everyone else a user (`OIDC_ROLE_VIEWER: '*'`), so no admitted person is refused.
