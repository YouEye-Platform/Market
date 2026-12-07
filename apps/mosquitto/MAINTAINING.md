# Maintaining Mosquitto (`mosquitto`)

## Upstream
- Project: https://github.com/eclipse-mosquitto/mosquitto; image: `docker.io/library/eclipse-mosquitto` (the Docker official image, built from upstream; we use the `-alpine` variant because Docker Hub has no plain 2.1.x tag)
- Versions: semver (2.1.4); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://mosquitto.org/ChangeLog.txt and https://github.com/eclipse-mosquitto/mosquitto/releases

## Data that matters
- `/mosquitto/data`: persistence (retained messages and persistent sessions); they must survive update and restore.
- `/mosquitto/config` (kind config): `mosquitto.conf` and `users.txt`, both written by the manifest on every install and update; Mosquitto never writes there.
- Checks: none beyond the generic checks. A snapshot could count the retained messages in `/mosquitto/data/mosquitto.db`.

## Updating
- One MQTT account `youeye` (generated password, also the app's `api_key`), no anonymous access. Other apps connect through `provides: mqtt` (port 1883); keep the account and port stable, or every connected app (Home Assistant, Zigbee2MQTT) breaks.
- Mosquitto reads a hashed password file and refuses plaintext lines, and from 2.1 it drops to uid 1883 before opening it. So `command:` copies `users.txt` to `/run` (an empty tmpfs) at every start, hashes it with `mosquitto_passwd -U`, hands it to 1883 and `exec`s mosquitto. Re-check that chain on a major update.
- Port 9883 is the 2.1 read-only dashboard and HTTP API (`protocol http_api`), behind the same account; the health check answers 401 without it, which counts as up.

## Gotchas and past incidents
- Devices reach the broker on 1883 through `lan:` (the app's own address on the home network), until host ports exist.
- The password secret is hex so it has no `:` (the password file's separator) and needs no quoting.
