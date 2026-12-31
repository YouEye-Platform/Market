# changedetection.io presentation and source notices

Reviewed 2026-11-24 for 0.70.4; re-checked 2026-12-01 for 0.71.1 (screenshots, LICENSE and NOTICE byte-identical at the new tag) and 2026-12-11 for 0.71.2 (screenshots and LICENSE byte-identical; NOTICE now also names the interface fonts, Hanken Grotesk and Noto Sans Arabic, under the SIL Open Font License 1.1, and NOTICE.upstream.txt is the new copy). Re-checked 2026-12-17 for 0.71.4 and 2026-12-24 for 0.71.5 (screenshots, LICENSE and NOTICE are byte-identical).

- Application source and UI: https://github.com/dgtlmoon/changedetection.io/tree/0.71.5 (commit 380a00902232d92cf23dd8bf765581f47eb60e2b), Apache-2.0. Exact upstream LICENSE and NOTICE retained in LICENSE.upstream.txt and NOTICE.upstream.txt; preserve their notices.
- Release: https://github.com/dgtlmoon/changedetection.io/releases/tag/0.71.5.
- Official image ghcr.io/dgtlmoon/changedetection.io:0.71.5, index sha256:ec6510a6f983c9e472f88ab063c2b74b50d498b39ca57d0a1dd9c6051222b9be (linux/amd64, linux/arm64, linux/arm/v7, linux/arm/v8).
- icon.svg is an original illustration authored for the Market on 2026-11-24 and dedicated under CC0-1.0. No upstream logo copied: upstream's NOTICE says "The changedetection.io name, logo and other brand assets are not licensed under Apache-2.0 … copyright in the brand assets is reserved", so the listing uses a neutral mark. The name changedetection.io identifies the product without claiming endorsement.
- Screenshots are copied unmodified from the repository at tag 0.71.5 (docs/screenshot.png, docs/web-page-change-conditions.png), Apache-2.0. The app's own small "CD IO" wordmark appears in the corner of the watch list as the app shows it.
- Exact asset hashes are in asset-provenance.json.

agents-guide.json is changedetection.io's own API description, from
https://raw.githubusercontent.com/dgtlmoon/changedetection.io/0.71.5/docs/api-spec.yaml
(Apache-2.0, like the rest of the repository). Changed by YouEye on 2026-12-31: turned from YAML into JSON; the calls
and query values an agent can't use were left out (import, the full guide, the site icon, and check again, pause or
mute as a query value); summaries and descriptions of the common calls were rewritten or added. The Market publishes a
shortened form of it (docs/agents.md).
