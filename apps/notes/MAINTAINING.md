# Maintaining Notes (`notes`)

YouEye's own app: the manifest is the app release's own, so this file only says where to look.

## Upstream
- Project: https://github.com/YouEye-Platform/Notes; package: the release's `standalone.tar` (Node 24), pinned by URL, `sha256` and `size` in the manifest
- Versions: the app's own tags (`0.6.5-dev.1`); the manifest version is the release tag
- Release notes: https://github.com/YouEye-Platform/Notes/releases

## Data that matters
- Database: the shared PostgreSQL (`ye_notes`); data is per user (`data_ownership: per_user`)
- Checks: none beyond the generic checks

## Updating
- Take the manifest from the app's release unchanged; change only the release URL, `sha256` and `size` together.
- Surfaces (widgets, settings panel, timeline cards, reminder notifications) come from the release; see `integrations.yaml`.
