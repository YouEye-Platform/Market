# Maintaining Immich (`immich`)

## Upstream
- Project: https://github.com/immich-app/immich; images: `ghcr.io/immich-app/immich-server`, `immich-machine-learning` (OpenVINO build for Intel GPUs), `ghcr.io/immich-app/postgres` (PostgreSQL with VectorChord and pgvector) and `docker.io/valkey/valkey`, all built by upstream
- Versions: semver (`3.4.2`); ours is the upstream version plus `.N` for a YouEye rebuild of the same one. The next version must be above 3.4.2.8.
- Release notes: https://github.com/immich-app/immich/releases
- What upstream offers and what is wired: `integrations.yaml`

## Data that matters
- `/data`: uploaded photos and videos, thumbnails, encoded video
- Own PostgreSQL sidecar `postgres` (database `immich`, data in `/var/lib/postgresql/data`, `PGDATA` set to it because PostgreSQL 18's image defaults elsewhere); Valkey sidecar (cache, no data of value); machine-learning sidecar (`/cache` model cache)
- Checks: none beyond the generic checks (a snapshot would read the PostgreSQL tables: row counts and embedding hashes; 85 tables on 3.4.2.x)

## Updating
- The server and machine-learning versions must stay compatible; v3.4.1's OpenVINO machine learning answers the 3.4.2 server (Immich publishes no v3.4.2-openvino). Re-check when Immich publishes one.
- The image tag cannot sit beside the digest in the image line (Incus pulls with skopeo, which refuses both); the tag stays in the comment above `image:`.
- `database.engine_upgrade: dump-restore` (YouEye 0.6.22+) moved PostgreSQL 14 to 18 in 3.4.2.8: dump with the old engine, load into the new one. Any later engine change reuses it; the new image must carry the same extensions (VectorChord/pgvector), and its files must be at the sidecar's `data:` path. VectorChord 1.5.0 images exist but were not yet tested.
- Boxes older than YouEye 0.6.14 refuse in-place updates of an own PostgreSQL (`own-postgres-update-unsupported`).
- The machine learning uses the GPU image only with an Intel GPU and 6 GB RAM or more (OpenVINO peaks at about 2.3 GiB for smart search); on AMD it stays on the processor. `setup/gpu.yaml` sets ffmpeg `qsv` or `vaapi`.
- Sign-in with YouEye ID (`setup/sso.yaml`, claim `immich_role`); password login is off while it is on. The generated admin (`admin@youeye.local`) is kept for setup re-runs and recovery (`immich-admin enable-password-login`).

## Gotchas and past incidents
- 2026-11-20: 3.1.0 to 3.4.1 (88 to 104 migrations) and a forced rollback were tested to update in place on a YouEye 0.6.14 test box.
- 2026-12-03/04: PostgreSQL 14 to 18 and Valkey 9.2.1 tested with data on test boxes (85 tables and embeddings equal); the GPU came with 3.4.2.7 and without a GPU the machine learning stayed on the CPU image.
