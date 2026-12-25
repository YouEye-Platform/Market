# Maintaining PdfCraft (`pdfcraft`)

## Upstream
- Project: https://github.com/storytold/pdfcraft. No image: we run its official web build, `pdfcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.23.2`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/pdfcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `vectorcraft`, `wordcraft`, `gridcraft`, `deckcraft`, `cadcraft`, `figcraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `file.save` command on `window.pdfcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .pdf from Drive. Everything else PdfCraft opens would come back as a PDF under the old name.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- `drive.html` opens the app with `?control`: only then does PdfCraft have `window.pdfcraft`. It reads commands only while
  it draws, and draws nothing while idle, so the page sends it `popstate` events until a command has answered.
- It marks every export `saveAs: true` and keeps the PDF's name in its own Save As, so the flag says nothing about which file it works on.
  `drive.html` asks `ui.state` for the open documents instead and saves only the one from Drive: Extract pages and New open more tabs.
  0.23.2.1 went by the flag, and every export stopped the saving to Drive.
- A save appends to the PDF and leaves the original bytes as they are.
- 2026-12-26: the app answers a command first and takes the keys typed before it only after that, in the same drawing step. An answer right after a
  key does not know the key, and a save sent right after it can lack it. `drive.html` therefore asks twice when someone leaves, and looks
  again after a save it sent without asking. Changes made just before Back were lost without that.
