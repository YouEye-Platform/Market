#!/usr/bin/env bash
# World Monitor after an update or a fresh install: the page asks for its public data with the cookie (see "The page behind
# the gate" in MAINTAINING.md), the first sources came in, and an agent's calls answer with something. About a minute, at
# most 8 on a fresh install.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
fail=0
for i in $(seq 48); do
  box "grep -aq '^first: done' /var/log/incus/app-$APP_ID-seeders/console.log" </dev/null && break
  sleep 10
done
box "python3 -I - $APP_ID" <<'PY' || fail=1
import json, subprocess, sys, urllib.error, urllib.request
app, bad = sys.argv[1], 0
out = lambda *a: subprocess.run(a, capture_output=True, text=True, stdin=subprocess.DEVNULL).stdout
key = json.loads(out('incus', 'query', f'/1.0/instances/app-{app}-main'))['config']['environment.WORLDMONITOR_VALID_KEYS']
ip = out('incus', 'list', f'app-{app}-main', '-f', 'csv', '-c', '4').split()[0]
names = out('incus', 'exec', f'app-{app}-main', '--', 'grep', '-rl', 'credentials:"omit"', '/usr/share/nginx/html/assets').split()
left = changed = 0
for name in names:
    page = urllib.request.urlopen(f'http://{ip}:8080/assets/' + name.rsplit('/', 1)[1], timeout=30).read().decode()
    left += page.count('credentials:"omit"'); changed += page.count('credentials:"same-origin"')
fine = bool(changed) and not left; bad |= not fine
print(('ok' if fine else 'FAIL') + f': requests of the page: {changed} with the cookie, {left} without, in {len(names)} files')
for path, field in (('news/v1/list-feed-digest?variant=full&lang=en', 'categories'), ('seismology/v1/list-earthquakes', 'earthquakes'),
                    ('natural/v1/list-natural-events', 'events'), ('market/v1/list-market-quotes', 'quotes'),
                    ('intelligence/v1/list-security-advisories', 'advisories'), ('prediction/v1/list-prediction-markets', 'markets'),
                    ('infrastructure/v1/get-bootstrap-data?keys=insights', 'data')):
    request = urllib.request.Request(f'http://{ip}:8080/api/{path}', headers={'X-WorldMonitor-Key': key})
    try:
        n = len(json.load(urllib.request.urlopen(request, timeout=60)).get(field) or [])
    except (OSError, ValueError) as error:
        n = 0; print(f'FAIL: {path}: {error}')
    print(('ok' if n else 'FAIL') + f': {path}: {n} {field}'); bad |= not n
sys.exit(bad)
PY
exit $fail
