#!/usr/bin/env bash
# Fluxer's data: its own PostgreSQL (one table of rows, fluxer_kv, with the kind of row in table_name) and uploaded files.
# People, communities, channels and messages are hashed by their keys. Shown, not compared: sign-ins, read marks and
# whatever else Fluxer writes on its own or on every visit.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-fluxer
started=
if [ "$(box "incus list ^$c\$ -f csv -c s")" != RUNNING ]; then
  box "incus start $c"; started=1
  for _ in $(seq 90); do box "incus exec $c -- fluxerd health" >/dev/null 2>&1 && break; sleep 2; done
fi
q() { box "incus exec $c --env PGOPTIONS='-c default_transaction_read_only=on' -- fluxerd psql -- -X -q -At -F ' ' -v ON_ERROR_STOP=1"; }
q <<'SQL'
select table_name, count(*), md5(string_agg(row_key, E'\n' order by row_key collate "C")) from fluxer_kv
 where table_name in ('users','user_sso_identities','guilds','guild_members','guild_roles','channels','messages','relationships','private_channels')
 group by table_name order by table_name collate "C";
select 'message texts', count(*), md5(string_agg(row_key || ':' || coalesce(row_data->>'content',''), E'\n' order by row_key collate "C")) from fluxer_kv where table_name = 'messages';
select '~ ' || table_name, count(*) from fluxer_kv
 where table_name not in ('users','user_sso_identities','guilds','guild_members','guild_roles','channels','messages','relationships','private_channels')
 group by table_name order by table_name collate "C";
SQL
[ -n "$started" ] && box "incus stop $c"
exit 0
