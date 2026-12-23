# Maintaining Home Assistant (`home-assistant`)

## Upstream
- Project: https://github.com/home-assistant/core; image: `ghcr.io/home-assistant/home-assistant` (built by upstream; the same digest is on Docker Hub)
- Versions: calendar-based `YYYY.M.P` (2026.12.0); a new month is a new minor with breaking changes. Ours is the upstream version, plus `.N` for a YouEye rebuild (2026.11.3.4)
- Release notes: https://www.home-assistant.io/blog/ (monthly release post, with the breaking changes) and https://github.com/home-assistant/core/releases

## Data that matters
- `/config`: `configuration.yaml`, `.storage/` (users, auth, config entries, areas, the HTTP settings), the recorder database and `custom_components/auth_oidc` once YouEye ID sign-in is on. `/youeye` (kind config) holds only the start scripts.
- Checks: `checks/snapshot.sh` reads `.storage` field by field (accounts and groups, integrations and the MQTT broker, areas, floors, devices, people, dashboards, the HTTP proxy trust), hashes the YAML files and shows the recorder's schema and row counts (entities and history grow: shown, not compared).

## Updating
- Compare `.storage` (users, the MQTT entry, areas), automations and recorder history afterwards; note a recorder schema change in the release notes. `.storage/http` migrates itself at some releases (to 3.2 in 2026.12.0).
- s6 image: there is no `command:`. `S6_STAGE2_HOOK` runs `/youeye/start.sh` before Home Assistant starts. It trusts the app network in `.storage/http` (both slots, keeping proxies the household added) and installs the pinned sign-in integration. Since 2026.11 the YAML `http:` block is read only at the first start, so re-check the HTTP store after each release.
- YouEye ID sign-in uses the community integration hass-oidc-auth, pinned by version and sha256 in `/youeye/oidc.py`; `setup/sso.yaml` writes the client to `/config/youeye-oidc.yaml` (0600). Bump the pin deliberately and test sign-in. The admin group maps to `system-admin` only when a user is first created.
- `setup/install.yaml` makes the owner `admin` before the app has a route (otherwise onboarding hands it to the first visitor) and pins `.storage/core.network` to `lan0` once, never as `files:`. `setup/connect-mosquitto.yaml` wires the MQTT integration through Home Assistant's own login flow.
- Other apps' pages (0.6.24): the `type: page` link runs `setup/connect-page.yaml` once per page app; it signs in the same way and runs `/youeye/page.py`, which makes or updates the Webpage dashboard `/youeye-<app id>` over the WebSocket API (`lovelace/dashboards/*`, `lovelace/config/save` with the iframe strategy) and revokes the session. After an update, check that `.storage/lovelace_dashboards` still has one `youeye-*` entry per page app and that the WebSocket commands and the iframe strategy still exist (frontend `strategies/iframe`).

## Gotchas and past incidents
- 2026-11-30: Caddy sends `X-Forwarded-For`, which Home Assistant answers with 400 unless the proxy is trusted; the app network changes on a reinstall or restore, so the start script rewrites it before every start.
- The Mosquitto connection fails unless the owner account's password is unchanged, and the broker can be unreachable for a few seconds after a connection is made or a restore: the wiring waits for its port first and fails visibly if the entry was not made (then add MQTT by hand). MQTT allows a single entry, so a re-run removes the old one.
- No Bluetooth, Thread or Matter, no add-ons and no Supervisor. Discovery (mDNS, SSDP) needs the home network (`lan:`); a USB stick (`zigbee`, `serial`) is for ZHA.
- The Home Assistant name and logo are a trademark of the Open Home Foundation.
- 2026-12-09 (2026.12.1): upstream's docs renamed the Overview screenshot (`home-dashboard-overview.png` → `overview-dashboard.png`, home-assistant.io 2f1f39b) with a picture of the new dashboard; ours followed. On each update, check that the three provenance sources still exist on home-assistant.io's `current` branch and compare their sha256.
- 2026-12-12 (2026.12.2): upstream's docs removed `sections_view.png` (home-assistant.io 6888b73, the onboarding page now shows only the Overview); the second screenshot is now the Dashboards page's `interface-parts.png` (a dashboard by area with the sidebar, e289262). The update bot's test box ran 0.6.23 and could not install 2026.12.1 (`requires >=0.6.24`), so the card came to a person: a test box older than `requires` is the runner's problem, not the update's.
- 2026-12-21 (2026.12.3): a bug-fix release with the same image config, recorder schema 53 and no change in http, auth, onboarding or lovelace. The update bot's three tries failed on its own test box (its Control Panel stopped answering `youeye app install`), not on the app.
- 2026-12-24 (2026.12.3.1): people paste their own long-lived access token (`api.auth`, `provision: manual`, YouEye 0.11.0). On updates re-check `components/auth/__init__.py` (`auth/long_lived_access_token` still only for the signed-in user; if an admin may ever make one for someone else, YouEye could), the words in the hint (frontend `ui.panel.profile.long_lived_access_tokens`), and whether `mcp_server` joined `default_config` (then `api.mcp` at `/api/mcp` becomes possible). A wrong token makes Home Assistant show its "Login attempt failed" notification.
