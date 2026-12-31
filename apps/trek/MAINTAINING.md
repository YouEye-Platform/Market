# Maintaining TREK (`trek`)

## Upstream
- Project: https://github.com/liketrek/TREK; image: `docker.io/mauriceboe/trek` (built by upstream, multi-arch index)
- Versions: semver (5.3.1); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/liketrek/TREK/releases

## Data that matters
- `/app/data`: the SQLite database and `.encryption_key`. `/app/uploads`: trip files and photos. No external database.
- `ENCRYPTION_KEY` is a generated secret and must never change: TREK refuses to start when it differs from `data/.encryption_key`.
- Checks: none beyond the generic checks. A snapshot would read the SQLite file under `/app/data` and hash `/app/uploads`.

## Updating
- Migrations run before the health check passes (`/api/health/ready` pings the database). Compare trips, places and uploads afterwards.
- Admin comes from the YouEye ID `admin` group: `OIDC_ADMIN_CLAIM` promotes and demotes at every sign-in (server auth code, checked at 5.3.1, oidc.service.ts). Re-check on an update that the claim handling is unchanged.
- `OIDC_ONLY` is on; the recovery admin `_youeye@youeye.invalid` is made by `setup/install.yaml` (install only) with upstream's `server/reset-admin.js` (username `admin` on installs from 5.3.0, `_youeye` on older ones). Recovery: the same script as user `node` in the container (`RESET_ADMIN_EMAIL`, `RESET_ADMIN_PASSWORD`).
- On every update, check `registerUser` and `reset-admin.js` upstream: a change there can break a fresh install while updates pass (an update never runs `install.yaml`).

## Gotchas and past incidents
- TREK makes the first account on a fresh instance admin (the first YouEye ID sign-in too), so the install creates the recovery admin before the route exists.
- TREK refuses a non-https `OIDC_ISSUER` in production: the issuer is the public per-app URL, and discovery goes to the internal `OIDC_DISCOVERY_URL`.
- With password sign-in off the sign-in suite may never see a "Sign in with" button (the app goes straight to YouEye ID); the suite's click is optional.
- Plugins are third-party code from a GitHub registry: `TREK_PLUGINS_ENABLED` is `false`. Place lookups go through liketrek.com (disclosed); `TREK_PLACES_CONTRIBUTE` is `off`.
- The recovery password secret must satisfy TREK's password policy (upper, lower, digit, special): a base64 value of 47 bytes ends in `=`.
- 2026-12-11, 5.3.0: `auth.service.ts` `registerUser` refuses even the first password registration under `OIDC_ONLY` (`canUseClosedRegistration` needs `password_login`), so the old `POST /api/auth/register` install step would fail every fresh install. The update bot can't see it (it tests updates); `install.yaml` now runs `reset-admin.js` through `setpriv … env … node`.
- 2026-12-24, 5.3.0.1: per-person API keys (`setup/api-user.yaml`, YouEye 0.11.0). TREK makes a key only for the signed-in person, so the recipe writes the `mcp_tokens` row the way `createToken` does. On updates re-check `server/src/nest/tokens/token.service.ts` (`trek_` + 48 hex, SHA-256 hex, 13-character prefix, `kind` `api`), the table's columns, `users.oidc_sub`, the database path (SQLite in `/app/server/data/travel.db`; TREK can now also use PostgreSQL), `server/src/nest/public-api/` (still read-only, `/api/v1/trips` 401 for a bad key) and the words in the hint.
- 2026-12-26, 5.3.0.2: YouEye AI. `/app/data/youeye/ai.sh` runs beside TREK, asks YouEye AI every 30 seconds whether its key is accepted (AI off leaves the key in the app and it is refused) and runs `ai.js` beside it, which writes, updates or deletes one row in `ai_connections` (scope `instance`, kind `custom`). On updates re-check that table, `AiConnectionsRepository.save`, `ai-secrets.ts`, `apiKeyCrypto.ts` (`enc:v1:`, AES-256-GCM, SHA-256 of `ENCRYPTION_KEY` + `:api_keys:v1`) and the default policy (`instance_or_user`). A changed table breaks only the AI: the log says `youeye: ai: skipped`. TREK gives up when an answer hasn't started after 60 seconds (`provider-http.ts`), so a model on a slow processor fails.
- 2026-12-26, 5.3.0.3: `ALLOW_INTERNAL_NETWORK=true`, so people can link Immich, Paperless-ngx and other apps on the box (decided for this app; it overrides upstream's default). On updates re-check `server/src/utils/ssrfGuard.ts`: a list of names or addresses instead of on/off would be narrower, loopback and link-local must stay refused, and `collab.service.ts` must keep refusing private addresses for link previews (`checkSsrf(url, true)`).
- 2026-12-28, 5.3.1: two migrations add one column each (`paddle_regions.import_attempts`, `trips.route_excluded_by_default`). Every file the notes above name is byte for byte 5.3.0's (`oidc.service.ts`, `reset-admin.js`, `token.service.ts`, `public-api/`, `AiConnections.repository.ts`, `ai-secrets.ts`, `apiKeyCrypto.ts`, `ssrfGuard.ts`, `collab.service.ts`, the entrypoint): compare the two tags' `server/` first, it answers most of the list. The image is about a quarter smaller: only the libraries its booking reader (`kitinerary-extractor`) and the PostgreSQL tools load are left, so run the extractor once after an update.
- Notifications: each person enters their own YouEye address under Settings → Notifications → Ntfy after an administrator turned the channel on (Admin → Notifications; `notification_channels`, off by default), so the manifest has no `notify:`. TREK's API for keys (`public-api.controller.ts`) reads only trips and the bucket list: once it can write these settings or list a person's notifications, YouEye can do it by itself. Private addresses need `ALLOW_INTERNAL_NETWORK`, which is set.
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is written by hand; TREK has none. On updates compare the controllers in `server/src/nest/public-api` and `server/src/nest/atlas/public-stats.controller.ts`, above all for calls that write.
