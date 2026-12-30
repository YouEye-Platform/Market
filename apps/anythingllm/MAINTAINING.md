# Maintaining AnythingLLM (`anythingllm`)

## Upstream
- Project: https://github.com/Mintplex-Labs/anything-llm (`server/`, `collector/`, `frontend/`); image `docker.io/mintplexlabs/anythingllm`, tag = version without `v`.
- Versions: semver, about two releases a month; `latest` is built from every commit, so pin the version tag.
- Release notes: https://github.com/Mintplex-Labs/anything-llm/releases

## Data that matters
- All in `/app/server/storage`: `anythingllm.db` (SQLite: accounts, workspaces, chats, settings), `documents/`, `lancedb/` (vectors), `models/` (downloaded, can come again), `youeye-settings/settings.env` (what an admin changed in the settings, with keys; mode 0600).
- `youeye-settings/state.json` says what YouEye put into those settings: the address of YouEye AI (`ai`, `jobs`), the search model for documents (`search`) and what web search was before SearXNG.
- Checks: `checks/snapshot.sh`.

## Updating
- `start.sh` is the image's `docker/docker-entrypoint.sh` with our parts. Compare it at the new tag. A stop must take seconds.
- `youeye.js prepare` runs after the migrations and before the server: compare `dumpENV` in `server/utils/helpers/updateENV.js` (one `KEY='value'` per line), `system_settings` (`label`, `value`), `multi_user_mode` and `agent_search_provider`.
- `youeye.js` in the server adds two routes when `server/index.js` loads `./endpoints/system`, before upstream's own (the first one guards upstream's `/request-token/sso/simple`), and uses `User.create`, `User._update`, `TemporaryAuthToken.issue` and the page `/sso/simple?token=`. If the hook finds nothing, the server stops with "the sign-in could not be added" and the update rolls back. `tests/anythingllm-sign-in.spec.mjs` runs the sign-in against a made-up YouEye ID; it can't see a change upstream, so also sign in as an admin and as somebody else on a test box.
- User ids must never be used twice (`AUTOINCREMENT` in the migrations): a link to a deleted account would otherwise open somebody else's.
- The first start must leave `web-browsing` on (`migrateWebBrowsingToDefault`): never mark the onboarding as done before it.

- YouEye AI's other jobs (`youeye.js prepare`, from 1.21.0.2; 1.21.0.1 was only on a test market; while YouEye AI is turned off its key is refused, `prepare` asks for that at the start and takes these jobs out, so the built-in Whisper reads recordings again): compare the names in `KEY_MAPPING` of `updateENV.js` for `STT_*`, `WHISPER_*`, `TTS_*`, `IMAGE_GEN_*` and `EMBEDDING_*`, the kinds `generic-openai` and `localai` (pictures; take a generic kind when upstream gets one, LocalAI's can't change an attached picture), and what `handleVectorStoreReset` resets.

## Gotchas and past incidents
- 2026-12-29 (1.21.0.2): a new search model for documents empties every workspace upstream, so `prepare` puts YouEye AI's in only while `document_vectors`, `workspace_documents`, `vector-cache/` and `lancedb/` are empty, and never takes out one that has read documents. After "Use another search model" in YouEye, an admin also has to pick it in AnythingLLM (Settings, Embedder).
- 2026-12-26 (1.21.0), app keys: none. AnythingLLM's API keys belong to the instance: each can read every workspace and chat as anybody, so YouEye can't give a person their own.
- 2026-12-26: `GENERIC_OPEN_AI_MODEL_TOKEN_LIMIT` is 4096 without a setting, which leaves no room for documents and agent tools.
- 2026-12-26: the server treats `SIMPLE_SSO_*` as on when they are set at all, also to `false`.
- 2026-12-26: scheduled jobs, the Telegram bot and the Gmail, Google Calendar and Outlook skills are `isSingleUserMode` upstream, so they are missing with accounts on. Look again at each version; the listing says so.
- 2026-12-26: `/sso/simple` takes a one-time token from any browser and follows `redirectTo`, also to `javascript:`. `youeye.js` lets only the browser that signed in use the token, so sign-in links made with an API key (`/v1/users/:id/issue-auth-token`) don't work here.
- 2026-12-26: never load `youeye.js` with `node -r`: the server's workers (embedding, cleanup) inherit it and stop.
- 2026-12-26: Express reads `?error[toString]=x` as an object that can't become text. Check the type of every query value, inside the `try`: a rejection in an async route stops the server.
- 2026-12-26: YouEye gives the folder of `files:` (`storage/youeye/`) back to root at every start, so the app can't write there; its settings are in `storage/youeye-settings/`.
- 2026-12-26: with tools, every chat is an agent chat (Chat mode "Agent", upstream's default) and the model decides whether to search the documents; qwen2.5:1.5b didn't, unless asked. Chat mode "Chat" always searches: use it for tests with a small model.
