#!/usr/bin/env bash
# Immich's data: its own PostgreSQL sidecar (app-immich-postgres, database immich, read-only transaction) and the
# uploaded originals' list. Every table's row count is compared; the data that matters is hashed by column:
# assets (checksum and path), smart-search and face embeddings, faces and their people, albums. Sessions, migration
# records, system metadata and the extension versions change with an update or a sign-in: shown, not compared.
# With the app stopped, the database container is started for the reading and stopped again.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-immich-postgres
started=
if [ "$(box "incus list $c -f csv -c s")" != RUNNING ]; then
  box "incus start $c"; started=1
  for _ in $(seq 60); do box "incus exec $c -- pg_isready -q -U immich -d immich" >/dev/null 2>&1 && break; sleep 2; done
fi
q() { box "incus exec $c --env PGOPTIONS='-c default_transaction_read_only=on' -- psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U immich -d immich"; }
SHOWN=" session session_sync_checkpoint kysely_migrations kysely_migrations_lock migration_overrides system_metadata version_history asset_job_status futo_backups_kysely_migrations futo_backups_kysely_migrations_lock futo_backups_local_metrics "
tables=$(echo "select tablename from pg_tables where schemaname='public' order by tablename collate \"C\";" | q)
{
  echo "select '~ extension ' || extname || ' ' || extversion from pg_extension order by 1;"
  echo "select 'tables ' || count(*) from pg_tables where schemaname='public';"
  for t in $tables; do
    if [[ "$SHOWN" == *" $t "* ]]; then echo "select '~ rows $t', count(*) from public.\"$t\";"
    else echo "select 'rows $t', count(*) from public.\"$t\";"; fi
  done
  h() { echo "select 'hash $1', count(*), coalesce(md5(string_agg($2, E'\n' order by $2 collate \"C\")), md5('')) from public.\"$1\";"; }
  h asset "id::text||':'||encode(checksum,'hex')||':'||\"originalPath\""
  h smart_search "\"assetId\"::text||':'||embedding::text"
  h face_search "\"faceId\"::text||':'||embedding::text"
  h asset_face "id::text||':'||\"assetId\"::text||':'||coalesce(\"personGroupId\"::text,'')"
  h person "\"personGroupId\"::text||':'||coalesce(name,'')||':'||\"isHidden\"::text"
  h person_group "id::text||':'||coalesce(\"clusterGroupId\"::text,'')"
  h album "id::text||':'||\"albumName\""
  h album_asset "\"albumId\"::text||':'||\"assetId\"::text"
} | q
[ -n "$started" ] && box "incus stop $c" || true
