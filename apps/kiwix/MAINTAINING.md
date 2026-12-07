# Maintaining Kiwix (`kiwix`)

## Upstream
- Project: https://github.com/kiwix/kiwix-tools (kiwix-serve); image: `ghcr.io/kiwix/kiwix-serve` (built by upstream)
- Versions: semver (`3.8.2`); ours is the same, plus `.N` for a YouEye rebuild. The tag is rebuilt upstream, so the digest is the pin.
- Release notes: https://github.com/kiwix/kiwix-tools/releases

## Data that matters
- `/kiwix` holds only YouEye's start script; the library is rebuilt in `/tmp` at every start
- Shared media folder at `/data`: every complete `*.zim` file found there is served, except those in `torrents/incomplete/`. ZIM files arrive as torrents saved by qBittorrent.
- Checks: none beyond the generic checks (a snapshot could hash the list of ZIM names and sizes under `/data`)

## Updating
- kiwix-serve reads ZIM paths given as arguments once and will not start without one, but follows a `library.xml` with `--monitorLibrary`. The start script keeps `/tmp/library.xml` equal to the complete ZIM files (new, changed or removed ones are noticed every 60 s by name, size and time) and starts with an empty library too. Re-check these options on a bump.
- `dumb-init` stays PID 1 (it passes SIGTERM to the whole group and reaps the scan loop), as in upstream's `ENTRYPOINT`.
- `internet: false`: it serves local files only.

## Gotchas and past incidents
- 2026-11-24: an empty library starts (200); a partial ZIM is skipped; a complete ZIM shows within about a minute and is dropped about a minute after removal.
