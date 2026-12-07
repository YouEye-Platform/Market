# Maintaining Firefly III (`firefly-iii`)

## Upstream
- Project: https://github.com/firefly-iii/firefly-iii; image: `docker.io/fireflyiii/core` (built by upstream; tags `version-X.Y.Z`)
- Versions: semver (6.7.15). Upstream rebuilds a tag daily, so the digest is the pin. Ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/firefly-iii/firefly-iii/releases

## Data that matters
- The shared PostgreSQL holds everything except attachments; `/var/www/html/storage/upload` holds the attachments.
- The Laravel `APP_KEY` secret encrypts database fields: it must never change.
- Checks: none beyond the generic checks. A snapshot could read the shared PostgreSQL database read-only (row counts per table) and hash the files in `/var/www/html/storage/upload`.

## Updating
- Migrations run at every start (the image's entrypoint scripts via the stage-2 hook). Check that accounts, transactions, groups and memberships, and attachments are identical after the update.
- Keep the `command:` (an `/init` start with an hourly `firefly-iii:cron` loop) and `S6_STAGE2_HOOK`; the manifest comments explain why.
- The owner account `admin@youeye.local` is created by `setup/install.yaml` with Firefly's own classes; it runs only on install.

## Gotchas and past incidents
- The image's own entrypoint chain dies under Incus ("s6-overlay-suexec: fatal: can only run as pid 1"); `/init` must be the entrypoint, with the image's start scripts as the stage-2 hook.
- Probe commands run as root through `incus exec` (artisan, php) leave root-owned files in `storage/framework`, and the next start logs "Permission denied". Run probes as `www-data` (`runuser -u www-data`).
- 6.7.13 added a start-up step `integrity:unify-user-group-data` that runs at every start (each user's rows into their own group, the group renamed to the email, other non-owner memberships and empty groups removed). Expect it in the log.
- A fresh install has no Passport personal-access client until someone opens Options > Profile > OAuth (upstream behaviour).
- `TRUSTED_PROXIES` uses `${app.network_cidr}`, which needs YouEye 0.6.15 (`requires`).
