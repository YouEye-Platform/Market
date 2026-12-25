#!/usr/bin/env bash
# KitchenOwl's data: its database on the shared PostgreSQL (households, lists, items, recipes, plans, expenses, people)
# and the uploaded pictures. Shown, not compared: apscheduler_jobs (next run times) and token (sign-ins).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot kitchenowl apscheduler_jobs token
box "incus exec app-kitchenowl -- sh -c 'cd /data && find . -type f | sort | xargs -r sha256sum'"
