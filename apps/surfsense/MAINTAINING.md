# Maintaining SurfSense (`surfsense`)

## Upstream
- Project: https://github.com/MODSetter/SurfSense (`surfsense_local/`: `backend/` Python, `headless/` the server's start, `docker/`); image `ghcr.io/modsetter/surfsense`, tag = version without `v`. The older hosted SurfSense in the same repository has its own images (`surfsense-backend`, `surfsense-web`): not ours.
- Versions: semver. Release notes: https://github.com/MODSetter/SurfSense/releases
- The image is for Intel and AMD processors only, one plain manifest without an index. When an index with arm64 appears, pin that and change the listing's last line.

## Data that matters
- All in `/data`: `surfsense.db` (SQLite: workspaces, the sources' text, chats, settings, the search index), `data/workspaces/` (files), `access.json` (the password's hash), the secret that signs sessions and encrypts provider keys, `models/` and `images/` (downloaded, can come again).
- `youeye-settings.json` says what YouEye put into the settings (the AI connection's id, what web search was before SearXNG); `youeye-searxng.url` is there while SearXNG is connected.
- Checks: `checks/snapshot.sh`.

## Updating
`youeye.mjs` runs inside upstream's `headless/main.ts` and uses these upstream parts. Compare each at the new tag:
- `headless/access/password-store.ts` (`readPassword`, `setPassword`), `headless/access/session.ts` (`cookieHeader`, `issue`, `readCookie`, `sessionKey`, `valid`) and `headless/secret.ts` (`resolveSecret`). The start makes a session and reads it back, so a changed one stops it and the update rolls back.
- `/data/api-url`, written by `main.ts` once the API answers. Without it YouEye AI and SearXNG never reach the settings.
- The routes `/egress`, `/llm/connections`, `/llm/selection/text_gen` and `/web-search/server`. A changed one says `[youeye] settings: …` in the app's log.
- `/app/caddy/routes.caddy` and `/app/caddy/Caddyfile`: ours replaces the second and imports the first. New top-level pages for the browser's own calls belong in the `@page` exceptions.
- The image's `ENTRYPOINT` and `CMD`: `command:` is those two with `--import`.
- `SURFSENSE_HEADLESS=<checkout>/surfsense_local/headless node --test tests/surfsense-sign-in.spec.mjs` runs the sign-in with upstream's real files against a made-up YouEye ID.

## Gotchas and past incidents
- 2026-12-27 (2.4.0), app keys: none. SurfSense knows only browser sessions.
- 2026-12-27: `SURFSENSE_PASSWORD` sets the password at every start and so signs everybody out at every restart. `youeye.mjs` sets it once.
- 2026-12-27: the session cookie is `SameSite=Strict`, so a redirect that began at another site arrives without it. The sign-in ends on a page of ours that opens the app.
- 2026-12-27: `SURFSENSE_ALLOWED_HOSTS` stays unset: YouEye's web server already sends only the app's own name, and a list would refuse the health check and a box that changes its name.
- 2026-12-27: the model that searches the documents is chosen once, in the first setup, and never again. We leave that choice to the person.
- 2026-12-27: SQLite gives the id of a deleted AI connection to the next one, so `youeye.mjs` knows its own by id and address. Deleting a connection also empties the model choices made through it; they are remembered and put back.
- 2026-12-27: the agent's own instructions are about 8,900 tokens, and upstream asks for a context of 32,768. Ollama without a GPU gives every model 4,096 and cuts the rest off without a word: the answers are then nonsense. For a test, `ollama create` a copy of a small tool-calling model with `PARAMETER num_ctx 32768` (granite4:tiny-h needs about 5 GB and four minutes for a question on eight processor cores).
