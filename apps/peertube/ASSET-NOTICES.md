# PeerTube presentation and source notices

- Unmodified upstream container: `docker.io/chocobozzz/peertube:v9.0.1`, built from the [source at v9.0.1](https://github.com/Chocobozzz/PeerTube/tree/v9.0.1), AGPL-3.0. The exact upstream LICENSE is in `LICENSE.upstream.txt`; preserve its notices.
- The sign-in plugin `peertube-plugin-auth-openid-connect` (AGPL-3.0, by PeerTube's author) is not in this repository: PeerTube downloads it from npm. Its source is in the [official plugins](https://framagit.org/framasoft/peertube/official-plugins).
- `icon.svg` is PeerTube's own logo, copied byte for byte at v9.0.1. The screenshots are from the project's website and documentation, copied byte for byte. They are used only to identify the app, without claiming endorsement by Framasoft.
- Exact sources and asset hashes are recorded in `asset-provenance.json`.
- `agents-guide.json` is PeerTube's own API description, from <https://raw.githubusercontent.com/Chocobozzz/PeerTube/v9.0.1/support/doc/api/openapi.yaml> (AGPL-3.0, like the rest of the repository). Changed by YouEye on 2026-12-31: turned into JSON; a plainer summary was put before the makers' text; the calls agents may never make or don't need, uploads, the fields for who may see a video, and the answers' shapes were left out. The Market publishes a shortened form of it (docs/agents.md).
