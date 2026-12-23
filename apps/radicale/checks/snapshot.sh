#!/usr/bin/env bash
# Radicale's data: every file on its volume (the calendars and address books, the htpasswd file, the config), hashed.
# Left out: .Radicale.cache (rebuilt by Radicale, a new version may write it differently) and the empty lock files.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
files_snapshot app-radicale /var/lib/radicale -not -path "'*/.Radicale.cache/*'" -not -name .Radicale.lock
