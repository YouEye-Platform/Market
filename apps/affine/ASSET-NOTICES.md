# AFFiNE presentation and source notices

Reviewed 2027-01-02 for 0.27.5.

- Application source: https://github.com/toeverything/AFFiNE/tree/v0.27.5. MIT (LICENSE-MIT there) for everything outside packages/backend/server and packages/common/native, which carry the "AFFiNE Enterprise Edition (EE) license" (packages/backend/server/LICENSE). Its README offers the self-hosted Community Edition free of charge. YouEye runs the official image unmodified and unlocks nothing that upstream sells.
- Official image: ghcr.io/toeverything/affine:0.27.5, index sha256:972600b96043648d6ddc5587298d18ad020507c969c779475877157567d0c687 (linux/amd64, linux/arm64, linux/arm/v7). Database: docker.io/pgvector/pgvector:1.0.0-pg18-trixie. Jobs and cache: docker.io/valkey/valkey:9.2.2.
- icon.png is AFFiNE's own app icon, copied unmodified from packages/frontend/apps/electron/resources/icons. It identifies the unmodified application and claims no endorsement.
- The screenshots are AFFiNE's own, copied unmodified from its website, https://affine.pro. The people and contents in them are invented.
- "AFFiNE" and its logo belong to Toeverything Pte. Ltd. and are used here only to name the application.
- Exact asset hashes are in asset-provenance.json.
