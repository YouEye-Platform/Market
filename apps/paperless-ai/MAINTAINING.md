# Maintaining Paperless-AI (`paperless-ai`)

## Upstream
- Project: https://github.com/clusterzx/paperless-ai; image `docker.io/clusterzx/paperless-ai`, built by upstream, tag = version without `v`, amd64 and arm64. `-gpu` tags are the same with NVIDIA's libraries: not ours.
- Versions: semver, a minor release every few days. Release notes: https://github.com/clusterzx/paperless-ai/releases
- The Debian base (`node:22-bookworm-slim`) has no DHCP client: the first connection of a new install restarts the app once.

## Data that matters
- All in `/app/data`: `paperless-ai.db` (SQLite: accounts, keys, history, the documents of its own archive), `library/` (their files), `config.json` (settings, the key that signs sessions and encrypts saved mail passwords), `backups/`.
- `index.db` (the search index) and `models/` are made or downloaded again when they are missing.
- `youeye-paperless-ngx.env` is there while Paperless-ngx is connected: its address and one person's token.
- Checks: `checks/snapshot.sh`.

## Updating
- `files:` must stay inside `/app/data`: the engine takes them only in a `data:` folder.
- `command:` is upstream's `CMD` with `--env-file-if-exists` (Node 22.9 or newer) and the full path. Compare the Dockerfile's `CMD`, base image and data folder.
- `setup/api-user.yaml` uses upstream's own `ApiKeysRepo` (`src/server/db/accessRepo.ts`, `create`), the tables `users` (`oidc_subject`, `disabled_at`) and `api_keys` (`name`, `revoked_at`), and the scopes in `src/server/access/scope.ts`. Compare them, and make a key on the test box.
- The names of the variables are in `src/server/config/legacy.ts`. A renamed one only leaves its setting empty.
- `src/server/firstAccount.ts`: while there is no account, `PAPERLESS_AI_ADMIN_*` must still make one, or the first visitor does.

## Gotchas and past incidents
- 2026-12-27 (4.12.0, YouEye 0.13): every YouEye ID sign-in ended with "The provider did not confirm the sign-in". openid-client percent-encodes the client id and secret in `Authorization: Basic` (right by RFC 6749), YouEye ID compared them undecoded and answered 401. `youeye.mjs` (`files:`, loaded with `--import`) sends them plain, to YouEye ID only. It can go once YouEye ID decodes them and the app requires that YouEye version.
- 2026-12-27 (4.12.0): signing out would go through YouEye ID and back to `/login`, which YouEye ID refuses (it returns people only to an app's front page). `OIDC_PROVIDER_LOGOUT=false` keeps it to Paperless-AI's own session.
- 2026-12-27: with Paperless-ngx connected there is no view per person, so a new install is "Only me" (`default_access: owner`).
- 2026-12-27: the setup wizard is left to the first admin. With everything in the environment upstream skips it and starts on all documents at once.
- 2026-12-27: after Paperless-ngx is disconnected, the search index keeps the text of its documents until the next connection or until the app is removed with its data.
- 2026-12-27: without a mail relay on the box, `PAPERLESS_AI_SMTP_PORT` (587) and `_SECURITY` (none) are still set and lock those two fields in Settings: mail goes through the relay in YouEye's settings, not through a server of the app's own.
- 2026-12-29 (4.12.0.5, same image): YouEye reads `/api/notifications` with each person's key (`notify.inbox`). Compare the route in `src/server/routes/access.ts` (`items`, `id`, `title`, `body`, `link`, `read`) and what is added to the list (`repos.notifications.add`): it must stay quiet and personal. A workflow "analysis failed" is not made for the household: with the AI away it would tell about every document.
- 2026-12-29 (4.12.0.5): the embedding model comes from `youeye.mjs`, which sets `RAG_EMBEDDING_*` before the app reads the environment, unless `rag.embeddingProvider` in `config.json` is something else than `local`. Compare the names in `src/server/config/legacy.ts`. The app embeds everything again by itself when the model changes; words are still found meanwhile.
- 2026-12-30 (4.13.1): two migrations. 33 builds the table of e-mail accounts again: test an update with an e-mail account in the app's own archive. 32 adds the table `lib_pending_pdfs`, so the number of tables in `checks/snapshot.sh` goes up by one. From here on a missed scheduled backup is made five minutes after the start.
- 2026-12-31: AI agents (`agents.yaml`): `agents-guide.json` is written by hand from `src/server/routes/` of v4.13.1;
  the guide the app makes of itself (`/api-docs`) has hardly any words. On updates compare those files and
  `src/server/http/policy.ts` (what a key may do).
- 2027-01-01 (4.13.2): one migration, 34: the list of words in the app's own archive (`lib_words`, and the view `lib_fts_terms` on the full text index). It is made from the documents, so `checks/snapshot.sh` shows it and doesn't compare it.
- 2027-01-02 (4.13.3): no migration. New documents in the app's own archive follow the processing rules (`heldBack` in `src/server/processing/engine.ts`): with automatic processing off a new one waits for a scan, before it was analysed on arrival. A test that uploads and expects an analysis must turn it on or ask for the document.
- 2027-01-01: the image has no npm, npx or yarn any more; `node` and `docker-entrypoint.sh` are as before.
- 2027-01-01: an install from the command line is "Only me" for the box's own admin account (`default_access: owner`). Test people get in only after the access is set to everyone; until then YouEye ID refuses them and the sign-in tests fail with an empty name.
