# Maintaining Kavita (`kavita`)

## Upstream
- Project: https://github.com/Kareadita/Kavita; images: `docker.io/jvmilazz0/kavita` (upstream, the app, in a sidecar) and `docker.io/library/caddy` (the front container)
- Versions: four-part tags (`0.9.1.4`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/Kareadita/Kavita/releases

## Data that matters
- Sidecar `kavita`: `/kavita/config` (appsettings.json, SQLite database, covers, backups) and `/manga` (the library, media). The main container holds only the Caddy config (`/etc/caddy`).
- Checks: none beyond the generic checks (a snapshot would read the SQLite file under `/kavita/config`)

## Updating
- Only the sidecar image moves for a Kavita update; the Caddy front changes only for its own reasons.
- The entrypoint script (`files:`) rewrites the `OpenIdConnectSettings` block of `appsettings.json` at every start and registers the admin if missing; keep both working.
- Setup files do not run on update; OIDC provisioning settings stay in Kavita's database.

## Gotchas and past incidents
- Kavita's OIDC client needs HTTPS metadata, so the authority is YouEye ID's public per-app address; the app's own address cannot serve metadata because every app route is behind the gate. The settings API refuses this authority, which is why it goes into `appsettings.json`.
- Invitations are blocked in Caddy (`/api/Account/invite*` answers 403): Kavita gives an invited user a password that is a constant in its source (`AccountService.DefaultPassword`) and never checks it at sign-in.
- Role sync is off on purpose: it would also take library access from the token, which YouEye ID cannot know, so standard users would lose every library. Admins are managed in Kavita.
- The main container is a Caddy front, so the install health check also proves the proxy path.
