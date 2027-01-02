# Maintaining SearXNG (`searxng`)

## Upstream
- Project: https://github.com/searxng/searxng; image: `docker.io/searxng/searxng` (built by upstream, multi-arch), with a Valkey sidecar (`docker.io/valkey/valkey`)
- Versions: date-based, built almost daily (`2026.12.6-8db8dcca1`: date, then the commit); ours is the date part
- Release notes: https://github.com/searxng/searxng/releases (there are no release notes per build; read the commit log)

## Data that matters
- `/etc/searxng` (config): the generated `settings.yml`. No user data; Valkey holds only caches and rate state.
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- `settings.yml` is rewritten from the manifest at every update; `use_default_settings: true` keeps upstream's engine list, so new engines and defaults arrive on their own.
- Keep `formats` html, json and rss: the Search app talks to this one through the connection (`/search*`, `/autocompleter*`).
- The Private Search bundle uses this app (see `integrations.yaml`).
- Needs YouEye 0.6.21 (the optional contact input).

## Gotchas and past incidents
- 2026-11-27: there is no contact URL by default, so Wikipedia, Wikidata and OpenStreetMap switch themselves off at start (their setup wants a contact) until the box owner enters one in the install dialog. Never ship the project's address or fill it from the owner's account.
- Always: the environment beats `settings.yml` for `SEARXNG_CONTACT_URL`, the secret and the Valkey address.
- 2026-12-09: Valkey 8.1.12 → 8.1.13 as 2026.12.6.1 (a helper image update adds a part to upstream's build date; the next upstream build, e.g. 2026.12.10, is newer either way). Valkey has no `data:` volume here (caches and rate state only), so a Valkey patch converts nothing.
- 2026-12-13: 2026.12.12 (yandex fixes, granian 2.8.10, web-client libraries; same image layout, no settings change). The update bot stopped only because dev held a comment-only change to the manifest that main lacked; it went to main with this update.
- 2026-12-18: 2026.12.16 fixes formatting above the largest named number or byte unit. No settings migration.
- 2026-12-20: 2026.12.18 bumps PyYAML 6.0.4 → 6.0.5 and curl_cffi 0.17.0 → 0.17.1 (one commit, same image layout). The update bot's three tries failed on its test box before the update (the old version's container had no address, and the Control Panel restarted while installing Search), not on the app.
- 2026-12-22: 2026.12.20 fixes result parsing in Yahoo and Keenable and adds optional XPath browser impersonation. Parallel Search API is inactive upstream and needs an API key to run. No config migration or image startup change.
- 2026-12-23: 2026.12.23 is the day's last build (`83df62b08`; upstream made four that day, and later ones share our version, so take the newest). Fixes Seznam, the DuckDuckGo and wttr weather engines and the engine cache's table names; the `command` engine is gone (upstream's settings had it only as commented examples, ours never used it). No settings migration or image startup change. The update bot had reported no image for 2026.12.22 although its tags (`2026.12.22-<commit>`) exist; check the tag list before believing that.
- 2026-12-27: 2026.12.26 is the day's last build (`34c191342`, three that day). Fixes Tiger's challenge (inactive upstream) and wttr's haze, smoke and dust codes, adds Yioop (inactive upstream), markdown-it-py 4.4.0. The bot-detection change (Sec-Fetch headers asked of every client again) acts only with `limiter: true`; ours is off. No settings migration or image startup change.
- 2027-01-02: 2027.1.2 (`010a6fd67`). Wikidata's requests drop the Chrome headers and TLS fingerprint (`impersonate: none`, as Wikipedia's since October); their User-Agent already named SearXNG and the contact. Only a box with a contact sends them. New engines Ibou and Staan (API key) are inactive upstream; pygments 2.21.1, web-client build libraries. No settings migration or image startup change. The update bot failed only on its own fresh install: its test box still held the app's kept data.
