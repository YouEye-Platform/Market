#!/usr/bin/env bash
# Nextcloud's data: its database on the shared PostgreSQL and everybody's files. Shown, not compared: what moves while
# the app runs (jobs, sign-ins, activity, presence, brute-force tries, file cache, app settings, migrations).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot nextcloud oc_jobs oc_authtoken oc_activity oc_activity_mq oc_user_status oc_bruteforce_attempts \
  oc_filecache oc_filecache_extended oc_appconfig oc_appconfig_ex oc_migrations oc_preferences oc_storages oc_mounts \
  oc_file_locks oc_notifications oc_accounts oc_accounts_data oc_text_steps oc_text_sessions oc_preview_generation oc_previews
box "incus exec app-nextcloud-main -- sh -c 'cd /var/www/html/data && find . -path \"*/files/*\" -type f | sort | tr \"\\n\" \"\\0\" | xargs -0 -r sha256sum'"
