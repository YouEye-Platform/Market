# Maintaining Forgejo (`forgejo`)

## Upstream
- Project: https://codeberg.org/forgejo/forgejo; image: `codeberg.org/forgejo/forgejo` (built by upstream), the rootless tag (`17.0.2-rootless`): one process as uid 1000 `git`
- Versions: semver (`17.0.2`); majors come every few months and have their own release posts; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://codeberg.org/forgejo/forgejo/releases

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`, database and user `forgejo`): accounts, issues, settings, sign-in sources.
- `/var/lib/gitea`: the repositories, LFS, attachments, avatars and `custom/conf/app.ini` (which holds Forgejo's own generated secrets).
- Checks: none beyond the generic checks (a snapshot would read the database with `pg_snapshot` and hash the repository folders)

## Updating
- Forgejo migrates its database at the first start (the health check waits for it). Read the release notes for breaking changes and removed settings before a major.
- Never template `app.ini`: the entrypoint writes every `FORGEJO__<section>__<key>` variable into it at each start, and Forgejo writes its generated secrets there.
- `SECRET_KEY` is generated and must never change after install (it encrypts 2FA and sign-in source secrets).
- Registration, public repositories and local sign-in stay at Forgejo's defaults. SSH is off: git over HTTPS with an access token.

## Gotchas and past incidents
- Always: the install creates the admin `youeye-admin` through the CLI as the `git` user (the CLI refuses root); `admin` is a reserved name. It runs once: the create command is not idempotent.
- Always: the YouEye ID source is named `YouEye` (its name is in the callback path). `setup/sso.yaml` adds or updates it and restarts the app, because the running server keeps the old client secret ("invalid_client") otherwise.
- Always: turning sign-in off deletes the source only while no account uses it; Forgejo refuses otherwise and has no CLI switch to deactivate it.
- Always: the default claim for the username is a `nickname` that YouEye ID doesn't send, so `ENABLE_AUTO_REGISTRATION` and `USERNAME: preferred_username` are set.
