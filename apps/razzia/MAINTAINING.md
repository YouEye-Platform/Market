# Maintaining Razzia (`razzia`)

## Upstream
- Project: https://github.com/Ralex91/Razzia; image: `docker.io/ralex91/razzia` (built by upstream, multi-arch): one image with nginx and a Node socket server under s6
- Versions: semver (`4.1.1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/Ralex91/Razzia/releases

## Data that matters
- `/app/config`: the quizzes, results, media and branding; created on first start with an example quiz.
- Checks: none beyond the generic checks (a snapshot would hash the files under `/app/config`)

## Updating
- Keep `command: [/bin/sh, -c, "mkdir -p /run/nginx && exec s6-svscan /etc/s6"]`; check it against the new image's CMD and s6 layout (nginx's pid file path, the user `PUID`/`PGID` 1000 on `/app/config`).
- There are no accounts upstream: one shared `MANAGER_PASSWORD` unlocks hosting, players get anonymous sessions. `JWT_SECRET` must be at least 32 characters; without it every restart signs everyone out. The manager login has no rate limit upstream; the long generated password is the protection.
- The listing's screenshots are upstream's README previews; compare them with the new tag's.

## Gotchas and past incidents
- 2026-11-13: Incus mounts an empty tmpfs on `/run`, so the image's `/run/nginx` is gone and nginx cannot write its pid file (the health check times out). The `command:` recreates it.
- 2026-11-25: 4.1.1 moved the runtime image from Alpine to Wolfi (the nginx pid moved to `/run/nginx/nginx.pid`); the s6 layout and the data volume carried over, updated in place on a test box.
- 2026-12-12: 4.1.2 (security rebuild: Wolfi packages, Node 26.15.0, engine.io/ws, Hono 5) kept the s6 layout and `/app/config`; the update bot refused it only because `dev` held a comment-only change to the manifest that `main` lacked.
