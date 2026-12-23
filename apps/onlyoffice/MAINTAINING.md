# Maintaining ONLYOFFICE Docs (`onlyoffice`)

## Upstream
- Project: https://github.com/ONLYOFFICE/DocumentServer; image: `docker.io/onlyoffice/documentserver` (built by upstream, multi-arch index; the Community Edition)
- Versions: semver-like tags (`10.0.0`, also `10.0.0.1`, package `10.0.0-169`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/ONLYOFFICE/DocumentServer/releases

## Data that matters
- `/var/www/onlyoffice/Data` (`runtime.json`, the release marker, WOPI keys) and `/var/lib/onlyoffice` (the document cache). Documents themselves stay in the connected app.
- No database, Redis or RabbitMQ in the Community Edition.
- Checks: none beyond the generic checks (no store worth a snapshot)

## Updating
- Keep `JWT_SECRET` as the generated `jwt_secret` (connected apps read it as `api_key`); without it the entrypoint makes a new secret at every start and every connection breaks.
- `ALLOW_PRIVATE_IP_ADDRESS=true` stays: connections are private 10.x addresses.
- `WOPI_ENABLED` and `IP_FILTER_RULES: allow ${opens.wopi_host}` belong together (Drive): from 10.0 the suite fetches a WOPI document only from a host a rule names (`wopi.requireIpFilterRule`, `DocService/sources/wopiEgress.js`). Never add `deny all`: connected apps match no rule and are allowed only because of that (`checkIpFilterDetailed` in `Common/sources/utils.js`). Re-check both after a bump; `update_ipfilter_rules` in the entrypoint rewrites the rules at every start.
- No `command:`: PID 1 traps SIGTERM, saves open documents and exits.
- After an update, run `occ onlyoffice:documentserver --check` in a connected Nextcloud and open and save a document there and from Drive.

## Gotchas and past incidents
- Every start regenerates fonts (`GENERATE_FONTS`, upstream's default) and updates plugins, then restarts the document service once, 2 to 6 minutes after the start (`supervisorctl restart ds:docservice`): a document edited in that window can lose its last changes although the editor says "All changes saved" (seen with 10.0.0, 2026-12-23). The listing says to wait; tests must wait for the second `spawned: 'docservice'` in `/var/log/supervisor/supervisord.log`.
- 10.0.0's editors load their parts as separate scripts, and some use `Common.Utils`/`Common.UI` without declaring it (`web-apps/apps/*/main/app.js`): a slow first load can stop at the grey outline with "Cannot read properties of undefined (reading 'extend')" or "applicationPixelRatio is not a function". Seen from Drive and from Nextcloud alike (2026-12-23); reloading the page opens the document. Look again after a bump, and drop the listing's sentence when it is gone.
- Community limits: 20 recommended users, phones view only.
- 2026-11-24: uninstalling the suite on YouEye 0.6.16 skipped the connection's `remove:`; fixed in 0.6.20. The listing still advises removing the connection first.
- Nextcloud connects by app id (`setup/connect-onlyoffice.yaml` in its folder) and builds the public URL as `https://onlyoffice.<domain>/`, which holds for the default address only.
