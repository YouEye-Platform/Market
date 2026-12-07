#!/usr/bin/env bash
# Ghostfolio's data: its database on the shared PostgreSQL. MarketData is refreshed by the app's own data gathering,
# and _prisma_migrations grows with a migration: both are shown, not compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot ghostfolio _prisma_migrations MarketData
