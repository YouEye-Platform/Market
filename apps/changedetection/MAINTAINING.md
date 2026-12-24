# Maintaining changedetection.io (`changedetection`)

## Upstream
- Project: https://github.com/dgtlmoon/changedetection.io; image: `ghcr.io/dgtlmoon/changedetection.io` (built by upstream, multi-arch)
- Versions: semver (`0.71.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/dgtlmoon/changedetection.io/releases
- Brand assets are reserved in upstream's NOTICE: the listing uses a neutral icon.

## Data that matters
- `/datastore`: the watches, history snapshots, settings and the API key, as JSON files and folders (`changedetection.json`); no database. Also `youeye-start.sh` and the marker `.youeye-password-set`.
- Checks: none beyond the generic checks (a snapshot would hash the watch and history files under `/datastore`, not `changedetection.json` secrets)

## Updating
- Upstream migrates the datastore itself (update_NN steps) and keeps `before-update-3x-*.tar.gz` and a per-version settings copy in `/datastore`. Check that every watch and history file is identical and the password hash is unchanged.
- Keep `command: [/bin/bash, /datastore/youeye-start.sh]`: it sets the generated password once (marker file), removes `YOUEYE_ADMIN_PASSWORD` from the environment, then execs the image's own entrypoint so Python stays PID 1 and saves on SIGTERM. If upstream changes `/docker-entrypoint.sh`, its arguments or the workdir `/app`, fix the script's last line. If it changes the password format (base64 of a 32-byte salt plus PBKDF2-SHA256, 100000 rounds), fix the script.
- The `SALTED_PASS` variable is not used permanently: it would lock the password in Settings.
- There is no browser sidecar (plain-requests fetcher only); one can be added later only by a reinstall.
- The manifest needs YouEye 0.6.20 (it generates the new `admin_password` secret for older copies).

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Settings → API, is read from `x-api-key` (`changedetectionio/api/auth.py check_token`) and a wrong one gets 403; the tools use `/api/v1/search`, `/watch` and `/changes` (`docs/api-spec.yaml` is enforced). Never offer `recheck_all`. Its MCP server takes separate tokens and is off by default.
- 2026-12-01: 0.71.1 migrations update_35 (password marker) and update_36 (each notification group's `notification_group_mode`: `fallback` with URLs, `off` without) took the schema from 34 to 36. Tested on a test box with watches: all files identical, group fallback queued. From 0.71 a login cookie carries a fingerprint of the stored hash, so a fresh install's first browser is signed out once when the password moves from the env into the file.
- 2026-12-11: 0.71.2 has no datastore migration (schema stays 36; new UI settings take their defaults from model/App.py) and the same password format. It drops ftp:// from the default allowed schemes and refuses a Settings proxy at a private address. 0.71.2 also refuses notifications to private addresses by default (a guard at connect time): on the lived-in box the Mosquitto MQTT notification was refused (`Notification … refused: 10.76.7.194 is private`) until the manifest set `ALLOW_NOTIFICATION_DESTINATION_IANA_PRIVATE=true`, upstream's notifications-only switch, which keeps 0.71.1's behaviour; watches, Settings proxies and browsers stay guarded. Its login throttle keys on the client address, which ProxyFix (`USE_X_SETTINGS`) takes from Caddy's X-Forwarded-For.
- 2026-12-12: 0.71.3 has no datastore migration either (schema 36; `store/updates.py` only swaps `orjson` for its fork `meteorjson`, same files). CORS now covers only `/api/*` and `/rss*`, not the UI pages; history index lines whose key is not a timestamp and processor names with a path are skipped (only a hand-edited or restored datastore has them). The update bot pushed it with 0.71.2's release notes and image comment: check both when it ships the next one.
- 2026-12-17: 0.71.4 moves the image to Debian 13 and Python 3.13. The entrypoint, working directory, port and datastore layout are unchanged. There is no datastore migration (schema 36). The image includes upstream security fixes and a Failed tab in notification activity.
- 2026-12-24: 0.71.5 has no datastore migration (schema 36); the image files, entrypoint, API key check, RSS token check and `docs/api-spec.yaml` are the same as in 0.71.4. It reads `X-Forwarded-Prefix` per request for the cookie path (unset on YouEye: `/`). `{{diff_changed_to}}` and `{{diff_changed_from}}` lost the space next to the value.
- Recovery for a lost password: delete `.youeye-password-set` (with no password set in Settings) and restart.
- `USE_X_SETTINGS_TRUSTED_PROXIES` stays unset as upstream ships it (a warning is logged once); the upstream version check stays on and the listing says so.
