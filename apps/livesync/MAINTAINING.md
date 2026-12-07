# Maintaining Self-hosted LiveSync (`livesync`)

## Upstream
- Project: Apache CouchDB, https://github.com/apache/couchdb, configured for the Obsidian plugin https://github.com/vrtmrz/obsidian-livesync (plugin 1.0.52 at the last check); image: `docker.io/library/couchdb` (Docker Official Image)
- Versions: CouchDB semver (`3.5.3`); ours is the CouchDB version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://docs.couchdb.org/en/stable/whatsnew/ and the plugin's releases at https://github.com/vrtmrz/obsidian-livesync/releases

## Data that matters
- `/opt/couchdb/data` (the databases) and `/opt/couchdb/etc/local.d` (config; CouchDB writes `docker.ini` there: uuid, cookie secret, hashed admin password, Fauxton edits)
- Checks: none beyond the generic checks (a snapshot would list the databases and document counts through the CouchDB API with the admin account)

## Updating
- Keep what the plugin's provisioning needs: single node, `require_valid_user`, CORS for `app://obsidian.md`, `capacitor://localhost` and `http://localhost`, a 50 MB document limit, a large request size. `local.d/00-youeye-livesync.ini` carries it; re-read the plugin's `setup_own_server` doc when its version changes.
- That file is static (no variables) with mode 0644, which is what the entrypoint chmods config files to; a different mode makes the update fail. Its name must sort before `docker.ini`.

## Gotchas and past incidents
- Never set `NODENAME`: the node name stays `nonode@nohost`, and renaming orphans the shards.
- The entrypoint refuses to start without an admin, so there is never an open "admin party". `/_up` answers anonymously for the health check; everything else needs a CouchDB user.
- No YouEye ID: CouchDB has only proxy-header and JWT auth, and the plugin has no OIDC flow. Own accounts, public access.
- The setup `http` steps cannot send Basic auth and the image has no curl, hence the config in an ini file.
