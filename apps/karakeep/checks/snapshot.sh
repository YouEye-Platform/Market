#!/usr/bin/env bash
# Karakeep's data: its SQLite database (__drizzle_migrations grows with a migration: shown, not compared) and the
# stored assets (screenshots, archives, uploads).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-karakeep-main /data/db.db __drizzle_migrations
files_snapshot app-karakeep-main /data/assets
