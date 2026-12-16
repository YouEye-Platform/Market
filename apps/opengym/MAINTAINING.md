# Maintaining openGym (`opengym`)

## Upstream
- Project: https://github.com/DuarteSantos8/openGym. Use the upstream GHCR images `ghcr.io/duartesantos8/opengym-web` and `ghcr.io/duartesantos8/opengym-api` (the default API variant).
- Releases: https://github.com/DuarteSantos8/openGym/releases. Pin both OCI indexes from the same stable version (the image tags have no `v`); check both revision labels against the Git tag.

## Data that matters
- `/data` in the API container holds accounts and passkeys, workout and routine documents, weigh-ins, uploads and the Coach settings. There is no separate database container.
- In a lived-in test, sign in as two people, record workout/profile counts and fingerprints from `/api/data` before and after the update, and check that the Coach admin endpoint answers only the administrator. Exclude session traffic and the audit log from the comparison.

## Updating
- Keep the web/API topology and check `/api/health` through the web front as well as the API. Check a clean stop and a restart of both containers. Starting with 1.4.7 the API handles SIGTERM itself.
- Keep YouEye ID role mapping, the instance origin and the passkey relying-party ID. Do not enable upstream's first-visitor admin switch.
- The optional AI Coach is configured by an app admin. Keep existing `coach.json`; a future managed preset must support credential rotation and restore without overwriting owner-configured providers.

## Gotchas and past incidents
- 2026-12-15: the unprivileged nginx front needs the app network resolver, not Docker's. Wait for the DHCP resolver before running the upstream entrypoint. Incus drops empty image env defaults; restore `BASE_PATH`, `CF_CONNECTING_IP` and `REAL_IP_FROM` before nginx renders its config. Keep backslashes out of the command passed to `sh -c`.
