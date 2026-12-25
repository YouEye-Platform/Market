#!/usr/bin/env bash
# Mealie's data: its SQLite database (recipes, meal plans, shopping lists, people, AI services) and the recipe
# pictures. The database's migration version grows with a release: shown, not compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-mealie /app/data/mealie.db alembic_version
box "incus exec app-mealie -- sh -c 'cd /app/data/recipes 2>/dev/null && find . -type f | sort | xargs -r sha256sum'" || true
