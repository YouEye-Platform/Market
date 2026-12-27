# Maintaining DeckCraft (`deckcraft`)

## Upstream
- Project: https://github.com/storytold/deckcraft. No image: we run its official web build, `deckcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.21.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/deckcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `vectorcraft`, `wordcraft`, `gridcraft`, `cadcraft`, `figcraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `file.save` command on `window.deckcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .pptx from Drive. .ppt, .pot and .pps are import only: a save asks for a new name.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- A save writes the whole presentation again. Checked with 0.21.0 on nine files: slides, text, tables, charts with their data, SmartArt, a video,
  transitions, animations and notes stay; the document properties and the preview picture are lost, and a comment loses the shape it is
  attached to (upstream issue 3259).
- Exports come with `saveAs: false` under another name, Save As with `saveAs: true` (its default is .deckcraft). `drive.html` goes on saving to
  Drive after an export and stops after a Save As.
- 0.21.0: the web build doubled (80 MB unpacked, 25 to 27 MB on the wire). `slide.new` refuses a `title` on a layout without a title field. The
  menus follow the browser's language. `&presenter=false` would hide Presenter View; Drive's frame allows its window, so it stays.
- 2026-12-26: the app answers a command first and takes the keys typed before it only after that, in the same drawing step. An answer right after a
  key does not know the key, and a save sent right after it can lack it. `drive.html` therefore asks twice when someone leaves, and looks
  again after a save it sent without asking. Changes made just before Back were lost without that.
