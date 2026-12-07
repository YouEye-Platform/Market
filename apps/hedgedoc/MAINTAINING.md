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
- A digest pinned on quay.io was once deleted upstream, and the install failed with `manifest unknown`. Check the digest exists (`skopeo inspect --raw`) before publishing.
- The logo needs permission from upstream, so the listing uses a neutral icon.
