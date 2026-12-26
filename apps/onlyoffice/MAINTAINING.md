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
- `command:` runs our `Data/youeye/start.sh`: fonts first (`documentserver-generate-allfonts true` makes the files and restarts nothing), then `documentserver-static-gzip`, then `exec` of the image's entrypoint with `GENERATE_FONTS=false`. PID 1 is then the entrypoint, which traps SIGTERM, saves open documents and exits. After a bump, read again: the image's `CMD`, the end of `/usr/bin/documentserver-generate-allfonts` (what its first argument skips) and the entrypoint's last part ("Background tasks"). One start must show one `spawned: 'docservice'` in `/var/log/supervisor/supervisord.log`.
- The marks `/var/lib/youeye-fonts-ready` and `/var/lib/youeye-gzip-ready` live in the container, so every new image makes its fonts again; a change in `Data/custom-fonts` does too, at the next start. Only an install, an update and a restore wait for that; after a plain start YouEye restarts an app that does not answer and may show "keeps crashing" for some minutes. The work goes on where it stopped, and the notice goes away by itself (a new font: ready 369 s after the restart; a reboot in the middle of the fonts: 366 s after it, 2026-12-24).
- After an update, run `occ onlyoffice:documentserver --check` in a connected Nextcloud and open and save a document there and from Drive.

## Gotchas and past incidents
- Up to 10.0.0.1 every start began the editor, made its fonts for 2 to 6 minutes and then restarted the document service: a document edited in between could lose its last changes although the editor said "All changes saved" (seen 2026-12-23). Fixed in 10.0.0.2 by making the fonts before the editor starts.
- nginx serves a `.gz` whatever its age (`gzip_static`) and the plugin manager updates plugins at every start, so `start.sh` deletes the plugins' `.gz` files after compressing.
- 10.0.0's editors load their parts as separate scripts, and some use `Common.Utils`/`Common.UI` without declaring it (`web-apps/apps/*/main/app.js`): a slow first load can stop at the grey outline with "Cannot read properties of undefined (reading 'extend')" or "applicationPixelRatio is not a function". Seen from Drive and from Nextcloud alike (2026-12-23); reloading the page opens the document. On 10.0.0.2 (2026-12-24): 0 of 40 opens with the suite up for a while, but still in 3 of 9 first opens right after a start on one box and twice on another, so the listing keeps its sentence. Count again after a bump, right after a start too, and drop the sentence when it is gone from both.
- Community limits: 20 recommended users, phones view only.
- 2026-11-24: uninstalling the suite on YouEye 0.6.16 skipped the connection's `remove:`; fixed in 0.6.20. The listing still advises removing the connection first.
- Nextcloud and FileBrowser connect by app id (`setup/connect-onlyoffice.yaml` in their folders) and give the browser `${peer.public_url}` (since Nextcloud 35.0.4.4 and FileBrowser 2.0.2.3), so any address works and a domain change runs both files again.
