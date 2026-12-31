# Maintaining AudioMuse-AI (`audiomuse-ai`)

## Upstream
- Project: https://github.com/NeptuneHub/AudioMuse-AI; image: `ghcr.io/neptunehub/audiomuse-ai` (built by upstream; `-nvidia` and `-noavx2` are other builds, not used)
- Versions: semver (3.9.0), releases every week or two; ours is the same, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/NeptuneHub/AudioMuse-AI/releases

## Data that matters
- The shared PostgreSQL holds everything: songs' sound data (`score`, `embedding`, `clap_embedding`, `lyrics_embedding`), users (`audiomuse_users`), music servers (`music_servers`), schedules (`cron`), settings (`app_config`) and the task queue. The search indexes (`ivf_*`) are built from the sound data.
- `/app/youeye`: YouEye's `start.sh` and `youeye.py` (written by the manifest), `ai.json` (which AI settings are YouEye's) and `plugins/` (what an admin adds on the Plugins page).
- Temporary songs, index files on disk and downloaded backups stay in the container and are not kept.
- Checks: `checks/snapshot.sh` (the database `audiomuse_ai`; settings, tasks and cached numbers are shown, not compared).

## How it is put together
- Upstream runs the image twice, for the pages (`SERVICE_TYPE=flask`) and for the work (`worker`), and its `docker-entrypoint.sh` starts one of the two from one `supervisord.conf`. Here one container runs both: `youeye.py start` turns on every program and gives each its `SERVICE_TYPE`, then `start.sh` runs supervisord itself as the container's first process, so a stop ends everything cleanly. It must be one container because a connection reaches only the main one, and the workers download the songs.
- The app saves its settings in `app_config` at its first start, and the saved ones win over the environment. So the environment only counts once, and `youeye.py` writes sign-in and YouEye AI into the app's settings.
- Until a music server is there, the app opens its setup page to anybody. So the install puts in a Navidrome that answers nowhere (`http://not-connected.invalid`); the first connection takes its place.

## Updating
- Compare in the new source: `deployment/supervisord.conf` and `deployment/docker-entrypoint.sh` (programs, roles, socket), `restart_manager.py` (which programs it restarts), `app_setup.py` (`POST /api/setup`, the `OIDC_*` names), `app_music_servers.py` (`/api/servers`), `app_auth.py` (`seed_admin_from_env`, `API_TOKEN`, groups), `config.py` (names of the AI settings) and `database.py` (what a migration changes).
- Read the release notes for a new analysis: some versions add a model, and the next analysis then goes over the library again.
- The Navidrome plugin (in Navidrome's manifest) and the Jellyfin plugin have their own releases and need a matching API here.

## Gotchas and past incidents
- 2026-12-26, icon: keep it small (256 px, 96 KB). YouEye 0.12 cuts its sign-in page's data at 1 MB and has the icon in it twice as text, so with a 422 KB icon Continue answered 502 and nobody could sign in.
- 2026-12-26, app keys: `provision: manual`. The app has one API token, which acts as an administrator; people have none of their own (`app_auth.py` at 3.8.4). Look again when an update adds tokens for people.
- It needs AVX2 on Intel and AMD; `start.sh` says so in the log and stops. The manifest format has no field for it, so the listing says it.
- Turning sign-in with YouEye ID off needs an active administrator with a password (`count_local_admin_users`), so `audiomuse-admin` must stay.
- 2026-12-30, 3.9.0: a new lyrics model in place of Whisper; no database change and no new analysis. The app keeps every setting it saved at its first start, so a changed default reaches new installs only (`LYRICS_MUSICNN_SKIP`, now `false`). With less than 1.5 GB of free memory (`LYRICS_STUDENT_MIN_FREE_RAM_GB`) the lyrics model is not loaded and the song is stored as instrumental, with only an error in the log (`lyrics student not loaded`), until an admin opens No voice songs on the dashboard, clears the list and runs the analysis again. To test the model use a recording with real singing (the log says `somebody sings: 0.96`); made tones score 0.01 to 0.02, and on a copy that saved `LYRICS_MUSICNN_SKIP` as `True` they never reach it.
- 2026-12-31: AI agents use AudioMuse-AI's API by the rules in `agents.yaml`. `agents-guide.json` is made from the descriptions in the makers' `app*.py` files at our tag, with plainer words; the guide the app serves (`/apispec_1.json`) also holds its admin pages. On an update compare the routes and their fields in `app*.py`; `POST /chat/api/chatPlaylist` must never take an AI address or key from an agent (`only`), because the stored key would go to that address.
