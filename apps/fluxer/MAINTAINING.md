# Maintaining Fluxer (`fluxer`)

## Upstream
- Project: https://github.com/fluxerapp/fluxer; image `ghcr.io/fluxerapp/fluxer` (built by upstream, multi-arch index). Server
  releases are the tags `fluxer-release@<year>.<month><day>.<number>`; the other tags are its desktop and phone apps.
- Check the signature of a new digest before pinning it:
  `cosign verify ghcr.io/fluxerapp/fluxer@<digest> --certificate-identity https://github.com/fluxerapp/fluxer/.github/workflows/release-image-set.yaml@refs/heads/main --certificate-oidc-issuer https://token.actions.githubusercontent.com`
- Operators' handbook: https://docs.fluxer.com/operator/ (upgrades, backups, voice servers).
- Licence: AGPL-3.0-or-later, artwork CC BY-SA 4.0. Nothing we use is behind a payment; its "Operator Pass" only supports the makers.

## One container
`fluxerd` starts and watches PostgreSQL, NATS, Meilisearch, SeaweedFS, LiveKit, the API (Node.js), the gateway and a web server,
all from the one image, as uid 65532. Its state is in `/var/lib/fluxer`; sockets are in `RUNTIME_DIRECTORY` (`/tmp/fluxer`).
Useful inside: `fluxerd health`, `fluxerd logs <part>`, `fluxerd psql`, `fluxerd users`.

## Data that matters
- `/var/lib/fluxer`: the database (people, communities, messages), uploaded files and `secrets.env` (made at the first start).
  Fluxer makes a copy of its own before it upgrades itself and keeps the last three.
- `/var/lib/fluxer/youeye-admins.json`: whom `youeye.mjs` made an admin. `youeye-issuer.json`: the address of YouEye ID the accounts
  are tied to.
- Checks: `checks/snapshot.sh`

## Updating
Compare with the new source what our files rely on (paths under `fluxer_api/src/api` unless another is named):
- `fluxer_native/internal/children/catalog.go`: the API still gets `FLUXER_API_NODE_OPTIONS`, `FLUXER_OPERATOR_SOCKET`, the
  database's address and password, and is still `AppEntrypoint.js`.
- `AuthSession.ts` and the tables `auth_sessions`, `auth_sessions_by_user_id`: a person's key is a row in both. Without
  `auth_method` a sign-in doesn't run out. Its token is `flx_` and 36 letters.
- `PostgresKvQueryExecutor.ts`: how keys and values are written in `fluxer_kv`.
- The tables `user_sso_identities`, `users` (`acls`), `read_states`, `user_guild_settings`, for `youeye.mjs`.
- The operator socket's `/admin/instance/config` and `/admin/users/<id>/acls` and `/admin/sso-identities/migrate`, and the setup page's choice that `setup.mjs` makes.
- `RestTransport.ts` in `fluxer_app/src`: the list its web app sends in `X-Fluxer-Features`; `youeye.mjs` sends the same for a
  person's key (`KNOWS`), else threads and polls are hidden from AI agents.
- That YouEye ID is still asked at its `/userinfo` with the `fetch` of Node.js.
- `openapi.json`: compare its calls with `agents.yaml`.
- Test on a box: a new admin and a new non-admin, rights taken away, a person's key, the notifications, a call between two people.

## App keys
Fluxer has keys for bots only (an application's token) and for admins. YouEye makes each person a sign-in of their own in Fluxer's
database (`youeye.mjs`, `makeKey`), marked `YouEye` in the list of devices, and signs it out again on removal.

## AI agents
Fluxer's whole API (`agents.yaml`), described by the guide it serves itself. No AI inside Fluxer, so no `ai:`.

## Gotchas and past incidents
- Accounts have a user name and no email address (`FLUXER_ACCOUNT_IDENTITY: username`). Fluxer reads this and `FLUXER_TAG_STYLE` at
  the first start only. So there is no mail to set up.
- YouEye ID is the only way in (`FLUXER_SSO_ENFORCED`, "Require SSO" in the admin panel), because the sign-in page otherwise hides it
  behind a password form. The variable is only the first value: what an admin saves stays. If YouEye ID is broken, turn it off
  inside the container through the operator socket (`PATCH /admin/instance/config`, `{"sso": {"enforced": false}}`).
- Fluxer replaces `NODE_EXTRA_CA_CERTS`; the box's certificate authority goes in `FLUXER_NODE_EXTRA_CA_CERTS`.
- An account is tied to the address of YouEye ID. After the box's address changes, `youeye.mjs` moves the accounts to the new one at
  the next start.
- Fluxer knows no admins from YouEye ID: `youeye.mjs` reads the groups when somebody signs in. A change counts from the next sign-in.
- Until `setup/install.yaml` has run, Fluxer shows a setup page that wants a token from its log. After it, new accounts are closed
  except through YouEye ID; an admin may open them in the admin panel.
- LiveKit tells browsers the address `FLUXER_LIVEKIT_NODE_IP` and its own ports, so they are fixed.
- `/run` is empty and root's in a container here: `RUNTIME_DIRECTORY`.
