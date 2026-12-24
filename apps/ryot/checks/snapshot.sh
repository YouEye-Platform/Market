#!/usr/bin/env bash
# Ryot's data: its database on the shared PostgreSQL. Shown, not compared: application_cache (sessions, cached answers),
# the exercise library and everything about the works themselves (metadata, genres, people: Ryot fetches them again when
# a page opens), daily_user_activity (recalculated) and seaql_migrations.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot ryot application_cache exercise metadata metadata_group person entity_translation calendar_event genre \
  metadata_to_genre metadata_to_metadata metadata_to_metadata_group metadata_to_person metadata_group_to_person \
  daily_user_activity seaql_migrations user user_to_entity
# People and their links to works, without the columns that move by themselves (last sign-in, Ryot's "refresh me" flag).
echo "select 'people', count(*), md5(string_agg((to_jsonb(x) - 'last_login_on')::text, E'\n' order by id)) from \"user\" x;
select 'their entries', count(*), md5(string_agg((to_jsonb(x) - 'needs_to_be_updated' - 'last_updated_on')::text, E'\n' order by id)) from user_to_entity x;" |
  box "incus exec youeye-postgres --user 70 --group 70 --env PGOPTIONS='-c default_transaction_read_only=on' -- psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U youeye -d ryot"
