# `agents.yaml`: what AI agents may do in an app

A person can let an AI agent (Claude Code, Codex, a chat app) work in an app as them. With `apps/<id>/agents.yaml` the
agent gets everything the app's own HTTP API offers, and the person picks one of two for it:

- **Look and change**: everything the person can do. YouEye asks them for a tap before a delete for good, a change of
  many things at once, the app's own settings, and what this file lists under `ask`.
- **Look only**: everything the person can see. YouEye refuses every call that changes something.

In both, an agent never reaches what this file lists under `never`: the app's users, passwords, API keys and backups.
Passwords and keys in answers are hidden. Without this file agents get only the tools the app's manifest lists
(`api.tools`, `api.mcp`). With it the `api.tools` stay beside the whole API, but the app's own MCP server (`api.mcp`)
and tools that delete are left out: they would go past this file. The build refuses one of the `api.tools` that `never`
or `ask` covers.

The file is published with the Market, not with the app: a correction reaches every box with its next Market check,
and no box sees an update of the app. YouEye 0.15.0 reads it, older boxes ignore it, so `requires.youeye` stays as it
is. The format is in YouEye `docs/market-format.md`, "Rules for AI agents"; how a box holds agents to it is in
`docs/youeye-api.md`, "An app's whole API".

## What the app needs

- An HTTP API with an **OpenAPI 3 or Swagger 2.0 description in JSON** (the guide). Most apps serve one; look for
  `/openapi.json`, `/swagger.json`, `/api/schema/?format=json`, or in the app's repository.
- `api.auth` in the manifest with `principal: user`: agents work with the person's own key.
- GraphQL and gRPC don't work yet, nor do file uploads, nor an API whose GET calls do things named in the query
  (`/api?mode=delete`): leave those apps out.

## The file

```yaml
# apps/shelf/agents.yaml
# What AI agents may do through Shelf's own API, as the person (docs/agents.md).
schema: youeye.app-agents.v1
guide: /openapi.json             # a path on the app, as the person's key reaches it; or {file: agents-guide.json}
# base: /api                     # only when the guide says wrongly where its paths begin
look:                            # POSTs that only look (a search), and looks the guide leaves out
  - POST /api/search/**
change:                          # GETs that change something, and changes the guide leaves out
  - GET /api/lists/*/refresh
trash:                           # DELETEs that lose nothing for good: they need no tap
  - DELETE /api/books/*
ask:                             # waits for the person's tap, besides every DELETE not in trash
  - POST /api/books/bulk-delete
  - PUT /api/settings/**
never:                           # no agent, whatever the person chose
  - "* /api/users/**"
  - "* /api/backups/**"
only:                            # a value that may only be one of these; []: the call may not have it
  POST /api/command:
    name: [Refresh, Search]
mask:                            # more names of fields whose values are secrets
  - feed_address
```

A rule is a method (`*`: any) and the whole path from the app's root. In the path `*` stands for one part, and `**`,
only at the end, for the rest (also for nothing). Quote a rule that starts with `*`. YouEye looks at `never` first,
then `ask`; what neither names is a look when it is a GET or in `look`, else a change.

`never`, `ask` and `change` fit loosely: upper and lower case, a slash at the end and an ending like `.json` make no
difference. `look` and `trash`, which let something pass, fit strictly: their `*` covers only a place the guide leaves
open (`{id}`), never a part it writes out. So `DELETE /api/books/*` doesn't cover `DELETE /api/books/all`.

## How to write one

1. **Get the guide of the version we ship**, from a test box with the app, and list its calls:

   ```bash
   python3 -c 'import json,sys; g=json.load(sys.stdin); [print(m.upper(), p, "-", c.get("summary","")) for p,i in g["paths"].items() for m,c in i.items() if m in "get post put patch delete".split()]' < openapi.json
   ```

2. **`never`**: go through it for users, groups, sign-in, passwords, API keys and tokens, sessions, passkeys, invites,
   backups and restores, admin and debug pages, and anything that runs commands on the server. Also the app's list of
   users (names beside a shared list or an album are fine), and addresses that open something without signing in
   (the list of public links that exist: `GET`; making one is for `ask`).
   When unsure, `never`: a person can still do it in the app.
3. **`trash`**: only a DELETE that loses nothing that can't be put back. The app has a trash and this call uses it; or
   it takes off a mark (a label, a favourite) and the thing itself stays. Check on a test box that the thing is really
   in the trash.
4. **`ask`**: deletes that are no DELETE (`/bulk-delete`, `/trash/empty`), merges and other changes that can't be taken
   back, changes to many things at once that nobody can set back one by one, the app's settings, what the app does by itself from then on
   (workflows, webhooks, mail rules), what leaves the home (public links, e-mail, sharing with more people), and
   what matters outside the app (a door lock). Write the methods, `POST` and `PUT`: `*` would also ask before a look.
5. **`look`**: POSTs that only search or convert. Read what the app does with it: a "test" or "preview" call that
   writes something isn't one. When an app reads something only with a POST (a to-do list in Home Assistant), Look only
   can't read it until it is here; give such a call an entry of its own in the guide, or agents don't find it.
6. **`change`**: a GET that does something (a refresh, "mark as read", a sign-out).
7. **`only`**: a rule sees a call's method and path, never its body. When one call does different things by a name in its
   query or body (Sonarr's `POST /api/v3/command` searches for an episode, and also makes a new API key), write out the
   names an agent may use. Leave out what makes keys, backups or updates. An empty list keeps a value out (`albumUsers`
   of a new Immich album: sharing has a call of its own, which asks). Without such a list, put the call under `never`.
   Also under `never`: a settings call that takes everything back in one, a secret included (Immich's
   `PUT /api/system-config`). YouEye hides the secret from the agent, so the call fails or, worse, empties it.
   The same goes for one entry that keeps a secret (a download client, a webhook, a mail account): read in the app's
   source, or try on a test box, what a save without the secret does. An app that keeps the stored one is fine; one
   that empties it must not get the call from an agent. When a pattern would catch a harmless neighbour too
   (`/downloadclient/bulk` beside `/downloadclient/{id}` in the arr apps), take the call out of the guide beside the
   app: what is neither in the guide nor written out in the rules, no agent can call.
8. **`mask`**: YouEye already hides fields named like password, secret, token, API key and private key, and
   addresses with a key in them. Add the app's own names (`entity_picture` in Home Assistant).

**Good words matter.** An agent finds a call by the guide's summary and description. When the guide has none (Sonarr's),
or the app has no guide (Home Assistant), keep one beside the app (`guide: {file: agents-guide.json}`) with a line per
call that says what it does in everyday words, and what the body needs when that isn't clear. The generator makes it
small and drops the calls `never` names. A guide from the app's repository is part of its source: name the exact
file, its licence and what YouEye added in `ASSET-NOTICES.md`, and take the new one with every app update.
A call that asks needs its words most: the person reads them before they allow it. For the arr apps
`scripts/arr-guide-words.mjs` fills in what is missing after you have written the common calls by hand.

**What is too long never arrives.** YouEye shows an agent 200 letters of a call's summary, 600 of its description and 160 of
each field's. Put what an agent must know first, and split a long text over the fields it is about.

## Checking it

`npm run build` refuses a wrong rule, and for a guide beside the app a `trash`, `ask` or `never` rule that fits no call
of it (a typing mistake that would keep nothing out). For a guide the app serves, compare the rules with the list
from step 1 yourself.

Then on a test box, with an agent signed in and told only in everyday words:

- it finds something, adds something and corrects it;
- a delete for good waits for the tap, and one that goes to the trash is really in the trash;
- with Look only every change is refused;
- users, keys and backups are refused with both.

## With every app update

Compare the new guide with the old one: a new call for users, keys or backups needs a `never`, a new delete or
setting an `ask`. A guide beside the app is replaced with the new version's. Add what you learnt to the app's
`MAINTAINING.md`.
