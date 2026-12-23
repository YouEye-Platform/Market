# Maintaining WordCraft (`wordcraft`)

## Upstream
- Project: https://github.com/storytold/wordcraft. No image: we run its official web build, `wordcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.21.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/wordcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` are the same in `pdfcraft`, `vectorcraft`, `gridcraft`, `deckcraft`: change them in all of them.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `file.save` command on `window.wordcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .docx from Drive. .doc, .odt, .rtf and the others open in the app itself, but were not tested to save back in place.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- A save writes the whole document again. Checked with 0.21.0: text, tables, headers, footnotes, comments and charts stay; theme
  effects, `w:tblInd` of a table and the document properties are lost.
- A document in a font the app lacks (Aptos) opens with a "Get the Missing Fonts" dialog over the page.
