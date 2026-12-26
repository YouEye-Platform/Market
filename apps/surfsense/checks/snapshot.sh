#!/usr/bin/env bash
# SurfSense's data: its SQLite database (rows hashed per table), the files of its workspaces, and the agent's own database,
# which holds the Agentic chats. Shown, not compared: alembic_version (grows with an update), the search index's own
# tables, which SurfSense tidies up by itself, when a host was last contacted, and the agent's migrations.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-surfsense /data/surfsense.db alembic_version chunks_fts_data chunks_fts_idx chunks_fts_docsize chunks_fts_config egress_destinations
files_snapshot app-surfsense /data/data/workspaces
# A box where nobody has used the agent yet has no such file.
if box "$(pull app-surfsense /data/agent/opencode/data/opencode/opencode.db /tmp/youeye-check-agent-$$)" 2>/dev/null; then
  box "rm -f /tmp/youeye-check-agent-$$"
  sqlite_snapshot app-surfsense /data/agent/opencode/data/opencode/opencode.db __drizzle_migrations migration
fi
