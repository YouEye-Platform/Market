# Maintaining ONLYOFFICE Docs (`onlyoffice`)

## Upstream
- Project: https://github.com/ONLYOFFICE/DocumentServer; image: `docker.io/onlyoffice/documentserver` (built by upstream, multi-arch index; the Community Edition)
- Versions: semver-like tags (`10.0.0`, also `10.0.0.1`, package `10.0.0-169`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/ONLYOFFICE/DocumentServer/releases

## Data that matters
- `/var/www/onlyoffice/Data` (`runtime.json` with the AI plugin settings, the release marker, WOPI keys) and `/var/lib/onlyoffice` (the document cache). Documents themselves stay in the connected app.
- No database, Redis or RabbitMQ in the Community Edition.
- Checks: none beyond the generic checks (no store worth a snapshot)

## Updating
- Keep `JWT_SECRET` as the generated `jwt_secret` (connected apps read it as `api_key`); without it the entrypoint makes a new secret at every start and every connection breaks.
- `ALLOW_PRIVATE_IP_ADDRESS=true` stays: connections are private 10.x addresses.
- No `command:`: PID 1 traps SIGTERM, saves open documents and exits.
- After an update, run `occ onlyoffice:documentserver --check` in a connected Nextcloud and open and save a document.

## Gotchas and past incidents
- The first start regenerates fonts and updates plugins (health timeout 300 s); upstream restarts the document service about 3.5 minutes after every start, so a document opened in that window stalls.
- Community limits: 20 recommended users, phones view only.
- 2026-11-24: uninstalling the suite on YouEye 0.6.16 skipped the connection's `remove:`; fixed in 0.6.20. The listing still advises removing the connection first.
- Nextcloud connects by app id (`setup/connect-onlyoffice.yaml` in its folder) and builds the public URL as `https://onlyoffice.<domain>/`, which holds for the default address only.
