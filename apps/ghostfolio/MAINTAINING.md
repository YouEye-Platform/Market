# Maintaining Ghostfolio (`ghostfolio`)

## Upstream
- Project: https://github.com/ghostfolio/ghostfolio; image: `docker.io/ghostfolio/ghostfolio` (built by upstream) as the sidecar `ghostfolio`; the main container is a Caddy front (`docker.io/library/caddy`), plus a `valkey` sidecar (`docker.io/valkey/valkey`)
- Versions: semver (3.104.0), releases are frequent; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one (3.100.0.1)
- Release notes: https://github.com/ghostfolio/ghostfolio/releases

## Data that matters
- The shared PostgreSQL holds everything (users, accounts, activities, market data). Valkey's `/data` is a cache; the Caddy front's `/etc/caddy` is config written by the manifest.
- Checks: `checks/snapshot.sh` (the shared PostgreSQL database `ghostfolio`; `_prisma_migrations` and `MarketData` are shown, not compared).

## Updating
- Prisma migrations run at start; portfolios, accounts and settings must be unchanged. Read the release notes for schema changes (3.103.0 added one empty column for the experimental MCP connection).
- Update both the front's rules and the sidecar together: the Caddyfile refuses `POST /api/v1/user`, `/api/v1/auth/anonymous*` and `/api/v1/auth/google*`. Re-check on each update that those are still the routes that create token or Google accounts, so YouEye ID stays the only way in.
- Sidecars start in the listed order and each must be healthy first: Valkey stays before Ghostfolio.

## Gotchas and past incidents
- Ghostfolio has no OIDC-only switch: `IS_USER_SIGNUP_ENABLED` also gates YouEye ID account creation, so it stays on and the Caddy front closes the password-less sign-up routes.
- The first user created is ADMIN; there is no claim mapping. More admins: `UPDATE "User" SET role='ADMIN' WHERE id='<uuid>'` in the app's database.
- `ENABLE_FEATURE_AUTH_TOKEN: 'false'` only hides the token sign-in button; that is why the front blocks the API route.
- 2026-12-10 (3.103.0.1): Valkey 9.2.1 → 9.2.2 (security patch of the same line). Helper-only updates add a fourth part to the version; the next Ghostfolio release goes back to its own tag.
- 2026-12-10 (3.104.0): OIDC sign-in now ties its state to a cookie (`oauth_state`, path `/api`, `secure` when ROOT_URL is https) and redirects to `/en/auth#code=…`, which the client exchanges at `POST /api/v1/auth/oauth/exchange-code`. A sign-in started on another host name than ROOT_URL's fails with 403. The new MCP OAuth routes (`/api/v1/oauth/authorize/preview|consent`) need a signed-in user, so they create no accounts. No Prisma migration.
- 2026-12-13 (3.105.0): the MCP OAuth consent screen (experimental; the sign-in page returns to it after sign-in), richer `PATCH /api/v1/asset-profiles`; same image config, no Prisma migration, the sign-up routes the front closes are unchanged.
- 2026-12-17 (3.106.0): the upstream admin user list, detail and access-token rotation endpoints moved under `/api/v1/users` and still require admin permission. `GET /api/v1/user` remains the current-user endpoint, and the sign-up routes the front closes are unchanged. No Prisma migration.
- 2026-12-20 (3.107.0): Prisma migration `20261219000000_added_scratchpad` adds an empty `Scratchpad` table (one row per user, cascades on user delete); the scratchpad API (`/api/v1/scratchpad`) needs a signed-in user with experimental features on. The deprecated `/api/v1/admin/profile-data/*` routes moved to their own controller under the same paths. Sign-up routes the front closes are unchanged.
- 2026-12-22 (3.108.0): Prisma migration `20261220000000_added_scratchpad_read_scope_to_mcp_access` adds the scope `scratchpad:read` to `Access` rows of type `MCP` that can already read monetary values. The MCP server is off here (`ENABLE_FEATURE_MCP` is not set), so an installed copy has no such rows and only `_prisma_migrations` grows. Same image config; the sign-up routes the front closes are unchanged.
- 2026-12-28 (3.110.1): fixes and small changes only. Upstream moved many API files (portfolio and auth now live under `apps/api/src/services/` and `apps/api/src/app/endpoints/`), but the list of routes and the places that create accounts are the same as in 3.109.0, so the front's rules still hold (all three answer 403). No Prisma migration, same image config.
- 2027-01-01 (3.112.0, with 3.111.0): fixes only. No Prisma migration, same image config (only its labels differ), same routes and sign-up places. Upstream's notes name Russian, but the code leaves it out of the languages people can choose (`LANGUAGE_CODES_EXPERIMENTAL` has it commented out, like Japanese): don't promise it in the release notes until it is there.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, its only token for the API lasts 180 days and can't be taken back. Check again when an update changes the API.
