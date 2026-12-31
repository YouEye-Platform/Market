# Maintaining Donetick (`donetick`)

## Upstream
- Project: https://github.com/donetick/donetick; image: `docker.io/donetick/donetick` (built by upstream, multi-arch index)
- Versions: semver `0.1.N` with a `v` tag prefix (v0.1.89), pre-1.0 so any release can change things; ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/donetick/donetick/releases

## Data that matters
- The shared PostgreSQL (`database: postgres`) holds users, circles and chores. `/donetick-data` holds photos and attachments (local storage). `/config` holds `selfhosted.yaml`, which the app writes on first start.
- `DT_JWT_SECRET` signs sessions and local file URLs; it must stay stable.
- Checks: none beyond the generic checks. A snapshot could read the shared PostgreSQL database read-only and hash the files under `/donetick-data`.

## Updating
- Migrations run before the router listens, so the health check passing means the database is migrated. Check that circles, chores, history and attachments are unchanged.
- Env beats `/config/selfhosted.yaml` (every key is `DT_<SECTION>_<KEY>`), so config changes go in the manifest env, not the file.
- Upstream's default storage is S3; `DT_STORAGE_STORAGE_TYPE: local` must stay or photo uploads fail.

## Gotchas and past incidents
- Every account gets its own circle and is its admin; sign-up is open (upstream). There is no instance admin. Do not set `DT_OAUTH2_ADMIN_GROUPS`: it would demote every non-admin YouEye user to member of their own circle at each sign-in.
- Sign-in is plain OAuth2 (no discovery); the mobile apps use the extra callback `donetick://auth/oauth2`.
- Mail (password reset) was never verified on a test box (no SMTP there).
- 2026-12-24, 0.1.89.1: people paste their own Donetick API token (`api.auth`, `provision: manual`). On updates re-check the `secretkey` header (`internal/auth/multiauthmiddleware.go`, `api_middleware.go`), the `/eapi/v1/chore` calls (`internal/chore/api.go`; upstream plans to drop them), and the menu words in the hint. If upstream turns its MCP server (`/mcp`) on by default, use `api.mcp` instead of `api.tools`.
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is `docs/swagger.json` of our tag, put right from the source: the file is behind the app. On updates compare it, the route lists (`internal/*/handler.go`, `internal/chore/api.go` for `/eapi/v1`) and which of them take the `secretkey` header.
