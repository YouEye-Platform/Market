# Maintaining Open WebUI (`open-webui`)

## Upstream
- Project: https://github.com/open-webui/open-webui; image: `ghcr.io/open-webui/open-webui` (built by upstream, multi-arch)
- Versions: semver with a `v` tag (`v0.13.5`), releases come almost daily; ours drops the `v`, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/open-webui/open-webui/releases
- Licence: the "Open WebUI License"; keep the notice file and the listing's licence text in step with upstream's.

## Data that matters
- `/app/backend/data`: the SQLite database (users, chats, settings), uploads and the vector store. No shared database.
- Checks: `checks/snapshot.sh` (people, sign-ins, chats and every message, folders, notes, memories, prompts, tools, functions,
  knowledge bases, files, tags, channels and groups, read column by column from `webui.db`; automations, the alembic head and the
  table count shown only)

## Updating
- Migrations run at start and can take minutes on a large chat history (health timeout 300). Test an update on a test box that has chats and check that they are all still there.
- Most minor versions (0.13 -> 0.14) carry schema migrations and renamed environment variables that upstream keeps reading under
  the old name for a while; read the release notes' "Changed" section and move to the new names in the same update.
- The install-time admin depends on `signup()` in `backend/open_webui/routers/auths.py` still making the first account admin
  whatever `ENABLE_SIGNUP` says; check it at every new minor version.
- `ENABLE_PERSISTENT_CONFIG` stays `false`: the environment is the configuration on every start, so AI Settings and address changes arrive. Settings changed in the admin panel last until the next restart.
- Roles follow YouEye ID at every sign-in through the `openwebui_role` claim. The install creates the first account `admin@localhost`, because Open WebUI makes the first sign-up an admin whatever `ENABLE_SIGNUP` says.

## Gotchas and past incidents
- 2026-11-25: 0.13.5 moves chat history to one row per message on first start. Tested on a test box with real chats; said in the release notes.
- 0.13.4.1 added the install-time admin (`setup/install.yaml`), closing the first-visitor admin window.
- 2026-12-09: 0.14.0 migrates the database at first start (config one row per key, automations to triggers and an action,
  chat.tasks -> chat.todos, hashed API keys, team and task tables); a test box's chats, messages, folders, notes, memories, prompts
  and tools came through identical. `TASK_MODEL_EXTERNAL` became `SYSTEM_MODEL_EXTERNAL` (the old name still read). The admin
  screenshot follows the docs repo's `static/images/admin/admin-general.png`, which upstream replaces with each settings redesign.
- 2026-12-09: a box that installed 0.13.4 or older and took 0.13.4.1 or 0.13.5 on a YouEye older than 0.6.20 has no
  `admin_password` file (that YouEye made no new secrets in an update), and every later update stops with
  `installed-secret-missing` until the engine handles it. No account uses the secret on such a box (the install step that
  creates `admin@localhost` never ran there). Not fixable in the catalog: renaming the secret would break boxes that have it.
