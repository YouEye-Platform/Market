#!/usr/bin/env bash
# Fizzy's data: its main SQLite database (rows hashed per table) and the uploaded files. Shown, not compared: the
# migrations (grow with an update). The other databases in the folder are cache, jobs and live updates.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-fizzy /rails/storage/production.sqlite3 schema_migrations ar_internal_metadata
files_snapshot app-fizzy /rails/storage/production/files
