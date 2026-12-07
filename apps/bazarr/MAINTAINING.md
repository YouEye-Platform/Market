# Maintaining Bazarr (`bazarr`)

## Upstream
- Project: https://github.com/morpheus65535/bazarr; image: `docker.io/linuxserver/bazarr` (built by linuxserver.io)
- Versions: upstream `1.6.2`; linuxserver.io adds its build number (`ls373`); ours is `1.6.2.373`, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/morpheus65535/bazarr/releases

## Data that matters
- `/config`: `config/config.yaml` (every setting, rewritten by Bazarr on each save), the SQLite database, logs; `/custom-cont-init.d` holds YouEye's start script
- Shared media folder at `/data`: Bazarr writes `.srt` files next to the videos Sonarr and Radarr manage
- Checks: none beyond the generic checks (a snapshot would read the SQLite database under `/config/db`)

## Updating
- Keep `config.yaml` as it is: it is never a `files:` template. The per-start script (`10-youeye-bazarr`) edits only the API key, bind address and login, and creates the `admin` account once (marker `/config/.youeye-admin-ready`); the household's later changes to the user or password stay.
- Login is `auth.type: form` unless the household picked form or basic. The password is unsalted MD5 hex of the `api_key`, as upstream stores it.
- Bazarr's API always accepts the API key, so the connect files (`form:` posts, YouEye 0.6.9+) and the health route `/api/system/ping` need no sign-in.
- An updated copy keeps its access setting; `lan_access` needs YouEye 0.6.22.

## Gotchas and past incidents
- 2026-11-26: the per-start script needs PyYAML, which is vendored in `/app/bazarr/bin/libs`, not in the image's Python: run it with `PYTHONPATH=/app/bazarr/bin/libs` (`No module named 'yaml'` otherwise).
- 2026-11-26: on test boxes running 0.6.20-alpha.3, an updated, connected app's default route could end on a connection network card (no internet) until the engine fix; if an update test shows it, suspect the box's version first.
