# Maintaining Audiobookshelf (`audiobookshelf`)

## Upstream
- Project: https://github.com/audiobookshelf/audiobookshelf (moved from `advplyr/`, which redirects); the web app is https://github.com/audiobookshelf/audiobookshelf-client-react, pinned in the server's `package.json` (`clientReactRelease`); image: `docker.io/advplyr/audiobookshelf` (built by upstream)
- Versions: semver (`2.38.0`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/audiobookshelf/audiobookshelf/releases

## Data that matters
- `/config`: SQLite database (users, libraries, progress), settings, cache, metadata
- `/audiobooks` and `/podcasts`: the media folders (kind `media`)
- Checks: `checks/snapshot.sh` (people, libraries, books, progress, bookmarks, playlists, API keys and sign-in settings from the SQLite file `/config/absdatabase.sqlite`, and the files in the app's own media folders)

## Updating
- The root account `admin` is required by Audiobookshelf; `setup/install.yaml` creates it with the generated password. There is no CLI to reset root's password; only root can change it. A recipe that sets one in the database on the box is in the troubleshooting handbook (checked on 2.38.0).
- Sign-in with YouEye ID (`setup/sso.yaml`): Audiobookshelf maps the first of `admin|user|guest` found in a list claim read from userinfo (`abs_roles`: `[admin]` for YouEye admins, `[user]` otherwise) to the user type at every sign-in. Re-test the claim mapping on a bump.
- The web app lives under the `/audiobookshelf` path on its address, which the install and SSO files rely on.

## Gotchas and past incidents
- 2026-12-24 (3.0.1): no migration, same image config (one new variable, `REACT_CLIENT_PATH`); the web app is a new React client. An update on a box with libraries, progress, a bookmark, a playlist and two people's keys kept all of them, and so did a second one; the old keys still worked. 3.0.0 could end in a restart loop (upstream #5876); 3.0.1 fixes it.
- 2026-12-24 (3.0.1): `/login` no longer answers `user.token`. The setup files use `user.accessToken` (also there in 2.39.0), and YouEye ID's return address carries `accessToken`, not `setToken`.
- 2026-12-24: signing out ended on YouEye ID's error `invalid_post_logout_redirect_uri` (2.39.0 too): Audiobookshelf asks to return to `/audiobookshelf/login` (3.0.x: `http://localhost/…`, upstream #5902), YouEye ID accepts only the root addresses. `authOpenIDLogoutURL` is empty now, so signing out ends at Audiobookshelf's own sign-in page. An installed copy gets this when its YouEye ID sign-in is turned off and on. Emptying Settings, Authentication, Logout URL by hand works only after a restart: Audiobookshelf keeps the sign-in client in memory.
- 2026-12-24: the listing pictures are own captures, because upstream had none of the 3.x web app. Take upstream's when it has them.
- 2026-12-24: per-person keys (`setup/api-user.yaml`) read the person's id from `/config/absdatabase.sqlite` (`users.extraData.authOpenIDSub`) with the image's own `node` and `/app/node_modules/sqlite3`, then the root account makes the key (`POST /api/api-keys`). Re-check on updates: that column and module, `ApiKeyController.create` (`apiKey.apiKey`, `apiKey.id`), and that `/api/me` answers 401 to a wrong key. It signs in as `admin` with the generated password: where the household changed that password, making a key fails and the person adds one by hand.
- 2026-12-23: 2.39.0.1 mounts the household Audiobooks read-only at `/household/audiobooks`. Only a new install gets a library on it: on an installed copy it would need the root password, which the household may have changed. "Delete from file system" on such a book removes only the entry; it comes back with the next scan.
- Audiobookshelf calls `.map` on the claim, so it must be a list (a string claim breaks sign-in).
- 2026-12-13 (2.39.0): a YouEye admin who signs in with YouEye ID gets the `admin` type but keeps the permissions of a new standard user (`update`, `delete`, `upload`, `createEreader` false; only `root` has them all), so it can't create collections or edit items (403, log "attempted to update without permission"). Read them with a read-only query on `users.permissions` (no sqlite3 CLI in the image; `node` with `/app/node_modules/sqlite3`, `OPEN_READONLY`). Present before 2.39.0; not fixed by a setup file (nothing runs at sign-in).
- 2026-12-13 (2.39.0): no migration, same image config (Node 24.24.0). Update on a box with a library, a book, progress, a bookmark and a playlist kept all of them; a standard user syncing an admin's playback session (`POST /api/session/<id>/sync`) answered 403 on 2.38.0 already and on 2.39.0.
- 2026-12-31: AI agents use Audiobookshelf's API by the rules in `agents.yaml`. The makers' `docs/openapi.json` covers a small part and is wrong in places, so `agents-guide.json` is written by hand from `server/routers/ApiRouter.js` and `server/controllers/`. On an update compare those with the old tag: fields of the calls in the guide, new calls worth adding, and whether taking the last book out of a collection still keeps the collection (`trash`).
- Notifications (`notify:`, YouEye 0.14.0): `setup/notify.yaml` sets the Apprise API server and three entries (Settings → Notifications) as root. On updates compare `server/controllers/NotificationController.js`, `server/objects/Notification.js` (fields, the `{{name}}` templates, and whether the message carries the item's id by now: then `notify.items` could tell everyone who may open the podcast), the event names in `server/utils/notifications.js`, that `libraryId` of an entry is still stored and never read, and the web app's page `/audiobookshelf/library/<id>/item/<id>`.
