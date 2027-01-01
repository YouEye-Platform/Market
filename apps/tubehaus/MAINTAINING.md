# Maintaining TubeHaus (`tubehaus`)

## Upstream
- Project: https://github.com/biolend83/tubehaus (HomeTube until late 2026); images: `ghcr.io/biolend83/tubehaus` (server) and `ghcr.io/biolend83/tubehaus-web` (web app and Caddy), built by upstream, multi-arch index
- Versions: server releases are the tags `v*` (`3.1.1`), several a month. `app-v*` and `desktop-next-*` are its apps, not the server
- Release notes: https://github.com/biolend83/tubehaus/releases
- Sidecar `pot`: `docker.io/brainicism/bgutil-ytdlp-pot-provider`. The yt-dlp plugin in the server image (`/opt/venv/bin/pip show bgutil-ytdlp-pot-provider`) should have the same major version
- **An update here is urgent when YouTube changed something**: videos don't play until the new version is in

## Data that matters
- `/data` (server): `users.json` (accounts), `config.json` (settings), `users/<name>/` (each person's library), `saved/` (videos kept on the box, 50 GB at most by default), `session.key` (signs every sign-in). Subtitles and titles there are only a cache; `dl/` holds downloads for two hours.
- `/youeye` (server): `youeye.py` from the manifest, nothing else.
- Checks: `checks/snapshot.sh`

## Updating
- `youeye.py` follows TubeHaus's source. Compare with the new version:
  - `server/tubehaus/accounts/accounts.py`: `users.json` and its password hash, `session_make` and `session_user` (a person's key);
  - `server/tubehaus/accounts/oidc.py`: `"oidc": "<issuer>|<subject>"` in `users.json`;
  - `server/tubehaus/accounts/server_settings.py`: `"owner"` in `config.json`;
  - `server/tubehaus/captions/live.py`: how a captions program is called and what it prints (`HT_LIVECC_ALT`);
  - `server/tubehaus/captions/translate.py`: the call to LibreTranslate (`HT_LIBRETRANSLATE`);
  - `server/tubehaus/captions/ytdlp.py`: yt-dlp still reads `/etc/yt-dlp.conf` (no `--ignore-config`);
  - `deploy/entrypoint.sh`: `HT_WARP=0`.
- `agents-guide.json` is ours: compare `server/tubehaus/web/library_routes.py`, `server/tubehaus/library/library.py` (`ytlib_post`, `ytlib_query`) and `server/tubehaus/youtube/trending_cache.py` (`eng_api_now`).
- Test on a box: a video, a live stream with both kinds of captions, translated subtitles, a person's key, AI off and on again.

## Gotchas and past incidents
- YouTube decides whether this works. It can refuse a home's address for a while ("confirm you're not a bot"); upstream's answer for that is Cloudflare WARP, which is for servers in data centres and needs rights an app here doesn't get.
- The first account of a server with accounts needs a code from its log, also with YouEye ID. So the owner's account is made before TubeHaus first starts.
- A person's key is a signed sign-in for 90 days. It is tied to the user name: when the owner deletes an account and somebody else takes the name, an old key opens the new account until it ends. TubeHaus keeps no list of them: "Sign out everywhere" or a new password ends it, and removing the key in YouEye signs the person out everywhere.
- The browser player shows one captions track per program, by the program's name (`youeye-ai`); whisper on the box stays the first.
- A translation that failed stays as the original lines: delete `/data/subs/<video>.<language>.vtt` and TubeHaus asks again.
- At its start TubeHaus adds the picture of a subscribed channel that has none to `users/<name>/ytlib.json`. So that file may differ after an update when a subscription was added without one (`thumb` empty); subscribe with a picture when you seed data.
- TubeHaus asks Google's translator first and another one only when that fails; it has no switch for it. Titles go to Google only.
