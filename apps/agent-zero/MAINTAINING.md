# Maintaining Agent Zero (`agent-zero`)

## Upstream
- Project: https://github.com/agent0ai/agent-zero; image: `docker.io/agent0ai/agent-zero` (built by upstream, multi-arch, about 700 MB to download)
- Versions: `v3.0`, `v2.16`; ours writes three parts (`3.0.0`), plus `.N` for a YouEye rebuild of the same one (`3.0.0.1`)
- Release notes: https://github.com/agent0ai/agent-zero/releases

## Data that matters
- `/a0/usr`: everything a person makes or sets: `.env` (own keys and login, a random root password), chats, memory, knowledge, projects, scheduler, skills, plugins, workdir, uploads, the desktop's state (`plugins/_desktop`), the files of the sandboxes (`sandbox_data`, `sandbox-shared`).
- `/a0/sandboxes`: images and installed software of the sandboxes; `backup: false`. The browser is one of them: Chromium is installed from Debian at its first use (about 2 minutes, 800 MB). It needs POSIX ACLs and hard links, which the box's volumes have.
- `/root`: the agent's home (settings of command-line programs).
- `/youeye` (config): the start script and the plugin's files, rewritten on every update; `own-login` (0600, the login a person set, put aside while YouEye signs in) and `models.json` (what the start script chose last) are the script's own.
- Never print `/a0/usr/.env` or `/youeye/own-login`.

## Updating
- Needs YouEye 0.14.0 (`notify:`, `${ai.embedding_model}`).
- `command:` replaces the image's entrypoint: `/youeye/start.py` ends in `/exe/tuxee-entrypoint.sh /usr/local/bin/tuxee serve --config /etc/tuxee/a0.json`. Compare with the image's ENTRYPOINT and CMD at every bump. tini needs `-s`: Incus runs its own init as PID 1.
- The sign-in is `AUTH_LOGIN` and `AUTH_PASSWORD` (helpers/login.py), read from `/a0/usr/.env`, which wins over the container's environment (`load_dotenv(override=True)`, helpers/dotenv.py). An empty name means no login. The start script empties it while "Sign in with YouEye" is on and stops the start when it can't write it. Check that an empty name still means off and that no login page comes with a default password.
- With the login off, `/api/csrf_token` answers only pages of `ALLOWED_ORIGINS` (api/csrf_token.py).
- `gate_bypass`: check at every bump that the five `/api/api_*` handlers still say `requires_api_key` (helpers/api.py) and that `/mcp` and `/a2a` check their token before anything else, also with the login off. `/api/plugins/_a0_connector/*` (the A0 command line, the Launcher, the Chrome side panel) is open while the login is off, so it must never be on that list.
- The start page warns "Unsecured Connection" while there is no login (extensions/python/banners/_10_unsecured_connection.py); `banner.py` takes that one (`unsecured-connection`) away, only while YouEye signs in.
- The key for the API, MCP and A2A is a hash of an id of the copy, the user name and the password (`create_auth_token`, helpers/settings.py), so switching the sign-in makes a new one.
- YouEye AI is a provider `youeye` in a plugin of ours in `/a0/usr/plugins/youeye`, made again at every start; its key is `API_KEY_YOUEYE` in the environment (`get_api_key_raw`, models.py). The preset "Default" in `/a0/usr/plugins/_model_config/presets.yaml` gets its models only while a slot holds what the script set last, or what upstream ships and nobody gave a key. Compare `mode_presets_fallback.yaml` (the default provider and the local memory model's name) and the slots' fields.
- The plugin's tool and hook lean on `helpers.tool.Tool`, `helpers.extension.Extension`, the folder names `tools`, `prompts/agent.system.tool.*.md` and `extensions/python/tool_execute_after`, and on the name of upstream's `notify_user` tool.
- Turning AI off in YouEye restarts the app but leaves it the address and the key; the start script asks YouEye AI, and a refusal (401, 403) takes the key away and puts memory back on the local model. Agent Zero then says that the key for YouEye AI is missing.

## App keys and AI agents
- No key of a person's own and no `agents.yaml`: one agent with one memory for everybody who opens it, and its one API key does everything, a shell included.

## Gotchas and past incidents
- 2027-01-02, 3.0.0: first release. Agent Zero's own updater (Settings) would replace the program inside the container until the next update from the Market; the check for updates is off (`A0_SET_update_check_enabled`), which also keeps an id of the copy from its makers.
- 2027-01-02: changing the memory's search model makes Agent Zero build its index again, which it does by itself at the next use.
