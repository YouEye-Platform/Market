#!/usr/bin/env bash
# AudioMuse-AI's data: its database on the shared PostgreSQL. The task queue's tables, the dashboard's cached numbers and
# the settings (a new version adds keys at its first start) are shown, not compared.
# audiomuse_users also changes at every sign-in (the time of the last one): take both readings without a sign-in between.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot audiomuse_ai app_config task_status task_history dashboard_stats cron_retry ivf_cell ivf_dir
