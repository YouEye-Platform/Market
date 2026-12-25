# Maintaining CADCraft (`cadcraft`)

## Upstream
- Project: https://github.com/storytold/cadcraft. No image: we run its official web build, `cadcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.22.1`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/cadcraft/releases; `HOSTING.md` inside the zip (headers, `?host=parent`)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `vectorcraft`, `wordcraft`, `gridcraft`, `deckcraft`, `figcraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` joins Drive's messages to the app's own (`?host=parent`, HOSTING.md) and saves with the app's `saveas` command on `window.cadcraft`. A renamed message or command breaks Drive without failing the health check, so after an update open a file from Drive, change it, go back and open it again; also open one with view-only access.
- Only .dxf from Drive. The browser build has no DWG; templates and pictures would come back as another type.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- The app holds several drawings in tabs, and its commands work on the tab in front; "changed" means any tab. `drive.html` finds
  Drive's drawing in `ui.inspect` by its name (tabs have no id; Save As renames one) and saves only that one. With another tab in
  front it waits until the person comes back or leaves.
- `file.save` does not exist, and Save has no file name before the first save: it would ask for one and turn an older drawing into a
  2018 one. So the page runs `saveas` under the drawing's own name right after opening, and Drive does not get that save. After it the
  drawing keeps its version. `binary: true` keeps a binary DXF binary.
- `saveas` is refused while a block is edited in place (REFEDIT); the page shows the app's message once.
- Checked with 0.22.1 on 41 files from nine programs, R12 to 2018, text and binary: every object, layer, used block, text and size stays.
  R12, R13 and R14 become 2000 (a file that names no version: 2018), a multileader in a file older than 2007 becomes a leader and a text, unused arrow blocks go,
  and the pictures of dimensions and tables are drawn again.
- ezdxf draws a clipped block (XCLIP) that was turned in the wrong place after a save: it ignores the matrix in the file. CADCraft's data is right.
- 2026-12-26: the app answers a command first and takes the keys typed before it only after that, in the same drawing step. An answer right after a
  key does not know the key, and a save sent right after it can lack it. `drive.html` therefore asks twice when someone leaves, and looks
  again after a save it sent without asking. Changes made just before Back were lost without that.
