# Miniflux presentation and source notices

Reviewed 2026-10-23 for 2.3.4.

- Application source and UI: https://github.com/miniflux/v2/tree/2.3.4, Apache-2.0. Exact upstream LICENSE retained in LICENSE.upstream.txt; preserve its notices.
- Release: https://github.com/miniflux/v2/releases/tag/2.3.4.
- Official Docker Hub 2.3.4 index sha256:72e49f513a63104506aab98ba8cfc3a409d4fde23550a583dec07ec941f1e94e, linux/amd64 manifest sha256:ef6cf5a911b7276225d8e0e7a1077013a202b1d6a019526aaa250ad06942cbbc. Platform child selected explicitly.
- icon.svg is Miniflux's own logo, copied unmodified from https://raw.githubusercontent.com/miniflux/v2/2.3.7/internal/ui/static/bin/icon.svg (Apache-2.0, like the rest of the repository; 2026-11-24, unchanged at 2.3.7 on 2026-12-24).
- The screenshots are upstream's own pictures of the current interface with its demo feeds, copied unmodified from https://miniflux.app/images/overview.png and https://miniflux.app/images/feeds.png (2026-12-24). UI reuse follows Apache-2.0; upstream names identify the application without claiming endorsement.
- Exact asset hashes are in asset-provenance.json. Current test checkpoints remain separate from presentation imagery.

agents-guide.json was written by YouEye on 2026-12-31 from Miniflux's source (internal/api, internal/model) at
https://github.com/miniflux/v2/tree/2.3.7
(Apache-2.0): Miniflux has no API description to copy. The Market publishes a shortened form of it (docs/agents.md).
