# VERT presentation and source notices

Reviewed 2026-12-27 for VERT at commit 9d2c9d8 (2026-11-21) and vertd at commit 9bf1ea2 (2026-10-19).

- Application source: https://github.com/VERT-sh/VERT/tree/9d2c9d8, AGPL-3.0. Exact upstream LICENSE retained in LICENSE.upstream.txt.
- Video converter source: https://github.com/VERT-sh/vertd/tree/9bf1ea2, GPL-3.0; its image also holds FFmpeg from Debian.
- Official images, unchanged: ghcr.io/vert-sh/vert (index sha256:67cc0ecfcc81ea6c0c7dd730582acc1093cd2e97a96f365fa5b69d7bc0edbd8b) and ghcr.io/vert-sh/vertd (index sha256:40df09f0a103ace50c1852cfee71ef72375908f7f49c9f386b4696092e98a5c9). The manifest's web server settings add a short script to each page; its source is in youeye-app.yaml.
- icon.jpg is VERT's app icon, copied unmodified from the repository: static/lettermark.jpg (AGPL-3.0; no separate brand rules found). It identifies the application and does not claim endorsement.
- screenshots/convert.png is upstream's picture, copied unmodified: docs/images/screenshot-convert.png (AGPL-3.0).
- screenshots/home.png is an own capture (2026-12-27, the pinned image with this app's settings, no personal content), because upstream's picture shows an older page that says videos are converted on its makers' servers. The VERT UI is AGPL-3.0.
- Exact asset hashes are in asset-provenance.json.
