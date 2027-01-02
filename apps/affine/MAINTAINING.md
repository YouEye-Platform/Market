# Maintaining AFFiNE (`affine`)

## Upstream
- Project: https://github.com/toeverything/AFFiNE; image `ghcr.io/toeverything/affine` (built by upstream, multi-arch
  index). `stable` is the newest stable version; `beta` and `canary` are test builds.
- Release notes: https://github.com/toeverything/AFFiNE/releases
- Sidecar `postgres`: `docker.io/pgvector/pgvector` (pgvector is needed). An update can't change it, except to a newer
  PostgreSQL major (`database.engine_upgrade`). Sidecar `valkey`: `docker.io/valkey/valkey`.
- Licence: MIT; the server code (`packages/backend/server`) has AFFiNE's Enterprise Edition licence, which allows
  self-hosting. The free edition holds 10 people in a workspace, 100 MB a file and 30 days of a page's history. Sign-in
  through OpenID Connect and AI with keys of one's own need no paid licence.

## Data that matters
- `postgres`: pages (Yjs documents in `snapshots` and `updates`), people, workspaces, comments, AI chats.
- `/root/.affine/storage`: uploaded files and pictures.
- `/root/.affine/config`: `private.key`, made at the first start: it signs and encrypts (calendar accounts and AI keys
  are unreadable without it). `config.json` is written at every start by `youeye/settings.mjs`; `youeye-ai.json` says which
  workspaces were given YouEye AI.
- Checks: `checks/snapshot.sh`

## Updating
`start.sh` runs upstream's own `scripts/self-host-predeploy.js` (migrations) and then the server with `youeye.mjs`. Compare
with the new source what our files rely on (paths under `packages/backend/server/src` unless another is named):
- `packages/backend/native/src/runtime/backend_runtime/auth_session/`: `oauth_http.rs` (what is read from the userinfo
  answer), `oauth/identity.rs` (an account is joined by its address) and `session.rs` (`multiple_users_sessions`,
  `user_sessions`, for `youeye.mjs` and `setup/api-user.yaml`). Tables `users`, `user_connected_accounts`, `user_features`,
  `user_settings`.
- `core/workspaces` and `models/workspace-user.ts`: `workspace_members` and its words `owner` and `active`.
- `plugins/copilot/byok`: the GraphQL calls and a model's `capabilities`; the settings `copilot.byok.*`.
- `core/notification`: the kinds of notification and their `body`, for `inbox()` in `youeye.mjs`.
- `core/doc-renderer/controller.ts`: the lists the web pages are put together from (`assets-manifest.json`).
- `packages/common/infra/src/atom/settings.ts`: the browser's `affine-settings`, where the switch for usage reports is kept.
  Look at the requests of a fresh browser: none may go to the makers' usage service.
- `packages/frontend/core/src/desktop/pages/index/index.tsx`: `initCloud`, and the name "AFFiNE Cloud" of the workspace it makes, which
  `settings.mjs` turns into "My workspace" in the built scripts. A new visitor must land in a workspace on the server.
- `plugins/copilot/mcp`: `createMcpCredential` and the tool `read_document`, which `youeye.mjs` reads a page through; and whether
  the tools that write pages are on in stable releases (integrations.yaml).
- `plugins/copilot/storage.ts` and `plugins/copilot/transcript`: whether recordings still need a file store with links, and still
  go to a chat model as `input_audio` (see below).
- Test on a box: a new admin and a new non-admin; a person without email; AI on, off and on again, with a recording; a person's key.

## App keys
AFFiNE has no keys for its API. YouEye makes each person a sign-in of their own in AFFiNE's tables
(`setup/api-user.yaml`), marked `youeye`, and deletes it again. It is sent as the cookie `affine_session`.

## AI agents
They list, find and read a person's pages (`api.tools`, answered by `youeye.mjs`). No `agents.yaml`: pages are Yjs documents
that AFFiNE's editor writes, and nothing in a stable release writes one through an API. The rest of its GraphQL is its own
app's: members, sharing and deleting, which are better done by the person.

## Gotchas and past incidents
- The first visitor of a new server makes its administrator: `setup/install.yaml` does that first.
- AFFiNE refuses people without an email address, joins a sign-in to any account that has the same address, and knows no admins from
  YouEye ID. `youeye.mjs` stands between AFFiNE and YouEye ID (the name `id.youeye` leads to it through `/etc/hosts`) and adds these to
  the answer about the person.
- `/etc/hosts` belongs to the box and can't be written in the container: `start.sh` puts another file over it (`mount --bind`).
- Without an account a browser gets a "Demo Workspace" that only this browser holds, and keeps writing there after signing in.
  `flags.allowGuestDemoWorkspace: false` and `initCloud` let everyone begin in a workspace on the server.
- Recordings: AFFiNE refuses them without an S3 store (`Copilot blob signing is required`) and sends them to a chat model. `youeye.mjs`
  hands it the recording where it asks the store for a link, and asks YouEye's speech model for the text (the entry "YouEye AI
  for recordings"). If AFFiNE's own parts for this change, the log says so and the rest works on.
- A page comes out as Markdown at `/workspace/…` only when it is shared by link; that is why `read_page` goes through the MCP server.
- A phone's browser shows the computer layout: the phone layout is only in test builds. AFFiNE's own phone apps are better there.
- Its search by meaning takes vectors of 1024 numbers only. With another embedding model pages are found by their words.
- 2027-01-02: our files with 0.27.4: it ignored `copilot.enabled` and `auth.newAccountActionDelay` of `config.json` (AI answered
  `copilot_disabled`, invitations "Too many requests"). 0.27.5 reads them. After an update, invite somebody from a new account
  and ask the AI something. The update from 0.27.4 (ten database migrations) kept people, pages and files.
- The chat's web tools need a key from Exa and answer with an error without one; nothing leaves the box.
