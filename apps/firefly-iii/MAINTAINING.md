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
- `TRUSTED_PROXIES` is `${app.proxy_address}`, Caddy's one address, which needs YouEye 0.14.0 (`requires`).
- `TRUSTED_PROXY` (singular) is the image's nginx, not Firefly: its default `cloudflare` believes `CF-Connecting-IP` from every private address, so it is `off` (2026-12-30).
- 2026-12-11, 6.7.16: upstream broke registration (`RegisterController` now needs a valid invite even when sign-up is open, and single-user mode refuses invites once a user exists: "Registration is currently not available", issue 13402, fixed for the next version). Our install is unaffected (`setup/install.yaml` creates the owner with `UserRepository::store()`, not `/register`). Shipped anyway for the security fixes; when the next version comes, check that an invite works again and drop the known-issue sentence from the release notes. 6.7.16 also adds Laravel's `AuthenticateSession` middleware (sessions end when the password changes).
- 2026-12-12, 6.7.17: registration works again (issue 13402): an invite made by the owner registers (the invite link is `/invitee/{code}`; `/register?invite_code=` ignores the code and still says "Registration is currently not available"), and `POST /register` without an invite is refused with a 500 while single-user mode is on (upstream behaviour). The known-issue sentence is gone from the release notes. No migration.
- Snapshots: Firefly's start-up checks (`correction:*`) run at every start and touch rows (tags' empty `date_tz`, accounts' sort order, bills, piggy banks, attachments get a new `updated_at`; table sequences move on, so ids skip numbers). Compare row counts and content columns, not whole rows, or restart once after seeding before the BEFORE snapshot.
- The update bot's test box failed to install 6.7.16 from the official market twice on 2026-12-12 ("[3/8] Failed to deploy"); the same install worked on a lab clone (YouEye 0.8) and the digests existed, so suspect the box (DNS, image pull) first.
- 2026-12-24 (6.7.23.1): people paste their own personal access token (`api.auth`, `provision: manual`, YouEye 0.11.0). On updates re-check the menu words in the hint (`resources/lang/en_US/firefly.php`: `oauth_tokens`, `profile_create_new_token`), the token's lifetime (Passport, one year), and `app/Exceptions/Handler.php`: a wrong token gets a 302 to `/login` unless the request asks for JSON.
- 2026-12-27, 6.7.24: upstream's `SendsWebhookMessages` used `HAVING attempts <= 2` on a SELECT alias, which PostgreSQL refuses, so with webhooks on every saved transaction ended in an error (issue 13562). Our start-up patch for it is gone since 6.7.25, which has the fix.
- 2026-12-30, 6.7.25: `GET /api/v1/transactions` without a `type` looks for the type `all` (`TransactionTypeApiRequest`) and answers an empty list: phone apps, API clients and our `list_transactions` tool. `S6_STAGE2_HOOK` gives that one line the types 6.7.24 used (withdrawals, deposits, transfers). **At the next version** check that `app/Api/V1/Requests/Models/Transaction/TransactionTypeApiRequest.php` no longer says `['all']`, take the `php -r` part out again and drop the two known-fault sentences from the release notes. Upstream's fix sets no type at all, so opening balances then come back in that list too.
- 6.7.25 also refuses `start` without `end`, and a range of one day (`start` = `end`: 422 "The start must be a date before end", `DateRangeRequest`), in that list. Not patched: it is upstream's rule for its other lists too. The tool's description says how to ask for one day; look again when the rule changes.
- On every update ask the API what our `api.tools` ask, with exactly their parameters, before and after: the start page and the tests of the app stay green when a list is silently empty.
- Test webhooks with a receiver inside the container (`php -S 127.0.0.1:<port>`): Firefly allows 127.0.0.0/8, so nothing leaves the box. Give it a `timeout`: s6 waits for every process left in the container, so a forgotten one blocks each stop and update ("did not stop in time"). Upstream's own tests don't run on PostgreSQL: read changed queries for aliases in HAVING.
- 2026-12-31: AI agents (`agents.yaml`): `agents-guide.json` comes from the repository firefly-iii/api-docs, whose
  newest file is for 6.7.8. Compared with `routes/api.php` and `app/Api/V1/Requests` of 6.7.25: calls and fields were
  only added (not in the guide, so agents can't use them), and one webhook call is gone. On updates look for a newer
  `dist/firefly-iii-v*-v1.yaml` and compare the routes again.
