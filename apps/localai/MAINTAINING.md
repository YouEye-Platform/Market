# Maintaining LocalAI (`localai`)

## Upstream
- Project: https://github.com/mudler/LocalAI; image: `docker.io/localai/localai` (built by upstream). Pin the plain
  CPU tag `vX.Y.Z` (no `-cpu` tag exists); the `-gpu-*` tags are other builds the main container can't switch to.
- Versions: semver (`5.2.0`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/mudler/LocalAI/releases

## Listing: no logo (owner, 2026-12-12)
LocalAI's name, logo and mascot are outside its MIT licence (`BRAND-USAGE.md`: no app icons without written permission;
"a product that bundles LocalAI" is "ask first"). The owner chose a plain icon (Lucide `cpu`, `ASSET-NOTICES.md`) and
our own screenshots of the main panel without the logo, and no request to the project: agents post nothing on outside
projects. Never add its logo or mascot, also not in a screenshot; a swap needs the owner to ask the project.

## Data that matters
- `/models` (models and their YAML configs), `/backends` (runtimes downloaded at the first install of a model of
  each kind; the CPU llama.cpp backend from quay.io follows a floating `latest-cpu-llama-cpp` tag), `/configuration`
  (settings page, API keys file), `/data` (`database.db`: accounts, sessions, keys; chats, uploads, generated files).
- The entrypoint chowns these to uid 10001 and drops to it (`entrypoint.sh`).
- Checks: `checks/snapshot.sh` (model configs by hash and files by size, backends, users with role and status). The
  database runs in WAL mode: read it with its `-wal` and `-shm` files, or new accounts are missing.

## How it is set up
- `LOCALAI_AUTH=true`: accounts and sign-in (upstream's default is none: every route open). The first account becomes
  admin, so `setup/install.yaml` registers the recovery admin `admin@localai.invalid` before the route exists.
- YouEye ID through OIDC (coreos/go-oidc): `LOCALAI_OIDC_ISSUER` is `${sso.issuer}` (YouEye ID on the app network,
  equal to its discovery document's issuer, which go-oidc checks); discovery runs once at start and the OIDC routes are
  missing until a restart if it failed, without a log line (`core/http/routes/auth.go`, around
  `NewOAuthManager`): if "Continue with SSO" is missing, restart the app. Across a reboot YouEye ID started first
  (2026-12-13). Claims from the ID token only, no groups: admins come from the `admin_email`
  input (`LOCALAI_ADMIN_EMAIL`, needs `email_verified`) or the Users page.
- `LOCALAI_API_KEY` = the `api_key` secret, YouEye AI's key; it is an admin key on every route.
- Registration stays upstream's `open`. Mail from the box (`smtp:`) for resets and invites.
- Stopping takes up to `LOCALAI_SHUTDOWN_TIMEOUT` (20 s) + 21 s (1.9 s measured with a model loaded).

## Updating
- Re-pin the index digest, bump `version:`, read the release notes for env renames (`LOCALAI_*`), the data layout,
  auth changes and backend changes (an update may want newer backends: check a chat still answers).
- Test as an update with a model, a chat and a second user: `checks/snapshot.sh` before and after.
- Notifications (`notify.inbox`, YouEye 0.14.0): YouEye reads `/api/notifications` with the key a person pasted; nobody else gets any. Compare the route and its fields (`notifications`, `id`, `title`, `body`, `link`). LocalAI's own ntfy and webhook channels refuse an address on the box, so they are no way in.

## Gotchas and past incidents
- 2026-12-13: first release.
- 2026-12-14: 5.1.1 → 5.2.0 tested as an update on a box with a model, a chat and two YouEye accounts: 2 min, the
  readings identical (models, backends, users, chats), the chat answers, roles kept, stop 2.8 s.
- Gallery ids are `<gallery name>@<model>`, and the gallery's name is "Official model library", not `localai`:
  `POST /models/apply {"id":"Official model library@qwen3-0.6b"}` (`GET /models/available` lists them). A wrong id
  fails the job with "no model found".
- The first reply loads the model: on a clone short of memory (4 GB, swap full) it took 28 minutes; the next took
  1.7 s. The CPU llama.cpp backend holds about 1.5 GB with qwen3-0.6b loaded.
- 2026-12-14: needs YouEye 0.10.0 (`provides: ai-models`). Checked on 0.10.0-alpha.1: provider `app-localai` with its
  key in YouEye AI for everyone its access admits, YouEye AI's Test model answered by qwen3-0.6b; an update (test
  version) kept models, backends, users and chats and the provider. The sign-in suite's 20 s probe can time out while
  a model answers: run it when LocalAI is idle.
- 2026-12-20: 5.2.0 → 5.3.0 tested as an update on a box with a model, a chat and three accounts: 3.6 min, the
  readings identical, the chat answers, roles kept, stop 2.8 s. The image config is unchanged. The server update
  leaves the installed backends as they were: 5.3.0 shows "Backend upgrade available (new build)" for
  `cpu-llama-cpp` (`GET /backends/upgrades`), and `POST /backends/upgrade/cpu-llama-cpp` (admin) took 30 s; the chat
  answered on the new backend. Its log says once at start "Storage reclaim of generated files is not available"
  (the image's own `LOCALAI_GENERATED_CONTENT_PATH=/data/generated` lies inside its data path): upstream's image
  default, only the new reclaim of generated files (off by default) is affected. The bot's box ran 0.6.23, below
  `requires`, so it could not test: until its box is 0.10.0 or newer, LocalAI updates come here.
- 2026-12-24, 5.3.0.1: people paste their own LocalAI key (`api.auth`, `provision: manual`). On updates re-check
  `core/http/routes/auth.go` (`POST /api/auth/api-keys` still only for the signed-in person; an admin route for
  someone else would make `setup/api-user.yaml` possible: users keep the YouEye ID subject), `/api/auth/me` (401 for a
  bad key), the default key expiry, and the words on Account, API keys.
- 2026-12-24, 5.3.1: fixes only, no migration, sign-in and image config unchanged. The update bot's sign-in check needs the
  "Admin email" install question answered (`--set admin_email=…`): without it nobody but the recovery admin is LocalAI's
  admin and the check for an admin fails on any version. A person's model list (Users page, `PUT
  /api/auth/admin/users/<id>/models`) now applies to the model that answers: a request that names an allowed model in the
  address and another in the body gets 403, and so does one that names no model when the default isn't on the list. Chat
  completions with `n: 2` answer one choice (text completions two): upstream's.
  Tested as an update from 5.3.0.1 with data: 5 minutes with the queue, models, backends, people, keys and chats identical.
  Backends are published apart from the app: on 2026-12-24 `latest-cpu-llama-cpp` was still 5.3.0's build and there was no
  `v5.3.1-cpu-llama-cpp`, so `POST /backends/upgrade/cpu-llama-cpp` answered `no_update`. Look at the backend's tag on
  quay.io before the release notes promise a backend fix.
- 2026-12-25, 5.3.1.1 (same image): SearXNG for web search in the chats (`setup/connect-searxng.yaml`): `chats_web_searxng_url` through `POST /api/settings` with the app's key; `/configuration/youeye-searxng` keeps what we set, so an address somebody typed stays. It is read at each question, no restart. On updates re-check the field's name in `core/config/runtime_settings.go`.
- 2026-12-31: AI agents (`agents.yaml`): `agents-guide.json` is 91 of the over 600 calls in upstream's
  `swagger/swagger.json` of our version; what it leaves out (administration, nodes, add-ons, models, uploads) is
  refused. On updates compare those 91, look for new ones under `/api/chats` worth adding, and for new values of `POST
  /api/chats` and `/v1/chat/completions` that give a chat more tools.
