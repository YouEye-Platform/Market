# Maintaining Homebox (`homebox`)

## Upstream
- Project: https://github.com/sysadminsmedia/homebox (the maintained fork; `hay-kot/homebox` is archived); image: `ghcr.io/sysadminsmedia/homebox` (built by upstream, multi-arch index)
- Versions: semver (0.27.1), pre-1.0; ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/sysadminsmedia/homebox/releases

## Data that matters
- `/data`: the SQLite database and item attachments. No external database.
- `HBOX_AUTH_API_KEY_PEPPER` (required since 0.27, at least 32 bytes) is a generated secret. Never rotate it: that would invalidate every API key.
- Checks: none beyond the generic checks. A snapshot would read the SQLite file under `/data`.

## Updating
- Migrations run at start; compare collections, items, locations and attachments. Re-read the release notes for changed options (pre-1.0).
- Every new OIDC user gets their own collection; Homebox has no admin role (nothing to map). Local login and registration are off, so there is no bootstrap account.

## Gotchas and past incidents
- `HBOX_OPTIONS_HOSTNAME` plus `HBOX_OPTIONS_TRUST_PROXY` are needed so the OIDC redirect is `https://`; without them YouEye ID refuses it.
- `HBOX_OIDC_ISSUER_URL` must be the issuer itself (go-oidc `NewProvider()`).
- Sharing between people was not tested.
- 2026-12-24, 0.27.1.1: people paste their own Homebox API key (`api.auth`, `provision: manual`). On updates re-check `v1_ctrl_api_keys.go` (still only for the signed-in person), the 30-day default life (`defaultAPIKeyTTL` in `service_user.go`), the Bearer header (`app/api/middleware.go` `mwAuthToken`), `/api/v1/entities`, and the words in the hint (`profile.api_key_*` in `frontend/locales/en.json`).
- Notifications: each person enters their own YouEye address as a notifier (the listing says how), so the manifest has no `notify:`. On updates compare the notifier page (`frontend/pages/collection/index/notifiers.vue`), that private addresses stay allowed by default (`backend/internal/sys/config/conf_notifier.go`), and the form `generic+http://…?template=json` (Shoutrrr's generic service: `message` in a JSON body; without the template YouEye gets plain text).
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is `backend/app/api/static/docs/openapi-3.json` of our tag with clearer summaries (the app serves the same at `/swagger/doc.json`, without the warning that a PUT empties what is left out). On updates compare that file and `backend/app/api/routes.go`.
