# Maintaining SUB/WAVE (`subwave`)

## Upstream
- Project: https://github.com/perminder-klair/subwave; image: `ghcr.io/perminder-klair/subwave-aio` (built by upstream, linux/amd64 only)
- Versions: semver (1.41.0), a release every few days; ours is the same, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/perminder-klair/subwave/releases

## Data that matters
- `/var/sub-wave` holds everything: `settings.json`, `setup-config.json` (music source with its password), `library.db` (what it learned about the songs), `sessions/`, `voices/`, `jingles/`, `archive/` (recordings), `stats`, tokens. A station made on the Stations page has its own folder in `stations/`.
- `/var/sub-wave/youeye`: YouEye's `start.sh` and `youeye.mjs` (written by the manifest) and `state.json` (which settings are YouEye's).
- Checks: `checks/snapshot.sh`.

## How it is put together
- The all-in-one image, because the split one needs the Docker socket. Its supervisor starts Icecast, Liquidsoap, the controller (7701), the music router (4534), the pages (7700) and Caddy on port 80.
- `youeye.mjs` changes the station only through its own API, as the admin. `prepare` runs before the first start, `watch` stays beside the station.
- A new station counts as set up from its first start (`setupCompletedAt`). Otherwise the first-run pages (`/onboarding`) offer their own AI and a place guessed from the browser, over what YouEye set. Finishing them would have asked for the first look at every song (`firstAnalysisArmedAt`), so `prepare` asks for it; the station waits until it has music.
- The place for the weather is upstream's author's until `watch` puts in the main city of the box's time zone, once.
- YouEye AI is `llm` in the settings, while nobody chose another. `compatibleMode` is `hosted` when YouEye AI serves a cloud model: the station can't see that behind the model name `default`, and with `local` a cloud model's picks fail. `pauseWhenEmpty` is on once at first, so the DJ uses the AI only while somebody listens; upstream has it off.
- YouEye AI's voice is `tts.cloud` (provider `openai-compatible`) with `tts.defaultEngine: cloud`, set while the station still has the engine it came with (`piper`) and nothing in `tts.cloud`. A DJ whose voice is `inherit` follows it; one with a voice of its own keeps it. The voice name `default` is accepted (any text up to 100 characters), and YouEye AI answers it with its own voice. When the server fails, the station speaks with Piper.
- YouEye AI's embedding model is `embedding`, set while nobody chose one. A library that already has text vectors (`libraryStats.withEmbedding`, `embeddingMeta.model` in `GET /settings`) keeps the model it was built with: another one makes the next tagging run stop until every song is embedded again. Setting it starts nothing; tagging runs from the Library page.
- Two music servers are never merged by YouEye. Upstream removes no doubles, and Navidrome and Jellyfin often read the same folder.
- `MUSIC_LIBRARY_PATH` (upstream's direct way to the files) is not used: it only saves requests to the music server, needs one that reports real paths, and turns off mixing on the beat.

## Updating
- Compare in the new source: `docker/aio/supervisor.sh`, `docker/Dockerfile.aio` (ports, user, volumes), `controller/src/setup/` (`setup-config.json`, first run, first analysis), `controller/src/routes/settings/` (`core.ts`, `music-source.ts`), `controller/src/settings/defaults.ts` (`tts`, `embedding`) and their checks in `controller/src/settings.ts` `update`, `controller/src/schemas/webhook.ts` (`WEBHOOK_EVENTS`: one about a problem would be worth a notification), `controller/src/schemas/music-source.ts`, `controller/src/routes/access.ts` (tokens, pairing), `controller/src/llm/internal/provider/compat-detect.ts`, `router/src/sources/{navidrome,jellyfin}` (names of the settings) and the paths in `api.tools`.
- After an update make a person's key on the test box: a changed pairing breaks only `setup/api-user.yaml`.

## Gotchas and past incidents
- 2026-12-27, app keys: a token with the scope `read`, made through a pairing code. Everybody can look, nobody can change the station with it; asking for a song needs no token upstream.
- 2026-12-27, pictures: `listen.webp` of the official ones has a swear word in what the DJ says, and `listen-unit.webp` shows a cartoon; don't take these two.
- 2026-12-27, weather and places: Node gives a server 250 ms to take a connection. From homes further away from Open-Meteo every look-up failed (502, `ETIMEDOUT` after a quarter of a second), so `NODE_OPTIONS` gives it 3 seconds.
- 2026-12-27, a music server taken away: on Navidrome, upstream keeps the servers it played from before in `music.sources`, with their keys. `music-off` clears both lists (`sources` and `remembered`).
- 2026-12-27, who is asking: requests (one a minute), likes and wrong admin passwords are counted per address. The image's Caddy trusts no proxy and gave the whole household one address (YouEye's proxy), so `prepare` adds `trusted_proxies static <YouEye's one address>` to `/etc/caddy/Caddyfile` at every start. If upstream's file no longer has the line `auto_https off`, the log says "the web server's settings look different".
- 2026-12-27, the first look at the songs: upstream forgets it as soon as it has started, so a restart in the middle ended it for good (`controller/src/setup/first-analysis.ts`). `listen` in `youeye.mjs` reads the newest log in `tagger-logs/`: without an `[exit …]` line it was cut off, with `[exit 1]` it failed, and `POST /library/analyze` goes on (it skips the songs it has heard). `POST /tag-library` can't do it: that run, and so upstream's "Tag new music every day", stops at once without an embedding model (`embeddingPreflight` in `controller/src/music/tag-library.ts`) (from YouEye AI since 1.40.0.1). Songs added later play without it, because the picks come from Navidrome.
- 2026-12-28, 1.40.0: `library.db` gains columns in `tracks` and the tables `bpm_*` and `hybrid_observations`, all added at the first start, so the hash of `tracks` in `checks/snapshot.sh` changes while the old columns keep their values. `transitions.stemMixes` replaces seven stem settings; it needs Demucs, which only upstream's `subwave-aio-heavy` image has, so it does nothing in ours.
- 2026-12-30, 1.41.0: no change in the settings, the setup, the music router, the database or the image's configuration; Debian's updates are installed when upstream builds the image. ElevenLabs retires its default voices on 2026-12-31: a DJ that has one of those keeps its id in the settings, nothing replaces it.
- 2026-12-31: what AI agents may do (`agents.yaml`) uses our own guide, `agents-guide.json`, written from the source: `controller/src/routes/` (`public.ts`, `request.ts`, `likes.ts`, `dj.ts`, `library/`, `playlists.ts`, `stats.ts`, `shows.ts`) and `controller/src/connect/catalog.ts`, whose own OpenAPI file only the admin gets. On an update compare these files between the tags, and `controller/src/access/scope-policy.ts`: a call in the guide that needs more than the scope `read` stops working for the person.
