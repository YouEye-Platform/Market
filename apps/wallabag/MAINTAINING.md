# Maintaining wallabag (`wallabag`)

## Upstream
- Project: https://github.com/wallabag/wallabag; image: `docker.io/wallabag/wallabag` (built by upstream, multi-arch)
- Versions: semver (`2.6.19`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/wallabag/wallabag/releases

## Data that matters
- `/var/www/wallabag/data`: the SQLite database (articles, tags, users, settings) and its files; `/var/www/wallabag/web/assets/images`: saved article pictures.
- Checks: none beyond the generic checks (a snapshot would read the SQLite file under `/var/www/wallabag/data`)

## Updating
- The image migrates its own database at start (`POPULATE_DATABASE`). Check that articles, tags and the user record survive.
- There is no OIDC login in the open-source build; people have local accounts. Do not add an SSO block.
- Outbound mail uses the platform SMTP relay; the `MAILER_DSN` values must be URL-safe.

## Gotchas and past incidents
- Always: the image's first start creates the admin `wallabag` with the password `wallabag`. `setup/install.yaml` replaces it with the generated secret before the app has a route; if upstream changes the console command, the install fails rather than leaving the default.
- 2026-11-24: 2.6.19 moved the image to Alpine with PHP 8.3, no new migrations; the update was tested in place on a test box, but that box held no articles, so article data was not exercised. Test an update with real articles when one is available.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, the API takes only short sign-in tokens, no lasting key. Check again when an update changes the API.
