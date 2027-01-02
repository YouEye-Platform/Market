#!/usr/bin/env bash
# AFFiNE's data: its PostgreSQL sidecar (every table's rows hashed), uploaded files and the private key. Shown, not
# compared: what AFFiNE writes on its own or on every visit.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-affine-postgres
started=
if [ "$(box "incus list $c -f csv -c s")" != RUNNING ]; then
  box "incus start $c"; started=1
  for _ in $(seq 60); do box "incus exec $c -- pg_isready -q -U affine -d affine" >/dev/null 2>&1 && break; sleep 2; done
fi
q() { box "incus exec $c --env PGOPTIONS='-c default_transaction_read_only=on' -- psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U affine -d affine"; }
KEPT=" users user_connected_accounts user_features workspaces workspace_members workspace_pages doc_grants blobs comments replies ai_workspace_byok_configs "
tables=$(echo "select tablename from pg_tables where schemaname='public' order by tablename collate \"C\";" | q)
{
  for t in $tables; do
    if [[ "$KEPT" == *" $t "* ]]; then echo "select '$t', count(*) from public.\"$t\";"
    else echo "select '~ $t', count(*) from public.\"$t\";"; fi
  done
  echo "select 'people', count(*), md5(string_agg(id || ':' || email, E'\n' order by id)) from public.users;"
  # A page is its last snapshot with the changes that were not merged into it yet.
  echo "select 'pages', count(*), md5(string_agg(workspace_id || ':' || guid, E'\n' order by workspace_id, guid)) from (select workspace_id, guid from public.snapshots union select workspace_id, guid from public.updates) p;"
} | q
[ -n "$started" ] && box "incus stop $c"
files_snapshot app-affine-main /root/.affine/storage
files_snapshot app-affine-main /root/.affine/config -name private.key
