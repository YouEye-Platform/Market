# Maintaining GridCraft (`gridcraft`)

## Upstream
- Project: https://github.com/storytold/gridcraft. No image: we run its official web build, `gridcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.20.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/gridcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `vectorcraft`, `wordcraft`, `deckcraft`, `cadcraft`, `figcraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `file.save` command on `window.gridcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .xlsx from Drive. .csv, .xls, .ods and .xlsb would come back as an .xlsx workbook under the old name.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- A notice bar after opening (e.g. "no styles part") blocks clicks and keys until it is closed: test with a workbook made by a
  real program, not a hand-made one.
- Saving ends a cell that is being typed, so `drive.html` waits while `ui.inspect` names an `editor`, and saves when the pointer
  leaves for Drive's Back button.
- 0.20.0 loses keys when a frame takes longer than the time between two keys (https://github.com/storytold/gridcraft/issues/4731). The listing says so:
  take that part out once it is fixed. A browser test on a machine without a graphics chip needs slow typing (250 ms a key).
- A save writes the whole workbook again. Checked with 0.20.0: values, formulas, conditional formatting, charts and pictures stay; links
  on shapes, rich text inside a cell, shape effects and the document properties are lost.
- 2026-12-26: the app answers a command first and takes the keys typed before it only after that, in the same drawing step. An answer right after a
  key does not know the key, and a save sent right after it can lack it. `drive.html` therefore asks twice when someone leaves, and looks
  again after a save it sent without asking. Changes made just before Back were lost without that.
