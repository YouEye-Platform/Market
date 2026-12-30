# Maintaining Nextcloud (`nextcloud`)

## Upstream
- Project: https://github.com/nextcloud/server; image: `docker.io/library/nextcloud` (Docker Official Image, the `-apache` variant, multi-arch index) with a Valkey sidecar
- Versions: four-part (`35.0.3`, major.minor.patch plus the build); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one (many have been: Valkey bumps, start-loop fixes). The image is rebuilt under the same tag, so re-pin the digest even when the tag is unchanged.
- Release notes: https://nextcloud.com/changelog/ and https://github.com/nextcloud/server/releases

## Data that matters
- `/var/www/html` (code, `config/config.php`, `data/` with every user's files, apps from the store); media is not split out
- Database: the shared YouEye PostgreSQL; Valkey sidecar for locking and cache
- Checks: none beyond the generic checks (a snapshot would read `occ user:list`, `occ app:list` and hash the files under `data/`)

## Updating
- Nextcloud upgrades one major at a time and never downgrades; the update runs the upgrade at start (`maintenance:repair` and `db:add-missing-indices` run from the start-up loop).
- A new app version needs the lived-in test: users, files, apps and the YouEye ID provider identical afterwards, and both sign-ins working.
- The one-line `command:` carries everything installed copies get on update (cron, HSTS, the circles loopback key, busybox `ip` and `udhcpc` for connections, the readiness marker). Keep it one line with no single quotes: Incus cannot run a multi-line entrypoint and the update rolled back.
- Setup files (`sso`, `url-change`, `connect-*`) wait for `/run/youeye-ready`, written when the start-up loop is done.
- The trusted proxy is `${app.proxy_address}` (needs YouEye 0.14.0; the whole app network up to 35.0.4.6); `lan_access` needs 0.6.22.
- `APACHE_DISABLE_REWRITE_IP`: the image's Apache believes `X-Real-IP` from every private address and hides the proxy from Nextcloud, so it is off and Nextcloud reads `X-Forwarded-For` itself (2026-12-30).
- On updates, recheck `setup/api-user.yaml` against Nextcloud and `user_oidc`. It looks up the signed-in subject in
  `user_oidc_sessions` for the configured provider, checks the account's backend, and uses the OCC app-password
  command. Test with two people and a person who has never opened Nextcloud. If a person's OIDC session record has
  expired, they can sign in again before making a key. Verify that Make key adds one `YouEye` token in OCC, the key
  works at `/remote.php/webdav/`, and Remove deletes that token while leaving other devices alone.
- Notifications (`notify.inbox`, YouEye 0.14.0): YouEye reads the notifications app's list with each person's app password. On updates compare `lib/Controller/EndpointController.php` of nextcloud/notifications for the new major: the path, `ocs.data`, `notification_id`, `subject`, `message`, `link`, and 204 without a body while no app can notify.

## Gotchas and past incidents
- 2026-11-30: every `occ` call writes back the whole `config.php` it read at its start, so the expensive repair (minutes, on a first start) dropped `allow_local_remote_servers` set meanwhile and YouEye ID sign-in answered 404. Hence the readiness marker, and the loop sets the key again while YouEye ID is on (this also repairs affected copies).
- `connect-onlyoffice.yaml` and `connect-collabora.yaml` each own their own trusted-domain index (20 and 21) and app, so removing one connection leaves the other working. With both on, Microsoft Office files open in ONLYOFFICE and OpenDocument files in Collabora.
- 2026-11-23: a multi-line entrypoint failed with `/bin/sh: 0: -c requires an argument`.
- Recovery: `/login?direct=1` and `occ user:resetpassword admin`. With one provider and `allow_multiple_user_backends=0`, `/login` goes straight to YouEye ID.
- The `circles` app calls its own public address, which is behind the gate; `circles.force_nc_base` points it at `http://localhost`.
- 2026-12-09: Valkey 9.2.1 → 9.2.2 as 35.0.3.10 (a security patch of the same line). Valkey has no `data:` volume here (cache and file locks only), so a Valkey patch converts nothing.
- 2026-12-12: 35.0.4 (a patch of the same major; repair steps only at start). The update bot handed it over because `dev`'s copy differed from `main`'s by two comment lines; shipping it brought `main`'s `apps/nextcloud` to `dev`'s, so the bot can take the next one. The versioned tag's index (`35.0.4-apache`) can lack an arch the moving `35-apache` gained in a later rebuild (riscv64): pin the versioned tag.
- 2026-12-25, 35.0.4.3 (same image): a connection to draw.io (`setup/connect-drawio.yaml`): the store's `drawio` app, its `DrawioUrl` on the box's draw.io, and `youeye_url` beside it to know our own address. draw.io stays behind the YouEye sign-in, so guests of a share link and the phone apps don't get the editor. On a new Nextcloud major check that the `drawio` app supports it.
- 2026-12-26, 35.0.4.5 (same image): YouEye AI for the Assistant. `data/.youeye/ai.sh` runs beside Apache, asks YouEye AI every 30 seconds whether its key is accepted (AI off leaves the key in the app and it is refused) and runs `ai.php` beside it, which uses `ServicesService` of `integration_openai` 6.1.0 (the service list is encrypted and no `occ` command writes it). What it did is in the app config `youeye`, key `ai`. On a new major of Nextcloud or of `integration_openai`, check `getServices`, `addService`, `updateService` and `deleteService`, and that both apps support the new Nextcloud. While AI is on it also runs one `occ taskprocessing:worker`, because background jobs alone start a task only every 5 minutes. A service gets a new id every time AI is turned on, so an administrator who chose YouEye AI's provider by hand for a task chooses it again after off and on.
- 2026-12-29, part of 35.0.4.6: pictures, speech to text and reading aloud. `jobs()` in `ai.php` fills `image_models`, `stt_models`, `tts_models` (and the matching `*_enabled`) of the YouEye AI service, only while that list is empty, and remembers them under `jobs` in the mark; it empties a list again when YouEye AI has no model for the job any more and the list is as YouEye left it. Compare the property names in `lib/Service/ServiceConfig.php` and the voices in `Application::DEFAULT_SPEECH_VOICES`. Voice chat with a model that hears and speaks itself (`multimodal_audio_enabled`) stays off: YouEye AI's chat models take no sound. Nextcloud's image has no ffmpeg, so a recording is sent as it is and in one piece (`AudioTranscodingService.php`); upstream logs that once a day.
