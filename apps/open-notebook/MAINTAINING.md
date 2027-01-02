# Maintaining Open Notebook (`open-notebook`)

## Upstream
- Project: https://github.com/lfnovo/open-notebook; image `docker.io/lfnovo/open_notebook` (built by upstream, multi-arch
  index). `v1-latest` is the newest stable version. Tags that end in `-single` carry the database inside: not ours.
- Release notes: https://github.com/lfnovo/open-notebook/blob/main/CHANGELOG.md
- Sidecar `database`: `docker.io/surrealdb/surrealdb`, version 2.x as in upstream's `docker-compose.yml`. Don't move to 3.x
  before upstream does, and then test it as an update: SurrealDB may want the data exported and imported.
- Licence: MIT; SurrealDB: BSL 1.1, which allows running it for an app (only a database service for others isn't allowed).

## Data that matters
- `database:/database`: notebooks, sources with their text and index, notes, chats, podcasts, AI settings.
- `/app/data`: `uploads/`, `podcasts/` (sound), `sqlite-db/` (what each chat remembers), `youeye/ai.json` (what `ai.py` made).
- `encryption_key` (a secret of the app): without it the AI services' keys in the database can't be read.
- The app runs its own migrations at each start (`open_notebook/database/migrations`).
- Checks: `checks/snapshot.sh`

## Updating
Compare with the new source what our files rely on:
- `scripts/docker-entrypoint.sh`, `supervisord.conf` and the image's command: `command:` starts them itself.
- For `ai.py`: `api/routers/credentials.py`, `models.py` (fields of the defaults; that search by meaning can't be emptied),
  `episode_profiles.py`, `speaker_profiles.py` (fields a PUT needs), `open_notebook/database/repository.py` (`repo_query`), the
  tables `source_embedding`, `note.embedding`, `source_insight.embedding`, and migration 7 (the voices of the ready-made shows).
- Sign-in: when Open Notebook gets accounts or OpenID Connect, the gate and `api.auth` have to be thought over again. `VISION.md`
  names more than one user as a direction.
- `agents-guide.json`: make it again from the running app's `/openapi.json` (port 5055, inside the container only) and compare the
  calls: new ones for keys, users or files need a rule in `agents.yaml`.
- Test: a source, a web page, a recording, search by meaning, a question, a chat and a podcast, each with YouEye AI; AI off and on.

## App keys
Open Notebook has none. Its API asks for nothing while `OPEN_NOTEBOOK_PASSWORD` is unset, and is reached only through YouEye's
sign-in or from YouEye itself. `api.auth` and `setup/api-user.yaml` give each person the same generated key, so agents can work;
Open Notebook doesn't look at it. There is no `check:` because it would say yes to anything.

## Notifications
It sends none and keeps no list of them; a finished podcast shows only in its page.

## Gotchas and past incidents
- A podcast is refused when two speakers in any one group, also one it doesn't use, have the same `voice_id`. So `ai.py` gives a
  group new voices only when there are enough different ones.
- Podcasts use the default voice model when a group of speakers names none, but the page then says "Setup required" for ever.
  `ai.py` names one.
- A model's answer may take 180 seconds by itself; `ESPERANTO_LLM_TIMEOUT` raises it. The page waits 600.
- Chats, defaults and kinds of podcast name a model by its id. Deleting a model and adding it again leaves them pointing at nothing;
  `ai.py` therefore leaves everything in place when AI is turned off.
- The index for search by meaning can be read only with the model that built it. `ai.py` changes that default only while nothing is
  indexed, or back to the same model.
- "Auto" for web pages sends the address to Jina's reader first, also without a key for it. The text then begins with "URL Source:".
- Docling and Crawl4AI (tables, scans, modern pages) are left off, as upstream ships them: they download several GB at the first start.
- SurrealDB takes half of the box's memory for its cache by itself: `SURREAL_ROCKSDB_BLOCK_CACHE_SIZE`.
