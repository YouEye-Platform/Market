#!/usr/bin/env bash
# Paperless-AI's data: its SQLite database (accounts, keys, history, its own archive) and the files of its own archive.
# Shown, not compared: the applied migrations, small remembered values (last scan, last id), and what it writes by itself
# while it runs. The search index (index.db) and the downloaded models can be made again and aren't read.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-paperless-ai /app/data/paperless-ai.db schema_migrations kv usage documents notifications audit_log
# The folder comes with the first file of its own archive: with Paperless-ngx connected there is none.
if box 'incus exec app-paperless-ai -- test -d /app/data/library' </dev/null; then
  files_snapshot app-paperless-ai /app/data/library
else
  echo 'files none'
fi
