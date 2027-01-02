#!/usr/bin/env bash
# ExcaliDash's data: its SQLite database, rows hashed per table. Shown, not compared: what it writes on its own or on every
# visit (sessions, last use of a key or an account, its settings, versions it throws away after 2 days, the migration list).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-excalidash-server /app/prisma/dev.db _prisma_migrations RefreshToken ApiKey AuditLog AuthIdentity \
  SystemConfig DrawingSnapshot
