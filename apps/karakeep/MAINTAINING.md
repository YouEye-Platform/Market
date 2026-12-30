# Maintaining Karakeep (`karakeep`)

## Upstream
- Project: https://github.com/karakeep-app/karakeep (formerly Hoarder); image: `ghcr.io/karakeep-app/karakeep` (built by upstream); sidecars `docker.io/getmeili/meilisearch` and `ghcr.io/karakeep-app/karakeep-chrome` (upstream's Chrome build)
- Versions: semver (`0.36.0`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one (for example a sidecar bump). The Chrome sidecar is pinned to the release that matches Karakeep's.
- Release notes: https://github.com/karakeep-app/karakeep/releases

## Data that matters
- `/data`: the SQLite database `db.db` and the assets (screenshots, archives, uploads). Sidecar `/meili_data`: the search index, rebuildable (Admin > Reindex all bookmarks).
- Checks: `checks/snapshot.sh` (the SQLite file `/data/db.db`, `__drizzle_migrations` shown only, and the files under `/data/assets`)

## Updating
- Migrations run before the web service starts (s6 `init-db-migration`); the health check waits for it (timeout 300).
- Bump Meilisearch only to a release whose index upgrade works in place: `MEILI_UPGRADE_DB=true` makes a newer image upgrade the index at start instead of refusing it. Compare to the Meilisearch version in upstream's compose file.
- Chrome sidecar: match upstream's compose file for that release.
- AI is optional; with it off the `${ai.*}` values are empty and Incus drops them.
- AI agents (`agents.yaml`, docs/agents.md): `agents-guide.json` is `packages/open-api/karakeep-openapi-spec.json` of our version, unchanged. On updates take the new file and look for new admin, key or backup calls.

## Gotchas and past incidents
- Always: no `command:` on the main container. s6-overlay's `/init` must be PID 1, and Incus makes an entrypoint PID 1 only when it is exactly `/init`; a shell wrapper fails with "s6-overlay-suexec: fatal: can only run as pid 1".
- Always: Incus sets `HOME` from the image user's passwd entry (`/nonexistent`); the Chrome sidecar's crash handler then exits ("--database is required"), so the manifest gives it `HOME=/tmp`.
- Always: the install creates the admin account (`admin@youeye.local`, generated password) because Karakeep makes its first account admin and sign-up is open. People signing in with YouEye ID are regular users.
- 2026-12-18: Meilisearch v1.60.2 is a security patch, packaged as Karakeep 0.36.0.4. Keep the tag in a comment above the digest pin for OCI runtime compatibility.
- 2026-12-11: Meilisearch v1.60.0 to v1.60.1 shipped as 0.36.0.3 (a ranking-recall fix, dependency security updates, the legacy indexer code removed); a patch release, the index still goes through the `upgradeDatabase` task at start.
- 2026-12-07: Meilisearch v1.59.0 to v1.60.0 shipped as 0.36.0.1; the index upgraded in place (an `upgradeDatabase` task, succeeded) with the same documents and search hits. The journey's sign-in click on a fresh template clone sometimes doesn't reach YouEye ID ("never reached YouEye ID"); a retry passes.
- 2026-12-03: Meilisearch v1.55.0 to v1.59.0 shipped as a rebuild; the index upgraded in place and search worked afterwards.
- 2026-11-24: AI with a real model group was not verified live (the test box's group had no provider).
- 2026-12-24, 0.36.0.5: per-person API keys (`setup/api-user.yaml`, YouEye 0.11.0). Karakeep makes a key only for the signed-in person, so the recipe writes the `apiKey` row the way `generateApiKey` does (`packages/trpc/auth.ts`: `ak2_<keyId>_<secret>`, SHA-256 of the secret in base64, scope `fullaccess`), finding the person by `account.accountId` = their YouEye ID subject (provider `custom`). On updates re-check that function, the `apiKey` and `account` tables (`packages/db/schema.ts`) and that the image still has `/db_migrations/node_modules/better-sqlite3`.
- 2026-12-25: `CHAT_ENABLED` does nothing in 0.36.0 (a setting and tables, no page or endpoint; upstream took it out of its docs), so a chat about the bookmarks can't be turned on. Look again when a release announces it.
- 2026-12-29, 0.36.0.6 (same image): search by meaning with YouEye AI's embedding model. `data/youeye/start.mjs` (`S6_STAGE2_HOOK`, before the services) asks the model once for the length of its vectors, keeps it in `data/youeye/embedding.json` and sets `EMBEDDING_DIMENSIONS` and `EMBEDDING_ENABLE_AUTO_INDEXING`; without a model or an answer it sets nothing and Karakeep starts as before. With another model it deletes the Meilisearch index `bookmarks_vectors` (`packages/plugins/vectorstore-meilisearch/src/index.ts`). On updates compare the `EMBEDDING_*` names in `packages/shared/config.ts`, the index name, that the services still start with `with-contenv`, and that `/usr/local/bin/node` is there.
- 2026-12-29, 0.36.0.7: YouEye keeps the key and the models' names in the app when AI is turned off, and restarts it. `start.mjs` asks the provider's `/models` at each start and, on a clear "off", removes the AI variables from `/run/s6/container_environment`; before that every new bookmark was marked as failed and "Semantic" answered 500. A new variable under `ai:` belongs in its list too.
- Bookmarks saved before that get no vectors by themselves: a Karakeep admin presses "Regenerate embeddings for all bookmarks" (Admin, Background jobs). YouEye admins are not Karakeep admins by themselves.
