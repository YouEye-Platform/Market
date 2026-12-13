#!/usr/bin/env bash
# LocalAI's data: the installed models (each model's YAML config in /models, by name and hash, and the model files by
# name and size), the installed backends (by folder), and the accounts database /data/database.db with its WAL (users with their
# role and status, API keys, chats and their entries counted). Read from the volumes, so the app may be stopped.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-$APP_ID
tmp="/tmp/youeye-check-$APP_ID-$$-localai"
box "rm -rf $tmp && mkdir -p $tmp && $(pull "$c" /models "$tmp" -r) >/dev/null 2>&1; \
  mkdir -p $tmp/data && $(pull "$c" /data/database.db "$tmp/data/database.db") >/dev/null 2>&1; \
  $(pull "$c" /data/database.db-wal "$tmp/data/database.db-wal") >/dev/null 2>&1; \
  $(pull "$c" /data/database.db-shm "$tmp/data/database.db-shm") >/dev/null 2>&1; \
  $(pull "$c" /backends "$tmp" -r) >/dev/null 2>&1; true"
box "python3 -I - $tmp; rc=\$?; rm -rf $tmp; exit \$rc" <<'PY'
import hashlib, os, sqlite3, sys
root = sys.argv[1]
models = os.path.join(root, "models")
files = []
for dirpath, _, names in os.walk(models):
    for name in names:
        path = os.path.join(dirpath, name)
        rel = os.path.relpath(path, models)
        if name.endswith((".yaml", ".yml")):
            files.append((rel, hashlib.sha256(open(path, "rb").read()).hexdigest()[:16]))
        elif not name.startswith("."):
            files.append((rel, os.path.getsize(path)))
print("model files", len(files))
for rel, value in sorted(files):
    print("model", rel, value)
backends = os.path.join(root, "backends")
names = sorted(n for n in os.listdir(backends) if not n.startswith(".")) if os.path.isdir(backends) else []
print("backends", len(names), " ".join(names))
db = os.path.join(root, "data", "database.db")
if os.path.exists(db):
    con = sqlite3.connect(db)
    tables = {r[0] for r in con.execute("select name from sqlite_master where type='table'")}
    if "users" in tables:
        rows = sorted(con.execute("select email, provider, role, status from users").fetchall())
        print("users", len(rows), hashlib.sha256(repr(rows).encode()).hexdigest()[:16])
    for t in ("user_api_keys", "api_keys", "studio_chats", "studio_entries"):
        if t in tables:
            print("table", t, con.execute(f"select count(*) from {t}").fetchone()[0])
    for t in sorted(tables):
        if "session" in t:
            print("~ table", t, con.execute(f"select count(*) from {t}").fetchone()[0])
else:
    print("database missing")
PY
