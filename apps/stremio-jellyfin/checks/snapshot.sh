#!/usr/bin/env bash
# The stored setups (one per private link) and their settings, hashed; no link or token is printed.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-stremio-jellyfin /app/config/setups.db
