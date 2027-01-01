# BookOrbit presentation and source notices

Reviewed 2027-01-02 for 3.14.0.

- Application source: https://github.com/bookorbit/bookorbit/tree/v3.14.0, AGPL-3.0-only with additional terms. The exact upstream texts are in LICENSE.upstream.txt, NOTICE.upstream.txt and ADDITIONAL_TERMS.upstream.md. YouEye runs the official images unmodified; "Powered by BookOrbit" and its legal notices stay where BookOrbit shows them.
- Official images: ghcr.io/bookorbit/bookorbit:3.14.0, index sha256:7311c33f36776d505b85e865b7a79e34590bfc9bdba1c02e2b87ee817ea067e4, and ghcr.io/bookorbit/bookorbit-read-aloud-worker:3.14.0, index sha256:3bdd1e8d3caf81c0833430b3807f863c626c7573921f769c949e69b93c4389c3 (both linux/amd64, linux/arm64). Database: docker.io/pgvector/pgvector:1.0.0-pg18-trixie, index sha256:63e9cea029fb69c2afb405eadc3e39e40d0619028d7745d203c04fd3352d3f2d.
- icon.svg is BookOrbit's own app icon, copied unmodified from client/public/pwa-icon-source.svg. It identifies the unmodified application and claims no endorsement.
- The screenshots are the curator's own captures of the unmodified application: upstream's pictures show covers of books still in copyright. Every book in them is in the public domain and comes from Project Gutenberg.
- Exact asset hashes are in asset-provenance.json.

agents-guide.json was written by YouEye on 2027-01-02 from BookOrbit's source at the tag we ship,
https://github.com/bookorbit/bookorbit/tree/v3.14.0/server/src (AGPL-3.0-only, as above). BookOrbit's own API
description is off unless a developer turns it on, and has no everyday words. The Market publishes a shortened form of it (docs/agents.md).
