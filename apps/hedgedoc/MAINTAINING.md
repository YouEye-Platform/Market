# Maintaining HedgeDoc (`hedgedoc`)

## Upstream
- Project: https://github.com/hedgedoc/hedgedoc; image: `quay.io/hedgedoc/hedgedoc` (built by upstream, multi-arch index)
- Versions: semver tags (`1.12.3`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/hedgedoc/hedgedoc/releases

## Data that matters
- `/hedgedoc/public/uploads` (uploaded images)
- Database: the shared YouEye PostgreSQL (`database: postgres`); notes, users and revisions live there
- Checks: none beyond the generic checks (a snapshot would read the notes and users tables)

## Updating
- Sequelize migrations run at start.
- The environment is `CMD_*`; names change between 1.x releases, so compare with upstream's configuration docs on a bump.
- `CMD_ALLOW_ANONYMOUS_EDITS` is `true` (upstream default false) and kept as every install had it; guest notes (`CMD_ALLOW_ANONYMOUS` unset, so on) need public access on.

## Gotchas and past incidents
- 2026-12-02: guest notes were switched back on as upstream ships them.
- 1.12.3 added `Users.profileProvider` and unique e-mails: YouEye ID accounts get `oauth2` at their next sign-in, on the same account.
- quay.io deletes an image once no tag points to it, and upstream rebuilds a released version when its Node.js base changes. It happened twice; every new install then fails with `manifest unknown`. Run `npm run check:pins` before every push to `main`; when the digest is gone and there is no newer release, pin the rebuilt one as `.N`.
- 2026-12-16: 1.12.3 rebuilt (`9e5b57ef…` to `32f8b20b…`: only the `node:24.22.3-trixie-slim` base moved), shipped as 1.12.3.2.
- The logo needs permission from upstream, so the listing uses a neutral icon.
