#!/usr/bin/env bash
# Paperless-ngx's data: its database on the shared PostgreSQL and the originals, archive files and thumbnails under
# media. The migration list grows with a release; sessions, the task list and sign-in times move while the app runs
# or somebody signs in: shown, not compared. The search index and classifier in /usr/src/paperless/data are rebuilt
# by the app.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot paperless django_migrations django_session documents_paperlesstask auth_user socialaccount_socialaccount socialaccount_socialtoken
files_snapshot app-paperless-ngx-main /usr/src/paperless/media -not -name "'*.lock'"
