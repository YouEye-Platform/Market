# Maintaining Actual Budget (`actual-budget`)

## Upstream
- Project: https://github.com/actualbudget/actual; image: `docker.io/actualbudget/actual-server` (built by upstream, multi-arch index)
- Versions: date-based `YY.M.N` (26.12.0); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/actualbudget/actual/releases

## Data that matters
- `/data`: the server's SQLite files (users, sessions, server settings) and every budget file with its sync state. No external database.
- Checks: none beyond the generic checks. A snapshot could read the SQLite files under `/data` (the server database and the per-budget files).

## Updating
- Sign-in is OIDC by env only; Actual reads no group or role claims. The first person to sign in becomes the server owner, further admins are set by hand in its User Directory. An update must not change that.
- Newer server versions add tables on first start (the 26.12.0 update added the API-key tables); budgets, users and settings must come through unchanged.

## Gotchas and past incidents
- Two OpenID sign-ins within about a minute give a 429 on the callback (upstream rate limit); wait a minute. Matters for the sign-in suite.
- `public_access: true` because the app has its own sign-in and sync clients on every device need to reach it.
- 2026-12-24, 26.12.0.1: people paste their own Actual API key (`api.auth`, `provision: manual`). On updates re-check `packages/sync-server/src/app-api-keys.ts` (still only for the signed-in person), the `X-ACTUAL-TOKEN` header and `/sync/list-user-files` in `util/validate-budget-session.ts`, and the menu words in the hint (`desktop-client/src/components/settings/ApiKeys.tsx`). Turning OpenID off and on again deletes every key.
