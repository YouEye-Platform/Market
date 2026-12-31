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
- The entrypoint script (`files:`) copies `/kavita/appsettings-init.json` on a fresh install, rewrites the `OpenIdConnectSettings` block of `appsettings.json` at every start, and registers the admin if missing; keep all three working.
- Setup files do not run on update; OIDC provisioning settings stay in Kavita's database.

## Gotchas and past incidents
- 2026-12-24: people add their own Kavita auth key in YouEye (`api:`, `provision: manual`): Kavita makes auth keys only for the signed-in person, and the image has no tool to write its SQLite database. Re-check on updates: Settings → Account → Auth Keys / OPDS, the `x-api-key` header, that `/api/Account` answers 401 to a wrong key, and whether an admin can make a key for someone else (then YouEye could make it).
- 2026-12-23: 0.9.2.0.1 mounts the household Books read-only at `/household/books`, in a library of its own (one empty folder stops the scan of a whole library). Only a new install gets the library. Upstream gives accounts from a sign-in provider the age limit "Unknown, without unknowns", which hides books without a rating; `install.yaml` now sets no limit for new people.
- Kavita's OIDC client needs HTTPS metadata, so the authority is YouEye ID's public per-app address; the app's own address cannot serve metadata because every app route is behind the gate. The settings API refuses this authority, which is why it goes into `appsettings.json`.
- 2026-12-18, 0.9.2: Kavita moved the image's initial settings from `/tmp/config/appsettings.json` to `/kavita/appsettings-init.json`. It upgrades the SQLite schema, moves Continue Reading defaults to user preferences, and migrates covers into the managed image store at startup. Allow the first start to finish before checking the data.
- 2026-12-18, 0.9.2: New invitations create accounts without a password until the recipient accepts. The Caddy route now passes invitations through to Kavita. Unaccepted invitations created by older releases may still carry their old initial password. Delete those before re-inviting.
- 2026-12-31: AI agents use Kavita's API by the rules in `agents.yaml`. Kavita serves its guide in development only (`Startup.cs`), so `agents-guide.json` is made from `openapi.json` at our tag. On an update take the new file, carry the summaries over and look at every new or changed call in `Kavita.Server/Controllers`: POSTs that delete go under `ask`, POSTs that only list under `look`. Check that `POST /api/Series/on-deck` is still under `look` (one of our tools), and whether the last series taken out of a collection still deletes it.
- Role sync is off on purpose: it would also take library access from the token, which YouEye ID cannot know, so standard users would lose every library. Admins are managed in Kavita.
- The main container is a Caddy front, so the install health check also proves the proxy path.
