# Maintaining Open WebUI (`open-webui`)

## Upstream
- Project: https://github.com/open-webui/open-webui; image: `ghcr.io/open-webui/open-webui` (built by upstream, multi-arch)
- Versions: semver with a `v` tag (`v0.13.5`), releases come almost daily; ours drops the `v`, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/open-webui/open-webui/releases
- Licence: the "Open WebUI License"; keep the notice file and the listing's licence text in step with upstream's.

## Data that matters
- `/app/backend/data`: the SQLite database (users, chats, settings), uploads and the vector store. No shared database.
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/app/backend/data/webui.db`)

## Updating
- Migrations run at start and can take minutes on a large chat history (health timeout 300). Test an update on a test box that has chats and check that they are all still there.
- `ENABLE_PERSISTENT_CONFIG` stays `false`: the environment is the configuration on every start, so AI Settings and address changes arrive. Settings changed in the admin panel last until the next restart.
- Roles follow YouEye ID at every sign-in through the `openwebui_role` claim. The install creates the first account `admin@localhost`, because Open WebUI makes the first sign-up an admin whatever `ENABLE_SIGNUP` says.

## Gotchas and past incidents
- 2026-11-25: 0.13.5 moves chat history to one row per message on first start. Tested on a test box with real chats; said in the release notes.
- 0.13.4.1 added the install-time admin (`setup/install.yaml`), closing the first-visitor admin window.
