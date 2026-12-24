# Maintaining Stremio Jellyfin (`stremio-jellyfin`)

## Upstream
- Project: https://github.com/hcdbp24c3/stremio-jellyfin; image: `ghcr.io/hcdbp24c3/stremio-jellyfin` (built by the project, tags `main-<commit>` and `latest`). One developer, few users. Neither Jellyfin nor Stremio publishes an add-on like this. Also read and not chosen: akarazniewicz/stremio-jellyfin (no code change since January 2024), AcrimoniousMirth/stremio-jellyfin and dm-imdy/stremio-jellyfin-bridge (both put the Jellyfin key in stream links), h4harsimran/streambridge (Emby only).
- Versions: upstream has none. Ours is the date of the pinned commit, `YYYY.M.D`, plus `.N` for a YouEye rebuild of the same one.
- Release notes: none; read the commits: https://github.com/hcdbp24c3/stremio-jellyfin/commits/main
- Licence: MIT, stated in its README only (no licence file).

## Data that matters
- `/app/config/setups.db` (SQLite, WAL): table `setups`, one row per private link (Jellyfin address, access token, user id), and `kv` (the hash of each setup's page password). Access tokens are stored in plain text, in `token` and `hosts_json`; API keys and passwords only encrypted, with a key made from `MANAGE_KEY`, which must never change.
- `/app/config/youeye-jellyfin.json`: the box's Jellyfin, written by `setup/connect-jellyfin.yaml`.
- Checks: `checks/snapshot.sh` (the rows, hashed).

## The guard (`files:` guard.cjs, loaded with `node -r`)
Upstream alone must not ship. As a stranger on the network, at commit 714049d: `GET /health` lists every stored setup with its private link; a setup without a page password is a link with the person's Jellyfin token in it; `/d/<id>/…` redirects to Jellyfin with the token in the address, also with proxying on; a made-up token link makes the add-on fetch any address it names. The guard answers only the links' exact shapes without a sign-in, closes those routes for everyone, asks for a page password, sends calls for the box's Jellyfin over the app connection, gives each sign-in a Jellyfin device of its own (upstream's fixed `DeviceId` makes a person's second link end their first), lists films and shows newest first (upstream asks for a new random order for every page, so scrolling repeats some titles and never shows others), keeps private links out of the log and handles SIGTERM (node is process 1 and would ignore it).

It hooks `http.createServer`, `express.json` and `fetch`, and copies upstream's route shapes. **Every update: read the whole diff of `index.js` and `src/`** for a new route, a new link shape, another way to listen or to call out, then check from a machine without a YouEye session: `/health`, `/manage`, `/api/status`, `/api/configs`, `/api/settings`, `/d/<id>/0/<item>` and a token link are refused (404, or YouEye's sign-in), and that no manifest, catalog, stream, subtitle or playlist holds `api_key=` or the token.

## Updating
- Links must keep working: same `/s/<id>/manifest.json` before and after, with catalog and playback.
- The guard refuses unknown paths, so a new upstream feature may need a line in `LINKS` or `PAGES`.

## Known limits
- A signed-in person can enter the address of any Jellyfin server, so the add-on can be made to call an address they choose, as in other apps that take a server address.
- Whoever has a link has that person's library, by design. To end a link: the pencil or "Configure" in Stremio opens its page (YouEye sign-in, then the page password), with "Delete this setup"; or remove the device "stremio" in Jellyfin (Dashboard, Devices).
- Asking for missing titles (`/r/`, Seerr, Ombi) can't work: `src/requests.js` asks `v3-cinemeta.stremio`, which doesn't exist (should be `.strem.io`), so every request goes out without a title number. The guard keeps `/r/` closed. If upstream fixes it, test it with Seerr, open `/r/` and correct the listing.
- The separate subtitles resource always answers empty (`primary.client` is undefined in `index.js`); subtitles come with the stream instead, which Stremio reads.
- App keys (`api.auth`): none. A link belongs to a setup, not to a person's API account.

## Gotchas and past incidents
- Accounts that Jellyfin's SSO plugin made have the plugin as their authentication provider: Jellyfin answers 401 to any password, and a password set before the provider is Default is lost (the API answers 204 all the same). Order: Profile, Save (Default), then Password. The listing says so.
- A dead Jellyfin token shows as an empty catalog (200), and the add-on's memory hides it until a restart: restart the app before checking that an old link still works.
- Test scrolling with more than 20 films (one page): with fewer, upstream's random paging looks fine. 45 two-second files named "Paging NN (1901)" are enough.
- With "Sign in with YouEye" off and the app still "Only users", links answer with YouEye's sign-in: the gate's bypass list applies only while the switch is on. Open to everyone they work again and the page asks for the app's password. The listing says so.
- A raw `incus stop` right after approving the connection can hang for its whole timeout; YouEye's own stop and update end the leftover DHCP client first. Normally it takes 2 to 6 seconds.
- 2026-12-25: first version (commit 714049d).
