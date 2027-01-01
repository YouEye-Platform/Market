#!/usr/bin/env bash
# BookOrbit's data: its PostgreSQL sidecar (every table's rows hashed) and the files it keeps. Shown, not compared: what
# BookOrbit writes on its own or on every visit, and what YouEye sets before a start.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-bookorbit-postgres
started=
if [ "$(box "incus list $c -f csv -c s")" != RUNNING ]; then
  box "incus start $c"; started=1
  for _ in $(seq 60); do box "incus exec $c -- pg_isready -q -U bookorbit -d bookorbit" >/dev/null 2>&1 && break; sleep 2; done
fi
q() { box "incus exec $c --env PGOPTIONS='-c default_transaction_read_only=on' -- psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U bookorbit -d bookorbit"; }
SHOWN=" auth_sessions refresh_tokens oidc_sessions app_settings ai_connections tts_providers email_providers api_keys users audit_logs audit_log notifications metadata_cache "
tables=$(echo "select tablename from pg_tables where schemaname='public' order by tablename collate \"C\";" | q)
{
  echo "select '~ tables ' || count(*) from pg_tables where schemaname='public';"
  for t in $tables; do
    if [[ "$SHOWN" == *" $t "* ]]; then echo "select '~ $t', count(*) from public.\"$t\";"
    else echo "select case when count(*) = 0 then '~ ' else '' end || '$t', count(*), md5(string_agg(x::text, E'\n' order by x::text collate \"C\")) from public.\"$t\" x;"; fi
  done
  echo "select 'people', count(*), md5(string_agg(id || ':' || username || ':' || coalesce(email, ''), E'\n' order by id)) from public.users;"
} | q
[ -n "$started" ] && box "incus stop $c"
files_snapshot app-bookorbit-main /library/added
files_snapshot app-bookorbit-main /data/covers
