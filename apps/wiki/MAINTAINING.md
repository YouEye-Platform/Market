# Maintaining Wiki (`wiki`)

YouEye's own app: the manifest is the app release's own, so this file only says where to look.

## Upstream
- Project: https://github.com/YouEye-Platform/Wiki; package: the release's `standalone.tar` (Node 24), pinned by URL, `sha256` and `size` in the manifest
- Versions: the app's own tags (`0.6.5-dev.1`); the manifest version is the release tag
- Release notes: https://github.com/YouEye-Platform/Wiki/releases

## Data that matters
- No database and no data paths of its own; content comes from Wikipedia through the manifest's `proxy:` (GET only, `*.wikipedia.org` and `upload.wikimedia.org`).
- Checks: none beyond the generic checks

## Updating
- Take the manifest from the app's release unchanged; change only the release URL, `sha256` and `size` together.
- Keep the `proxy:` allow-list as the release declares it; see `integrations.yaml` for what the app uses and offers.
