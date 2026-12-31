# Maintaining Linkwarden (`linkwarden`)

## Upstream
- Project: https://github.com/linkwarden/linkwarden; image: `ghcr.io/linkwarden/linkwarden` (built by upstream, multi-arch)
- Versions: semver with a `v` tag (`v2.18.0`); ours drops the `v`, plus `.N` for a YouEye rebuild of the same version
- Release notes: https://github.com/linkwarden/linkwarden/releases

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`): users, links, collections, tags.
- `/data/data`: archived pages (screenshots, PDFs, readable copies).
- Checks: `checks/snapshot.sh` (the database's rows and every file under `/data/data`)

## Updating
- Prisma migrations run at start. Check that links, collections and archived files are unchanged.
- Sign-in is YouEye ID only (credentials sign-in and registration are off). Linkwarden cannot take roles from YouEye ID: the first person to sign in becomes its admin. The listing tells the owner to sign in first; keep that text.

## Gotchas and past incidents
- Always: the Authentik provider is used for YouEye ID. It appends the discovery path itself, so `AUTHENTIK_ISSUER` must have no trailing slash.
- 2026-12: 2.17.0 can run its container without root (an upstream option; the manifest does not use it).
- 2026-12-24, 2.17.0.1: per-person access tokens (`setup/api-user.yaml`, YouEye 0.11.0). Linkwarden makes a token only for the signed-in person, so the recipe does what `postToken.ts` does: a token with its `jti` in `AccessToken`, finding the person by `Account.providerAccountId` = their YouEye ID subject (provider `authentik`). On updates re-check `lib/api/controllers/tokens/postToken.ts`, `lib/api/auth/legacyToken.ts`, `isTokenRevoked.ts`, both Prisma models and that Prisma still opens the database with `DATABASE_URL` alone (Prisma 7 needs a driver adapter).
- 2026-12-24, 2.18.0: sign-in moved from NextAuth to Better Auth, and `next-auth` left the image, so the 2.17 recipe could not run any more; it now encrypts the token itself with the image's `jose`, as `encodeLegacyToken` does. The callback path, the `Account` rows, `NEXTAUTH_URL` and `NEXTAUTH_SECRET` stay valid (the new names are `AUTH_URL` and `AUTH_SECRET`; with both secrets set, new tokens use `AUTH_SECRET`, so the recipe must follow if the manifest ever changes the name). Three migrations add the tables `Session` and `Verification` and a few columns: `checks/snapshot.sh` shows 18 tables before and 20 after. New limits of its own: 3 sign-in starts in 10 seconds from one device, then 429, so tests that sign in again need a pause. A web session from before the update is swapped for a new one at its first request, and a saved copy of the old cookie stops working then.
- 2026-12-25, 2.18.0.1 (same image): YouEye AI through `ai:` (`CUSTOM_OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, read at run time). Upstream's per-person setting (off by default) decides who gets tags; empty values hide it. Tagging runs in the worker, a few links at a time.
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is written by hand; Linkwarden has none. On updates compare `apps/web/pages/api/v1` and `packages/lib/schemaValidation.ts`.
