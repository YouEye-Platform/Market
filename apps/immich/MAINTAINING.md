# Maintaining Immich (`immich`)

## Upstream
- Project: https://github.com/immich-app/immich; images: `ghcr.io/immich-app/immich-server`, `immich-machine-learning` (OpenVINO build for Intel GPUs), `ghcr.io/immich-app/postgres` (PostgreSQL with VectorChord and pgvector) and `docker.io/valkey/valkey`, all built by upstream
- Versions: semver (`3.4.3`); ours is the upstream version plus `.N` for a YouEye rebuild of the same one.
- Release notes: https://github.com/immich-app/immich/releases
- What upstream offers and what is wired: `integrations.yaml`

## Data that matters
- `/data`: uploaded photos and videos, thumbnails, encoded video
- Own PostgreSQL sidecar `postgres` (database `immich`, data in `/var/lib/postgresql/data`, `PGDATA` set to it because PostgreSQL 18's image defaults elsewhere); Valkey sidecar (cache, no data of value); machine-learning sidecar (`/cache` model cache)
- Checks: `checks/snapshot.sh` (the database sidecar, read-only: every table's row count; hashes of assets, smart-search and face embeddings, faces, people, albums; sessions, migration records and extension versions shown only). It starts the database container for the reading when the app is stopped.

## Updating
- Check the server, processor and OpenVINO tags separately. Immich omitted v3.4.2-openvino, so that release used v3.4.1-openvino. All three images are available at v3.4.3.
- The image tag cannot sit beside the digest in the image line (Incus pulls with skopeo, which refuses both); the tag stays in the comment above `image:`.
- `database.engine_upgrade: dump-restore` (YouEye 0.6.22+) moved PostgreSQL 14 to 18 in 3.4.2.8: dump with the old engine, load into the new one. Any later database image change reuses it, also within the same PostgreSQL major (3.4.2.9: VectorChord 1.1.1 → 1.5.0): an update keeps the own database's exact image unless `engine_upgrade` is declared, so a new extension version moves by dump and restore, not by Immich's own `ALTER EXTENSION … UPDATE` at start. The restore creates each extension at the new image's default version. The new image must carry the same extensions (VectorChord/pgvector), and its files must be at the sidecar's `data:` path. Immich accepts VectorChord `>=0.3 <2` (`VECTORCHORD_VERSION_RANGE`, server/src/constants.ts) and refuses a downgrade of an installed extension, so the way back is the update's volume snapshot.
- Boxes older than YouEye 0.6.14 refuse in-place updates of an own PostgreSQL (`own-postgres-update-unsupported`).
- The machine learning uses the GPU image only with an Intel GPU and 6 GB RAM or more (OpenVINO peaks at about 2.3 GiB for smart search); on AMD it stays on the processor. `setup/gpu.yaml` sets ffmpeg `qsv` or `vaapi`.
- Sign-in with YouEye ID (`setup/sso.yaml`, claim `immich_role`); password login is off while it is on. The generated admin (`admin@youeye.local`) is kept for setup re-runs and recovery (`immich-admin enable-password-login`).
- Per-person keys (`setup/api-user.yaml`, YouEye 0.11.0): Immich makes API keys only for the signed-in person, so the recipe inserts the key into the `api_key` table itself (a random key, stored as raw SHA-256 bytes, permission `all`, name `YouEye`), finding the person by `user."oauthId"` = their YouEye ID subject. On every update check that `server/src/services/api-key.service.ts` (`create`), `crypto.repository.ts` (`hashSha256`, raw digest) and the `api_key` columns (name, key bytea, userId, permissions varchar[]) are unchanged; then make a key on the lived-in box and read `/api/users/me` with it. If they changed, fix the SQL: until then the recipe fails and people paste a key (the hint).

## Gotchas and past incidents
- 2026-11-20: 3.1.0 to 3.4.1 (88 to 104 migrations) and a forced rollback were tested to update in place on a YouEye 0.6.14 test box.
- 2026-12-03/04: PostgreSQL 14 to 18 and Valkey 9.2.1 tested with data on test boxes (85 tables and embeddings equal); the GPU came with 3.4.2.7 and without a GPU the machine learning stayed on the CPU image.
- 2026-12-08: 3.4.2.9 moved the database image to VectorChord 1.5.0 by dump and restore (same PostgreSQL 18). Tested with 306 photos (faces, people, smart search, OCR): a forced failure after the move rolled back to 1.1.1 with every hash equal, the real update kept every row and embedding, and the smart-search order did not change. A first install on a 3 GB box with no images cached took about 14 min (mostly image pulls) and nearly ran out of memory during Immich's first start (map data import, machine learning); `setup/install.yaml` waits on `/api/server/config` before the admin sign-up because each setup request has 30 s and the format has no retry.
- 2026-12-09: Valkey 9.2.1 → 9.2.2 as 3.4.2.10 (a security patch of the same line). Valkey has no `data:` volume here (job queue only), so a Valkey patch converts nothing; the update is checked with `checks/snapshot.sh` before and after.
- 2026-12-16: 3.4.3 fixes a critical vulnerability in file-upload metadata handling. The server and both machine-learning images move together. There is no database migration.
- 2026-12-21: per-person keys (3.4.3.1, test lane until YouEye 0.11.0): the SQL route proven on 3.4.3 with tester/tester2 (each key's `/api/users/me` is its person, albums and smart search only theirs; a re-run replaces the old key, which then answers 401; a subject without an Immich user fails with the sign-in-first message). psql reads `:'sub'` only in `-f` files, never in `-c`; `-q` keeps `BEGIN`/`COMMIT` out of the output.
