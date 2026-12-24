#!/usr/bin/env bash
# Audiobookshelf's data, read from its SQLite database (/config/absdatabase.sqlite): people and what they may do,
# libraries and their folders, books, podcasts and episodes, authors, series, listening progress, bookmarks,
# collections, playlists, listening history, API keys and the sign-in settings; and the media files of the app's own
# folders. Read column by column, so a version that adds a column keeps the same reading. Never reads a password hash,
# a token, an API key or the sign-in client's secret.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-$APP_ID
db=/config/absdatabase.sqlite
tmp="/tmp/youeye-check-$APP_ID-$$-abs"
box "rm -rf $tmp && mkdir -p $tmp && $(pull "$c" "$db" "$tmp/db") && { $(pull "$c" "$db-wal" "$tmp/db-wal") 2>/dev/null; $(pull "$c" "$db-shm" "$tmp/db-shm") 2>/dev/null; true; }"
box "python3 -I - $tmp/db; rc=\$?; rm -rf $tmp; exit \$rc" <<'PY'
import hashlib, json, sqlite3, sys
c = sqlite3.connect(sys.argv[1])
tables = {r[0] for r in c.execute("select name from sqlite_master where type='table'")}

def h(rows):
    return hashlib.sha256("\n".join(sorted(repr(r) for r in rows)).encode()).hexdigest()[:16]

def read(label, table, columns):
    if table not in tables:
        print(label, "no table")
        return
    have = {r[1] for r in c.execute(f'pragma table_info("{table}")')}
    missing = [x for x in columns if x not in have]
    cols = ", ".join(f'"{x}"' for x in columns if x in have)
    rows = c.execute(f'select {cols} from "{table}"').fetchall()
    print(label, len(rows), h(rows), *(["columns gone:", *missing] if missing else []))

read("people", "users", ["id", "username", "email", "type", "isActive", "isLocked", "permissions", "bookmarks"])
rows = [(i, json.loads(e or "{}").get("authOpenIDSub")) for i, e in c.execute("select id, extraData from users")]
print("YouEye ID links", sum(1 for r in rows if r[1]), h(rows))
read("libraries", "libraries", ["id", "name", "mediaType", "icon", "provider", "settings"])
read("library folders", "libraryFolders", ["id", "path", "libraryId"])
read("library items", "libraryItems", ["id", "path", "relPath", "mediaId", "mediaType", "isMissing", "isInvalid", "title", "libraryId"])
read("books", "books", ["id", "title", "subtitle", "publishedYear", "publisher", "description", "language", "duration", "narrators", "tags", "genres", "chapters", "coverPath"])
read("podcasts", "podcasts", ["id", "title", "author", "feedURL", "autoDownloadEpisodes", "coverPath"])
read("podcast episodes", "podcastEpisodes", ["id", "title", "podcastId", "publishedAt"])
read("authors", "authors", ["id", "name", "libraryId"])
read("series", "series", ["id", "name", "libraryId"])
read("books of authors", "bookAuthors", ["bookId", "authorId"])
read("books of series", "bookSeries", ["bookId", "seriesId", "sequence"])
read("listening progress", "mediaProgresses", ["id", "userId", "mediaItemId", "duration", "currentTime", "isFinished", "ebookProgress"])
read("collections", "collections", ["id", "name", "libraryId"])
read("books of collections", "collectionBooks", ["collectionId", "bookId", "order"])
read("playlists", "playlists", ["id", "name", "userId", "libraryId"])
read("items of playlists", "playlistMediaItems", ["playlistId", "mediaItemId", "order"])
read("API keys", "apiKeys", ["id", "name", "userId", "isActive", "expiresAt"])
read("shares", "mediaItemShares", ["id", "slug", "mediaItemId", "userId"])
read("feeds", "feeds", ["id", "slug", "entityId"])
s = {k: json.loads(v) for k, v in c.execute("select key, value from settings")}.get("server-settings", {})
auth = sorted((k, str(v)) for k, v in s.items() if k.startswith("authOpenID") and k != "authOpenIDClientSecret")
print("sign-in settings", ",".join(sorted(s.get("authActiveAuthMethods") or [])), len(auth), h(auth))
print("~ version", s.get("version"))
for t in ("playbackSessions", "devices", "sessions"):
    if t in tables:
        print("~", t, c.execute(f'select count(*) from "{t}"').fetchone()[0])
print("~ tables", len(tables))
PY
for f in /audiobooks /podcasts; do files_snapshot "$c" "$f"; done
