#!/usr/bin/env bash
# OpenTodo's data: its SQLite database (rows hashed per table) and the attachments. Shown, not compared: what OpenTodo
# writes on its own or on every visit (sessions, tokens' last use, settings, queues, the migration list).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-opentodo-main /data/opentodo.db schema_migrations sessions session_auth session_oidc api_tokens \
  identities settings notification_deliveries limit_windows audit_events audit_chain backup_runs user_status
files_snapshot app-opentodo-main /data/attachments
