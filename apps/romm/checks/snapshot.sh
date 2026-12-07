#!/usr/bin/env bash
# RomM's data: its database on the shared PostgreSQL (alembic_version moves with a migration and audit_events with every sign-in: shown, not compared),
# the ROM library and the uploaded assets (saves, states, covers).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot romm alembic_version audit_events
files_snapshot app-romm /romm/library
files_snapshot app-romm /romm/assets
