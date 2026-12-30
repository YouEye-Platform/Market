# Maintaining Cleanuparr (`cleanuparr`)

## Upstream
- Project: https://github.com/Cleanuparr/Cleanuparr; image: `ghcr.io/cleanuparr/cleanuparr` (built by upstream, multi-arch)
- Versions: semver (`2.11.3`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/Cleanuparr/Cleanuparr/releases

## Data that matters
- `/config`: SQLite (`cleanuparr.db`, `events.db`, `users.db` with the account and the API key), `cleanuparr.json`, logs
- Shared media folder at `/data`, mounted at the same place as in the download clients: its cleaners read and delete files at the paths the clients report
- Checks: none beyond the generic checks (a snapshot would read the SQLite files under `/config`)

## Updating
- `setup/install.yaml` makes the single admin account through the setup API, closes setup and proves the API key. The key is the generated `api_key`, set by env `CLEANUPARR_API_KEY`: 64 hex characters or the app doesn't start (`ApiKeyConfigProvider.cs`), written onto the account when it is made (`AuthController.cs`) and at every start (`ConfiguredApiKeyApplier.cs`); `POST /api/account/api-key/regenerate` answers 409 while it is set. Re-check those three files on a bump.
- Every cleaner stays off, as upstream ships it. Sonarr, Radarr, Lidarr, qBittorrent and SABnzbd connect to it and update their own entry in place (ids kept).
- No YouEye ID sign-in: Cleanuparr has a single admin account, and its OIDC makes any signed-in user that admin unless one subject is set (`sso.public_issuer` would give it the https issuer it asks for, so that is not the reason). Leave "Disable auth for local addresses" off.
- Notifications (`setup/notify.yaml`, YouEye 0.14.0): one ntfy provider "YouEye notifications" with only `onArrUnreachable` and `onDownloadClientUnreachable` (each also tells of the recovery). On updates compare `Contracts/Requests/Create`/`UpdateNtfyProviderRequest.cs` and `NotificationEventFlags.cs` (a PUT replaces every switch), and the answer of `GET /api/configuration/notification_providers` (`providers[].name`, `type`, `id`).

## Gotchas and past incidents
- 2026-12-24: 2.11.5 has one migration in `events.db` (`AddJobRunTypeStartedAtIndex`: `ix_job_runs_type` becomes `ix_job_runs_type_started_at`); no rows change. The job history is `job_runs` in `events.db`.
- 2026-12-26 (2.11.5.1): the key moved from a write into `users.db` at install to `CLEANUPARR_API_KEY` (upstream has it since 2.11.4). The update replaces a key somebody made in Cleanuparr since.
- 2026-12-24: the docs moved to https://cleanuparr.github.io/docs/; the old `/Cleanuparr/docs/` answers 404.
- 2026-12-24: people give YouEye the app's API key themselves (`api:`, `provision: manual`). Re-check on updates: the key comes from Account → API Key (`api-key-card.component.html`), is read from `X-Api-Key` (`ApiKeyAuthenticationHandler.cs`) and `/api/account` answers 401 to a wrong one; the tools use `/api/v2/stats`, `/api/events` and `/api/strikes/recent`.
- 2026-12-23: `folders:` names the household folders it works in (YouEye 0.11.0). It still mounts the media space whole (`whole:` in `catalog.yaml`), so moves stay instant and hard links work.
- 2026-12-07: health is `/health` (liveness, answers once migrations ran), not `/health/ready`, which returns 503 when over half of the download clients are down.
- 2026-12-07: it must run as root (`PUID`/`PGID` 0) to delete what the download clients wrote.
- 2026-12-31: AI agents use Cleanuparr's API by the rules in `agents.yaml`. Cleanuparr has no API description, so `agents-guide.json` is written by hand from `code/backend/Cleanuparr.Api` (`Controllers/` and `Features/*/Controllers/`, bodies in `Contracts/Requests/`). On an update compare those folders with the old tag: a new required or renamed field of a PUT must be in the guide (a PUT replaces the whole, a missing field falls back to its default). Accounts, connected apps, download clients, notifications and the general settings stay out.
