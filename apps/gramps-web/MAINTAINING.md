# Maintaining Gramps Web (`gramps-web`)

## Upstream
- Project: https://github.com/gramps-project/gramps-web; image: `ghcr.io/gramps-project/grampsweb` (built by upstream, multi-arch); sidecar Valkey (`docker.io/valkey/valkey`)
- Versions: date-based `YY.M.patch` (`26.11.3`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/gramps-project/gramps-web/releases

## Data that matters
- `/root/.gramps`: the family tree database; `/app/users`: the user database; `/app/media`: uploaded media; `/app/indexdir`: the search index; `/app/cache`: imports, exports and reports (shared by the web and worker). `/app/thumbnail_cache` is a cache.
- No shared PostgreSQL: the tree is stored in files.
- Checks: none beyond the generic checks (a snapshot would count the tree's people and families through the API or hash the files under `/root/.gramps`)

## Updating
- The Celery worker sidecar runs the same image as the main container: keep the two digests equal, and keep the worker's repeated `env` and its `from: main` volumes in step with main.
- Check that the tree (people, families, media) is intact after an update.
- Roles come from the `gramps_role` claim at every sign-in: `admin` gives Gramps admin (role 5), everyone else editor (role 3). Local sign-in is off (YouEye ID only); recovery is `GRAMPSWEB_OIDC_DISABLE_LOCAL_AUTH=false` plus `python3 -m gramps_webapi user add`.

## Gotchas and past incidents
- Always: while Gramps Web has no users, anyone can create the first owner. `setup/install.yaml` adds a disabled placeholder user `_youeye` (role -1, random password) before the app has a route to close that window.
- 2026-11-18: the Celery worker and Valkey were added (imports, exports, reports and reindexing need them); the manifest needs YouEye 0.6.9, and copies installed before had to be removed and reinstalled.
- The OIDC sign-in has a rate limit (`GRAMPSWEB_RATELIMIT_STORAGE_URI` points at Valkey).
- 2026-12-09: Valkey 8.1.12 → 8.1.13 as 26.11.3.1 (a helper image update adds a part to upstream's version; the next upstream release, e.g. 26.12.0, is newer either way). Valkey has no `data:` volume here (queue and rate-limit counters only), so a Valkey patch converts nothing.
- 2026-12-14: 26.12.0 (API 3.27.0) adds the nullable column `users.person_handle` through its own Alembic migration at start (the image's entrypoint migrates; nothing to do). Upstream's new logo: `icon.svg` is `images/favicon.svg` from the repository at the tag (light and dark colours). The bot handed this update over only because dev held a comment-only commit main lacked; main's copy now equals dev's.
- 2026-12-22: 26.12.1 bundles API 3.27.2 with no new migration. Upstream's security fixes remove embedded media and custom CSS from generated reports and serve HTML and SVG attachments as downloads. Keep the web and worker on the same digest.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, the API takes only 15-minute sign-in tokens, no lasting key. Check again when an update changes the API.
- 2027-01-01: 26.12.2 bundles API 3.27.4, no new migration (users stay at Alembic `e8a2c4f6b1d3`), image config unchanged. API 3.27.3 fixes note text breaking out into Graphviz code in reports. 3.27.4 uses OpenAI's Responses API only when the address is `api.openai.com`, so YouEye AI keeps chat completions. Frontend plugins are on by default now: the tree owner installs them from `plugins.grampsweb.org`, each person is asked first; kept as upstream has it. The README screenshot moved to the website repository (`gramps-web-docs`, `public/screenshot.png`), our pictures come from there. Ahead: a version based on Gramps 6.1 will need a database migration that upstream says an administrator starts (`upgrade_database_schema`): check how before taking it.
- 2027-01-01, 26.12.2.1: the AI assistant had failed since the worker was added (2026-11-18): the page sends each question to the Celery worker (`/api/chat/?background=1`), which had no AI values ("The AI model is not configured correctly" in its log). They are in the worker's `env` now, which needs YouEye 0.9.0; turning AI on after the install reaches the worker from YouEye 0.14.0. A setting the worker's jobs read (chat, mail, reports) belongs in both containers. Upstream lets nobody use the assistant until an owner picks a role (Settings > Manage users; `min_role_ai` of the tree). Test with a real question, not with the settings. Gramps allows five sign-ins with YouEye ID a minute for the whole box (`/api/oidc/login/`, then 429): leave about a minute between test runs.
