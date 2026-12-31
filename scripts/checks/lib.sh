# Helpers for apps/<id>/checks/*.sh (sourced). Read-only readings of an app's data on a claimed YouEye test box,
# taken over SSH as root with `incus exec` and `incus file pull`. No secrets in the output: counts and hashes only.
#
# Environment (set by scripts/checks/run.sh or the update runner):
#   BOX_SSH   the full command that reaches the box as root (default: ssh -o BatchMode=yes root@<box-ip>)
#   APP_ID    the app's id. Its container is app-<id> when the app has one container; with sidecars the main one is
#             app-<id>-main and each sidecar app-<id>-<name> (docs/maintaining.md)
#   BOX_DOMAIN the box's name (for checks that call the app's address)
# Output convention: a line that begins with "~ " is a reading that an update may change (a migration name, a
# version); the runner shows it but does not compare it. Every other line must be the same before and after.
set -euo pipefail
: "${BOX_SSH:=ssh -o BatchMode=yes -o ConnectTimeout=10 root@${1:?box ip}}"
: "${APP_ID:?APP_ID}"
box() { $BOX_SSH "$@"; }

# pull <container> <path> <target> [-r]: the box command that copies a file or folder out of the app. A path on one of
# the app's storage volumes is read from the volume itself, so the app may be stopped (a stopped container's volumes
# aren't mounted and `incus file pull` finds nothing there); any other path from the container. A folder is copied
# into <target>/<its name>.
pull() {
  local c=$1 path=${2%/} target=$3 r=${4:-} vol
  vol=$(box "incus query /1.0/instances/$c" 2>/dev/null | python3 -I -c '
import json, sys
path, best, text = sys.argv[1], None, sys.stdin.read()
for d in (json.loads(text)["expanded_devices"] if text.strip() else {}).values():
    mount = d.get("path", "").rstrip("/")
    if d.get("type") == "disk" and d.get("pool") and d.get("source") and (path == mount or path.startswith(mount + "/")) \
            and (best is None or len(mount) > len(best[0])):
        best = (mount, d["pool"], d["source"])
if best:
    print(best[1], best[2] + "/" + path[len(best[0]):].lstrip("/"))
' "$path")
  if [ -z "$vol" ]; then
    echo "incus file pull $r $c$path $target"
  elif [ "${vol: -1}" = / ]; then  # the volume's root: no name of its own inside the volume
    echo "mkdir -p $target/$(basename "$path") && incus storage volume file pull $r $vol $target/$(basename "$path")/"
  else
    echo "incus storage volume file pull $r $vol $target"
  fi
}

# pg_snapshot <database> [skipped tables…]: tables of the shared YouEye PostgreSQL (read-only transaction), each with
# its row count and the md5 of its rows; skipped tables (sessions, logs, caches) print their count with "~ ". So do the
# number of tables and every empty table: an update that only adds a table loses nothing, while a table that loses its
# rows (or goes) still misses its compared line, and an empty one that gets rows still gains one.
pg_snapshot() {
  local db=$1; shift
  local skip=" $* "
  local psql="incus exec youeye-postgres --user 70 --group 70 --env PGOPTIONS='-c default_transaction_read_only=on' -- psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U youeye -d $db"
  local tables
  tables=$(echo "select tablename from pg_tables where schemaname='public' order by tablename collate \"C\";" | box "$psql")
  {
    echo "select 'pg $db read' from pg_tables where schemaname='public' limit 1;"
    echo "select '~ pg $db tables ' || count(*) from pg_tables where schemaname='public';"
    for t in $tables; do
      if [[ "$skip" == *" $t "* ]]; then
        echo "select '~ pg $db $t', count(*) from \"$t\";"
      else
        echo "select case when count(*) = 0 then '~ ' else '' end || 'pg $db $t', count(*), md5(string_agg(x::text, E'\n' order by x::text collate \"C\")) from \"$t\" x;"
      fi
    done
  } | box "$psql"
}

# sqlite_snapshot <container> <path in container> [skipped tables…]: the same for a SQLite file (with its -wal and
# -shm), copied out to a temporary folder on the box (running or stopped, see pull) and read there with python3. The
# number of tables and empty tables print with "~ " here too.
sqlite_snapshot() {
  local container=$1 path=$2; shift 2
  local tmp="/tmp/youeye-check-$APP_ID-$$"
  box "rm -rf $tmp && mkdir -p $tmp && $(pull "$container" "$path" $tmp/db) && { $(pull "$container" "$path-wal" $tmp/db-wal) 2>/dev/null; $(pull "$container" "$path-shm" $tmp/db-shm) 2>/dev/null; true; }"
  box "python3 -I - $tmp/db $*; rm -rf $tmp" <<'PY'
import hashlib, sqlite3, sys
db, skip = sys.argv[1], set(sys.argv[2:])
c = sqlite3.connect(db)
tables = [r[0] for r in c.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%' and sql not like 'create virtual%' order by name")]
if tables:
    print("sqlite read")
print(f"~ sqlite tables {len(tables)}")
for t in tables:
    rows = c.execute(f'select * from "{t}"').fetchall()
    if t in skip:
        print(f"~ sqlite {t} {len(rows)}")
        continue
    h = hashlib.sha256("\n".join(sorted(repr(r) for r in rows)).encode()).hexdigest()[:16]
    print(f"{'' if rows else '~ '}sqlite {t} {len(rows)} {h}")
PY
}

# files_snapshot <container> <folder> [find arguments…]: sha256 (16 hex) and path of every file under the folder,
# sorted, copied out to the box first (running or stopped, see pull; meant for a test box's small seeded data); extra
# arguments go to find (e.g. -not -path './cache/*').
files_snapshot() {
  local container=$1 dir=$2; shift 2
  local tmp="/tmp/youeye-check-$APP_ID-$$-files"
  local extra="$*"
  # A folder that can't be read (a wrong container or path) fails the snapshot, never
  # an empty reading: two empty readings would compare equal. An existing empty folder prints only its count.
  box "rm -rf $tmp && mkdir -p $tmp && $(pull "$container" "$dir" $tmp -r) >/dev/null && cd $tmp/\$(basename $dir) && { find . -type f $extra | wc -l | sed 's/^/count /'; find . -type f $extra -exec sha256sum {} + | sort -k2 | cut -c1-16,65-; }; rc=\$?; rm -rf $tmp; exit \$rc" | sed "s#^#file $dir #" \
    || { echo "files_snapshot: cannot read $container$dir" >&2; return 1; }
}
