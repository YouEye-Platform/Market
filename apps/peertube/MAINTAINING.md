# Maintaining PeerTube (`peertube`)

## Upstream
- Project: https://github.com/Chocobozzz/PeerTube; image `docker.io/chocobozzz/peertube`, tag = version with `v`. `production` is the newest stable one.
- The tag of the newest release is rebuilt now and then (new system packages) until the next release, so its digest moves. Ours stays valid.
- Release notes: https://github.com/Chocobozzz/PeerTube/blob/develop/CHANGELOG.md ("IMPORTANT NOTES" first).
- The sign-in plugin: https://framagit.org/framasoft/peertube/official-plugins/-/tree/master/peertube-plugin-auth-openid-connect, on npm as `peertube-plugin-auth-openid-connect`.

## Data that matters
- `/data`: videos, pictures, subtitles, plugins (`/data/plugins`). `/data/tmp` and `/data/cache` can be lost.
- `/config/local-production.json`: what an admin saved on the settings pages. `/config/youeye/` is ours.
- The shared PostgreSQL, database `peertube`: people, videos, comments. Redis: the queue of videos to convert.
- Checks: `checks/snapshot.sh`.

## Updating
- `command:` is the image's ENTRYPOINT and CMD (`support/docker/production/Dockerfile`) with `--import`: compare both. The entrypoint drops root only when its first argument is `node`.
- `NODE_CONFIG_DIR` is the image's own value with `/config/youeye` before `/config`: compare.
- `youeye.mjs` uses, so compare:
  - `server/core/lib/plugins/plugin-manager.ts`: `registerPlugin` loads the plugin with `require()` and calls `library.register(registerOptions)`; `registrationDone`, `getRegisteredPluginOrTheme`, `unregister`, `install({toInstall, version, register: false})`, `registerPluginOrTheme` (private in TypeScript only);
  - `server/core/lib/plugins/register-helpers.ts`: `settingsManager` (`getSetting`, `getSettings`, `onSettingsChange`), `registerExternalAuth`; `peertubeHelpers.database.query`;
  - `server/core/types/plugins/register-server-auth.model.ts`: `userUpdater`, `externalId`;
  - `isUserUsernameValid` in `server/core/helpers/custom-validators/users.ts`.
- The plugin's version is pinned in `youeye.mjs` (`VERSION`). Before a new one, compare its setting names in `src/main.ts` with `withYouEye`. Installed boxes get it at the start after the update, and another version that an admin installed on PeerTube's plugins page is put back to ours at the next start.
- `setup/api-user.yaml` writes a row like `saveToken` in `server/core/lib/auth/oauth-token.ts` (model: `server/core/models/oauth/oauth-token.ts`). Make a key on the test box.
- `setup/url-change.yaml` runs upstream's `server/scripts/update-host.ts`. If it failed on a box, run it again by hand: in the container, in `/app`, `gosu peertube node dist/scripts/update-host.js`, then restart the app.
- Notifications (`notify.inbox`, YouEye 0.14.0): YouEye reads `/api/v1/users/me/notifications` with each person's key. The titles are by number, from `UserNotificationType` in `packages/models/src/users/user-notification.model.ts`: add the kinds a new version brings (one that isn't listed is left out) and compare the fields with `toFormattedJSON` in `server/core/models/user/user-notification.ts`.

## Gotchas and past incidents
- 2026-12-27 (9.0.1), the plugin gives a person their role only when their account is made. PeerTube's plugin API can change it at each sign-in (`userUpdater`), so `youeye.mjs` adds that: YouEye decides who is an admin, and a moderator stays one.
- 2026-12-27: since 9.0 PeerTube asks admins for their password before some changes and refuses people without one (`PASSWORD_CONFIRMATION_UNAVAILABLE`), which is everybody who signs in with YouEye ID. `production.yaml` turns the question off, as upstream's message says to.
- 2026-12-27: a person with root's email address could not sign in (PeerTube takes them for root). So root's is `root@<the app's address>`.
- 2026-12-27: PeerTube refuses a person whose address another account already has, and in YouEye a family may share one. `youeye.mjs` gives the second person `<their id>@youeye.invalid`, like somebody without an address. PeerTube may send mail there (a sign-in from a new device), which bounces.
- 2026-12-27: the plugin's own settings page in PeerTube shows empty fields and changes nothing while YouEye ID sign-in is on: `youeye.mjs` answers for them.
- 2026-12-27: `setup/install.yaml` only waits for the plugin. Setup files don't run on an update, so the plugin is installed by each start instead.
- 2026-12-27: PeerTube renews a session for as long as it is used, so losing access in YouEye doesn't end it. The plugin can ask YouEye ID at each renewal (`revalidate-refresh-with-idp`), left at upstream's default, off: it keeps one refresh token per person, and two tabs renewing together would present it twice, which ends the person's YouEye session.
- 2026-12-27: PeerTube writes root's generated password to its log when it makes the account; `youeye.mjs` replaces it. After a fresh install, "User password:" in `/data/logs/peertube.log` must not show it.
- 2026-12-27: a session row without `authName` is refused ("Token is invalid"): `setup/api-user.yaml` names the plugin's sign-in, `openid-connect`.
- 2026-12-27: once an admin saves a settings page, `/config/local-production.json` holds every setting of those pages, also the old contact address after the box's address changed.
- 2026-12-31: AI agents use PeerTube's API by the rules in `agents.yaml`. PeerTube serves no guide, so `agents-guide.json` is made from `support/doc/api/openapi.yaml` at our tag. On an update take the new file, carry the summaries over and look at every new or changed call. Check that a new video from the web and a new playlist are still private by default (`video-pre-import.ts`, `video-playlist.ts`), and that `privacy`, `scheduleUpdate` and `videoPasswords` are still the only fields for who may see them (`only`).
