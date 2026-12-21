#!/usr/bin/env bash
# Vaultwarden's data: its database on the shared PostgreSQL (row hashes only: vault items stay encrypted by the
# clients) and the files under /data (the RSA signing key, attachments, file Sends). The migration list grows with a
# release, and the sign-in, login-request and two-step tables are cleaned by the app's own timers: shown, not compared.
# The icon cache and tmp are refilled by the app.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot vaultwarden __diesel_schema_migrations sso_auth sso_nonce auth_requests twofactor_incomplete twofactor_duo_ctx sends_otp
files_snapshot app-vaultwarden /data -not -path "'./icon_cache/*'" -not -path "'./tmp/*'"
