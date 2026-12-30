# Maintaining Blinko (`blinko`)

## Upstream
- Project: https://github.com/blinkospace/blinko (`server/`, `app/`, `prisma/`); image `docker.io/blinkospace/blinko`, tag = version.
- Versions: semver, a release every month or two.
- Release notes: https://github.com/blinkospace/blinko/releases

## Data that matters
- PostgreSQL database `blinko`: everything but the files. Schema `pgboss` holds its jobs; schema `youeye` is ours: `people` (YouEye ID's `sub` → account) and `state` (which AI provider and models are ours).
- `/app/.blinko/files`: uploads. `/app/.blinko/vector`: the index of AI search (can be rebuilt in Settings, AI).
- Checks: `checks/snapshot.sh`.

## Updating
- `start.sh` is the image's `start.sh` with our parts: compare it at the new tag (`dockerfile`). A stop must take seconds.
- `youeye.js` relies on these upstream files; read them at the new tag:
  - `server/routerExpress/auth/config.ts`: a custom provider asks `wellKnown` with the global `fetch` at every sign-in, then its `userinfo_endpoint`, then takes the account by `name` and `loginType: 'oauth'` and puts that account's `role` into the session. If it stops asking that way, sign-in fails; it can't fall back to upstream's own matching, because the address it gets exists only in our hook.
  - `prisma/schema.prisma`: `accounts`, `config` (`{type, value}`), `aiProviders`, `aiModels`. A migration that adds its own unique index on names may collide with ours (`youeye_oauth_name`).
  - `server/aiServer/aiModelFactory.ts`: the config keys `mainModelId`, `embeddingModelId` and the other model ids.
- `start.sh` changes one condition in `server/index.js` (upstream: `completions` in `server/aiServer/index.ts`), so that a question works without an embedding model. When upstream's text has changed, the log says `this Blinko looks through notes in another way`: ask the assistant something, and drop the change once upstream answers by itself.
- `tests/blinko-sign-in.spec.mjs` runs it against stand-ins; it can't see a change upstream, so sign in as an admin and as somebody else on a test box, and turn YouEye AI off and on.

- Search and speech models of YouEye AI (`setJobs` in `youeye.js`, from 1.8.9.2): compare `getAiModelConfig` and `rebuildVectorIndex` in `aiModelFactory.ts` (`config.embeddingDimensions` of a model), `RebuildProgress` in `server/jobs/rebuildEmbeddingJob.ts` (the row `rebuild-embedding-progress` in `cache`, the queue `rebuildEmbedding` in `pgboss`), `transcribeAudio` in `aiServer/index.ts` (needs the capability `audio`), and whether something uses `imageModelId` or `rerankModelId` by now.

## Gotchas and past incidents
- 2026-12-29 (1.8.9.2): the changed condition in `start.sh` stays: it goes by `embeddingModelId`, so with a search model the assistant looks through the notes as upstream meant, and without one it still answers. With a model but no index every question fails, so `youeye.js` starts the rebuild in the same step that sets the model. It measures the vector's length first, because upstream guesses it from the name (any `bge…` is 768, and an unknown name is refused).
- 2026-12-30 (1.8.9.4): with a search model Blinko also reads attachments, and `loadFileContent` (`server/aiServer/index.ts`) gives every file that isn't PDF, Word, text or CSV to LangChain's `UnstructuredLoader`, which posts it to `api.unstructured.io`. `UNSTRUCTURED_API_URL` in the manifest points it at a port of the app itself that nothing listens on. On updates check that `node_modules/@langchain/community/dist/document_loaders/fs/unstructured.cjs` still reads that variable, and upload a sound file: the log must not name `api.unstructured.io`.
- 2026-12-26 (1.8.9), app keys: none. An access token is a signed text good for 100 years: making a new one doesn't end the old one, and nothing in Blinko can.
- 2026-12-26: a session (30 days) and an access token carry the role they were made with. Somebody who stops being an admin of the box loses it here at the next sign-in, but a session or token from before keeps it until it ends. Deleting the account doesn't end it either: Blinko reads the role from the token and never looks the account up.
- 2026-12-26: `config.list` checks the whole `oauth2Providers` list (`shared/lib/types.ts`, `ZOAuth2ProviderSchema`) for every admin: one missing or misspelt key in our entry and no admin sees any setting. The spec checks the keys.
- 2026-12-26: people who aren't admins get only `config` rows that belong to somebody (`userId`), so upstream hides the assistant from them unless `mainModelId` has one. Ours belongs to the installer's admin.
- 2026-12-26: upstream's own "Link account" lets a person open a local account from their YouEye ID sign-in, after typing its password. The linked account's role then counts, not ours.
- 2026-12-26: a second provider that an admin adds in Settings, SSO finds accounts by name alone, so it could open a YouEye ID person's account of the same name. Upstream works that way.
- 2026-12-26: Blinko's jobs run as account 1, so the installer's admin must stay. Blinko refuses to delete an admin.
- 2026-12-26: `server/seed.js` turns an empty password into the hash of an empty password at every start, so accounts made by us get one that nobody has.
- 2026-12-27: `accounts` changes at every sign-in (a new access token in the row), and `attachments` at the first start after an upload (`server/seed.js` fills in its folder), so a snapshot taken right after either differs once.
- 2026-12-27: the assistant's note search matches exact words. A small model (qwen3:1.7b) sometimes searches for a whole phrase or overlooks what it got; ask it for one word when testing.
- 2026-12-27: a new password set in Settings, User List may need half a minute: Blinko keeps what it read about a name for 20 seconds after a failed sign-in.
