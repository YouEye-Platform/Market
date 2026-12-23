# Radicale presentation and source notices

Reviewed 2026-11-24 for 3.9.2, again 2026-12-05 for 3.9.3 and 2026-12-23 for 3.9.4 (icon, web page and licence unchanged).

- Application source and web page: https://github.com/Kozea/Radicale/tree/v3.9.4 (commit d0cb69e), GPL-3.0. Exact upstream COPYING.md retained in LICENSE.upstream.txt; preserve its notices.
- Official image: ghcr.io/kozea/radicale:3.9.4 (built by upstream from its Dockerfile), index sha256:4a257f79ff001850d3b1e94943fc303ef22f24807e2f583289c803ca24c29cff (linux/amd64, linux/arm64, linux/arm/v7). The `latest` tag is the nightly build and is never used.
- icon.svg is Radicale's logo, copied unmodified from https://raw.githubusercontent.com/Kozea/Radicale/v3.9.4/radicale/web/internal_data/css/logo.svg (GPL-3.0 like the repository; no separate trademark policy found). It identifies the application and does not claim endorsement by the Radicale project.
- Screenshots: upstream publishes none, so they are YouEye's own captures of Radicale's unmodified web page on a YouEye test box, with demo data only (a throw-away test account, made-up calendar and address book names). No passwords, tokens, private addresses or personal data.
- YouEye writes only Radicale's config file and creates the household account's htpasswd entry with the image's own htpasswd tool; no upstream code is copied or changed.
- Exact asset hashes are in asset-provenance.json.
