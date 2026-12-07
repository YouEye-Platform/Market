# Maintaining Audiobookshelf (`audiobookshelf`)

## Upstream
- Project: https://github.com/advplyr/audiobookshelf; image: `docker.io/advplyr/audiobookshelf` (built by upstream)
- Versions: semver (`2.38.0`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/advplyr/audiobookshelf/releases

## Data that matters
- `/config`: SQLite database (users, libraries, progress), settings, cache, metadata
- `/audiobooks` and `/podcasts`: the media folders (kind `media`)
- Checks: none beyond the generic checks (a snapshot would read the SQLite file `/config/absdatabase.sqlite`)

## Updating
- The root account `admin` is required by Audiobookshelf; `setup/install.yaml` creates it with the generated password. There is no CLI to reset root's password; only root can change it. A recipe that sets one in the database on the box is in the troubleshooting handbook (checked on 2.38.0).
- Sign-in with YouEye ID (`setup/sso.yaml`): Audiobookshelf maps the first of `admin|user|guest` found in a list claim read from userinfo (`abs_roles`: `[admin]` for YouEye admins, `[user]` otherwise) to the user type at every sign-in. Re-test the claim mapping on a bump.
- The web app lives under the `/audiobookshelf` path on its address, which the install and SSO files rely on.

## Gotchas and past incidents
- Audiobookshelf calls `.map` on the claim, so it must be a list (a string claim breaks sign-in).
