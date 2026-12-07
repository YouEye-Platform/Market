#!/usr/bin/env bash
# Pingvin Share X's data: its SQLite database and the uploaded files. Config rows get a new updatedAt at every start,
# and _prisma_migrations grows with a migration: both are shown, not compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-pingvin-share /opt/app/backend/data/pingvin-share.db Config _prisma_migrations
files_snapshot app-pingvin-share /opt/app/backend/data/uploads
