# Maintaining Super Productivity (`super-productivity`)

## Upstream
- Project: https://github.com/super-productivity/super-productivity (app in `src/`, sync server in `packages/super-sync-server/`); image `ghcr.io/super-productivity/supersync`, tag `v<version>-bundle` (the server with the web app of the same release at `/app/`; the tag without `-bundle` is the server alone).
- Versions: semver, a release every week or two; GitHub tags `v20.4.0`. The image's revision label must match the tag's commit.
- Release notes: https://github.com/super-productivity/super-productivity/releases

## Data that matters
- The shared PostgreSQL holds everything: accounts, passkeys, invites, and `operations`, every person's sync log, encrypted on their devices. `/app/data` holds only the file YouEye writes.
- Checks: `checks/snapshot.sh` hashes the tables. A task can't be read on the box; to see that data survived, sign in on a second browser with the encryption password and look at the list. Ten seconds after each start the server deletes operations older than 45 days that a newer full copy replaces, so on an old install fewer `operations` rows after an update can be normal.

## Updating
- `command:` is the image's CMD with the migrations always on and `-r` for our script. Re-read the bundle's Dockerfile and `scripts/migrate-deploy.sh` at the new tag.
- `files:` `setup-code.js` swaps three functions of `dist/src/private-install/setup-code.js` so the owner's setup code is the one YouEye made. After an update compare that module and who calls it (`private-install.routes.ts`); a fresh install must log no "YouEye setup code not used" and must take the code from the app's page. An installed copy that has its owner no longer needs it.
- Re-check `env.example` for new required settings, and the click path in the `api.auth` hint (Settings → Sync & Backup → Configure → AI assistants).
- The browser part needs a passkey: Playwright's virtual authenticator (`WebAuthn.addVirtualAuthenticator`) makes one.

## Gotchas and past incidents
- 2026-12-26 (20.4.0): never add `smtp:` as it is: with SMTP the server opens sign-up to everybody and drops the setup code and invites.
- 2026-12-26: passkeys belong to the host name (`WEBAUTHN_RP_ID`). After a new box address each person needs a new passkey: `node /app/dist/scripts/passkey-recovery-link.js <name>` in the container prints a link (the listing gives the command).
- 2026-12-26: "P3018 … Recovering" in the first start's log is normal: some indexes are built outside Prisma's transaction.
- 2026-12-26, app keys: `provision: manual`. The server makes a capture token only for a signed-in person whose device made the key pair first, and keeps a hash, so YouEye can't make one. No `check:`, because `GET /mcp` answers 405 whatever the key.
- 2027-01-01 (21.0.0): a major number, but no server migration: `prisma/`, `scripts/`, `src/private-install/`, `src/capture/` and `packages/shared-schema/` equal 20.4.0's. Compare those five first. A watcher may name the plain tag's digest: pin the `-bundle` one, the plain image has no web app.
- 2027-01-01: sign-ins to sync no longer end after a year, also the ones made before. Assistants' tokens still do.
