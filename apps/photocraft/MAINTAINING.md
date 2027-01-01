# Maintaining PhotoCraft (`photocraft`)

## Upstream
- Project: https://github.com/storytold/photocraft. No image: we run its official web build, `photocraft-web-<version>.zip` of the GitHub release, on a stock Caddy
- Versions: semver tags (`v0.25.0`), several a month; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/storytold/photocraft/releases; `HOSTING.md` inside the zip (headers, sizes)

## Data that matters
- None: files live in Drive, on the person's device or in their browser. `/srv/app` holds the unpacked build and is downloaded again when missing
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- **An update is a new version and a new SHA-256, not a new image digest.** Change `version:`, and `name=`, `sum=` and `url=` in `start.sh`. The release API lists the file's `digest`; compare it with the SHA-256 of your own download.
- Only stable releases that carry the web zip. Open the new zip in a browser first: a web build can be broken while the desktop builds work (PhotoCraft 0.24.6 lacks a file its page loads).
- `start.sh`, `Caddyfile` and `drive.html` come from one recipe with `pdfcraft`, `vectorcraft`, `wordcraft`, `gridcraft`, `deckcraft`, `cadcraft`, `figcraft`: a fix here belongs in them too, at the latest with their next update.
- **`drive.html` depends on how the app behaves, not on an interface it promises.** PhotoCraft has no `?host=parent` yet (issue 9593). The page waits
  until `#photocraft_loading` is gone, drops the file on the canvas, catches the download (`URL.createObjectURL` and a click on a link with
  `download`, `download()` in `apps/photocraft-web/src/web.rs`) and asks with a made-up `beforeunload` event whether there are unsaved changes.
  Any of the four can change without failing the health check. After every update: open a picture from Drive, change it, press Back (Drive must ask),
  save, press Back (Drive must not ask) and open it again; also a layered PSD, a PNG with a second layer (must become a download) and view-only access.
- When issue 9593 ships `?host=parent`, move to the shared page of the other Craft apps.
- Only .psd, .psb, .png, .jpg, .webp, .tif and .bmp from Drive. GIF is left out because an animation would lose all but its first picture. `.pcraft`, `.ora`, `.xcf`, camera RAW and the rest were not tested
  to save back in place.
- The icon is the app's own. The ArtCraft name and logos are trademarks (docs/brand/LICENSE-brand.txt): keep them out of the listing's name and pictures.

## Gotchas and past incidents
- Nothing is saved by itself: a save of a JPG asks for the quality first, and a picture with layers would become another file each time.
- Save goes to Drive only when the file has the name Drive gave. With more than one layer the app saves a flat picture as `<name>.psd`, which goes to the device.
  A second file with the same name, opened from the device, makes the page send saves to the device too, because the name no longer tells them apart.
- The app keeps its star in the tab after a save, because a browser never confirms a download. So after the first save the page goes by keys and
  clicks since then; looking around with the mouse can make Drive ask once too often, never too rarely.
- Checked with 0.25.0: EXIF date, place and camera, colour profile, transparency, 16 bits and CMYK stay; the rotation is applied to the picture itself. Layers of a
  PSD and a PSB stay. Only the first frame of an animated WebP or PNG is kept. A 24-megapixel JPG works.
- The app is cut into `app/*.part-aa`, `-ab`, … which are gzip data the page unpacks itself: serve them as they are, without `Content-Encoding`.
- A 404 for `fonts/manifest.txt` is normal (optional extra fonts).
- 2027-01-02: 0.24.6's web build lacked a file its page loads; 0.25.0 has it.
