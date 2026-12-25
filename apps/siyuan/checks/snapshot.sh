#!/usr/bin/env bash
# SiYuan's data: plain files in its workspace. Every note (.sy), attached file, database (storage/av) and the first
# flashcard store (storage/riff) must stay the same byte for byte. The flashcard journal (storage/riff/v2) grows at a
# start and the settings file is rewritten, so those are only shown. Search and flashcard indexes (temp/) are rebuilt.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
files_snapshot app-siyuan /siyuan/workspace/data "-not -path './storage/riff/v2/*' -not -path './.siyuan/*' -not -path './storage/local.json' -not -path './storage/recent-doc.json'"
tmp="/tmp/youeye-check-$APP_ID-$$"
box "rm -rf $tmp && mkdir -p $tmp && $(pull app-siyuan /siyuan/workspace/conf/conf.json $tmp/conf.json) && python3 -I -c '
import json, sys
c = json.load(open(sys.argv[1]))
print(\"~ siyuan settings format\", c.get(\"confVersion\"), \"written by\", c.get(\"system\", {}).get(\"kernelVersion\"))
print(\"siyuan language\", c.get(\"lang\"), \"AI providers\", len((c.get(\"ai\") or {}).get(\"providers\") or []))
' $tmp/conf.json; rc=\$?; rm -rf $tmp; exit \$rc"
