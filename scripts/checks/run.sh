#!/usr/bin/env bash
# run.sh <app-id> <box-ip> seed|snapshot|verify [out-file]
# run.sh <app-id> compare <before-file> <after-file>
# Runs an app's checks (apps/<id>/checks/<step>.sh) against a claimed YouEye test box, the way the update runner
# does: snapshot before the update, snapshot after, compare (lines beginning "~ " are shown, not compared).
# Exit: 0 pass (or no such script: nothing to do), 1 fail, 2 usage.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
id=${1:?app id}; shift
if [ "${1:-}" = compare ]; then
  before=${2:?before file}; after=${3:?after file}
  # A snapshot that read nothing proves nothing: two empty readings must not pass.
  grep -qv '^~ ' "$before" || { echo "FAIL $id: the snapshot before the update has no readings"; exit 1; }
  if diff <(grep -v '^~ ' "$before") <(grep -v '^~ ' "$after"); then
    diff <(grep '^~ ' "$before") <(grep '^~ ' "$after") | sed 's/^/changed (allowed): /' || true
    echo "PASS $id: data readings identical"; exit 0
  fi
  echo "FAIL $id: data readings differ (above)"; exit 1
fi
ip=${1:?box ip}; step=${2:?seed|snapshot|verify}; out=${3:-}
script="$root/apps/$id/checks/$step.sh"
[ -f "$script" ] || { echo "no $step script for $id"; exit 0; }
export APP_ID=$id BOX_SSH="${BOX_SSH:-ssh -o BatchMode=yes -o ConnectTimeout=10 root@$ip}" BOX_DOMAIN="${BOX_DOMAIN:-}"
if [ -n "$out" ]; then bash "$script" "$ip" > "$out" || { echo "FAIL $id: $step script failed"; exit 1; }
else bash "$script" "$ip" || { echo "FAIL $id: $step script failed"; exit 1; }; fi
