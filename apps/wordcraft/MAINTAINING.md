# Maintaining WordCraft (`wordcraft`)

## Upstream
- Project: https://github.com/storytold/wordcraft. No image: we run its official web build, `wordcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.22.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/wordcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `vectorcraft`, `gridcraft`, `deckcraft`, `cadcraft`, `figcraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `file.save` command on `window.wordcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .docx from Drive. .doc, .odt, .rtf and the others open in the app itself, but were not tested to save back in place.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- A save writes the whole document again. Checked with 0.21.0 and 0.22.0 on ten documents: text, tables, headers, footnotes, comments
  and charts stay; theme effects, `w:tblInd` of a table and the document properties are lost.
- A file the app hands out under another name with `saveAs: false` (PDF, an embedded file) is only a copy. Until 0.21.0 `drive.html`
  took one that came within a second of its own save for a Save As and stopped saving to Drive (`leaving.mjs` has the case).
- The app takes one `wordcraft:open` per page load: a second one is ignored, so a test loads the page again for each file.
- A document in a font the app lacks (Aptos) opens with a "Get the Missing Fonts" dialog over the page.
- 2026-12-26: the app answers a command first and takes the keys typed before it only after that, in the same drawing step. An answer right after a
  key does not know the key, and a save sent right after it can lack it. `drive.html` therefore asks twice when someone leaves, and looks
  again after a save it sent without asking. Changes made just before Back were lost without that.
