# Sure presentation and source notices

Reviewed 2027-01-02 for 2026.12.31.

- Application source: https://github.com/we-promise/sure/tree/v2026.12.31, AGPL-3.0 (LICENSE there). YouEye runs the official image unmodified.
- Official image: ghcr.io/we-promise/sure:2026.12.31, index sha256:484791fa7d923979eeb058e67ff00a8b5a294f8b543ff12f7570b358dd700fe5 (linux/amd64, linux/arm64). Database: docker.io/pgvector/pgvector:1.0.0-pg18-trixie. Jobs and cache: docker.io/valkey/valkey:9.2.2.
- icon.svg is Sure's own logo, copied unmodified from app/assets/images/logomark-color.svg. It identifies the unmodified application and claims no endorsement.
- The screenshots are Sure's own, copied unmodified from docs/screenshots. The person and the finances in them are invented.
- Sure is a fork of Maybe Finance. "Maybe" and its logo are trademarks of Maybe Finance, Inc.; the listing names it only to say where Sure comes from.
- Exact asset hashes are in asset-provenance.json.

agents-guide.json was made by YouEye on 2027-01-02 from Sure's API description at the tag we ship,
https://github.com/we-promise/sure/blob/v2026.12.31/docs/api/openapi.yaml (AGPL-3.0, as above), with everyday
words added to its calls. The Market publishes a shortened form of it (docs/agents.md).
