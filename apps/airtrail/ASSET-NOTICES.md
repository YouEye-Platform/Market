# AirTrail presentation and source notices

Applies to AirTrail 3.16.0.

- Application source and UI are GPL-3.0. The Market uses the official container image. `LICENSE.upstream.txt` contains the exact tagged license. https://github.com/johanohly/AirTrail/tree/v3.16.0
- Official release at commit `aa07782`. https://github.com/johanohly/AirTrail/releases/tag/v3.16.0
- Docker Hub `johly/airtrail` v3.16.0 index `sha256:f864f8e7d47e2697675cf08196d8792a6a3fdc10a8e2a48fe9d20918766be167` (linux/amd64, linux/arm64).
- `icon.svg` is AirTrail's favicon, copied byte for byte from `static/favicon.svg` at v3.16.0. It uses Lucide's `tower-control` icon under the ISC license below.
- The four screenshots come directly from the v3.16.0 documentation. The UI is GPL-3.0, AirTrail contributors. The map and the recap show OpenFreeMap tiles with OpenMapTiles and OpenStreetMap data attribution, and the statistics show airline names and logos. https://github.com/johanohly/AirTrail/tree/v3.16.0/docs/public/screenshots
- Asset hashes are in asset-provenance.json.

agents-guide.json is AirTrail's own API description, from
https://raw.githubusercontent.com/johanohly/AirTrail/v3.16.0/src/lib/api/v1/openapi.yaml
(GPL-3.0, like the rest of the repository). Changed by YouEye on 2026-12-31: written as JSON; clearer summaries and descriptions for the common calls; nothing else. The Market publishes a shortened form of it (docs/agents.md).

## Lucide ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
