# Maintaining FigCraft (`figcraft`)

## Upstream
- Project: https://github.com/storytold/figcraft. No image: we run its official web build, `figcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.21.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/figcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `vectorcraft`, `wordcraft`, `gridcraft`, `deckcraft`, `cadcraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `file.save` command on `window.figcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .figcraft from Drive. `.fig`, SVG and pictures open in the app itself and would come back as another type.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- `drive.html` opens the app with `?control`: only then is there `window.figcraft`.
- The app holds several files in tabs, and its commands work on the tab in front; "changed" means any tab. `drive.html` remembers the id
  of Drive's file from `doc.list` and saves only that one. With another tab in front it waits until the person comes back or leaves.
  After a crash the app may open an unsaved file of last time first: that one is not Drive's.
- The WebAssembly file ends in `.wasm.bin` and is already compressed; the page unpacks it itself. The Caddyfile caches it like the others.
- Share, Online uploads the file to the makers' server, collab.craftapps.dev (docs/server.md, docs/online-sharing-terms.md). When that
  changes, change "What Share does" in the listing. It is an upstream feature, so it stays on.
- Checked with 0.21.0 on the project's examples, its UI kit and a board with every kind of object: nothing is lost in a save. The file gets
  smaller, because outlines and copies of components are stored in short form.
- 2026-12-26: the app answers a command first and takes the keys typed before it only after that, in the same drawing step. An answer right after a
  key does not know the key, and a save sent right after it can lack it. `drive.html` therefore asks twice when someone leaves, and looks
  again after a save it sent without asking. Changes made just before Back were lost without that.
