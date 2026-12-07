# Maintaining Translate (`translate`)

## Upstream
- A YouEye native app; its manifest is written by the YouEye app release, not by hand. Project: https://github.com/YouEye-Platform/Translate
- Package: a `standalone.tar` on that project's release page, pinned by sha256 and size. Versions follow YouEye's.

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`), database `ye_translate`: the saved translations, history and language preferences per person.
- Checks: none beyond the generic checks (a snapshot would read the database with `pg_snapshot`)

## Updating
- Take the manifest from the app's new release unchanged. Do not edit it here.
- It reaches the translation provider MyMemory (the text you translate is sent to it) through the platform's proxy.
