# Maintaining BookOrbit (`bookorbit`)

## Upstream
- Project: https://github.com/bookorbit/bookorbit; images: `ghcr.io/bookorbit/bookorbit` and
  `ghcr.io/bookorbit/bookorbit-read-aloud-worker` (built by upstream, multi-arch indexes). Both always at the same version.
- Versions: semver (3.14.0). Ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/bookorbit/bookorbit/releases
- Sidecar `postgres`: `docker.io/pgvector/pgvector` (1.0.0-pg18-trixie, as upstream's compose file asks for pgvector on
  PostgreSQL 18). An update can't change it, except to a newer PostgreSQL major (`database.engine_upgrade`).
- Licence: AGPL-3.0-only with additional terms. Run it unmodified; never hide "Powered by BookOrbit".

## Data that matters
- `postgres`: everything people did (accounts, progress, highlights, shelves) and every setting.
- `/data`: covers, uploads on their way, fonts, read-along books. The app hands all of it to user 1000 at each start.
- `/library/added`: books added in BookOrbit and fetched requests.
- `/youeye`: `start.sh`, `youeye.cjs` and `state.json` (what YouEye set, so it changes nothing else).
- The household's Books, Audiobooks and Downloads are mounted read-only.
- Checks: `checks/snapshot.sh`

## Updating
`youeye.cjs` writes in BookOrbit's database. Compare with the new source (`server/src`):
- `db/schema/ai.ts` (`ai_connections`), `common/constants/app-settings.constants.ts` and `modules/ai/ai-settings.service.ts`
  (key `ai.slots`, the slots fast, careful and vision);
- `db/schema/tts.ts` (`tts_providers`), `db/schema/email-providers.ts`;
- `common/secrets/aes-gcm-secret.ts` and `modules/email/email-encryption.service.ts` (how secrets are encrypted);
- `db/schema/auth.ts` (`auth_sessions`, `users`) and `modules/auth/auth-session.service.ts` (the token's fields): every setup
  file depends on `youeye.cjs session`;
- `db/schema/oidc.ts` (`oidc_identities`) for a person's key;
- `user_library_access` and `oidc_permission_grants` for the two triggers of `youeye.cjs levels` (see below);
- `packages/types/src/api-keys.ts` (`API_KEY_GRANTABLE_PERMISSIONS`, read from the image) and `modules/api-key/` for a person's key;
- `packages/types/src/permissions.ts`: a new right goes into `setup/sso.yaml` (everyone), or `RIGHTS` in `youeye.cjs` and
  `sso.role_claim` (admins). Installed copies don't get it by an update;
- `server/entrypoint.sh`: `start.sh` ends in it.
- `modules/book-request/indexers/` (`request_indexer_managers`, `POST …/:id/sync`) for `youeye.cjs indexers`;
- `packages/types/src/notification.ts`: new kinds of message worth a notification go into `notify.inbox.titles`.
- `agents-guide.json` is ours: compare `/api/docs-json` (with `SWAGGER_ENABLED=true`) with the version before.
- Test on a box: AI on, off and on again; sign-in off and on; a person's key; a request fetched through a download client.

## Gotchas and past incidents
- Deleting the sign-on provider deletes who is who (`oidc_identities`). People are then refused, because their user name is
  taken by their own account. So `setup/sso.yaml` changes the provider and `remove:` switches it off.
- User names and email addresses are unique: the setup account is `bookorbit-admin`, so that a person called admin can sign in.
- At every sign-in BookOrbit takes a right that a group mapping names away from everybody outside the group, also when an
  admin gave it by hand. So the everyday rights are not mapped.
  Tried on 2027-01-02: an everyday right an admin takes away stays away; a mapped right given by hand is gone after
  the person's next sign-in (the listing says so).
- One group name carries one right (`oidc_group_mappings` is unique per name; a second one answers 500). So YouEye ID sends
  admins the claim `bookorbit_rights`, a list with the name of each right (`sso.role_claim`, 16 entries at most).
- Everybody is a "viewer" in every library (`assignViewerLibraries` in `modules/user/user.repository.ts`), administrators too,
  and adding, editing and deleting a book needs "editor" (`verifyAccessLevel`). `youeye.cjs levels` makes two triggers in the
  database, once at the install (`youeye_new_access`, `youeye_new_editor`): look there first when a migration of
  `user_library_access` or `oidc_permission_grants` fails.
- A key may hold only rights its person has (400 "The owner does not hold"), so `youeye.cjs session <subject>` makes the list.
- Prowlarr's indexers come over only at a sync; BookOrbit has no timer for it. `start.sh` syncs every ten minutes.
- The reading journal and some of the dashboard (what I'm reading, goal, streak) answer only BookOrbit's phone app
  (`@RequireAppAttest`, 403 `APP_ATTEST_REQUIRED`): they are not in `agents-guide.json`.
- The worker starts before the app has handed `/data` to user 1000; its `command:` waits for that.
- Read-along books need a library that isn't read-only and keeps one folder per book: only "Added in BookOrbit". The worker
  fetches its speech model at the first book. 41 minutes of audio took 80 seconds on four processor cores.
