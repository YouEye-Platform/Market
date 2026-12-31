# Donetick presentation and source notices

Reviewed 2026-11-24 for 0.1.89.

- Application source and UI: https://github.com/donetick/donetick/tree/v0.1.89 and https://github.com/donetick/frontend (the web app the image embeds, built from frontend `main` at image time, around v1.2.78), both AGPL-3.0. Exact upstream LICENSE retained in LICENSE.upstream.txt (donetick/donetick LICENSE.md at v0.1.89); preserve its notices.
- Release: https://github.com/donetick/donetick/releases/tag/v0.1.89.
- Official image: docker.io/donetick/donetick:v0.1.89, index sha256:cfe1875c9d04ea89b2e6a60f1a36b28c32661ff2d48c5b8e26dca265bb69d984 (linux/amd64, linux/arm64, linux/arm/v7).
- icon.svg is Donetick's own logo, copied unmodified from https://raw.githubusercontent.com/donetick/donetick/v0.1.89/assets/logo.svg (AGPL-3.0 repository; no separate trademark policy found). It identifies the application and does not claim endorsement by the Donetick project.
- Screenshots are copied unmodified from the Donetick repositories: assets/screenshot.png at donetick v0.1.89 (README image) and assets/ipad_dashbard_calendar.png at frontend v1.2.78. Inspected full images: demo chores and the demo user "Demo" only, no passwords/tokens/private addresses.
- Exact asset hashes are in asset-provenance.json.

agents-guide.json is Donetick's own API description, from
https://raw.githubusercontent.com/donetick/donetick/v0.1.89/docs/swagger.json
(AGPL-3.0, like the rest of the repository). Changed by YouEye on 2026-12-31: clearer summaries and descriptions; calls that the app no longer has were taken out, and calls it has but the file lacks were added from the source at the same tag (internal/chore, internal/label, internal/project, internal/thing and others). The Market publishes a shortened form of it (docs/agents.md).
