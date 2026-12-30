# Maintaining Profilarr (`profilarr`)

## Upstream
- Project: https://github.com/Dictionarry-Hub/profilarr; image: `ghcr.io/dictionarry-hub/profilarr` (built by upstream)
- Versions: semver (`2.3.1`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Dictionarry-Hub/profilarr/releases

## Data that matters
- `/config`: SQLite (accounts, the Sonarr/Radarr entries with their API keys, sync settings), the cloned databases, logs and Profilarr's daily backups. The image's entrypoint makes the folders and gives them to its user (uid 1000) at every start.
- Checks: none beyond the generic checks (a snapshot would read the SQLite file under `/config/data`)

## Updating
- Profilarr 2.3 has no API for adding a Sonarr/Radarr, only the form of its Arrs page. `/config/youeye/connect-arr.js` (Deno, the image has no jq) signs in as the admin made at install and posts that form; `setup/install.yaml` runs it with `check` to prove the admin signs in. Re-test it on a bump: it depends on the page's form fields and on session cookie `session`.
- The settings form replaces every field, so an update of an entry sends back tags, external URL and refresh interval as they are.
- `ORIGIN` (`${app.url}`) and `PROFILARR_API_KEY` (at least 32 characters) are set in the environment.

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the steps to make a key are Settings → Security → API Keys → New Key, with the area System at Read (`src/lib/server/utils/auth/`); `/api/v1/status` needs that area, answers 401 to a wrong key and 403 to a key without it, and is also the only tool.
- 2026-12-07: SvelteKit form actions answer JSON (`{"type":"redirect"}` or `failure`) to a client that accepts JSON, and refuse a post whose `Origin` differs from `ORIGIN` with 403; the script sends `Origin`.
- 2026-12-07: every path redirects (303) to `/auth/setup` until an account exists; wait on that page, or on `/api/v1/health` with the key. The first start clones the Dictionarry database from GitHub, so the first answer can be slow (health timeout 300 s).
- 2026-12-31: AI agents use Profilarr's API by the rules in `agents.yaml`; the guide is Profilarr's own, served at `/api/v1/openapi.json` (the repository's `src/lib/api/v1.openapi.json`; a key needs System: Read for it). Every call names its area and `x-permission` there: a key with only System: Read gets 403 from the databases, connected apps and jobs. On an update compare that file with the old tag; a call that adds connected apps or keys goes under `never`.
