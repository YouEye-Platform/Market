# Maintaining Ryot (`ryot`)

## Upstream
- Project: https://github.com/IgnisDa/ryot; image: `docker.io/ignisda/ryot` (built by upstream, multi-arch OCI index)
- Versions: semver with a `v` tag prefix (v10.6.1); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/IgnisDa/ryot/releases (the page of v10.7.0 also holds those of 10.7.1 and later)

## Data that matters
- The shared PostgreSQL (version 15 or later) holds all state; the app has no data volume. Extensions `uuid-ossp` and `pg_trgm` are trusted and created by the app's role.
- `checks/snapshot.sh` reads every table of the database read-only (row counts and hashes); caches, the exercise library and the works themselves (Ryot fetches them again) are shown, not compared.

## Updating
- Migrations run at every start, and the first start loads the exercise library from GitHub. Check that users, entries and history are unchanged.
- One container runs three processes under `concurrently` (Caddy on 8000, the Rust backend, the Remix frontend); node is PID 1 and passes TERM on. The health check `/health` fails until both backend and frontend are up. Re-read `ci/run-container.sh` and `ci/Caddyfile` on a major update.
- Config is env only. `SESSION_SECRET` is generated (upstream's fallback is the literal "secret"). `setup/install.yaml` registers `admin` through GraphQL `registerUser` with `SERVER_ADMIN_ACCESS_TOKEN`; it runs on install only.

## Gotchas and past incidents
- 2026-12-31 (10.7.6): the only change in the app is the browser-tab icon, now served by Ryot itself (`apps/frontend/app/root.tsx`); 10.7.5 changed only how upstream publishes. Upstream keeps 10.x on the branch `release/v10` and adds the notes of each 10.7.z to the release page of v10.7.0. `docs.ryot.io` describes version 11 since 2026-12-27, so the listing links the version 10 pages in the repository.
- 2026-12-28 (10.7.4): security fixes only, no migration. File imports accept only a path the same person uploaded (`temporary_upload_prefix`); before, any signed-in person could name another file inside the container. The access-link fixes need a Ryot Pro key to matter (`server_key_validation_guard`). Upstream has release pages only for x.y.0 (later 10.7.z are added to v10.7.0's): read it, the commits between tags and the repository's security advisories.
- **The Market stays on version 10** (decided 2026-12-28): version 11 is left out. Decide again if a security hole is fixed only in version 11: check the repository's security advisories on every 10.x update. New 10.x versions show only as image tags, not as release pages.
- **Version 11 is a rewrite and can't be a plain new pin**: uploads need a kept `/home/ryot/storage`; administrators and the GraphQL API are gone (`setup/install.yaml`, `api:`, `checks/snapshot.sh` depend on them); old passwords, two-factor and share links don't carry over; the sign-in callback becomes `/api/auth/callback/oidc`, the health route `/api/system/health`; at least 1.5 GB of memory; `SERVER_EGRESS_ALLOWED_NETWORKS` replaces `NOTIFICATIONS_ALLOW_PRIVATE_NETWORKS`; the licence changes from GPL-3.0 to the Elastic License 2.0. Upstream converts only from the latest 10.x (its docs, "Upgrade from v10 to v11").
- 2026-12-24 (10.7.0): the migration `m20261217_changes_for_issue_1907` merges genres stored twice (moves their links to the oldest one) and adds a unique index on the genre name, so `genre` and `metadata_to_genre` may shrink. Two-factor sign-in now carries a challenge token instead of the user id, and `/backend/upload` needs a session.
- 2026-12-24: people add their own Ryot token in YouEye (`api:`, `provision: manual`): Ryot makes tokens only for the signed-in person, and its way to act for another user (`generateImpersonationLink`) is a paid feature. There is no `check:`, because Ryot answers 200 to a wrong token (a GraphQL error inside) and a GET of `/backend/graphql` is its playground. Re-check on updates: Settings → Integrations → Create API token, the 90 days (`token_valid_for_days`), and that the two fixed GraphQL queries in `api.tools` still match the schema.
- 2026-12-01: the very first account Ryot creates becomes Admin, and there is no claim mapping, so the install registers `admin` before anyone signs in. Its admin pages can only disable, reset or delete, not promote.
- Metadata keys (TMDB, IGDB, ...) are env only and optional, with no defaults since v9: films, shows and games search nothing without them (the listing says so).
- Picture uploads and exports need S3 used by the browser through presigned URLs, so a sidecar on the app network would not work; not configured (upstream's own compose has none).
- Analytics are off since 10.7.0 (`DISABLE_TELEMETRY`; the image itself sets the Umami script's address). Upstream default kept: the GraphQL playground at `/backend/graphql` is on.
- 2026-12-26, 10.7.0.1: `NOTIFICATIONS_ALLOW_PRIVATE_NETWORKS=true`, so notifications can go to other apps on the box (decided for this app; upstream advises against it with open registration, and here the box's network rules limit it). Only notifications have this check; the integrations never had one (`get_base_http_client`). On updates look for a narrower form in `crates/services/notification/src/http.rs` and whether the integrations got a check of their own.
- Notifications: each person enters their own YouEye address under Settings → Notifications → Ntfy (the listing says how), so the manifest has no `notify:`. A new entry starts with every kind of message on. On updates compare the Ntfy sender (`crates/services/notification/src/lib.rs`: server address, topic, Bearer token) and the names of the fields. Private addresses need `NOTIFICATIONS_ALLOW_PRIVATE_NETWORKS`, which is set.
