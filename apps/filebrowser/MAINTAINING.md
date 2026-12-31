# Maintaining FileBrowser Quantum (`filebrowser`)

## Upstream
- Project: https://github.com/gtsteffaniak/filebrowser (FileBrowser Quantum, not the original `filebrowser/filebrowser`); image: `ghcr.io/gtsteffaniak/filebrowser` (built by upstream, multi-arch index)
- Versions: semver tags with a channel suffix (`2.0.2-stable`; pin the stable ones); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/gtsteffaniak/filebrowser/releases

## Data that matters
- `/home/filebrowser/data` (`database.sqlite` and an automatic `.bak` on schema changes), `/home/filebrowser/config` (only the `config.yaml` YouEye writes), `/srv` (the household's own files, source `household`, media), shared media at `/data` (source `media`)
- Checks: none beyond the generic checks (a snapshot would read `/home/filebrowser/data/database.sqlite`)

## Updating
- `config.yaml` is written again on every update from the manifest; FileBrowser never writes it itself. Compare the config keys with upstream's docs on a bump.
- Health answers 200 only after the database, admin and sources are set up. The admin password is set again from the env at every start.
- The ONLYOFFICE connection (`setup/connect-onlyoffice.yaml`) writes `/home/filebrowser/config/onlyoffice.env` (0600, uid 1000: `YOUEYE_FB_INTERNAL_URL`, `YOUEYE_OFFICE_URL`, `YOUEYE_OFFICE_INTERNAL_URL`, `FILEBROWSER_ONLYOFFICE_SECRET`), which `command:` loads before it execs `/home/filebrowser/filebrowser`; `config.yaml` names them as `$VAR` (FileBrowser's own env expansion; unset = empty = no editor). If upstream changes the binary's path, the `integrations.office` keys, `http.internalUrl` or `FILEBROWSER_ONLYOFFICE_SECRET`, fix the command, the template and the connect file. The suite's browser address is `${peer.public_url}` (since 2.0.2.3), so YouEye runs the file again after a domain change; keep that variable in it.
- The server must start with OIDC configured and reachable, or it refuses to start; sign-in is always on (no `setup/sso.yaml`).

## Gotchas and past incidents
- The image runs as uid 1000 and cannot bind port 80, so `http.port` is 8080. The config sits in its own folder because the control panel sets a `files:` parent directory to `dir_mode`, which must not touch the database folder.
- The `$YOUEYE_OIDC_*` values in `config.yaml` are FileBrowser's own env expansion, not YouEye variables; they are kept in env so an update carries them over.
- Everyone starts view and download only (upstream); admins grant more in Settings, Users. The admin group is granted at sign-in and never taken away.
- Without `FILEBROWSER_ADMIN_PASSWORD`, 2.0.2 generates a password and prints it to the log.
- 2026-12-24, 2.0.2.2: people paste their own FileBrowser token (`api.auth`, `provision: manual`). On updates re-check `backend/internal/web/api.go` (`createApiTokenHandler`: still only for the signed-in person, still needs the `api` permission), 401 for a bad token (`middleware.go` `withUserHelper`), `/api/users?username=self`, `/api/tools/search` and `/api/resources/items`, the source names in `config.yaml` (the tools name them) and the words in the hint.
- 2026-12-31: AI agents (`agents.yaml`): `agents-guide.json` is upstream's `backend/swagger/docs/swagger.json` of our
  version with our words, plus `GET /api/settings/sources`, which it leaves out. On updates compare that file, and
  whether `PATCH /api/resources` still overwrites without asking (that is why it asks).
