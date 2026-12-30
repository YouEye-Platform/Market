# Maintaining an app: `MAINTAINING.md` and `checks/`

Every app folder has a `MAINTAINING.md`: the notes the next person (or tool) needs to keep the app current. Apps whose
data needs more than the generic checks also have a `checks/` folder with scripts that the update runner and people
use on a test box. Neither is published: the generator reads only the manifest, `setup/`, the pictures the listing
names and licence files.

## `MAINTAINING.md`

Short, factual, in this order (leave a section out when there is nothing to say):

```markdown
# Maintaining <Name> (`<id>`)

## Upstream
- Project: <source URL>; image: `<registry/repository>` (built by upstream | linuxserver.io | a community build)
- Versions: <how upstream numbers them>; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: <URL>

## Data that matters
- <data paths and what they hold; the database (the shared PostgreSQL, a sidecar, a SQLite file)>
- Checks: `checks/snapshot.sh` (<what it reads>) | none beyond the generic checks

## Updating
- <what an update must keep or do beyond the generic checks; upstream's upgrade rules (stepwise, majors)>

## Gotchas and past incidents
- <date>: <what happened, what fixed it, what to look at next time>
```

An app with an `agents.yaml` ([agents.md](agents.md)): compare its API description with every update, too.

Add a line to "Gotchas and past incidents" every time an update needed a person. Remove a gotcha once its cause is
gone for good (a fixed engine bug, an upstream fix that every installed copy has). No plan or item ids, addresses,
host or person names: the repository is published.

## `checks/`

Scripts for a claimed YouEye **test** box, run from a machine that reaches it over SSH as root:

| Script | What | Exit |
|---|---|---|
| `checks/seed.sh <box-ip>` | optional: makes realistic data through the app's API or CLI (`incus exec`), idempotent | 0 = seeded |
| `checks/snapshot.sh <box-ip>` | prints a stable reading of the app's data: row counts and hashes, file hashes, never secrets | 0 |
| `checks/verify.sh <box-ip>` | optional: app-specific checks after an update or a fresh install | 0 = pass; the output says why |

`checks/volatile` (optional, not a script): paths or globs inside the app's data volumes, one per line, whose files the
app itself replaces, so the runner's generic "data intact" check doesn't miss them. `#` starts a comment.

- The runner takes a snapshot before the update and after it and compares them. A line that begins with `~ ` is a
  reading an update may change (a migration table, a table the app rewrites at every start): shown, not compared.
  Any other difference fails the update and sends it to a person.
- Environment: `BOX_SSH` (the full command that reaches the box as root; default `ssh -o BatchMode=yes root@<ip>`),
  `APP_ID`, `BOX_DOMAIN`. The app's containers are `app-<id>` (one container) or `app-<id>-<name>`.
- A snapshot works with the app running or stopped: the helpers read a path on one of the app's storage volumes
  from the volume itself (`incus storage volume file pull`), any other path from the container.
- `scripts/checks/lib.sh` has the helpers: `pg_snapshot <database> [shown-only tables…]` (the shared PostgreSQL,
  read-only), `sqlite_snapshot <container> <file> [shown-only tables…]`, `files_snapshot <container> <folder>`.
- `scripts/checks/run.sh <id> <box-ip> seed|snapshot|verify [out]` runs one, `run.sh <id> compare <before> <after>`
  compares two snapshots the runner's way.
- Never a person's password or an app's generated admin password: read through `incus exec`, the app's CLI, or the
  database read-only.
