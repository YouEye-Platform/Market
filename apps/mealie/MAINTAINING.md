# Maintaining Mealie (`mealie`)

## Upstream
- Project: https://github.com/mealie-recipes/mealie; image: `ghcr.io/mealie-recipes/mealie` (built by upstream, multi-arch index)
- Versions: semver with a `v` tag prefix (v3.32.0), a release every few weeks; ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/mealie-recipes/mealie/releases

## Data that matters
- `/app/data`: the SQLite database `mealie.db`, recipe images and assets, backups. No external database.
- Checks: none beyond the generic checks. A snapshot would read `/app/data/mealie.db` (recipes, meal plans, shopping lists, users).

## Updating
- Alembic migrations run at start (3.32.0 added two columns and numbered existing meal-plan entries); recipes, plans and lists must be unchanged. Check OIDC behaviour in the release notes (3.22 started enforcing verified emails).
- The per-start script `youeye-lock-seeded-admin.py` (a `files:` entry, run by `command:`) must keep working: it gives the seeded `changeme@example.com` admin a random password while it still has Mealie's built-in default.

## Gotchas and past incidents
- 2026-11-17: Mealie 3.22 still seeded the admin `changeme@example.com` with its built-in password, and `POST /api/auth/token` accepted it even with `ALLOW_PASSWORD_LOGIN=false` (that switch only hides the form). `DEFAULT_PASSWORD` is ignored since 3.x. The lock script fixed it, and it also fixes installed copies on update. Check the seeded account by a read-only hash check in the container, never by signing in.
- The `admin_password` secret is unused since 3.31.0; it stays so installed apps keep their secret set.
- Admins come from the YouEye ID `admin` group (`OIDC_ADMIN_GROUP`). Password login is off; recovery is setting `ALLOW_PASSWORD_LOGIN=true` on the container.
- 2026-12-13, 3.33.0: urgent security release (orjson swapped for the patched fork meteorjson; bcrypt 5.1.0), no Alembic migration (stays `a136609cde0f`), same image layout. The bot handed it over only because dev held a comment-only commit main lacked. The lock script still works with the new bcrypt (fresh install: the seeded admin no longer verifies against the default; update: hash unchanged). Seed and read-back helpers from that test: the journey in the workspace's `apps-2.mjs` plus a read-only SQLite count of recipes, users, meal plans, lists, items and tags.
- 2026-12-24, 3.33.0.1: per-person API tokens (`setup/api-user.yaml`, YouEye 0.11.0). Mealie makes a token only for the signed-in person and the seeded admin has no usable password, so the recipe signs two 5-minute sign-ins with Mealie's own code (`mealie.core.security.create_access_token`), one as an administrator to list users and one as the person, who then makes the token through `POST /api/users/api-tokens`. Mealie keeps no YouEye ID subject: the person is found by user name, then email, as its own sign-in does (`auth_provider.py` `try_get_user`, `OIDC_USER_CLAIM`). On updates re-check those functions, `/api/admin/users`, the `/opt/mealie` venv and the `abc` user in the Dockerfile.
- 2026-12-25, 3.33.0.2 (same image): Mealie keeps AI providers per group in its database (no environment variables), so the per-start script `youeye-ai.py` adds, updates or removes one provider named "YouEye AI" in every group from `YOUEYE_AI_URL`, `_KEY` and `_MODEL`; it makes it the default (and the one for pictures) only when it creates it and none is chosen. On updates re-check the models it imports (`mealie/db/models/group`, the AI provider tables). Byparr (`setup/connect-byparr.yaml`): the address goes in `/app/data/youeye-byparr`, which `command:` exports as `SCRAPER_FLARESOLVERR_URL`; the connection restarts Mealie once.
