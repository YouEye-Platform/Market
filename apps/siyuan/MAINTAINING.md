# Maintaining SiYuan (`siyuan`)

## Upstream
- Project: https://github.com/siyuan-note/siyuan; image: `docker.io/b3log/siyuan` (built by upstream, multi-arch index)
- Versions: semver tags (`3.8.12`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/siyuan-note/siyuan/releases

## Data that matters
- `/siyuan/workspace` is the only data path: notes, assets, `conf/conf.json`, the cookie key. `/home/siyuan/.config/siyuan` holds only caches and a copy of the cookie key.
- No database server. Checks: `checks/snapshot.sh` (every note, attached file, database and the first flashcard store byte for byte)

## Updating
- `SIYUAN_ACCESS_AUTH_CODE` is the generated `access_code`, set on every start; without a code or OIDC the Docker kernel refuses to start.
- The AI env (`SIYUAN_OPENAI_*` from the Pointer) applies only while `conf.json` has no `ai` section, i.e. on the first start; later changes are made in SiYuan's own settings and an update keeps them.
- The entrypoint chowns and `exec su-exec`s the kernel as PID 1, which stops in about 1.5 s.

## Gotchas and past incidents
- 2026-12-01: YouEye ID sign-in was not possible: SiYuan's OIDC (go-oidc) needs an https issuer equal to the discovery document's issuer, and YouEye ID named every app client's issuer as an internal http address.
- 3.9.0.1: YouEye ID sign-in through `SIYUAN_OIDC_*` with `sso.public_issuer` (YouEye 0.11.0+, hence `requires`): the client gets the box's https issuer, which the app reaches through the box's names on its network and trusts through the box's CA (`SSL_CERT_FILE`). The callback must be https and end in `/api/system/oidc/callback`. The lock screen shows "Sign in with OIDC" next to the access code; `ALLOW_ALL` because SiYuan has no roles (the app's access settings decide who gets in). Check: `POST /api/system/getConf` answers code 0 only when signed in. An update from 3.9.0 adds the client (env sign-in, no setup file).
- Right after the first boot the API can answer `indexUnavailable` for a few seconds; scripts retry.
- Health is `/api/system/version` (no auth); browsers are redirected to `/check-auth`.
- The paid cloud sync is disclosed in the listing.
- 2026-12-10, 3.9.0: flashcards move to a new store at every kernel start until done (`data/storage/riff/v2/` event journal plus `temp/flashcards.db`; the legacy `riff/*.deck|*.cards` stay untouched, and from then on only v2 is read). Check `/api/flashcard/getMigrationStatus` (`state` Active) and compare cards by block id (card ids change). `/api/riff/*` still answers (a v2 adapter). conf.json goes to confVersion 8. New optional env `SIYUAN_TRUSTED_PROXY_IPS` (not needed: we read no client IPs).
- 2026-12-24, 3.9.0.2: people paste SiYuan's one API token (`api.auth`, `provision: manual`). On updates re-check `kernel/model/session.go` (`CheckAuth`, `authByAPIToken`: 401 for a wrong token, 429 after many), that `GET /api/plugin` still needs the token, the four paths in `kernel/api/router.go`, whether SiYuan gets accounts or narrower tokens, and the words on Settings, Authentication.
- 2026-12-25, 3.9.1: three critical script-injection fixes (grouped databases, JavaScript queries in imported notes, imported Anki cards). Notes, databases and the search index keep their format; only the flashcard index (`temp/flashcards.db`) gets a new version and is built again from the journal at the first start: compare the cards' due dates and review counts. An installed copy keeps its interface language (new: a workspace without a saved one follows the system's). The product screenshots moved out of the repository to the homepage's source (`screenshots/README.md` names it).
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is written by hand; SiYuan has no OpenAPI file. On updates compare `kernel/apicontract` (paths and bodies), `docs/API.md`, and that every call under `look` still only reads (`getTag` is left out because it saves a setting).
