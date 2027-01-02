# Maintaining World Monitor (`worldmonitor`)

## Upstream
- Project: https://github.com/koala73/worldmonitor; images built by upstream: `ghcr.io/koala73/worldmonitor-selfhosted` (the app),
  `-ais-relay`, `-redis-rest` and `-seeders`, all four with the same version tag; plus a Valkey sidecar
- Versions: release tags `vX.Y.Z`, often several in a week; the image tags have no `v`, and `main` is rebuilt every day (never pin that)
- Release notes: https://github.com/koala73/worldmonitor/releases
- The name and the logo are trademarks (`TRADEMARK.md`): the listing is in our own words and says what we change and that the
  project does not run or endorse it. Keep both sentences.

## Data that matters
- Valkey's `/data`: everything collected, most of it with an end date, and what the box worked out over the weeks (past values of
  the country scores, forecasts, briefs). Nothing in it is personal: layouts and settings stay in each browser.
- Nobody types anything in, so a comparison before and after an update finds only newer data. Checks: `checks/verify.sh` (the page's
  requests, the first sources, the agents' calls)

## Updating
- Move all four images together: the relay and the collectors write the keys the app reads, and `redis-rest` lets only the commands and
  scripts of its own version through.
- Compare `docker-compose.yml` and `SELF_HOSTING.md` of the two tags: new containers (an update can't add one), new variables, and the
  keys each container gets. Ours follow that file, with the `seeders` profile on.
- Read again for the AI settings: `server/_shared/llm.ts` (the app), `CLASSIFY_LLM_PROVIDERS` in `scripts/ais-relay.cjs`,
  `LLM_PROVIDERS` in `scripts/seed-insights.mjs` and the generic provider in `scripts/seed-forecasts.mjs`. When the relay and the brief
  take `LLM_API_URL` too, `OLLAMA_*` can go.
- Everything must stay on the box: `API_BASE_URL` of the relay and the collectors is the app itself (without it the collectors ask
  `api.worldmonitor.app`), and `LOCAL_API_CLOUD_FALLBACK` is off.
- The pictures: upstream makes `public/pwa/dashboard-wide.webp` and `dashboard-narrow.webp` again after a redesign.

## App keys and AI agents
World Monitor has no accounts, so no person's keys: only operator keys (`WORLDMONITOR_VALID_KEYS`). `setup/api-user.yaml` gives each
person the same generated one. It opens public data only, and YouEye decides who may use it.

Agents reach it in two ways, for the same public data:
- From YouEye 0.15.0 the whole API that reads (`agents.yaml`, `agents-guide.json`): an agent looks for the call it needs, out of about
  250. Make the guide again with every new version and read what changed:
  `node scripts/worldmonitor-guide.mjs <checkout at the tag> > apps/worldmonitor/agents-guide.json`. The script lists what it leaves
  out and why: what needs an account on worldmonitor.app (company watch lists, investigations, alerts), the makers' hosted history
  search, their forms, webhooks, and work only their servers do. A new call with a POST needs a line under `look`, or under `LEAVE_OUT`.
- On every box, the 17 calls under `api.tools` in the manifest: news, briefs, countries, disasters, markets, shipping. Each has a
  `jmespath` that cuts its answer down; after an update, run `checks/verify.sh` and try them (a renamed field gives empty lines, no
  error). Not the app's own MCP server (`/api/mcp`): 100 tools, of which a box shows an agent the first 64, 90 KB of descriptions in
  every conversation, and answers of up to 160 KB.

## Notifications
Its alerts need accounts and a delivery service of the makers, which a self-hosted install does not have. Nothing to pass on.

## The page behind the gate
- The page asks for its public data (the lists of news, the brief, alerts, weather) with `credentials:"omit"`. YouEye's gate takes such a
  request for a stranger's and sends it to the sign-in, and the lists stay empty without an error. `page.conf` and `start.sh` (in the manifest's
  `files:`) let nginx write `same-origin` instead as it serves the page's scripts. Its files on disk stay upstream's. When upstream writes these requests another way, `checks/verify.sh`
  fails; look for `public=1` in `src/` at the new tag.

## The collectors
- Upstream's loop runs all its sources one after the other by file name; the first round takes hours. `collect.sh` runs what the opening
  page shows first, then hands over to that loop. A source renamed upstream shows as `first: <name> not now` in the collectors' log.
- One whole round takes about two hours, and the store then holds about 190 of its 256 MB (17,500 entries; measured 2027-01-02, no optional
  keys).
- All five containers together use 80 to 110 % of one core and 1.1 to 1.3 GB (two boxes, a minute each, 2027-01-02). More than half of it is
  the relay's `[DigestWarm]` loop: it has the app build the news in 68 pairs of edition and language every 15 minutes
  (`scripts/lib/news-digest-warm.cjs`). There is no setting for it. When upstream adds one, look at it again, and at the listing.
- A call can answer 503 "Rate-limit service temporarily unavailable" while a collector writes a big list (sanctions): the store is busy for a
  moment. The next call works.
- `WORLDMONITOR_SEED_REFRESH_KEY` is not in upstream's compose file, but `seed-resilience-scores.mjs` refuses to run without it, and then no
  country has a resilience score. Any value does, the same for the app and the collectors.
- `FAIL` in that log is mostly normal: a source that wants a key nobody entered, or a public service that is down (the line shows only the
  last words of the script's output). To see why, run one by hand in the collectors' container, with the store's token under the name the
  scripts read: `UPSTASH_REDIS_REST_TOKEN="$REDIS_TOKEN" node scripts/seed-<name>.mjs`.
- `collect.sh` lies in the app's own start folder, which the collectors share. At the install they start before YouEye has written it, so
  their command waits for it.

## Gotchas and past incidents
- "AI insights: offline" for a minute after a start is normal: the app asks the AI server for an answer within 2 seconds, and that
  question waits in the same queue as the news feeds.
- 2027-01-02: the app runs as the user `appuser`, and the image's files belong to root. A start script that edits them does nothing there,
  although the same command works by hand as root. That is why nginx changes the page's requests as it serves them.
- 2027-01-02: without AI a country's brief is empty, with no error. A brief written before stays for its hours.
- 2027-01-02: a backup of the running app holds the store's own last save, a few minutes old. Only collected data is missing, and it comes again.
