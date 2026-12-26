#!/usr/bin/env bash
# Super Productivity's data: its database (rows hashed per table). The tasks themselves are encrypted by the devices, so
# the rows of operations are all there is to compare. Shown, not compared: _prisma_migrations (grows with an update),
# sync_devices (written on every sync) and the short-lived sign-in requests and codes (cleared once they expire).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot super_productivity _prisma_migrations sync_devices connect_requests capture_connect_codes capture_auth
