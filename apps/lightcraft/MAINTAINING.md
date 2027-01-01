# Maintaining LightCraft (`lightcraft`)

## Upstream
- Project: https://github.com/storytold/lightcraft. No image: we run its official web build, `lightcraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.24.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/lightcraft/releases; `HOSTING.md` inside the zip (headers, file names that stay the same)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `vectorcraft`, `wordcraft`, `gridcraft`, `deckcraft`, `cadcraft`, `figcraft`, `photocraft`: a fix here belongs in them too, at the latest with their next update.
- `drive.html` uses the app's documented embedding (`?host=parent&store=memory&workers=0`, `docs/web.md`): `lightcraft:open` hands the photo over, and Save runs
  the `app.export` command under a made-up name, by which the page knows its own export from one the person makes in the app. Other commands it needs: `library.selectAll`,
  `photo.delete`, `library.emptyRecentlyDeleted`, `library.state`, `photo.inspect`, `view.detail`. A renamed one breaks Drive without failing the health check. After every
  update: open a photo from Drive, move a slider, press Back (Drive must ask), save, press Back (it must not) and open it again (sliders at zero, edit in the picture); also a PNG with
  transparency and a RAW file (both must become downloads) and view-only access.
- If upstream gets a "save this file" message, move to it.
- Only .jpg, .png, .webp, .tif and camera RAW from Drive. The RAW types only open: `drive.html` never sends them back and saves a JPG on the device. Tried with real files of each but `.cr3`. HEIC is left out (not in the
  web build), and so are PSD, GIF, BMP, JXL and the rarer RAW types (not tested).
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- Two ways to run: on its own the library lives in the browser (OPFS, one tab at a time by a Web Lock). From Drive it runs with `store=memory`, so it neither touches that
  library nor waits for its lock; everything is gone when the page closes.
- A new library has 24 sample photos, which the app draws before it does anything else. Without render workers (which cannot read from memory) that took 15 s on
  a slow computer. `drive.html` queues their deletion before the app starts (`empty()`), by catching the moment the page sets `window.lightcraft`. If that misses, opening is only slow.
- The tour shows at every start without storage; `drive.html` closes it with a made-up Escape key.
- An export is 8 bit, sRGB and without transparency unless told otherwise, so the page reads bits and colour space from the file and passes them on. It looks for
  transparency, layers, more pages, animation, CMYK and motion photos, and then saves on the device.
- Checked with 0.24.0: an unedited JPG keeps its colours (differences of a JPG save only); date, place, camera, lens and description stay; rotation is applied to the picture itself;
  no edit is applied twice after opening again.
- The file names are the same in every version: they must stay `no-cache` (the Caddyfile's default), or a browser mixes two versions.
- 2027-01-02: first version. 0.23.0 was left out because the app itself never saves the file it was given; the export through our page does.
