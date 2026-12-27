#!/usr/bin/env bash
# Wallos's data: its SQLite database (rows hashed per table) and the uploaded logos and avatars. Shown, not compared:
# migrations (grows with an update), the sign-in and session tables (login_tokens, login_attempts, password resets,
# app_sign_in_codes since 6.0.0), the exchange rates (currencies, last_exchange_update: a daily job rewrites them)
# and admin (the update check writes the latest version there).
# Left out: notifications, a table of old versions. The first start drops it and every later start makes it again, empty
# (endpoints/cronjobs/createdatabase.php, migrations/000016.php), so it differs between a new install and the same one
# after a restart. That moves the number of tables too, which is only shown: a lost table still shows as a missing line.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-wallos /var/www/html/db/wallos.db migrations login_tokens login_attempts password_resets \
  app_sign_in_codes currencies last_exchange_update admin | sed -E '/^sqlite notifications 0 /d; s/^sqlite tables /~ &/'
files_snapshot app-wallos /var/www/html/images/uploads/logos
