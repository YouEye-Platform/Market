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
- Notifications (`notify.inbox`, YouEye 0.14.0): YouEye reads `/api/notifications` with each person's token (scope `me.read`). On updates compare `NotificationKind` in `backend/models/notification.py` and the values in `frontend/src/v2/utils/notifications`: a new kind of RomM's own has no title and is left out until it is listed in `titles:`.

## Gotchas and past incidents
- 2026-12-24: per-person keys (`setup/api-user.yaml`) are RomM client tokens made with RomM's own Python code in its container (`/src/.venv`, `/backend`). Re-check on updates: `models/client_token.py`, `db_client_token_handler.add_token`, `auth_handler.generate_client_token` and `hash_client_token`, `User.oidc_sub`, the scope names in `handler/auth/constants.py`, that a token may delete itself (`DELETE /api/client-tokens/{id}`), and that `/api/users/me` answers 401 to a wrong one. RomM allows 25 tokens a person.
- 2026-11-24: the image's entrypoint turns every `*_FILE` env into a value, so YouEye's `SSL_CERT_FILE` (the 220 KB trust bundle) became an environment value too long to exec and RomM never started. The `command:` runs the entrypoint under `env -u SSL_CERT_FILE`.
- While RomM has no admin, `POST /api/users` creates any account without authentication and the setup wizard is open, so `setup/install.yaml` creates `_youeye_admin` first. It sends a dummy Basic `Authorization` header because RomM's CSRF check refuses every cookie-less POST otherwise.
- YouEye ID: admin from the `groups` claim (`OIDC_ROLE_ADMIN`), everyone else a user (`OIDC_ROLE_VIEWER: '*'`), so no admitted person is refused.
- 2026-12-09 (5.5.2): the update bot handed the update over because `dev` differed from `main` for this app (only a comment rewording on `dev`). Keep `apps/romm` the same on both lanes so the bot can take the next one. 5.5.2's migration 0164 rebuilds the generated `player_count` column (unset instead of "1"); its other migration edits are MySQL-only.
- 2026-12-31: what AI agents may do (`agents.yaml`) uses our own guide, `agents-guide.json`, written from the source: `backend/endpoints/` (`roms/__init__.py`, `roms/notes.py`, `collections.py`, `platform.py`, `play_sessions.py`, `saves.py`, `states.py`, `music.py`, `music_playlists.py`, `recommendations.py`, `stats.py`) and `handler/database/rom_filters.py`. RomM serves `/openapi.json`, but there the forms of a collection count as uploads. On an update compare these files between the tags: names of paths, forms and filters, the scopes the key has, and that a new collection and note are still private.
