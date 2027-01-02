# Maintaining Sure (`sure`)

## Upstream
- Project: https://github.com/we-promise/sure; image `ghcr.io/we-promise/sure` (built by upstream, multi-arch index). The
  main container and the sidecar `worker` always use the same digest.
- Versions: the date of the release (2026.12.31). Ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/we-promise/sure/releases
- Sidecar `postgres`: `docker.io/pgvector/pgvector` (1.0.0-pg18-trixie). An update can't change it, except to a newer
  PostgreSQL major (`database.engine_upgrade`). Sidecar `valkey`: `docker.io/valkey/valkey` (9.2.2).
- Licence: AGPL-3.0. "Maybe" is a trademark of Maybe Finance, Inc.: only to say where Sure comes from.

## Data that matters
- `postgres`: everything people entered, and the text of the documents they uploaded (`vector_store_chunks`).
- `/rails/storage`: uploaded files. `youeye/` there is written by YouEye, `youeye-settings/` is made once: the key pair for
  browser notifications, and which embedding model made the documents' vectors.
- `secret_key_base` encrypts bank connections and keys: it must never change.
- Checks: `checks/snapshot.sh`

## Updating
Compare with the new source what our files rely on:
- `config/auth.yml`: `auth.rb` adds the groups under the `redirect_uri` line of `openid_connect`. When the line changed, the
  start stops on purpose and the update is taken back.
- `app/controllers/sessions_controller.rb` (`openid_connect`) and `app/models/oidc_identity.rb` (`extract_groups`,
  `create_from_omniauth`, `apply_role_mapping!`) for `youeye.rb`, and the cache key `sso_providers_config`.
- `app/models/vector_store/pgvector.rb` and `app/models/ai/embeddings.rb` for `documents.rb`.
- `app/models/api_key.rb` and `app/controllers/settings/api_keys_controller.rb` for a person's key (`setup/api-user.yaml`).
- `bin/docker-entrypoint` and the image's CMD: `start.sh` ends in them. `.env.example`: new settings go into the main
  container and into `worker`.
- `app/controllers/api/v1/insights_controller.rb` for the notifications.
- `docs/api/openapi.yaml`: make `agents-guide.json` again from it; a new call that sends, deletes or changes much at once
  may need a rule in `agents.yaml`.
- Test on a box: a new admin and a new non-admin; a person without email; AI on, off and on again; a person's key.

## App keys
YouEye makes each person's key with Sure's own code (`setup/api-user.yaml`). Sure keeps people apart by household (family),
so a key sees what its person sees.

## Gotchas and past incidents
- The first person who signs up gets the whole server (`super_admin`): `setup/install.yaml` makes that account first.
- Sure reads a person's groups only from the second sign-in on, never takes the server role away, and refuses a person
  without an email address. `youeye.rb` adds those three.
  It also keeps the sign-in's state in a cookie of its own (`youeye_sign_in`): the login page's passkey request overwrites
  Sure's session cookie in the first second, and a quick click then ended in "Single sign-on authentication failed"
  (2026.12.31). Drop it when Sure no longer asks for passkeys as the page opens, or keeps its session on the server.
- A new household has no time zone in Sure and its days would be UTC's (its welcome asks for language, currency and date
  only): `youeye.rb` gives it the box's.
- The worker starts first: its `command:` waits for `start.sh` in the app's folder, and that waits for the app's `/up`
  (the migrated database).
- `GET /api/v1/insights` answers 403 `feature_disabled` until the person turns on "Preview features".
- A body like `{"transaction": {…}}` can't be said in `api.tools`; adding entries goes through `agents.yaml`.
