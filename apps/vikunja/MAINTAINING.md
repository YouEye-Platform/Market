# Maintaining Vikunja (`vikunja`)

## Upstream
- Project: https://github.com/go-vikunja/vikunja; image: `docker.io/vikunja/vikunja` (built by upstream, multi-arch index)
- Versions: semver (2.8.0); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/go-vikunja/vikunja/releases

## Data that matters
- `/db`: the SQLite database (users, projects, tasks). `/app/vikunja/files`: task attachments and avatars. No external database.
- Checks: `checks/snapshot.sh` (the SQLite database row by row, the files folder).

## Updating
- Migrations run at start; compare projects, tasks, labels and attachments. Read the release notes for removed or renamed settings.
- Sign-in is YouEye ID only (`VIKUNJA_AUTH_LOCAL_ENABLED: 'false'`, registration off); the OIDC provider key is `AUTHENTIK`, so the callback is `/auth/openid/authentik`. An update must not rename it, or every user's link breaks.

## Gotchas and past incidents
- The OpenID `AUTHURL` setting must be the issuer, because Vikunja passes it to go-oidc `NewProvider()`.
- There is no admin to map: the instance admin panel is a paid licence feature since 2.5.0 (re-checked at 2.9.1). Time tracking, audit logs and user invites stay off.
- 2026-12-19, 2.8.0 → 2.9.1: eight migrations at start. The snapshot compare differs exactly by them: the new empty
  `task_references` table, `users.overdue_tasks_reminders_time` padded ('9:00' → '09:00'), and `webhooks` gaining
  `is_enabled` and `owner_id` (= the creator). Read the rows when the compare fails; every other table stayed the same.
- Vikunja limits unauthenticated requests (the OpenID callback included) to 10 a minute per client address, and it
  sees every request coming from the box's front proxy, so the whole household shares that budget. A test run that
  signs in many times in a minute gets "Too Many Requests"; wait a minute and run again.
- 2026-12-24, 2.9.1.1: people paste their own Vikunja API token (`api.auth`, `provision: manual`), and agents get three read calls plus Vikunja's MCP server (`/api/v2/mcp`). On updates re-check `/api/v1/token/test`, the token form's words (`apiTokens` in `frontend/src/i18n/lang/en.json`), and `pkg/modules/mcp`: once its tools carry `readOnlyHint`, drop `api.tools`.
- Notifications (`notify:`, YouEye 0.14.0): YouEye reads each person's `/api/v1/notifications` with their own token. On updates compare the names and fields of the notifications (`pkg/models/notifications.go`: `Name()` and `ToDB()`), the list (`pkg/notifications/database.go`), that reminders are still stored without a mail server (`pkg/models/task_reminder.go`), and that a Full access token may read it.
- 2026-12-30 (2.9.1.3), shared limit: `service.ipextractionmethod` defaults to `direct`, so the 10 a minute for sign-in, the
  YouEye ID callback, share links, `/ws` and failed CalDAV passwords was one budget for the household (`pkg/routes/routes.go`).
  Now `xff` with Caddy's address as a `/32`: a bare address fails `ParseCIDR` and nobody is trusted (`pkg/routes/ip.go`).
