# Maintaining Open WebUI (`open-webui`)

## Upstream
- Project: https://github.com/open-webui/open-webui; image: `ghcr.io/open-webui/open-webui` (built by upstream, multi-arch)
- Versions: semver with a `v` tag (`v0.13.5`), releases come almost daily; ours drops the `v`, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/open-webui/open-webui/releases
- Licence: the "Open WebUI License"; keep the notice file and the listing's licence text in step with upstream's.

## Data that matters
- `/app/backend/data`: the SQLite database (users, chats, settings), uploads and the vector store. No shared database.
- Checks: `checks/snapshot.sh` (people, sign-ins, chats and every message, folders, notes, memories, prompts, tools, functions,
  knowledge bases, files, tags, channels and groups, read column by column from `webui.db`; automations, the alembic head and the
  table count shown only)

## Updating
- Migrations run at start and can take minutes on a large chat history (health timeout 300). Test an update on a test box that has chats and check that they are all still there.
- Most minor versions (0.13 -> 0.14) carry schema migrations and renamed environment variables that upstream keeps reading under
  the old name for a while; read the release notes' "Changed" section and move to the new names in the same update.
- The install-time admin depends on `signup()` in `backend/open_webui/routers/auths.py` still making the first account admin
  whatever `ENABLE_SIGNUP` says; check it at every new minor version.
- `ENABLE_PERSISTENT_CONFIG` stays `false`: the environment is the configuration on every start, so AI Settings and address changes arrive. Settings changed in the admin panel last until the next restart.
- Roles follow YouEye ID at every sign-in through the `openwebui_role` claim. The install creates the first account `admin@localhost`, because Open WebUI makes the first sign-up an admin whatever `ENABLE_SIGNUP` says.

## Gotchas and past incidents
- 2026-11-25: 0.13.5 moves chat history to one row per message on first start. Tested on a test box with real chats; said in the release notes.
- 0.13.4.1 added the install-time admin (`setup/install.yaml`), closing the first-visitor admin window.
- 2026-12-09: 0.14.0 migrates the database at first start (config one row per key, automations to triggers and an action,
  chat.tasks -> chat.todos, hashed API keys, team and task tables); a test box's chats, messages, folders, notes, memories, prompts
  and tools came through identical. `TASK_MODEL_EXTERNAL` became `SYSTEM_MODEL_EXTERNAL` (the old name still read). The admin
  screenshot follows the docs repo's `static/images/admin/admin-general.png`, which upstream replaces with each settings redesign.
- 2026-12-09: a box that installed 0.13.4 or older and took 0.13.4.1 or 0.13.5 on a YouEye older than 0.6.20 has no
  `admin_password` file (that YouEye made no new secrets in an update), and every later update stops with
  `installed-secret-missing` until the engine handles it. No account uses the secret on such a box (the install step that
  creates `admin@localhost` never ran there). Not fixable in the catalog: renaming the secret would break boxes that have it.
- 2026-12-18: 0.14.1 drops `auth.active` and archives deactivated people instead (`user.archived_at`, migration
  b475faffe76a); the check's "sign-ins" reading changed shape and the update bot reported "readings differ". The check
  now reads one sign-in flag from either place (no data had changed). 0.14.2 keeps browser sessions in HTTP-only cookies
  (people sign in again after the update; `localStorage.token` is gone, so scripts in a page call the API with the
  cookie) and still makes the first sign-up admin (`signup_handler`); bearer sessions for the install's API call stay
  on (`ENABLE_BEARER_SESSIONS`, default true). The bot's box failed `setup/install.yaml`'s sign-up step on 0.14.0 and
  0.14.2 alike, while a clone installed 0.14.2 first time: the engine's setup `http` step makes one attempt with a 30 s
  limit, so a slow first start can fail it. Look at the box's Control Panel log before changing the step.
- 2026-12-19: 0.14.3 is a security release (fixes not itemized until their CVEs) with no migration and the same image
  config. The bot handed it over because its box failed to install the current 0.14.2 three times (the same
  install-step failure as above); a clone installed 0.14.3 at once, and a test box updated in place with identical
  readings. A failed fresh install on a lab clone that says `EAI_AGAIN pkg-containers.githubusercontent.com` in the
  Control Panel's console log (`/var/log/incus/youeye-control/console.log`) is the lab's DNS: try again.
- 2026-12-24, app keys: none yet (`api.auth`). 0.14.3 makes a key only within 5 minutes of a sign-in whose ID token carries `auth_time`
  (`utils/auth.py`, `require_recent_auth`), and YouEye ID sends none: with keys switched on, two people on a fresh install got
  403 `reauthentication_required`. Don't set `ENABLE_REAUTHENTICATION=false` for it. Once YouEye ID sends `auth_time`: `provision: manual`,
  with `ENABLE_API_KEYS` and `USER_PERMISSIONS_FEATURES_API_KEYS` on (upstream's default is off).
- 2026-12-25, 0.14.3.1 and 0.14.3.2 (same image): connects to SearXNG for web search. The connection writes `ENABLE_WEB_SEARCH`, `WEB_SEARCH_ENGINE` and `SEARXNG_QUERY_URL` (the names are in `backend/open_webui/config.py`; check them on every minor version) and restarts the app. The check reads the environment of the app's own process: process 1 in the container is Incus's, whose environment never shows it.
- 2026-12-29, 0.14.3.4 (same image; 0.14.3.3 was only on a test market): YouEye AI's speech, picture, re-ranking and search models. `data/youeye/ai.env` (from `files:`,
  loaded by `command:`) sets the engine, address and key of a job only when its model variable has a value. On every version
  compare the names in `backend/open_webui/config.py` (`AUDIO_STT_*`, `AUDIO_TTS_*`, `IMAGES_*`, `IMAGE_*`, `RERANKING_*`,
  `EXTERNAL_RERANKER_*`, `EMBEDDING_*`) and that an image request still leaves out an empty size and, for a model matching
  `IMAGE_URL_RESPONSE_MODELS_REGEX_PATTERN`, `response_format` (`routers/images.py`).
- AI turned off in YouEye: the app keeps every variable, YouEye AI refuses its key (403 `installation_disabled`) and YouEye restarts
  it. `data/youeye/ai-off.py` asks at the start and `ai.env` then takes our models out, so voice notes are written down by the built-in
  Whisper again instead of failing.
- Search model: `data/youeye/embedding.py` allows YouEye AI's embedding model only while nothing is indexed, or when most of the
  index has other vectors than the image's own model (384 numbers: an admin chose another one and pressed Reindex), and
  remembers it in `data/youeye/embedding-model`. It reads the table `collections` of `vector_db/chroma.sqlite3`: check it when
  chromadb moves, and `OWN` when the image's default model changes. A new model that also has 384 numbers looks like the old
  one; then write its name into `data/youeye/embedding-model` by hand. Never tell anyone to press "Reset vector storage":
  it deletes the knowledge bases.
