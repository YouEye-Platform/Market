# Maintaining LiteLLM (`litellm`)

## Upstream
- Project: https://github.com/BerriAI/litellm (the proxy); image: `ghcr.io/berriai/litellm` (one image since v1.111,
  uid 65532). Pin only a stable release tag `vX.Y.Z`; never `latest`, `main-*`, `*-nightly`, `-rc`/`-dev` or the old
  `*-database` tags.
- Versions: `X.Y.Z` (ours drops the `v`), plus `.N` for a YouEye rebuild. Releases are frequent; upstream has had many
  security advisories in 2026, so always take the newest stable.
- Release notes: https://github.com/BerriAI/litellm/releases and https://docs.litellm.ai/release_notes

## Check the signature before every pin
LiteLLM's releases were hijacked twice in 2026 (March: PyPI; 2026-10-21: PyPI and the Docker tags on GHCR and Docker
Hub). Since then upstream signs each image keylessly from its release workflow. Verify the index digest before you pin it:

```sh
d=$(skopeo inspect --raw docker://ghcr.io/berriai/litellm:vX.Y.Z | sha256sum | cut -d' ' -f1)
cosign verify "ghcr.io/berriai/litellm@sha256:$d" \
  --certificate-identity https://github.com/BerriAI/project-releaser/.github/workflows/release.yml@refs/heads/main \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```
A failed check means: don't ship, tell the owner. 2026-12-13: v1.113.4 `sha256:81d3e9bd…` verified (cosign 3.1.6).

## Data that matters
- Everything is in its database `litellm` on the box's PostgreSQL (models with `STORE_MODEL_IN_DB=True`, provider keys
  encrypted with `LITELLM_SALT_KEY`, virtual keys hashed, users, teams, budgets, spend). No `data:` volume: the image's
  writable folders are scratch.
- `salt_key` must never change: the stored provider keys would become unreadable. `master_key` is YouEye AI's key
  (`api_key: {secret: master_key}`); changing it only means YouEye AI gets the new one.
- Checks: `checks/snapshot.sh` (tables counted and hashed; spend, logs and health tables shown, not compared).

## How it is set up
- Migrations run at every start (`prisma migrate deploy`) before the port opens, so health is `/health/readiness`
  with a long timeout.
- Sign-in: YouEye ID through the generic SSO (`GENERIC_*`, no discovery; userinfo claims). YouEye admins are
  `proxy_admin` through `GENERIC_ROLE_MAPPINGS_ROLES` on the `groups` claim, set at every sign-in; others get
  upstream's `internal_user_viewer`. The free edition refuses SSO sign-ins once 5 users exist
  (`litellm/repositories/user_repository.py`). The password form stays as the recovery admin (`UI_USERNAME=admin`,
  `UI_PASSWORD` from `ui_password`).
- `lan_access` so model servers on the home network (Ollama or LM Studio on a computer) can be added.

## Updating
- Pin and verify as above, bump `version:`, read the release notes for env renames (`GENERIC_*`, `UI_*`, the role
  mapping), the user limit and migrations that drop data.
- Test as an update with a model and a virtual key: `checks/snapshot.sh` before and after, the key still answers
  `/v1/chat/completions`, `/health/readiness` shows `db: connected`.
- Notifications (`setup/notify.yaml`, YouEye 0.14.0): Slack-style alerts (`{"text": …}`) for `budget_alerts` and `outage_alerts` to YouEye's webhook address, saved as `alerting`, `alert_types` and `alert_to_webhook_url` through `/config/field/update`. On updates compare `integrations/SlackAlerting/slack_alerting.py` (the payload, when an outage counts), `AlertType` and the three `/config/field/*` calls, whose answer for an unset field ("is not set", 400) the file reads. Its `webhook` alerts have no readable text.

## Gotchas and past incidents
- 2026-12-13: first release. Upstream's docs screenshots moved to the `litellm-docs` repository; the old
  `admin_ui_*.png` there show the 2024 UI, so the listing uses a 2026-12 blog post's images.
- 2026-12-13, before the first release: the first update test was refused ("App PostgreSQL checkpoint: foreign-writer"
  in the Control Panel log) and rolled back. Upstream's migration `20261015120000_add_environment_variables_revision_trigger`
  runs `GRANT USAGE ON SEQUENCE "litellm_environment_variables_revision_seq" TO PUBLIC`, and every login role on the
  box may connect to the database (PostgreSQL's default), so YouEye counts them all as writers. The start script
  (`files:` → `/youeye/start.sh`) runs the image's entrypoint and, once `/health/readiness` answers, revokes PUBLIC's
  privileges on all tables and sequences of `public` (LiteLLM's own role owns them). It logs
  `youeye: no grants to PUBLIC …`. When an update is refused with `foreign-writer`, look for a new grant
  (`select relname from pg_class where relnamespace = 'public'::regnamespace and exists (select 1 from
  aclexplode(relacl) a where a.grantee = 0)`), and check the script
  still runs (the entrypoint path, `/app/.venv/bin/python` with `psycopg`).
- The keys table changes with every request (spend, last use): the snapshot compares its other columns.
- 2026-12-14: needs YouEye 0.10.0 (`provides: ai-models`). Checked on 0.10.0-alpha.1: provider `app-litellm` with its
  key in YouEye AI for everyone its access admits; a model added on its page (`/model/new`) is listed there and YouEye
  AI's Test model answers through it; an update (test version) kept the data and the provider. Its performance-alert
  scheduler row (`LiteLLM_PerformanceAlertState`) changes while it runs: shown, not compared.
- 2026-12-16: v1.113.5 `sha256:929120fe…` passed keyless verification. Python-served requests use spend queues by
  default again. Set `general_settings.use_spend_logs_ledger: true` only when every request needs a ledger row.
- 2026-12-18: v1.114.0 `sha256:083269b7…` passed keyless verification. Startup adds nine Prisma migrations. The
  deferred daily team spend key repair applies to a development build's index. Stable 1.113.5 already has the
  expected seven-column key. This image builds its own dashboard and installs the proxy and agent extras, including
  dependencies reported missing from the v1.114.0 PyPI installation.
- 2026-12-18: v1.114.1 `sha256:978a6546…` passed keyless verification (cosign 3.0.2). A security backport (critical
  virtual-key auth bypass, admin escalation, unauthenticated spend writes): no Prisma schema or migration change, the
  same image config. The update bot could not test it: its test box ran a YouEye older than `requires` (0.10.0).
- 2026-12-20: v1.114.2 `sha256:bbd6a421…` passed keyless verification (cosign 3.0.2). Fix release: no Prisma schema or
  migration change, the same image config. Upstream now keeps spend reconciliation and prompt cache alerts off unless
  `LITELLM_ENABLE_EXPERIMENTAL_SPEND_RECONCILIATION` / `…_PROMPT_CACHE_ALERTS` is set; we keep upstream's default.
  The update bot again could not test it (its box below `requires` 0.10.0).
- 2026-12-24, 1.114.2.1: per-person virtual keys (`setup/api-user.yaml`, YouEye 0.11.0), made with the master key. On
  updates re-check in `proxy/management_endpoints/`: `/user/list` (`users[].user_id`), `/key/generate` (`key`,
  `token_id`; an alias must be unique; it still doesn't check that the user exists), `/key/delete` (`key_aliases`,
  `keys`), `/v2/user/info` for every role, and in `ui_sso.py` that an SSO account's `user_id` is still
  `preferred_username` (LiteLLM keeps no YouEye ID subject). Also the words in the hint.
- 2026-12-24: v1.115.0 `sha256:985c86ad…` passed keyless verification (cosign). 534 changes since 1.114, eight additive
  migrations (278 → 286: tables for artifacts, chat conversations and organization budget emails; new columns on keys,
  MCP servers and guardrails; an index on the key alias built `CONCURRENTLY`), no new grant to PUBLIC, same entrypoint
  and image config. `checks/snapshot.sh` then differs by the new empty tables and by `LiteLLM_DeletedVerificationToken`
  (its rows gain an empty `allowed_ips`); without that column the rows were identical. The dashboard's menu entry
  Models + Endpoints became Model Management (the listing says so); upstream has no newer picture of the Add Model form,
  whose fields are the same, so the screenshot stays. The per-person key recipe is unchanged.
  1.114.2's `scim_settings.attribute_mapping.userName` is missing from 1.115.0 and returns in 1.116.0.
- 2026-12-27: v1.115.1 `sha256:77a58296…` passed keyless verification (cosign). Fix release: 27 commits, no Prisma schema
  or migration change, the same image config and entrypoint; nothing changed in `ui_sso.py`, the key and user endpoints
  the per-person key recipe uses, or the pages the listing describes. The SCIM user name mapping is back. Upstream's
  action item (the bundled PgBouncer refuses empty passwords) doesn't apply: we don't turn PgBouncer on, and
  `${database.url}` has a password.
- 2026-12-30 (1.115.1.2), who is asking: `FORWARDED_ALLOW_IPS` is Caddy's one address (`${app.proxy_address}`). Before, the
  password limit (`proxy/auth/login_throttle.py`), the logs and a key's `allowed_ips` saw Caddy for everybody.
- 2026-12-31: AI agents (`agents.yaml`): `agents-guide.json` is written by hand from `litellm/proxy/` of v1.115.1;
  LiteLLM's own guide is too large for YouEye and nearly all administration. On updates compare the thirteen calls in
  it with the source, and that `/v1/chat/completions` runs the server's MCP tools only when `tools` names them.
- 2026-12-31: v1.116.0 `sha256:3da50b8a…` passed keyless verification (cosign). 637 commits, four additive migrations (286
  → 290: an empty table for comments on artifacts, five nullable or defaulted columns and two indexes on the memory
  table), no new grant to PUBLIC, same image config and entrypoint. The calls in `agents-guide.json`, the per-person key
  recipe and `/config/field/*` take and answer the same (`/v2/user/info` gains `max_parallel_requests`, `/user/list`
  also searches the alias). New alert types `service_alerts` and `spend_alerts` are daily summaries: `setup/notify.yaml`
  doesn't ask for them. A provider's reported cost now wins over a deployment's own price
  (`litellm_settings.custom_pricing_overrides_provider_returned_cost: true` turns that round): in the release notes.
  The update bot stopped on the new empty table; `pg_snapshot` now only shows empty tables and the number of tables.
