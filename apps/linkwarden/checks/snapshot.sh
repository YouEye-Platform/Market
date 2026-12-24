#!/usr/bin/env bash
# Linkwarden's data: its database on the shared PostgreSQL and the preserved copies, previews and uploads under
# /data/data. The migration list grows with a release; sign-in rows (User, Account, Session, Verification) gain columns
# and move at a sign-in, AccessToken notes each use, RssSubscription each poll: shown, not compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot linkwarden _prisma_migrations User Account Session Verification AccessToken RssSubscription
files_snapshot app-linkwarden /data/data
