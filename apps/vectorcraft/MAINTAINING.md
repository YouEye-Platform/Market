# Maintaining VectorCraft (`vectorcraft`)

## Upstream
- Project: https://github.com/storytold/vectorcraft. No image: we run its official web build, `vectorcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.27.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/vectorcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `wordcraft`, `gridcraft`, `deckcraft`, `cadcraft`, `figcraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `file.save` command on `window.vectorcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .svg from Drive. `.vectorcraft`, `.ai`, `.pdf` and pictures are left out: they were not tested to save back in place.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- `drive.html` sets the preference `hostSaveInPlace`: without it the app saves an opened SVG as a `.vectorcraft` file under
  a new name.
- A save writes the whole SVG anew. Checked with gradients, a shadow, a clip, a mask, a pattern, symbols, a picture, text on
  a path and named layers: it looks the same. Lost: animation, title, description, metadata, comments and style sheets (classes
  become attributes); text without a font name gets a sans-serif one.
- 2026-12-26: the app answers a command first and takes the keys typed before it only after that, in the same drawing step. An answer right after a
  key does not know the key, and a save sent right after it can lack it. `drive.html` therefore asks twice when someone leaves, and looks
  again after a save it sent without asking. Changes made just before Back were lost without that.
