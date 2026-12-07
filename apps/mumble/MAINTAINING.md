# Maintaining Mumble (`mumble`)

## Upstream
- Project: https://github.com/mumble-voip/mumble; image: `docker.io/mumblevoip/mumble-server` (built by upstream's mumble-docker, multi-arch)
- Versions: semver (`1.5.939`: the last part is the build number); ours is the upstream version, plus `.N` for a YouEye rebuild (`1.5.939.1`). Track the latest stable: the 1.6 builds are release candidates and are not shipped.
- Release notes: https://github.com/mumble-voip/mumble/releases

## Data that matters
- `/data`: the SQLite database `mumble-server.sqlite` (users, channels, permissions, the SuperUser password hash, the server certificate) and the config file the entrypoint writes from `MUMBLE_CONFIG_*` at every start.
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/data/mumble-server.sqlite`)

## Updating
- No web page: the app opens port 64738 (TCP and UDP) on the box's address and has no YouEye sign-in. An update must keep the ports and the database.
- The `command:` unsets `MUMBLE_SUPERUSER_PASSWORD` once the database exists, then runs `/entrypoint.sh /usr/bin/mumble-server`. If the image's entrypoint or the binary path changes, fix it. Check that the SuperUser password hash is unchanged after the update.
- The optional server password is quoted for Qt's ini reader (a comma would make a list).
- Needs YouEye 0.6.21 (`ports:`).

## Gotchas and past incidents
- 2026-12-03: the entrypoint sets the SuperUser password on every start with a root `mumble-server -supw`, then hands `/data` to uid 10000. YouEye runs the container as root and the server drops its capabilities, so from the second start the root call can no longer open the database and the app crashes in a loop. The `command:` sets the password on the first start only.
- Not verified: real desktop or phone clients with voice, backup and restore, arm64.
