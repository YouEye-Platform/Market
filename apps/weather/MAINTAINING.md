# Maintaining Weather (`weather`)

## Upstream
- A YouEye native app; its manifest is written by the YouEye app release, not by hand. Project: https://github.com/YouEye-Platform/Weather
- Package: a `standalone.tar` on that project's release page, pinned by sha256 and size. Versions follow YouEye's.

## Data that matters
- The shared YouEye PostgreSQL (`database: postgres`), database `ye_weather`: saved locations per person.
- Checks: none beyond the generic checks (a snapshot would read the database with `pg_snapshot`)

## Updating
- Take the manifest from the app's new release unchanged. Do not edit it here.
- It reaches Open-Meteo (forecast and geocoding) through the platform's proxy.
