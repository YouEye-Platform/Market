# Maintaining Anki sync server (`anki`)

## Upstream
- Project: https://github.com/ankitects/anki (the sync server is `rslib/sync`); image: `ghcr.io/michiwerner/anki-sync-docker`, a community build (Ankitects publish no image). It builds the exact upstream tag with `cargo install --path rslib/sync` on debian slim and runs as uid 577; AGPL-3.0, CI per Anki release.
- Versions: date-based `YY.MM.N` (26.09.4); ours is the upstream version, plus `.N` for a YouEye rebuild. Before pinning, check that the community image has a tag and digest for the new Anki release.
- Release notes: https://github.com/ankitects/anki/releases

## Data that matters
- `/data`: one folder per account with `collection.anki2`, `media/` and the media database.
- Checks: none beyond the generic checks. A snapshot would hash each account's `collection.anki2` and media folder under `/data`.

## Updating
- Accounts are `SYNC_USER1` to `SYNC_USER5` (`user:password`, read at start until the first missing number); each account's passwords are generated secrets, so an update can add accounts with new secrets.
- Collections and media must be byte-identical after the update.

## Gotchas and past incidents
- 2026-12-01: the server shuts down gracefully only on SIGINT, so as PID 1 it would ignore every SIGTERM from a stop or update. `command:` keeps `sh` as PID 1, turns TERM into INT for the server and waits for it.
- Behind the YouEye gate the Anki client reports "missing original size", so the app is public (its own accounts protect it).
- `/` is a 404: there is no web page; only `/sync/*`, `/msync/*` and `/health`.
- The body limit `MAX_SYNC_PAYLOAD_MEGS` stays at upstream's 100 MB. Tested with Anki's own client library (full and incremental sync, 4 MiB media); real desktop and phone clients and payloads near the limit were not.
