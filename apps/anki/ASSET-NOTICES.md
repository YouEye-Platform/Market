# Anki Sync Server presentation and source notices

Reviewed 2026-12-01 for Anki 26.09.4.

- Application source: https://github.com/ankitects/anki/tree/26.09.4 (commit c06370ff4d87cb48d825f90cc83e02b9a4e84ecd), AGPL-3.0-or-later with BSD-3 portions. Upstream licence and notices: https://raw.githubusercontent.com/ankitects/anki/26.09.4/LICENSE.
- Image: Ankitects publish no container image. ghcr.io/michiwerner/anki-sync-docker:26.09.4 (https://github.com/michiwerner/anki-sync-docker, AGPL-3.0) builds the unmodified sync server from the upstream tag; index sha256:6b5d97316b85cfe1b57759a01979131362a4ab0135b3cc4faf878be743479a1a (linux/amd64, linux/arm64), pushed 2026-11-09.
- icon.png is Anki's application icon, copied unmodified from https://raw.githubusercontent.com/ankitects/anki/26.09.4/qt/installer/app/resources/anki.png. Anki's logo is licensed under the AGPL3 like the rest of Anki (https://raw.githubusercontent.com/ankitects/anki/26.09.4/LICENSE, which also names its author and an alternative licence). It identifies the application, with a link to https://apps.ankiweb.net, and does not claim endorsement by Ankitects.
- screenshots/decks.png and screenshots/statistics.png are pictures from Anki's official manual, copied unmodified from https://raw.githubusercontent.com/ankitects/anki/26.09.4/docs-site/media/decks_screen.png and .../docs-site/media/Statistics.png. The manual is licensed CC BY-SA 4.0 (https://raw.githubusercontent.com/ankitects/anki/26.09.4/docs-site/LICENSE), by the Anki manual contributors; no changes were made.
- YouEye writes no files into the app and copies or changes no upstream code: the install sets the server's documented environment (SYNC_BASE, SYNC_HOST, SYNC_PORT, SYNC_USERn) and wraps its start in a shell that passes YouEye's stop signal on as the interrupt the server waits for.
- Exact asset hashes are in asset-provenance.json.
