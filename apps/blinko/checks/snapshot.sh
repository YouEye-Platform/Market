#!/usr/bin/env bash
# Blinko's data: its database on the shared PostgreSQL and the uploaded files. Shown, not compared: sign-in sessions, the
# cache, the fonts Blinko writes again at every start and _prisma_migrations.
# Two rows may differ with nothing wrong: accounts (each sign-in writes the person a new access token) and attachments
# (the next start fills in the folder of a file uploaded since). Sign in and restart before the first reading.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot blinko session cache fonts _prisma_migrations
files_snapshot app-blinko /app/.blinko/files
