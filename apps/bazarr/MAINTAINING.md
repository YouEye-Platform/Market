# Maintaining Bazarr (`bazarr`)

## Upstream
- Project: https://github.com/morpheus65535/bazarr; image: `docker.io/linuxserver/bazarr` (built by linuxserver.io)
- Versions: upstream `1.6.3`; linuxserver.io adds its build number (`lsN`); ours is `1.6.3.N`, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/morpheus65535/bazarr/releases

## Data that matters
- `/config`: `config/config.yaml` (every setting, rewritten by Bazarr on each save), the SQLite database, logs; `/custom-cont-init.d` holds YouEye's start script
- Shared media folder at `/data`: Bazarr writes `.srt` files next to the videos Sonarr and Radarr manage
- Checks: none beyond the generic checks (a snapshot would read the SQLite database under `/config/db`: row counts, `alembic_version`, the missing-subtitle lists)

## Updating
- Keep `config.yaml` as it is: it is never a `files:` template. The per-start script (`10-youeye-bazarr`) edits only the API key, bind address and login, and creates the `admin` account once (marker `/config/.youeye-admin-ready`); the household's later changes to the user or password stay.
- Login is `auth.type: form` unless the household picked form or basic. The password is unsalted MD5 hex of the `api_key`, as upstream stores it.
- Bazarr's API always accepts the API key, so the connect files (`form:` posts, YouEye 0.6.9+) and the health route `/api/system/ping` need no sign-in.
- An updated copy keeps its access setting; `lan_access` needs YouEye 0.6.22.

## Gotchas and past incidents
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Settings → General → Security (`frontend/src/pages/Settings/General/index.tsx`), is read from `X-API-KEY` (`bazarr/api/utils.py authenticate`) and a wrong one gets 401; the tools use `/api/episodes/wanted`, `/api/movies/wanted` (always with `length`) and `/api/system/health`.
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-11-26: the per-start script needs PyYAML, which is vendored in `/app/bazarr/bin/libs`, not in the image's Python: run it with `PYTHONPATH=/app/bazarr/bin/libs` (`No module named 'yaml'` otherwise).
- 2026-11-26: on test boxes running 0.6.20-alpha.3, an updated, connected app's default route could end on a connection network card (no internet) until the engine fix; if an update test shows it, suspect the box's version first.
- 2026-12-13: linuxserver.io builds a stable tag (`v1.6.3-lsN`) only when its external trigger runs, which can be many hours after upstream's release; the `development-*` tags are their beta branch (`package_info` Branch=development), not a stable build. A stable upstream release can be the same commit as the last beta (1.6.3 = 1.6.3-beta.54).
- 2026-12-13 (1.6.3): six Alembic migrations at first start; the missing-subtitle lists move from `table_episodes`/`table_movies.missing_subtitles` to a new `table_missing_subtitles`. New `general.allowed_hosts` (Host allowlist, off while empty and `ip` is `*`) and `general.trusted_proxy` (empty still takes X-Forwarded-Proto from any peer): leave both empty, or Sonarr/Radarr and the box's address can be refused. Passwords move from unsalted MD5 to pbkdf2 at the next sign-in; the MD5 the start script writes is still accepted.
- 2026-12-13: Bazarr skips video files under 20 KB (`MINIMUM_VIDEO_SIZE`); test placeholders must be bigger (`truncate -s 30M` keeps them sparse). It sends Sonarr's and Radarr's key unencoded in `?apikey=`, so a YouEye base64 key with `+` gets 401 from Sonarr and nothing syncs (open item); on a test box, seed through the URL-encoded key, then run `youeye app connect bazarr sonarr` again to put the real one back.
- 2026-12-31: AI agents use Bazarr's API by the rules in `agents.yaml`; the guide is Bazarr's own, served without a key at `/api/swagger.json` (flask-restx, built from `bazarr/api/**`; `system/settings`, `system/account`, `system/notifications` and `system` are hidden in it). On an update compare `bazarr/api/` with the old tag for new calls and new `action` names (`only`), and the task ids in `bazarr/app/scheduler.py`; a new test or settings call that takes an address or a program's path goes under `never`.
