#!/usr/bin/env bash
# SUB/WAVE's data: what it learned about the songs, and its settings. The station plays all the time, so everything that
# grows by itself (what was played, sessions, statistics) is left out.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-subwave /var/sub-wave/library.db plays
