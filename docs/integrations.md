# Integrations: what each app can do with others

Every app folder has an `integrations.yaml`: what the **upstream** app can use and what it offers, researched from
its documentation and code at one upstream version, and our decision for each. It is a record for the people and
tools that keep the catalog, not part of the Market: the generator does not read it and it is not published.

What is **wired** is never typed here. It is read from the manifests: `sso:`, `smtp:`, `ai:`, `connects:` and
`provides:` (and, from the newer formats, page providers and link connections). So the file can't drift from what a
box really installs; a `declined` or `waiting` entry that a manifest wires anyway is reported as out of date.

## The file

```yaml
# apps/sonarr/integrations.yaml
upstream: "4.0.20.3014"          # the upstream version this was checked at (text)
checked: 2026-12-07              # the date of the research
sources:                         # where the facts come from (https)
  - https://wiki.servarr.com/sonarr/settings
uses:                            # what this app can use
  - protocol: smtp               # a shared protocol (node scripts/integrations.mjs --protocols)
    how: Email connection (Settings → Connect)
  - app: prowlarr                # a Market app, by its id
    how: Prowlarr syncs its indexers into Sonarr
  - name: Plex Media Server      # an app that is not in the Market, by its upstream name
    how: Library refresh after import
  - protocol: notifications
    decision: waiting
    on: YouEye notifications     # what it waits on: a YouEye feature or an upstream change, in words
offers:                          # what this app offers to others
  - protocol: api
  - protocol: ical
    how: Calendar feed of upcoming episodes
  - name: Recyclarr              # an app not in the Market that can use this one
    how: Syncs quality profiles
notes: |                         # optional: anything a later reader needs
  …
```

- Each `uses` entry names exactly one of `protocol:`, `app:` (an id in `apps/`) or `name:` (an upstream app that is
  not in the Market; when it is added, its own file takes over). `offers` lists protocols and names, never
  `app:`: a Market app that uses this one says so under its own `uses`.
- `decision:` is `declined` with a `reason:`, `waiting` with `on:` (a YouEye feature or an upstream change), or
  `planned` with `when:` (when it is built, in words). Never `wired`. No decision, or `possible`, means nobody has
  decided yet: `--undecided` lists the match until somebody does.
- A decision on a `protocol:` entry counts for every app that offers it, also one added later. To decide on one pair,
  name that app with its own `app:` entry: it takes the place of the protocol match.
- `how:` says in a few words where upstream does it (a setting, an integration, an API).
- No plan or item ids, host names or addresses: the repository is published.
- Directions: "uses" is semantic (Sonarr uses qBittorrent to download), not who runs the connect file. Either app's
  `connects:` makes the pair wired.

## The script

`scripts/integrations.mjs` crosses all files and manifests (it needs `YOUEYE_ROOT`, like `npm run build`):

| Command | What |
|---|---|
| `node scripts/integrations.mjs <id>` | what the app can use (YouEye features, Market apps, others) and which apps can use it, each `wired`, `possible`, `planned`, `waiting`, `declined` or `not-in-market` |
| `--feature <name>` | the apps that could adopt a YouEye feature (`sso`, `smtp`, `ai`, `notifications`, `s3`, `pages`, `drive`, …; the list comes from the YouEye checkout's integration points when it has one) |
| `--missing` | every match that is possible but not wired: the work list |
| `--undecided [id…]` | the matches without a decision, one group per app, a new app's links in both directions together; exit 1 when there are any |
| `--check [--strict] [id…]` | validate the files (`--strict`: every app must have one; the catalog test runs it) |
| `--protocols` | the protocol words |

Add `--json` for machine-readable output. A protocol match needs no app-by-app entry: an app that `uses` MQTT is
matched with every app that `offers` it, and every app that uses `oidc`, `smtp`, an AI API or `notifications` is
matched with the YouEye feature that offers it. A new protocol word is added to `PROTOCOLS` in the script.

## When to write or update it

- **A new app** (the skill's Workflow A): write its file from the research, run the script for it, and wire every
  match the engine supports, in both directions (a change to an existing app is a version bump of that app). The app is
  finished when `--undecided` says nothing about it: every link in both directions is wired, declined with a reason,
  waiting on something named, or planned.
- **A new upstream version** that adds or drops an integration: update the entries and `upstream:`.
- **A new YouEye feature**: `--feature <name>` lists the apps that could adopt it.
