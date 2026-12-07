# Maintaining Linkwarden (`linkwarden`)

## Upstream
- Project: https://github.com/linkwarden/linkwarden; image: `ghcr.io/linkwarden/linkwarden` (built by upstream, multi-arch)
- Versions: semver with a `v` tag (`v2.17.0`); ours drops the `v`, plus `.N` for a YouEye rebuild of the same version
- Release notes: https://github.com/linkwarden/linkwarden/releases

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`): users, links, collections, tags.
- `/data/data`: archived pages (screenshots, PDFs, readable copies).
- Checks: none beyond the generic checks (a snapshot would read the database with `pg_snapshot` and hash the files under `/data/data`)

## Updating
- Prisma migrations run at start. Check that links, collections and archived files are unchanged.
- Sign-in is YouEye ID only (credentials sign-in and registration are off). Linkwarden cannot take roles from YouEye ID: the first person to sign in becomes its admin. The listing tells the owner to sign in first; keep that text.

## Gotchas and past incidents
- Always: the Authentik provider is used for YouEye ID. It appends the discovery path itself, so `AUTHENTIK_ISSUER` must have no trailing slash.
- 2026-12: 2.17.0 can run its container without root (an upstream option; the manifest does not use it).
