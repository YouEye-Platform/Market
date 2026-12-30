# Maintaining OpenCodex (`opencodex`)

## Upstream
- Project: https://github.com/lidge-jun/opencodex (default branch `dev`); npm package `@bitkyc08/opencodex`. MIT.
- **No image of its own.** Upstream ships a Dockerfile on `oven/bun` and tells people to build it; the community
  images on Docker Hub have no named builder or source link, and this app holds people's API keys and sign-ins, so
  they are not used. The Market runs the official `oven/bun` image (the digest upstream's own Dockerfile pins) and
  the start script installs the npm package of the pinned version at first start and after each update.
- Versions: `X.Y.Z` on npm (ours is the same, plus `.N` for a YouEye rebuild of the same one). Pin only a `latest`
  release, never a `preview` tag. Upstream releases every 1 to 3 days: follow it about every two weeks, sooner for
  security fixes.
- Release notes: https://github.com/lidge-jun/opencodex/releases

## The version lives in three places
The update bot can't bump this app (no image digest moves). By hand, for version `V`:
1. `npm view @bitkyc08/opencodex@V dist.integrity version` → set `V=` in `/youeye/start.sh`, and `VERSION` and
   `INTEGRITY` in `/youeye/setup.js` (both in the manifest's `files:`).
2. Regenerate `/youeye/bun.lock` for that version with the app's own Bun, on a test box that runs OpenCodex (never
   run a downloaded Bun on an agent machine). On the box, as root:
   ```sh
   curl -fsSL https://registry.npmjs.org/@bitkyc08/opencodex/-/opencodex-V.tgz | tar -xzO package/package.json > /root/package.json
   incus exec app-opencodex -- sh -c 'rm -rf /tmp/l && mkdir /tmp/l'
   incus file push /root/package.json app-opencodex/tmp/l/
   incus exec app-opencodex -- sh -c 'cd /tmp/l && bun install --lockfile-only --ignore-scripts >/dev/null' && incus file pull app-opencodex/tmp/l/bun.lock /root/bun.lock
   incus exec app-opencodex -- rm -rf /tmp/l; rm /root/package.json
   ```
   (`bun install --production` writes no lockfile.) Paste `/root/bun.lock` into the template, indented, and delete it.
   When the dependencies didn't change, the new lock equals the old one (2.100.22 → 2.100.23).
3. When upstream's Dockerfile moves to a new `oven/bun` digest (its `FROM` line at the tag), move `image:` with it:
   the package's `bun` dependency names the Bun it expects.
4. Bump `version:`, write the release notes, run the listing check.

## Data that matters
- `/home/bun/.opencodex`: `config.json` (providers, their API keys, settings the page writes), the sign-in stores,
  usage. `/home/bun/.codex`: the Codex-format sign-in store and catalog (upstream keeps the two apart).
- `/youeye`: only the start files. The package itself is in the container (`/opt/opencodex`), reinstalled after an
  update, never in the data.
- Checks: `checks/snapshot.sh` (the providers from `config.json`: ids, adapters, on/off, key set or not, never the
  keys; then the data files one by one, hashed). It can't copy the whole folder: `run/` holds live sockets
  (upstream fixes it at `$OPENCODEX_HOME/run`). A new data file in a new version goes on its list.

## How it is set up
- `start.sh` installs the package when `/opt/opencodex/.youeye-version` differs from `V` (download, sha512 check,
  `bun install --production --ignore-scripts --frozen-lockfile`), then `setup.js config` merges only YouEye's keys
  into `config.json` at every start and keeps everything the page wrote: `hostname 0.0.0.0`, `port 10100`,
  `runtimeRole standalone`, `corsAllowOrigins: [app.url]` (needed behind Caddy; follows an address change), and the
  Codex, Grok, Claude Desktop and Claude Code client integrations off (no local client in a container). Then it runs
  the server as uid 1000 with `exec`, so TERM stops it within seconds (`incus stop --timeout 60`: about 5 s).
- Keys: `OPENCODEX_API_AUTH_TOKEN` = `data_token`, which is also YouEye AI's key (`api_key:`);
  `OPENCODEX_ADMIN_AUTH_TOKEN` = `admin_token`, shown in the app's credentials.
- Self-update is impossible: run from its source tree, OpenCodex counts as a source install (no update check, no
  update button). `OCX_DISABLE_UPDATE_CHECK=1` as well. Telemetry off (`OCX_TELEMETRY=0`, `DO_NOT_TRACK=1`).
- Behind the YouEye sign-in and "Only me" by default (owner's choice when it was added): its page holds the
  household's API keys and sign-ins behind one shared admin token, and YouEye AI gives its models to everyone the
  app is open to.
- Upstream's defaults are kept, including its built-in GPT models that `/v1/models` lists before anyone signs in
  to ChatGPT (owner's choice: "that's just how the app works"). YouEye AI lists them; they fail until that sign-in.
- `lan_access` for model servers on the home network.

## Updating
- Test as an update with a provider added (`config.json`, as user `bun`, or on the page): it must still be there,
  still enabled, and YouEye AI's Test model must still answer through it. Read the release notes for renamed
  `config.json` keys or env (`OPENCODEX_*`, `OCX_*`) and for changes to `corsAllowOrigins` or the auth matrix.
- The first start after an update downloads about 140 MB (package and dependencies): health has a long timeout.

## Gotchas and past incidents
- 2026-12-14: first release, tested on YouEye 0.10.0-alpha.1 with a mock OpenAI-style service on the home network
  (no real subscription or key). An update from 2.100.22 reinstalled the package and kept the providers, the usage
  and the data files (`checks/snapshot.sh`); `codex-affinity.sqlite` changes its bytes at every start, so it is shown,
  not compared.
- 2026-12-30 (2.100.23.1), "Remember this device": OpenCodex issues its long-lived cookie only over proven HTTPS, so
  `setup.js` sets `dashboardTrustedProxy` at every start from `${app.url}` and `${app.proxy_address}` (YouEye 0.14.0;
  one exact address, a range is refused). An `http` origin there stops the server, so it is left out then. A request
  from another address on the app network or with another origin gets 403 `remember_requires_direct_origin`.
- Behind the YouEye sign-in, the page's token check without "Remember this device" sends no cookies (`GET /api/combos`,
  `credentials: omit`), so the gate redirects it and the page says the token could not be verified. With the box ticked
  it works, and also with the app opened to the network (its own token still protects it).
- The page's "restart" exits the server with 0: the container stops and YouEye starts it again within about 10 s.
- 2026-12-24, app keys: none (`api.auth`). In the source at this version, its keys name programs, not people. Check again when an update changes the API.
