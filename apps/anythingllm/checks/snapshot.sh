#!/usr/bin/env bash
# AnythingLLM's data: its SQLite database (rows hashed per table), the documents, and the vectors (LanceDB). Shown, not
# compared: _prisma_migrations (grows with an update), the event log, and the one-time sign-in tokens.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-anythingllm /app/server/storage/anythingllm.db _prisma_migrations event_logs temporary_auth_tokens
files_snapshot app-anythingllm /app/server/storage/documents
files_snapshot app-anythingllm /app/server/storage/lancedb
