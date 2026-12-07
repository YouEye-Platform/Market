# Maintaining Search (`search`)

## Upstream
- A YouEye native app; its manifest is written by the YouEye app release, not by hand. Project: https://github.com/YouEye-Platform/Search
- Package: a `standalone.tar` on that project's release page, pinned by sha256 and size. Versions follow YouEye's (`0.6.5-dev.1`).

## Data that matters
- None of its own: the app stores nothing and queries the connected search backend (SearXNG through the connection, see `integrations.yaml`).
- Checks: none beyond the generic checks

## Updating
- Take the manifest from the app's new release unchanged. Do not edit it here.

## Gotchas and past incidents
- The package is large (about 370 MB).
