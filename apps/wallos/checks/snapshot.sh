#!/usr/bin/env bash
# Wallos's data: its SQLite database (rows hashed per table) and the uploaded logos and avatars. Shown, not compared:
# migrations (grows with an update), the sign-in and session tables (login_tokens, login_attempts, password resets,
# app_sign_in_codes since 6.0.0), the exchange rates (currencies, last_exchange_update: a daily job rewrites them)
# and admin (the update check writes the latest version there).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-wallos /var/www/html/db/wallos.db migrations login_tokens login_attempts password_resets \
  app_sign_in_codes currencies last_exchange_update admin
files_snapshot app-wallos /var/www/html/images/uploads/logos
