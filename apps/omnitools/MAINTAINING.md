# Maintaining OmniTools (`omnitools`)

## Upstream
- Project: https://github.com/iib0011/omni-tools; image: `docker.io/iib0011/omni-tools` (built by upstream, multi-arch): a static Vite build served by nginx
- Versions: semver tags (`0.7.0`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one. We pin the release tag, not `latest` (a later untagged build).
- Release notes: https://github.com/iib0011/omni-tools/releases

## Data that matters
- None: no data volume, no accounts, nothing stored. Every tool runs in the browser.
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- Pin the new tag's index digest and check that it exists; nothing else to keep.
- `internet: false` is deliberate: the container serves files only. The browser itself fetches the FFmpeg and Ghostscript WASM engines (from unpkg and b-cdn); the listing says so. If a new release loads other engines, update that text.
- The app has no sign-in of its own and stays behind the YouEye gate.

## Gotchas and past incidents
- 2026-12-01: the 0.7.0 image's header says upstream's build label `v0.6.0` although its site has the 0.7.0 features (the embedpdf PDF editor): upstream built it before bumping its own version. Do not read the label as a downgrade.
