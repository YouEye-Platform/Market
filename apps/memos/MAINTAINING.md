# Maintaining Memos (`memos`)

## Upstream
- Project: https://github.com/usememos/memos; image: `docker.io/neosmemo/memos` (built by upstream, multi-arch index)
- Versions: 26.x since the move from 0.x (26.11.3 at the last check); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/usememos/memos/releases

## Data that matters
- `/var/opt/memos` (attachments and local files)
- Database: the shared YouEye PostgreSQL (`database: postgres`, `MEMOS_DRIVER=postgres`); memos, users and the identity provider live there
- Checks: none beyond the generic checks (a snapshot would read the memo and user tables)

## Updating
- Setup files do not run on update. The identity provider (fixed id `youeye`) and the instance settings stay in the database; check the YouEye ID sign-in afterwards.
- Compare the API paths and field names with upstream's changes (the setup files use `/api/users`, `/api/auth/signin`, `/api/instance/settings/GENERAL`, `/api/identity-providers`).

## Gotchas and past incidents
- 0.30 to 26.x was a reinstall (the API lost its `/api/v1` prefix in 26.10); request bodies and identity-provider fields stayed the same.
- Memos makes the first account created through `POST /api/users` an admin, for any visitor, while it has no users: `setup/install.yaml` creates `admin` first, then closes local sign-up. `setup/sso.yaml` turns password sign-in off while keeping sign-up closed to local accounts (YouEye ID can still create accounts).
- The identity provider has a fixed id (`youeye`): Memos links each user to the provider id, and a generated id on every re-run orphaned users as new accounts.
- Login goes straight to YouEye ID (password login off), so the sign-in test must treat the button click as optional. Memos keeps password login for its admin. It has no embed page, so no notification surface.
- Upstream has no admin mapping from groups; checked again at 26.11.3.
- 2026-12-24, 26.11.3.1: people paste their own Memos access token (`api.auth`, `provision: manual`), and agents use Memos's MCP server (`/mcp`). On updates re-check `server/api/user_service_access_tokens.go` (if the admin may ever make a token for someone else, `setup/api-user.yaml` becomes possible: linked identities carry the person's user name), `/api/auth/me`, `server/mcp` (path, `readOnlyHint`) and the words in the hint.
- 2026-12-30 (26.11.3.2), shared limit: `MEMOS_TRUSTED_PROXIES` defaults to `private`, and `internal/clientip` then skips a
  visitor's private address as one more proxy and falls back to Caddy's. 30 failed sign-ins in 15 minutes from one device
  refused everybody, YouEye ID included. Now it is Caddy's one address (`${app.proxy_address}`).
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is `proto/gen/openapi.yaml` of our tag as JSON, with clearer summaries; Memos serves none. With rules, agents use the REST API and no longer the MCP server. On updates compare that file, and `server/mcp/catalog.go` for what the MCP tools can do.
