# Maintaining Paperless-ngx (`paperless-ngx`)

## Upstream
- Project: https://github.com/paperless-ngx/paperless-ngx; image: `ghcr.io/paperless-ngx/paperless-ngx` (built by upstream, multi-arch index)
- Versions: semver tags (`3.5.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one (`3.5.1.1` moved the Valkey sidecar to 9.2.1 and fixed bugs)
- Release notes: https://github.com/paperless-ngx/paperless-ngx/releases

## Data that matters
- `/usr/src/paperless/data` (search index, classifier, app state), `/usr/src/paperless/media` (originals and archive, media), `/usr/src/paperless/consume` (inbox), `/usr/src/paperless/export`
- Database: the shared PostgreSQL (`paperless`); a Valkey sidecar (`/data`) as the task queue
- Checks: `checks/snapshot.sh` (row hashes of the `paperless` database and the hashes of the files under `media`)

## Updating
- Migrations run at start. A new Valkey major reads the old queue file; check that nothing needs migrating (9.1.4 to 9.2.1 did not).
- Setup files do not run on update. The `youeye-users` group and the inactive placeholder user come from `setup/install.yaml` and stay in the database.
- Per-person tokens (`setup/api-user.yaml`, YouEye 0.11.0): Paperless-ngx makes a token only for the signed-in person and has no admin password login here, so the recipe runs Django code in the container: the person's `SocialAccount` (provider `authentik`, uid = their YouEye ID subject) and `rest_framework.authtoken` `Token.objects.get_or_create` (one token per user, so a token the person made is reused, never replaced). On every update check that both models and the provider id are unchanged, then make a token on the lived-in box and read `/api/ui_settings/` with it.

## Gotchas and past incidents
- Until the first user exists, Paperless opens `/accounts/signup/` to anyone and makes that first account a superuser, ignoring `PAPERLESS_ACCOUNT_ALLOW_SIGNUPS`. The install creates an inactive placeholder user `_youeye_signup_closed` (the name starts with `_`, which YouEye ID usernames cannot) to close it. There is no local admin: regular login is off; recovery is `manage.py createsuperuser` in the container.
- From 3.5.0 with `PAPERLESS_URL` set, Django accepts only localhost and the URL's host, and the control panel's health probe (by container IP) got 400. `PAPERLESS_ALLOWED_HOSTS: '*'` fixes it; Caddy routes only the app's own host.
- YouEye ID callback uses the provider id `authentik` (`/accounts/oidc/authentik/login/callback/`); the provider name in the JSON env is fixed text on purpose, since a box's display name could break the JSON.
- Everyone with `admin` in the groups claim is made superuser and staff at every sign-in; others join `youeye-users`.
- 2026-12-09: Valkey 9.2.1 → 9.2.2 as 3.5.1.2 (a security patch of the same line). Valkey keeps the task queue on its `data:` volume (`/data`); a patch of the same line reads it as before.
- 2026-12-12: 3.5.1.2 → 3.6.0. One additive migration (`documents.0031`, the OCR template tables). Upstream bumped the search index `SCHEMA_VERSION` (4 → 5, tantivy 0.27), so the image's s6 `init-search-index` runs `document_index reindex --if-needed` at first start: on a large archive the first start is longer (the health timeout is 180 s; the reindex runs before the web server). The update bot sent the card over because dev's manifest differed from main's (a comment-only commit): keep main's `apps/paperless-ngx` equal to dev's.
- 2026-12-16: 3.6.0 → 3.6.1 has no schema migration or search index version change. The update bot handed this over after the Control Panel restarted during its 3.6.0 install and network reconciliation blocked the retry. Check a claimed clone and the normal in-place update separately.
- 2026-12-17: 3.6.1 → 3.6.2 fixes document note permissions without a database migration or search index schema change. The update runner stopped on its 3.6.1 baseline after it reported no container address even though the route and sign-in answered. Check both the container address and the application route on a claimed box.
- 2026-12-21: per-person tokens (3.6.2.1, test lane until YouEye 0.11.0) proven on 3.6.2 with tester/tester2: tester2's token finds only her own document, tester (superuser) both, as upstream; `Bearer` gets 401, the header is `Authorization: Token <key>`. `manage.py shell` prints an "objects imported automatically" line on stdout, so the recipe runs `python3 -c` with `django.setup()` instead.
- 2026-12-23: 3.6.2 → 3.6.3 is bug fixes only: no migration, no settings change, the same search index schema (5) and image config. The per-person keys need YouEye 0.11.0, so a release for older boxes is built on the manifest without them, and the one with them takes `.1` on top (3.6.3 and 3.6.3.1). The search fix shows in the app: a joined term such as `ORD-2003` no longer finds a document that only holds `ord`.
- 2026-12-25, 3.6.3.4 (same image): YouEye AI (`PAPERLESS_AI_LLM_*`, backend `openai-like`). `PAPERLESS_AI_ENABLED` is set by `data/youeye/start.sh` (`S6_STAGE2_HOOK`; it lies in the app's data because an update can add a file only there) only while there is an address: an empty value stops the start, and `true` without an address sends documents to api.openai.com. A `command:` ending in `exec /init` does not work here: the container then runs under Incus' own init and s6-overlay stops with "can only run as pid 1" (the first try of this update rolled back). Opening a document with an inbox tag asks the AI by itself (upstream's per-person default), so the listing says it. Document chat also needs embeddings, which 3.6.3.6 adds. `PAPERLESS_AI_LLM_REQUEST_TIMEOUT` is 600: with 120 s the first suggestions by a small model on the processor were cut off.
- 2026-12-29, 3.6.3.6 (same image): notifications and YouEye AI's embedding model.
  - `setup/notify.yaml` makes the workflow "YouEye notifications" with Django code. On every update compare `Workflow`, `WorkflowTrigger`,
    `WorkflowAction` and `WorkflowActionWebhook` in `documents/models.py`, the placeholders (`documents/templating/workflows.py`:
    Jinja: `{{ owner_username }}`, `{{ doc_title }}`, `{{ doc_url }}`; in single braces they are sent as they are, and the message goes to the admins) and that `documents/workflows/webhooks.py` still logs only the address, never headers
    (the token is in a header for that reason; `celery.log` at DEBUG holds it all the same, readable by admins only). `PAPERLESS_WEBHOOKS_ALLOW_INTERNAL_REQUESTS` is true upstream; the messages need it.
  - Embeddings: `data/youeye/start.sh` sets the backend, address and key only when there is a model. The index (`data/llm_index`) is
    built by the nightly task or at the first suggestion, and again by Paperless-ngx itself when the model changes. A field an
    admin filled under Configuration wins alone: someone who chose the backend `huggingface` there without a model gets the name of
    YouEye AI's model with it, and has to enter the model too.
