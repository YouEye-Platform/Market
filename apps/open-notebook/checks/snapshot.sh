#!/usr/bin/env bash
# Open Notebook's data: every table of its SurrealDB sidecar (rows counted and hashed) and the files it keeps. Shown, not
# compared: what the app writes by itself (jobs, its migrations, what was opened last) and YouEye AI's settings.
# The database has no shell, so it is read from the app's container with the app's own code.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
main=app-open-notebook-main
started=
for c in app-open-notebook-database $main; do
  [ "$(box "incus list ^$c\$ -f csv -c s")" = RUNNING ] || { box "incus start $c"; started="$c $started"; }
done
for _ in $(seq 90); do box "incus exec $main -- curl -fsS -o /dev/null http://127.0.0.1:5055/health" 2>/dev/null && break; sleep 2; done
box "incus exec $main -- /app/.venv/bin/python -" <<'PY'
import asyncio, hashlib, json, sys
sys.path.insert(0, '/app')
from open_notebook.database.repository import repo_query
SHOWN = {'command', '_sbl_migrations', 'credential', 'model', 'open_notebook', 'episode_profile', 'speaker_profile'}
async def main():
    info = (await repo_query('INFO FOR DB'))
    info = info[0] if isinstance(info, list) else info
    tables = sorted(info['tables'])
    print('~ tables', len(tables))
    for t in tables:
        rows = await repo_query(f'SELECT * FROM {t}')
        for r in rows:
            r.pop('last_viewed_at', None)
        text = '\n'.join(sorted(json.dumps(r, default=str, sort_keys=True) for r in rows))
        mark = '~ ' if t in SHOWN or not rows else ''
        print(mark + t, len(rows), '' if t in SHOWN else hashlib.sha256(text.encode()).hexdigest()[:16])
asyncio.run(main())
PY
files_snapshot "$main" /app/data -not -path "'./.cache/*'" -not -path "'./youeye/*'" -not -path "'./sqlite-db/*'"
for c in $started; do box "incus stop $c"; done
