#!/usr/bin/env bash
# CLIProxyAPI's data: config.yaml read as settings (services, whether a key is set, how many client keys, the server's
# id; never a key), and the sign-in files hashed. kv.db is a cache with leases that the server rewrites: shown, not
# compared. Logs (auths/logs) are left out. The management page's hash changes with a new page version: shown, not compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
C=app-cliproxyapi-gateway
tmp="/tmp/youeye-check-$APP_ID-$$"
box "rm -rf $tmp && mkdir -p $tmp && $(pull app-cliproxyapi-gateway /data/config.yaml $tmp/config.yaml) >/dev/null && python3 -I - $tmp/config.yaml; rc=\$?; rm -rf $tmp; exit \$rc" <<'PY'
import hashlib, re, sys
# No YAML module on a box: the file line by line, values of keys and tokens replaced by a short hash.
for line in open(sys.argv[1]):
    line = line.rstrip()
    if not line.strip() or line.lstrip().startswith("#"): continue
    m = re.match(r'^(\s*(?:- )?)(["\']?[\w.-]+["\']?\s*:\s*)?(.*)$', line)
    lead, name, value = m.group(1), m.group(2) or "", m.group(3).strip().strip("\"'")
    if value and (not name or re.search(r"key|token|secret|password|proxy-url", name, re.I)):
        value = "#" + hashlib.sha256(value.encode()).hexdigest()[:12]
    print("config", lead + name + value)
PY
files_snapshot app-cliproxyapi-gateway /data/auths -not -name "'kv.db*'" -not -path "'./logs/*'"
box "incus exec app-cliproxyapi-main -- sha256sum /srv/page/management.html 2>/dev/null | cut -c1-16" | sed 's/^/~ page /'
