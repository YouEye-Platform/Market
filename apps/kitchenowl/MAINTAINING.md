# Maintaining KitchenOwl (`kitchenowl`)

## Upstream
- Project: https://github.com/TomBursch/kitchenowl; image: `docker.io/tombursch/kitchenowl` (built by upstream, multi-arch index; the all-in-one image, not the separate web image)
- Versions: semver with a `v` tag prefix (v0.9.1); ours is the upstream version, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/TomBursch/kitchenowl/releases

## Data that matters
- The shared PostgreSQL (database and user `kitchenowl`) holds everything but uploads; `/data` holds uploads (`/data/upload`).
- `JWT_SECRET_KEY` is a generated secret; it must stay stable.
- Checks: none beyond the generic checks. A snapshot could read the shared PostgreSQL database read-only and hash `/data/upload`.

## Updating
- `entrypoint.sh` runs `flask db upgrade` at every start, then the default-items upgrade. Compare households, shopping lists, recipes and meal plans afterwards. 0.9.0 added the trusted extension `unaccent` (created by the app's own role), `shoppinglist_location` and `oidc_request.code_verifier`.
- The health path is upstream's own HEALTHCHECK path; re-read it from the Dockerfile on an update.
- Phone and desktop sign-in uses the extra callback `kitchenowl:/signin/redirect`.

## Gotchas and past incidents
- The image ships `JWT_SECRET_KEY=PLEASE_CHANGE_ME` and the code falls back to "super-secret": anyone could sign tokens. The manifest generates one per install; the anonymous checks send a token signed with `PLEASE_CHANGE_ME` and expect a refusal.
- Onboarding makes the first visitor the admin; `setup/install.yaml` creates the local `admin` so the window never opens. OIDC users are never admin; the local `admin` promotes people.
- 2026-11-30: the web sign-in bug was fixed upstream in 0.9.0. The first admin sign-in after an install once sat on the YouEye ID authorize page for 60 s, then worked.
- Not verified: the phone and desktop apps.
- 2026-12-24, 0.9.1.1: per-person tokens (`setup/api-user.yaml`, YouEye 0.11.0). KitchenOwl makes a long-lived token only for the signed-in person, so the recipe runs its own code in the container (`from app import app`, as `manage.py` does): `OIDCLink.find_by_ids(<YouEye ID subject>, "custom")`, then `Token.create_longlived_token`. On updates re-check those two functions (`backend/app/models/oidc.py`, `token.py`), the provider name `custom` (`app/config.py`), and the image's `/opt/venv`, `/usr/src/kitchenowl` and `kitchenowl` user.
- 2026-12-25, 0.9.1.4 (same image): YouEye AI and the box's mail. The `command:` repeats the image's ENTRYPOINT and CMD (compare them on every bump) after two settings that must be absent rather than empty: `LLM_MODEL` (any value shows the AI buttons) and `SMTP_PORT` (`int()` at start). KitchenOwl has no plain SMTP: with a mail server without STARTTLS mail stays off. `--http-timeout 600` is ours: with uwsgi's 60 s a recipe from a model on the processor ended in a 502 (85 s with a small model).
- 2026-12-31: `agents.yaml` says what AI agents may do. Its guide (`agents-guide.json`) is written by hand; KitchenOwl has none. On updates compare the routes in `backend/app/controller/*/*_controller.py` and their `schemas.py`, and that a dropped shopping item still goes to the history (`History.create_dropped`), which is why agents may tick off without asking.
