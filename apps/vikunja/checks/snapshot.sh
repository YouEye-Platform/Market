#!/usr/bin/env bash
# Vikunja's data: its SQLite database (rows hashed per table) and the uploaded files (attachments, avatars,
# project backgrounds). Shown, not compared: migration (grows with an update), license_status (rewritten at start)
# and the sign-in tables the app writes on every visit (sessions, user_tokens).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-vikunja /db/vikunja.db migration license_status sessions user_tokens
files_snapshot app-vikunja /app/vikunja/files
