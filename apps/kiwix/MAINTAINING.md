# Maintaining Kiwix (`kiwix`)

## Upstream
- Project: https://github.com/kiwix/kiwix-tools (kiwix-serve); image: `ghcr.io/kiwix/kiwix-serve` (built by upstream)
- Versions: semver (`4.0.0`); ours is the same, plus `.N` for a YouEye rebuild. The tag is rebuilt upstream, so the digest is the pin.
- Release notes: https://github.com/kiwix/kiwix-tools/releases

## Data that matters
- `/kiwix` holds only YouEye's start script; the library is rebuilt in `/tmp` at every start
- Shared media folder at `/data`: every complete `*.zim` file found there is served, except those in `torrents/incomplete/`. ZIM files arrive as torrents saved by qBittorrent.
- Checks: none beyond the generic checks (Kiwix never writes to the shared folder)

## Updating
- kiwix-serve reads ZIM paths given as arguments once and will not start without one, but follows a library file with `--monitorLibrary`. The start script keeps `/tmp/library.opds` equal to the complete ZIM files (new, changed or removed ones are noticed every 60 s by name, size and time) and starts with an empty library too. Re-check these options on a bump.
- `dumb-init` stays PID 1 (it passes SIGTERM to the whole group and reaps the scan loop), as in upstream's `ENTRYPOINT`.
- `internet: false`: it serves local files only.

## Gotchas and past incidents
- 2026-11-24: an empty library starts (200); a partial ZIM is skipped; a complete ZIM shows within about a minute and is dropped about a minute after removal.
- 2026-12-23 (4.0.0): `library.xml` is refused from 4.0.0; the library is an OPDS feed (`<feed>` with one `<entry>` per ZIM file), so the start script writes `/tmp/library.opds`. The image and the script change together in one update, and the list is rebuilt at every start, so nothing converts. With the wrong format every ZIM file is logged as skipped and the library is empty while `/` still answers 200: check the number of books, not only the health.
- 4.0.0 can also serve a folder given as an argument, but reads it only once, at start, and takes files still downloading too; the script stays.
