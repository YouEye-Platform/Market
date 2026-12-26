#!/usr/bin/env bash
# Home Assistant's data, read from /config: what the household set up in .storage (people's accounts and their groups,
# integrations and the ones YouEye's connections made, areas, devices, the HTTP proxy trust, dashboards), the YAML files and the recorder database. The
# .storage files change at every start (tokens, timestamps, restore state), so they are read field by field, not
# hashed. Entities and the recorder's history grow as the app runs (an update may add entities): shown, not compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-$APP_ID
tmp="/tmp/youeye-check-$APP_ID-$$-ha"
box "rm -rf $tmp && mkdir -p $tmp/config && $(pull "$c" /config/.storage "$tmp/config" -r) >/dev/null \
  && for f in .youeye-links.json configuration.yaml automations.yaml scripts.yaml scenes.yaml home-assistant_v2.db home-assistant_v2.db-wal; do \
       $(pull "$c" "/config/\$f" "$tmp/config/\$f") >/dev/null 2>&1 || true; done"
box "python3 -I - $tmp/config; rc=\$?; rm -rf $tmp; exit \$rc" <<'PY'
import hashlib, json, os, sqlite3, sys
root = sys.argv[1]
store = os.path.join(root, ".storage")
if not os.path.isdir(store):
    sys.exit("no /config/.storage")

def data(name):
    path = os.path.join(store, name)
    return json.load(open(path))["data"] if os.path.exists(path) else None

def h(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()[:16]

auth = data("auth") or {"users": []}
users = sorted((u.get("name") or "", bool(u.get("is_owner")), bool(u.get("is_active")), sorted(u.get("group_ids", [])))
               for u in auth["users"] if not u.get("system_generated"))
print("users", len(users), h(users))
logins = data("auth_provider.homeassistant") or {"users": []}
print("local logins", len(logins["users"]), h(sorted(u["username"] for u in logins["users"])))
entries = data("core.config_entries") or {"entries": []}
print("config entries", len(entries["entries"]),
      h(sorted((e["domain"], e.get("title"), e.get("disabled_by")) for e in entries["entries"])))
for e in entries["entries"]:
    if e["domain"] == "mqtt":
        print("mqtt broker", e["data"].get("broker"), e["data"].get("port"))
links = os.path.join(root, ".youeye-links.json")
if os.path.exists(links):
    there = {e["entry_id"] for e in entries["entries"]}
    for peer, link in sorted(json.load(open(links)).items()):
        print("connected app", peer, link.get("domain"), "present" if link.get("entry_id") in there else "missing")
areas = data("core.area_registry") or {"areas": []}
print("areas", len(areas["areas"]), h(sorted(a["name"] for a in areas["areas"])))
floors = data("core.floor_registry") or {"floors": []}
print("floors", len(floors["floors"]), h(sorted(f["name"] for f in floors["floors"])))
devices = data("core.device_registry") or {"devices": []}
print("devices", len(devices["devices"]), h(sorted((d.get("name"), d.get("area_id")) for d in devices["devices"])))
entities = data("core.entity_registry") or {"entities": []}
print("~ entities", len(entities["entities"]))
people = data("person") or {"items": []}
print("people", len(people.get("items", [])), h(sorted(p["name"] for p in people.get("items", []))))
dashboards = data("lovelace_dashboards") or {"items": []}
print("dashboards", len(dashboards["items"]), h(sorted(d.get("url_path") for d in dashboards["items"])))
http = data("http") or {}
print("http trusted proxies", h({k: (http.get(k) or {}).get("trusted_proxies") for k in ("stable", "pending")}))
for name in ("configuration.yaml", "automations.yaml", "scripts.yaml", "scenes.yaml"):
    path = os.path.join(root, name)
    print("file", name, hashlib.sha256(open(path, "rb").read()).hexdigest()[:16] if os.path.exists(path) else "missing")
db = os.path.join(root, "home-assistant_v2.db")
if os.path.exists(db):
    con = sqlite3.connect(db)
    print("~ recorder schema", con.execute("select max(schema_version) from schema_changes").fetchone()[0])
    for t in ("states", "events", "statistics"):
        print("~ recorder", t, con.execute(f"select count(*) from {t}").fetchone()[0])
else:
    print("~ recorder none")
PY
