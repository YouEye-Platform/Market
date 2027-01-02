# Maintaining CLIProxyAPI (`cliproxyapi`)

## Upstream
- Project: https://github.com/router-for-me/CLIProxyAPI (MIT); image: `docker.io/eceasy/cli-proxy-api`, the one its
  own release workflow and docs use.
- Its management page is a project of its own: https://github.com/router-for-me/Cli-Proxy-API-Management-Center (MIT),
  one file per release, `management.html`.
- Versions: `X.Y.Z` (tag `vX.Y.Z`), several a day at times. Ours is the program's version, plus `.N` for a YouEye
  rebuild or a newer page alone. Follow it about every two weeks, sooner for a security fix, and take a release that is
  at least a day old with no crash reports against it.
- Release notes: https://github.com/router-for-me/CLIProxyAPI/releases. Security notices:
  https://github.com/router-for-me/CLIProxyAPI/security/advisories

## Two things move, the image and the page
The page's checksum is in the manifest, so an update is made by hand:
1. The image: `docker buildx imagetools inspect eceasy/cli-proxy-api:vX.Y.Z` (or the registry's API) → the digest of the
   multi-arch index, for the `gateway` container.
2. The page: the newest release of its repository made for that program version. Download `management.html`, compare its
   SHA-256 with the digest GitHub shows for the release file, and change the tag and the checksum in the job `page-download` and
   the comment above it.
3. Read the page's and the program's changes between the versions for: new routes that answer without a key, new
   downloads at start, renamed settings (below), another default for the management page.
4. Bump `version:` and the release notes; run the listing check.

## Data that matters
- `/data` of `gateway`: `config.yaml` (AI services with their keys, client keys, settings; the page rewrites it),
  `auths/` (one file per sign-in, `kv.db`, and `logs/`: the last 10 failed requests with their full text, keys masked,
  which is upstream's default and in the listing), `plugins/` when someone turns them on.
- `/srv/page` of the app's own container: the management page, downloaded by the job and kept while its checksum matches.
- Checks: `checks/snapshot.sh` (the settings with every key hashed, the sign-in files hashed, the page's checksum).

## How it is set up
- The app's own container is a Caddy front: `/` opens the page, `/management.html` is our checked copy, the rest goes to
  CLIProxyAPI. Without it, CLIProxyAPI downloads the page from GitHub when someone opens it and again every few hours, and
  its address answers with JSON.
- The job `page-download` runs before the front exists, so its command can't use a file from `files:`; it is one line. A wrong
  checksum or a failed download fails the install or the update, and YouEye puts everything back.
- `start.sh` writes a small `config.yaml` at the first start. At every start `config.pl` puts back only what YouEye
  needs and keeps everything else: the client key YouEye AI uses, port 8317, `oauth.auth-dir`, no TLS,
  `management.disable-control-panel: true`; it also removes the example keys. It is Perl because the image has nothing
  else to edit text with (Debian's `perl-base`; no curl, wget or Python). It knows both spellings of each setting: version 8's nested
  ones and the older top-level ones.
- **With no client key at all, CLIProxyAPI answers every caller without asking for one** (upstream's behaviour). The
  page lets someone delete the last key; until the next start only the app network and YouEye's sign-in stand in front.
  The start puts YouEye's key back.
- Management key: `MANAGEMENT_PASSWORD` turns on the management API for callers outside the container without a key in
  `config.yaml`. Five wrong tries lock management for 30 minutes for everyone, because CLIProxyAPI sees only the front's
  address; a restart of the app unlocks it. The models keep answering.
- Request limit 100 MB (`server.max-request-body-bytes`), set at the first start only, so an owner can change it.
- Behind the YouEye sign-in and "Only me" by default: it has no accounts, and it answers with one person's keys and
  sign-ins.
- App keys: none. A client key names a program, not a person, and other apps reach the models through YouEye AI.
- `lan_access` for model servers on the home network.

## What it contacts by itself
At start and every 3 hours the model lists (`raw.githubusercontent.com`), at start the newest version numbers of client
programs it can stand in for (`registry.npmjs.org` and a Google Cloud Run address of Antigravity's updater, the latter
again every 6 hours). Everything else is the AI services someone adds. Nothing downloads the management page or a new
program.

## Sign-ins on its page
Device code (nothing to paste): Kimi, Grok, GitHub Copilot, Muse (Meta). Browser: Claude, ChatGPT (Codex), Antigravity,
Devin; these end on a `localhost` address that doesn't open, which is pasted into the page. Google AI Ultra needs the
owner's own client id in the settings. Most of these services' terms don't allow it; read them again when the listing's
warning is checked.

## Gotchas and past incidents
- The page shows offers of its makers' sponsors ("Quick Start", "Quick connect") and logos of AI companies: keep both out
  of the screenshots.
- 2027-01-01, 8.2.0: it still builds with `github.com/andybalholm/brotli` 1.0.6 (GO-2026-6888: a crafted compressed
  answer can use up memory; fixed in 1.2.7), as every version before it. Upstream has a pull request open (9420): take
  the release that raises it without waiting for the two weeks.
- 2027-01-01, 8.2.0: the built-in management API answers only at `/v8/management`; `/v0/management` keeps the plugin routes
  and is 404 for the rest. The management page 1.29.9 uses v8. An older page would stop working: move the page with it.
- 2027-01-01, 8.2.0, open upstream: a Claude chat shortened through another company's gateway fails with 502 when the
  gateway leaves out `stop_reason` (issue 9465, new since 8.1.44); in a few cases a Claude chat loses the number of its
  previous request (issue 9464, the text stays right).
- 2027-01-02, 8.2.0, open upstream: with Claude models the program keeps whole requests in memory (issue 9478, new since
  8.1.44; fix proposed in pull request 9479). By the source: about the last 32 requests of each chat, dropped on a later
  Claude request once the chat was idle for an hour; upstream's test measured 309 MiB after 192 requests of 1.5 MiB. A
  restart frees it. Not measured on a box. When a release has the fix, take the "Known in this version" line out of the
  release notes.
