# Maintaining Vikunja (`vikunja`)

## Upstream
- Project: https://github.com/go-vikunja/vikunja; image: `docker.io/vikunja/vikunja` (built by upstream, multi-arch index)
- Versions: semver (2.8.0); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/go-vikunja/vikunja/releases

## Data that matters
- `/db`: the SQLite database (users, projects, tasks). `/app/vikunja/files`: task attachments and avatars. No external database.
- Checks: none beyond the generic checks. A snapshot could read the SQLite file under `/db`.

## Updating
- Migrations run at start; compare projects, tasks, labels and attachments. Read the release notes for removed or renamed settings.
- Sign-in is YouEye ID only (`VIKUNJA_AUTH_LOCAL_ENABLED: 'false'`, registration off); the OIDC provider key is `AUTHENTIK`, so the callback is `/auth/openid/authentik`. An update must not rename it, or every user's link breaks.

## Gotchas and past incidents
- The OpenID `AUTHURL` setting must be the issuer, because Vikunja passes it to go-oidc `NewProvider()`.
- There is no admin to map: the instance admin panel is a paid licence feature since 2.5.0 (re-checked at 2.8.0). Time tracking, audit logs and user invites stay off.
