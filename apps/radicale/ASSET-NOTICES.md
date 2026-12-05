# Radicale presentation and source notices

Reviewed 2026-11-24 for 3.9.2, again 2026-12-05 for 3.9.3 (icon, web page and licence unchanged).

- Application source and web page: https://github.com/Kozea/Radicale/tree/v3.9.3 (commit e0df059), GPL-3.0. Exact upstream COPYING.md retained in LICENSE.upstream.txt; preserve its notices.
- Official image: ghcr.io/kozea/radicale:3.9.3 (built by upstream from its Dockerfile), index sha256:93f3677e53cab716562b33fa377457ffc994f684ef7df3764ec391bc51b42797 (linux/amd64, linux/arm64, linux/arm/v7). The `latest` tag is the nightly build and is never used.
- icon.svg is Radicale's logo, copied unmodified from https://raw.githubusercontent.com/Kozea/Radicale/v3.9.3/radicale/web/internal_data/css/logo.svg (GPL-3.0 like the repository; no separate trademark policy found). It identifies the application and does not claim endorsement by the Radicale project.
- Screenshots: upstream publishes none, so they are YouEye's own captures of Radicale's unmodified web page on a YouEye test box, with demo data only (a throw-away test account, made-up calendar and address book names). No passwords, tokens, private addresses or personal data.
- YouEye writes only Radicale's config file and creates the household account's htpasswd entry with the image's own htpasswd tool; no upstream code is copied or changed.
- Exact asset hashes are in asset-provenance.json.
