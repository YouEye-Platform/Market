# Maintaining DocuSeal (`docuseal`)

## Upstream
- Project: https://github.com/docusealco/docuseal; image: `docker.io/docuseal/docuseal` (built by upstream, multi-arch index)
- Versions: semver tags (`3.4.2`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/docusealco/docuseal/releases

## Data that matters
- `/data` holds everything: the SQLite database `docuseal/db.sqlite3`, uploaded and signed documents, and YouEye's start script, admin script and marker file.
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/data/docuseal/db.sqlite3`)

## Updating
- Setup files do not run on update, so the admin is created by `command:` (`/data/youeye-start.sh`), which runs `rails runner /data/youeye-create-admin.rb` before puma while the marker `/data/.youeye-admin-ready` is missing. The script mirrors `SetupController#create`: re-read upstream's controller on each update and keep the script in step.
- The script does nothing when a user exists, so a copy someone set up keeps its accounts (and its Credentials entry is then not one of them). Any error stops the start and the update rolls back, rather than opening `/setup`.
- Requires YouEye 0.6.20 so the update can generate the `admin_password` secret.

## Gotchas and past incidents
- DocuSeal sends every anonymous request to `/setup` until a user exists, and `/setup` makes its first visitor the administrator; this is why the install creates the admin.
- 2026-11-30: the files sit in the volume root, which YouEye sets to `dir_mode`; DocuSeal drops to uid 2000 and must pass through `/data`, so `dir_mode: '0755'` and the `.rb` file mode 0644 are required. Run the runner from `/app`, because the migrations path is relative (elsewhere an empty database gets no tables).
- SSO/SAML is a Pro feature: own accounts only, public access for the working local login. The admin e-mail `admin@home.arpa` is fixed (it passes DocuSeal's e-mail check).
- 3.4.1's one migration is PostgreSQL-only and does nothing on SQLite.
- 2026-12-08, 3.4.2: no migration and the same image config (command, workdir, port, Ruby); `SetupController`, the models and `db/` unchanged, so the admin script stays as it is. The update bot handed it on only because `dev` held an unpublished comment edit to this app (the bot publishes only when `dev`'s copy of the app equals `main`'s).
- 2026-12-16, 3.4.3: same image startup settings, no database migration, and `SetupController#create` is unchanged. The update bot handed off before testing because a manifest comment differed between the branches. Upstream removed its legacy `POST /api/submitter_form_views` route.
- 2026-12-22, 3.4.4: one additive migration (index on `users.created_at`), same image config, `SetupController#create` unchanged. The update bot publishes only the version and the image: it left `release_notes` describing the previous version, so rewrite them after a bot update.
- New installs default to DocuSeal's own login so recipients on the LAN can follow scoped signing links. An update preserves the installed app's access policy.
- 2026-12-24, 3.4.4.1: people paste their own DocuSeal key (`api.auth`, `provision: manual`). On updates re-check `app/controllers/api/api_base_controller.rb` (`X-Auth-Token`, 401 without a user), `/api/user`, `/api/templates`, `/api/submissions` and their `q`, `limit` and `status`, and the words on Settings, API.
- 2026-12-28, 3.4.5: no migration, same image config, `SetupController#create`, the API controllers and `db/` unchanged. The field detection model is a new one and moved from `/app/tmp/model.onnx` to `/app/lib/model.onnx`. Checking a signed PDF is stricter (the signer's certificate must match the signature): a PDF signed before the update still verified, and one with a changed certificate name was refused. On a small test form the new model called the "Date:" line a text field (3.4.4: a date). The update bot handed it on before testing because `dev` held an unpublished note in `integrations.yaml`.
- 2026-12-31: AI agents (`agents.yaml`): `agents-guide.json` is upstream's `docs/openapi.json` of our version with our
  words, without the calls of the paid edition (this build has no route for them). On updates compare that file and
  `config/routes.rb`, and that DELETE of a template or submission still only archives unless `permanently=true`.
