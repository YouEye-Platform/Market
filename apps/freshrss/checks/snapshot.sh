#!/usr/bin/env bash
# FreshRSS's data: one SQLite database and one settings file per person, in data/users/<name>/. FreshRSS fetches feeds
# every 30 minutes and at any page view, which adds articles and writes times and counts: so the number of articles is
# shown, not compared, and only what a person did is compared: feeds, categories, labels, and every article they read,
# starred or labelled. Settings and the installed extensions are compared as hashes (no value is printed).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
tmp="/tmp/youeye-check-$APP_ID-$$"
box "rm -rf $tmp && mkdir -p $tmp && $(pull app-freshrss /var/www/FreshRSS/data/users $tmp -r) && $(pull app-freshrss /var/www/FreshRSS/data/config.php $tmp/config.php)"
box "python3 -I - $tmp; rm -rf $tmp" <<'PY'
import hashlib, pathlib, sqlite3, sys
top = pathlib.Path(sys.argv[1])
short = lambda text: hashlib.sha256(text if isinstance(text, bytes) else text.encode()).hexdigest()[:16]
print("freshrss settings", short((top / "config.php").read_bytes()))
queries = {
    "categories": "select id, name, kind, attributes from category",
    "feeds": "select id, url, kind, category, name, website, priority, pathEntries, httpAuth, ttl from feed",
    "labels": "select id, name, attributes from tag",
    "labelled articles": "select t.name, e.id_feed, e.guid from entrytag x join tag t on t.id = x.id_tag join entry e on e.id = x.id_entry",
    "starred articles": "select id, id_feed, guid, title, link from entry where is_favorite = 1",
    "read articles": "select id, id_feed, guid, title, link from entry where is_read = 1",
}
for db in sorted(top.glob("users/*/db.sqlite")):
    who = db.parent.name
    c = sqlite3.connect(db)
    print(f"freshrss {who} settings", short((db.parent / "config.php").read_bytes()))
    print(f"~ freshrss {who} articles", c.execute("select count(*) from entry").fetchone()[0])
    for what, sql in queries.items():
        rows = c.execute(sql).fetchall()
        print(f"freshrss {who} {what} {len(rows)} {short(chr(10).join(sorted(map(repr, rows))))}")
    print(f"freshrss {who} integrity", c.execute("pragma integrity_check").fetchone()[0])
PY
