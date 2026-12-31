# Maintaining Fizzy (`fizzy`)

## Upstream
- Project: https://github.com/basecamp/fizzy; image `ghcr.io/basecamp/fizzy`. No releases or version numbers: `main` is built from every commit, each also as `sha-<commit>`.
- Our `version:` is the date of the pinned commit (`2026.12.25`); a second one of the same day gets a fourth number.
- What changed: https://github.com/basecamp/fizzy/commits/main

## Data that matters
- All in `/rails/storage`: `production.sqlite3` (accounts, boards, cards, people), `production/files/` (uploads). `production_cache`, `_queue` and `_cable` can be lost.
- `youeye_people` in `production.sqlite3` is ours: which Fizzy user belongs to which YouEye ID person (`sub`).
- `youeye-settings/push.env`: the key pair for browser notifications (mode 0600). A new one would end everybody's.
- Checks: `checks/snapshot.sh`.

## Updating
- `start.sh` ends with the image's ENTRYPOINT and CMD (`bin/docker-entrypoint`, `Dockerfile`): compare both. The entrypoint migrates only when it is called with exactly `./bin/thrust ./bin/rails server`.
- `youeye.rb` becomes a Rails initializer at each start. It uses, so compare: `Authentication` (`start_new_session_for`, `terminate_session`, `after_authentication_url`, `disallow_account_scope`, `allow_unauthenticated_access`), `SessionsController#new` with `@authentication_options` and `app/views/sessions/new.html.erb`, `JoinCodesController#new`, `Account.accepting_signups?`, `Account.create_with_owner` (`make_account` does the same without an owner), `User::Role`, `User#deactivate`, `Identity`'s associations, and the CSS classes of the sign-in page. A renamed controller or model stops the start, and the update rolls back; a changed page doesn't, so sign in as an admin and as somebody else on a test box.
- Nobody may sign up: `Account.accepting_signups?` must stay the only switch in `SignupsController` and `SessionsController`.
- `setup/api-user.yaml` makes a personal access token with Fizzy's models, like `app/controllers/my/access_tokens_controller.rb`. Make one on the test box.
- `notify.inbox` reads `/1/notifications.json` (`app/views/notifications/_notification.json.jbuilder` and `notification/*/_body.json.jbuilder`): `id`, `read`, `title`, `body`, `card.number`. A renamed field silences it without an error, so comment on a card as a second person on the test box.
- `/1` in `api.tools` and `notify.inbox` is the first account (`Account::ExternalIdSequence` starts at 1).

## Gotchas and past incidents
- 2026-12-27: `SMTP_TLS` means TLS from the first byte in Fizzy (port 465), and STARTTLS in the box's own names. `start.sh` translates.
- 2026-12-27: upstream's sign-up is open while there is no account, so the first visitor would own it. `youeye.rb` closes it from the start and makes the account at the first YouEye ID sign-in.
- 2026-12-27: `User#deactivate` (Remove in the account settings) takes the user's identity away, so `youeye_people` keeps the identity too. The person gets a new account at the next YouEye ID sign-in.
- 2026-12-27: `bin/rails runner` works only from `/rails` (`config/database.yml` reads a file by relative path) and logs to stdout, so `setup/api-user.yaml` sets both the folder and `RAILS_LOG_LEVEL=fatal`.
- 2026-12-27: Fizzy asks every mail server for a sign-in, and mail failed on one without. `youeye.rb` drops that setting when there is no user name.
- 2026-12-27: Fizzy's own forms ask for a Turbo stream, and follow no redirect to another site. A page of ours that comes after one sets `self.formats = [ :html ]` and has a button to YouEye ID.
- 2026-12-27: about 600 to 750 MB of memory with `WEB_CONCURRENCY=2`.
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is written by hand from `docs/api`; Fizzy has no OpenAPI file. On updates compare `docs/api`, `config/routes.rb` and the `params.expect` lines of the controllers. Keep `.json` at the end of every path: a token opens nothing else.
