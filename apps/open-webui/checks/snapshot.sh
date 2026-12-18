#!/usr/bin/env bash
# Open WebUI's data, read from its SQLite database: people and their sign-ins, chats and every message, folders, notes,
# memories, prompts, workspace tools and functions, knowledge bases and uploaded files, read column by column so that
# a migration that adds a column or renames one (0.14.0: chat.tasks -> chat.todos, memory.folder_id; 0.14.1: auth.active ->
# user.archived_at) keeps the same reading. Automations change shape in a migration (0.14.0 moves them to triggers and an action), the alembic head
# and the list of tables grow with new versions: shown, not compared. Never reads a password hash or an API key.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-$APP_ID
db=/app/backend/data/webui.db
tmp="/tmp/youeye-check-$APP_ID-$$-owui"
box "rm -rf $tmp && mkdir -p $tmp && $(pull "$c" "$db" "$tmp/db") && { $(pull "$c" "$db-wal" "$tmp/db-wal") 2>/dev/null; $(pull "$c" "$db-shm" "$tmp/db-shm") 2>/dev/null; true; }"
box "python3 -I - $tmp/db; rc=\$?; rm -rf $tmp; exit \$rc" <<'PY'
import hashlib, sqlite3, sys
c = sqlite3.connect(sys.argv[1])
tables = {r[0] for r in c.execute("select name from sqlite_master where type='table'")}

def h(rows):
    return hashlib.sha256("\n".join(sorted(repr(r) for r in rows)).encode()).hexdigest()[:16]

def read(label, table, columns):
    if table not in tables:
        print(label, "no table")
        return
    have = {r[1] for r in c.execute(f'pragma table_info("{table}")')}
    cols = [x for x in columns if x in have]
    rows = c.execute(f'select {", ".join(cols)} from "{table}"').fetchall()
    print(label, len(rows), h(rows))

read("users", "user", ["id", "email", "role", "name"])
# Whether a person may sign in: auth.active until 0.14.0; 0.14.1 drops it and archives those people instead
# (user.archived_at, migration b475faffe76a). Read as one flag so the reading stays the same across that migration.
if "auth" in tables:
    acols = {r[1] for r in c.execute('pragma table_info("auth")')}
    ucols = {r[1] for r in c.execute('pragma table_info("user")')} if "user" in tables else set()
    if "active" in acols:
        q = 'select id, email, coalesce(active, 1) != 0 from auth'
    elif "archived_at" in ucols:
        q = 'select a.id, a.email, u.archived_at is null from auth a left join "user" u on u.id = a.id'
    else:
        q = 'select id, email, 1 from auth'
    rows = [(i, e, bool(a)) for i, e, a in c.execute(q)]
    print("sign-ins", len(rows), h(rows))
else:
    print("sign-ins no table")
read("chats", "chat", ["id", "user_id", "title", "folder_id", "archived", "pinned"])
read("chat messages", "chat_message", ["id", "chat_id", "role", "parent_id", "content"])
read("folders", "folder", ["id", "user_id", "name", "parent_id"])
read("notes", "note", ["id", "user_id", "title", "data"])
read("memories", "memory", ["id", "user_id", "content"])
read("prompts", "prompt", ["command", "user_id", "content"])
read("tools", "tool", ["id", "user_id", "name", "content"])
read("functions", "function", ["id", "user_id", "name", "type", "content"])
read("knowledge bases", "knowledge", ["id", "user_id", "name"])
read("files", "file", ["id", "user_id", "filename", "hash"])
read("tags", "tag", ["id", "user_id", "name"])
read("channels", "channel", ["id", "name"])
read("groups", "group", ["id", "name"])
for t in ("automation", "calendar_event"):
    if t in tables:
        print("~", t, c.execute(f'select count(*) from "{t}"').fetchone()[0])
if "alembic_version" in tables:
    print("~ alembic", c.execute("select version_num from alembic_version").fetchone()[0])
print("~ tables", len(tables))
PY
