# Maintaining OpenTodo (`opentodo`)

## Upstream
- Project: https://github.com/OpenTodoApp/OpenTodo; image: `ghcr.io/opentodoapp/opentodo` (built by upstream, multi-arch index)
- Versions: semver (1.35.0), several releases a week; the image can appear hours after the release. Ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/OpenTodoApp/OpenTodo/blob/main/CHANGELOG.md
- Sidecar `helper`: `docker.io/library/python` (3.14-alpine), standard library only

## Data that matters
- `/data`: `opentodo.db` (SQLite, WAL), attachments, the app's own backups, `secrets/*.json` (keys and passwords from its settings).
- `/youeye` (helper): `helper.py` from the manifest and `state/state.json` (what YouEye set, so it changes nothing else).
- Checks: `checks/snapshot.sh` (the database row by row, the attachments)

## Updating
- The helper writes into OpenTodo's database and secrets files. Compare with the new source:
  - `internal/settings` (table `settings`, JSON values; `secrets/<name>.json`) and that the settings are still read at each use;
  - `internal/assistant/config.go` (key `assistant`, provider `compatible`, secret `operator:compatible`);
  - `internal/stt/stt.go` (key `stt`, secret `key`; the app adds `/v1/audio/transcriptions`);
  - `internal/mail/config.go` (keys `smtp.*`, secret `smtp.password` in `smtp.json`);
  - `internal/auth/service.go` `createTokenWith`, `tokenHash` (tables `api_tokens`, `api_token_scopes`) and `identities`.
- `internal/channels/channels.go`: the fields and event names in `setup/notify-user.yaml`.
- `agents.yaml`: compare `docs/openapi.json` with the one before; new calls come with most releases.
- Test on a box: AI on, off and on again; a person's key; a reminder that arrives in YouEye.

## Gotchas and past incidents
- The image has no shell: no `command:` wrapper, no `exec` setup step in `main`.
- Mail can't go through `OPENTODO_SMTP_*`: a host without a sender, or a user without a password, stops the start.
- An owner or admin account is never linked to YouEye ID by its address, only by the person in Settings → Account →
  Security. So the setup account has an address nobody has.
- `/api/v1/notifications` has no task reminders; only push and delivery channels carry them.
- 2027-01-02 (1.35.0, first release): an assistant the owner had switched off in OpenTodo came back on after YouEye AI
  was turned off and on. The helper now keeps who had chosen what (`assistant_choice` in its `state.json`).
- Mail: the box's mail settings reach the container as `SMTP_*`; the helper writes them into the app's settings. An
  invitation to an address without an account sends no mail, so test with the weekly email.
- The app's own monthly AI limit is 500,000 tokens a person (upstream's default; the owner changes it in the AI settings).
- Agents use the app's own guide. Its example role `member` is not valid for a project (`viewer`, `editor`, `admin`), and
  it doesn't say that `PATCH /api/v1/tasks/{id}` with `deleted_at: null` takes a task out of the Trash; an agent found
  both by trying. A person's key passes "recently confirmed session": that rule is for browsers only.
