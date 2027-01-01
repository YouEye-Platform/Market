#!/usr/bin/env bash
# TubeHaus's data: the accounts and settings, each person's library and the videos kept on the box. Left out: what TubeHaus
# writes on its own (caches of videos, feeds, subtitles and titles, its statistics, the sign-in history and security log).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
files_snapshot app-tubehaus-server /data \
  -not -path "'./deno/*'" -not -path "'./sabr/*'" -not -path "'./ejs/*'" -not -path "'./geo/*'" -not -path "'./subs/*'" -not -path "'./dl/*'" \
  -not -name feed.json -not -name titles-tr.json -not -name visitor.json -not -name egress.json -not -path "'./shorts.json'" \
  -not -name stats.json -not -name signins.json -not -name security.json
