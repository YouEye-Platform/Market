# Maintaining SiYuan (`siyuan`)

## Upstream
- Project: https://github.com/siyuan-note/siyuan; image: `docker.io/b3log/siyuan` (built by upstream, multi-arch index)
- Versions: semver tags (`3.8.12`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/siyuan-note/siyuan/releases

## Data that matters
- `/siyuan/workspace` is the only data path: notes, assets, `conf/conf.json`, the cookie key. `/home/siyuan/.config/siyuan` holds only caches and a copy of the cookie key.
- No database server. Checks: none beyond the generic checks (a snapshot would hash the workspace's `data` folder)

## Updating
- `SIYUAN_ACCESS_AUTH_CODE` is the generated `access_code`, set on every start; without a code or OIDC the Docker kernel refuses to start.
- The AI env (`SIYUAN_OPENAI_*` from the Pointer) applies only while `conf.json` has no `ai` section, i.e. on the first start; later changes are made in SiYuan's own settings and an update keeps them.
- The entrypoint chowns and `exec su-exec`s the kernel as PID 1, which stops in about 1.5 s.

## Gotchas and past incidents
- 2026-12-01: YouEye ID sign-in is not possible yet. SiYuan's OIDC needs an https issuer equal to the discovery document's issuer, while YouEye ID names every client's issuer as an internal http address. An update cannot add `sso:` to an installed copy, so this needs the platform change first; re-check on each bump.
- Right after the first boot the API can answer `indexUnavailable` for a few seconds; scripts retry.
- Health is `/api/system/version` (no auth); browsers are redirected to `/check-auth`.
- The paid cloud sync is disclosed in the listing.
