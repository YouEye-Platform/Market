# Maintaining ExcaliDash (`excalidash`)

## Upstream
- Project: https://github.com/ZimengXiong/ExcaliDash; images: `docker.io/zimengxiong/excalidash-frontend` (pages and nginx) and `docker.io/zimengxiong/excalidash-backend` (server), built by upstream, multi-arch index. Both always at the same version.
- Versions: tags `v*` (`v0.8.0`); tags with `-dev` are test builds
- Release notes: https://github.com/ZimengXiong/ExcaliDash/releases
- Why this one: Excalidraw's own image keeps drawings only in the browser. Excaliself (0.25.0) keeps them on the server too, but with single sign-on it lets in only invited people or listed mail domains, and takes no admins from a group.

## Data that matters
- `/app/prisma` (server): `dev.db` (SQLite: accounts, drawings, pictures on them, versions, shares). `schema.prisma` and `migrations/` there are copied anew from the image at each start; `.jwt_secret` and `.csrf_secret` are copies of the app's secrets.
- Checks: `checks/snapshot.sh`

## Updating
- The pages' container doesn't use the image's entrypoint. Compare `frontend/docker-entrypoint.sh` and `frontend/nginx.conf.template`: the `__…__` names our `command:` fills in, and `listen 80;`, which it takes out.
- The server's command wraps `backend/docker-entrypoint.sh`: compare how it starts, and the name of the migration lock.
- `setup/api-user.yaml` uses ExcaliDash's own code. Compare `backend/src/auth/apiKeys.ts` (`generateApiKey`, `serializeApiKeyScopes`), the row in `backend/src/auth/accountApiKeyRoutes.ts` and the tables `ApiKey` and `AuthIdentity` in `backend/prisma/schema.prisma`; then make a key on a box.
- `agents-guide.json` is ours. Compare which calls a key may make (`backend/src/middleware/auth.ts`) and `backend/src/routes/dashboard/` (drawings, collections).
- `OIDC_EMAIL_CLAIM` (`backend/src/config.ts`, `backend/src/auth/oidc*`): still taken as it is, without asking for an @.

## Gotchas and past incidents
- ExcaliDash wants an email address from everybody, each only once. YouEye people may have none, so the YouEye user name stands where it says email. The user name and the name are taken once, at the first sign-in, and never follow YouEye ID (`backend/src/auth/oidcCallbackRoute.ts`); the account is tied to the YouEye ID. Somebody else with a user name an account already carries is refused, not let into that account.
- ExcaliDash's own redirect to https is off: YouEye calls the app over http on the app's network.
- A start cut short leaves the folder `.migration-lock`, and with it the next start waits 2 minutes and gives up. The server's command removes it first.
- A session carries the groups of its sign-in, and every renewal copies them (`backend/src/auth/coreRoutes.ts`, `backend/src/middleware/auth.ts`). YouEye ID isn't asked again while somebody uses ExcaliDash at least once in 7 days, so a former admin, or a person removed from YouEye, keeps what they had until they sign out or an admin switches the account off. The listing says so.
- The editor keeps its own copy of an element whose `version` is not higher than what it has (`frontend/src/utils/sync.ts`). Anything that changes a drawing through the API has to raise it; `agents-guide.json` tells agents to.
- YouEye shows an agent at most 600 letters of a call's description and about 160 of a field's. Keep the texts in `agents-guide.json` below that.
