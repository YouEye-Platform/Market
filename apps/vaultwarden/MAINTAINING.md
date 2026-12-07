# Maintaining Vaultwarden (`vaultwarden`)

## Upstream
- Project: https://github.com/dani-garcia/vaultwarden; image: `docker.io/vaultwarden/server` (built by upstream, multi-arch)
- Versions: semver (`1.37.5`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/dani-garcia/vaultwarden/releases

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`): the encrypted vaults, users, organizations.
- `/data`: attachments, Sends, the RSA keys and icon cache.
- Checks: none beyond the generic checks (a snapshot would read the database with `pg_snapshot`, row counts only, never vault contents, and hash `/data`)

## Updating
- Vaultwarden migrates its database at start. Check that users, ciphers and attachments are unchanged and that a person can still unlock their vault.
- It matches the Bitwarden client API; a new Bitwarden client release can need a new Vaultwarden. Keep to the latest stable.
- Sign-up is off (`SIGNUPS_ALLOWED=false`); accounts come from YouEye ID (separate `SSO_SIGNUPS_ALLOWED`, default on in 1.37) or an invitation. YouEye ID signs people in, then they still enter their master password. There is no per-user admin: the admin page uses the generated `ADMIN_TOKEN`.
- `SSO_SIGNUPS_MATCH_EMAIL` stays `false` so a YouEye ID sign-in never attaches to a password account with the same email.

## Gotchas and past incidents
- Always: the Rust `openidconnect` crate is strict. It discovers from `SSO_AUTHORITY` and requires the id_token `iss` to equal it, so the internal issuer (`${sso.issuer}`) is used for both.
- 1.37: `SSL_CERT_FILE` is read at startup, before the platform stages its local root CA, so it points at the image's system bundle (the later CA injection updates the same file).
- Listing: both sign-in page screenshots still need to be captured (owner check).
