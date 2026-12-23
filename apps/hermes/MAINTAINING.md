# Maintaining Hermes Agent (`hermes`)

## Upstream
- Project: https://github.com/NousResearch/hermes-agent; image: `docker.io/nousresearch/hermes-agent` (built by upstream, multi-arch, about 1.1 GB)
- Versions: semver with a `v` tag (`v0.23.6`), a new release nearly every day; ours drops the `v`, plus `.N` for a YouEye rebuild of the same one (`0.23.6.2`)
- Release notes: https://github.com/NousResearch/hermes-agent/releases (1.0.0's "Upgrade notes" count from 0.23.0: read them against the version we ship, not as news)

## Data that matters
- `/opt/data` (Hermes's home): `config.yaml`, `.env` (the owner's tokens), `SOUL.md`, `state.db` (sessions), memories, skills, cron, the workspace and home folders its tools write to, logs. Nothing else is persistent.
- `/youeye` (config): the start script, rewritten by YouEye on every install and update.
- Checks: none beyond the generic checks (a snapshot would hash `config.yaml`, `.env`, `state.db` and the files under `/opt/data`, never print `.env`)

## Updating
- Needs YouEye 0.6.22 (an engine change the manifest relies on; an older box shows "could not be loaded").
- s6-overlay must be PID 1, so `command:` is `/init /opt/hermes/docker/main-wrapper.sh gateway run`; compare with the image's `entrypoint-dispatch.sh` after each bump. The gateway drops to the `hermes` user (UID 10000).
- `S6_STAGE2_HOOK` runs `/youeye/start.sh` as root (`/bin/sh` by full path, and the script sets a system-only PATH, like upstream's own root scripts since 1.0), which rebuilds the managed `/etc/hermes/config.yaml` (Webapp address, trusted proxy network, the `youeye` AI provider) from the environment at every start. Everything else (models, tools, messaging) stays the owner's, in `/opt/data`. Check that these keys still exist upstream (`webapp.*`, `dashboard.trusted_proxies`, `providers`).
- The sign-in is Hermes's own basic auth (`admin` and a generated password); `/api/health` answers without a sign-in. A new install defaults to "Only me" (`default_access: owner`) and the home network is off (no `lan_access`).
- Check after an update: `config.yaml`, `.env`, `state.db` and files identical; a Pointer chat still works.

## Gotchas and past incidents
- Always: the first start seeds `/opt/data` and resolves lazy installs, so the health timeout is 600 s.
- 2026-12: YouEye ID is impossible (still at 1.0.3): Hermes's own OIDC provider takes a public PKCE client or a confidential one, but only an https issuer (http only on localhost, `_require_https_or_loopback` in plugins/dashboard_auth/self_hosted), and YouEye ID's issuer is http. Look again when either side changes.
- `setup/install.yaml` writes `model.provider` and `model.default` once into the owner's own config, so they can change models afterwards.
- The CLI prints a harmless "install out of sync" warning.
- 2026-12-12, 0.23.6 → 1.0.2: same image layout (s6-overlay 3.2.3.0, entrypoint-dispatch.sh byte-identical, UID 10000, HERMES_HOME /opt/data); the first start converts config.yaml (`_config_version` 56 → 57) and state.db (schema 34 → 35, data only), one-way. 1.0 made the redesigned workspace the default, so the screenshots moved to upstream's `apps/desktop/docs/images/redesign-*.png`. The image dropped `/opt/data/.local/bin` from PATH. Upstream's website moved to hermesagent.com (the old addresses redirect).
- 2026-12-14, 1.0.2 → 1.0.3: no image change (Dockerfile and docker/ identical), config.yaml 57 → 58 (only `voice.voice_chat_mode: chained` added where unset), state.db stays schema 35. The update runner's generic "data intact" check fails on every Hermes update: files that Hermes itself replaces at each start disappear, which is not data loss. `backups/config/config.yaml.good.*` keeps the newest 5 (hermes_cli/config_backups.py), and `runtime/provider-plugins/owned-<random>/` is a per-process copy of each provider plugin, removed when the process exits and made again under a new name (providers/plugin_reload.py). Compare the rest of the data by hand (`config.yaml` apart from the migration, `.env`, SOUL.md, state.db rows, memories, skills, cron, workspace) until the runner skips those two folders.
- 2026-12-14: a test box's Control Panel restarts once shortly after its first boot, and an install started then fails ("fetch failed: other side closed"); wait a minute and install again.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, one agent with one memory for everybody, so no key is a person's own. Check again when an update changes the API.
