# Maintaining Vaultwarden (`vaultwarden`)

## Upstream
- Project: https://github.com/dani-garcia/vaultwarden; image: `docker.io/vaultwarden/server` (built by upstream, multi-arch)
- Versions: semver (`1.38.0`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/dani-garcia/vaultwarden/releases

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`): the encrypted vaults, users, organizations.
- `/data`: attachments, Sends, the RSA keys and icon cache.
- Checks: `checks/snapshot.sh` hashes the database rows (`pg_snapshot`; the items stay encrypted by the clients) and the files in `/data` (RSA key, attachments, file Sends), without the icon cache and tmp. A release with migrations changes the hashes of the tables it alters: compare those over their old columns (hash `select <old columns> from <table>` after the update and compare it with the reading before).

## Updating
- Vaultwarden migrates its database at start. Check that users, ciphers and attachments are unchanged and that a person can still unlock their vault.
- Real vault data on a test box needs a client: the test accounts sign in with YouEye ID and set a generated test master password; a small script then encrypts items, an attachment, a Send and an organization the way the Bitwarden clients do (PBKDF2 master key, AES-CBC + HMAC), and decrypts them again after the update.
- It matches the Bitwarden client API; a new Bitwarden client release can need a new Vaultwarden. Keep to the latest stable.
- Sign-up is off (`SIGNUPS_ALLOWED=false`); accounts come from YouEye ID (separate `SSO_SIGNUPS_ALLOWED`, default on in 1.37) or an invitation. YouEye ID signs people in, then they still enter their master password. There is no per-user admin: the admin page uses the generated `ADMIN_TOKEN`.
- `SSO_SIGNUPS_MATCH_EMAIL` stays `false` so a YouEye ID sign-in never attaches to a password account with the same email.

## Gotchas and past incidents
- Always: the Rust `openidconnect` crate is strict. It discovers from `SSO_AUTHORITY` and requires the id_token `iss` to equal it, so the internal issuer (`${sso.issuer}`) is used for both.
- 1.37: `SSL_CERT_FILE` is read at startup, before the platform stages its local root CA, so it points at the image's system bundle (the later CA injection updates the same file).
- Listing: both sign-in page screenshots still need to be captured (owner check).
- 2026-12-21, 1.38.0: fourteen migrations (V2 encryption, passkeys, Send emails, custom roles, My Items); `sends` loses `organization_uuid` and `users.key_id` is cleared. Checked on a lived-in box: every row the same over its old columns, both vaults decrypt the same. 1.38 checks that the userinfo `sub` equals the id_token `sub` (YouEye ID passes). A cipher sent to the API needs `encryptedFor` (the user's id) since 1.37. `ENFORCE_SINGLE_ORG_WITH_RESET_PW_POLICY` defaults to true from 1.38 (upstream's default, kept).
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, the vault is end-to-end encrypted and the personal API key only signs a client in. Check again when an update changes the API.
