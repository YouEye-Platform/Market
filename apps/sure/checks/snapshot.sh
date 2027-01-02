#!/usr/bin/env bash
# Sure's data: its PostgreSQL sidecar (every table's rows hashed) and the files it keeps. Shown, not compared: what Sure
# writes on its own (prices, syncs, balances worked out again each night) or on every visit.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-sure-postgres
started=
if [ "$(box "incus list $c -f csv -c s")" != RUNNING ]; then
  box "incus start $c"; started=1
  for _ in $(seq 60); do box "incus exec $c -- pg_isready -q -U sure -d sure" >/dev/null 2>&1 && break; sleep 2; done
fi
q() { box "incus exec $c --env PGOPTIONS='-c default_transaction_read_only=on' -- psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U sure -d sure"; }
SHOWN=" ar_internal_metadata schema_migrations sessions api_keys users families accounts oidc_identities sso_audit_logs syncs balances holdings exchange_rates security_prices securities insights settings vector_store_chunks "
tables=$(echo "select tablename from pg_tables where schemaname='public' order by tablename collate \"C\";" | q)
{
  echo "select '~ tables ' || count(*) from pg_tables where schemaname='public';"
  for t in $tables; do
    if [[ "$SHOWN" == *" $t "* ]]; then echo "select '~ $t', count(*) from public.\"$t\";"
    else echo "select case when count(*) = 0 then '~ ' else '' end || '$t', count(*), md5(string_agg(x::text, E'\n' order by x::text collate \"C\")) from public.\"$t\" x;"; fi
  done
  echo "select 'people', count(*), md5(string_agg(id || ':' || family_id || ':' || email, E'\n' order by id)) from public.users;"
  echo "select 'accounts kept', count(*), md5(string_agg(id || ':' || name || ':' || accountable_type || ':' || coalesce(currency, ''), E'\n' order by id)) from public.accounts;"
} | q
[ -n "$started" ] && box "incus stop $c"
# Not Sure's version stamp and YouEye's scripts: an update rewrites both.
files_snapshot app-sure-main /rails/storage -not -name .sure-runtime -not -path "'./youeye/*'"
