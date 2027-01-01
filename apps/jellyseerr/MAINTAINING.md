# Maintaining Seerr (`jellyseerr`)

## Upstream
- Project: https://github.com/seerr-team/seerr (the successor of Jellyseerr/Overseerr; the app id stays `jellyseerr`); image: `ghcr.io/seerr-team/seerr` (built by upstream)
- Versions: semver (`3.5.2`); ours is the upstream version plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/seerr-team/seerr/releases

## Data that matters
- `/app/config`: SQLite database, `settings.json`, logs, and YouEye's start files under `/app/config/youeye/` and the `resolvectl` shim under `/app/config/bin`
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/app/config/db/db.sqlite3`)

## Updating
- Installed copies keep their access setting. 0.6.20+ generates the secrets a new release declares (`admin_password`, `api_key`) on update.
- The start script (`command:`) runs `youeye-admin.js` once (marker `/app/config/.youeye-admin-ready`), only while Seerr has no user: it creates the local admin `admin@home.arpa`, sets the media server type to Jellyfin, turns Jellyfin sign-in off until Jellyfin is connected, and marks setup done. This closes the first-visitor-admin path (Plex or any named Jellyfin server). It uses Seerr's own compiled code under `/app/dist`: re-read it for changed paths on a bump (`overseerrMerge`, `datasource`, `settings`, `entity/User`).
- The connect files run `connect-arr.js` (Sonarr/Radarr: profiles and root folders through Seerr's `/settings/<kind>/test`, update in place by `PUT`, same id) and `jellyfin-url.js`, then restart Seerr once.
- `API_KEY` in the environment replaces the settings key at every start; YouEye's connections rely on it.

## Gotchas and past incidents
- 2026-12-24: people give YouEye Seerr's API key themselves (`api:`, `provision: manual`): it is one key for the whole app and acts as user 1 with full control (`server/middleware/auth.ts`), so YouEye never hands it out. Re-check on updates: Settings → General → API Key, the `X-Api-Key` header, and that `/api/v1/auth/me` answers 403 to a wrong key. No search tool: Seerr's request check refuses a `+` in the query, which is how YouEye writes a space.
- With the Jellyfin type and no Jellyfin API key, Seerr's settings migration 0002 tries to make one from the admin's Jellyfin token at every start and stops Seerr; the start script writes a placeholder key until Jellyfin is connected.
- Seerr is restarted after connecting Jellyfin because of an engine bug (the hot-plug DHCP client blocks the next stop); re-check when the engine changes.
- 2026-11-30: 3.5.2.4 introduced the Sonarr/Radarr connect scripts; 3.5.2.6 makes Jellyfin libraries when missing on connecting.
- 2026-12-26 (3.5.2.8): `api_key` is handed to connected apps (Home Assistant, which reads the request counts and wants Settings → Notifications → Webhook for itself). Home Assistant's `link.py` reads and writes `/api/v1/settings/notifications/webhook`; re-check its shape on updates.
- Notifications (`notify:`, YouEye 0.14.0): `setup/notify.yaml` writes Seerr's one webhook with a template of ours. On updates compare the settings route (`server/routes/settings/notifications.ts`), the event numbers (`server/lib/notifications/index.ts`), who is `notifyUser` for each event (`server/entity/MediaRequest.ts`, `server/subscriber/`: a message for a person must still name them, one for managers must name nobody) and the default template that `remove:` puts back. Home Assistant's connection wants the same webhook; each leaves the other's address alone.
- 2026-12-31: AI agents use Seerr's API by the rules in `agents.yaml`. Seerr shows its guide only as a web page (`/api-docs`), so `agents-guide.json` is `seerr-api.yml` at our tag as JSON with sentences added to the common calls. On an update compare the new `seerr-api.yml` with the old one: a new settings page that holds a key or password, and anything about users, goes under `never`; a new GET that changes something (as `settings/discover/reset` does) under `ask`.
- TubeHaus (`setup/connect-tubehaus.yaml`, 3.5.2.10): writes `youtubeUrl` in Seerr's main settings through its API. On updates re-check `/api/v1/settings/main` (it merges what is sent) and that the trailer button still adds the video's id to that address.
