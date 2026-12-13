# Grimmory presentation and source notices

Reviewed 2026-12-01 for 3.5.1; updated 2026-12-13 for 3.6.0.

- Application source/UI: https://github.com/grimmory-tools/grimmory/tree/v3.6.0, AGPL-3.0 (a continuation of BookLore; the repository's NOTICE credits BookLore). Exact tagged LICENSE retained as LICENSE.upstream.txt. Source is unmodified; the Market points to the official container image and the corresponding upstream source.
- Official release: https://github.com/grimmory-tools/grimmory/releases/tag/v3.6.0 (2026-12-12).
- ghcr.io/grimmory-tools/grimmory v3.6.0 index sha256:d410bb532922f0487af68e3d8f120906411d746d4b6b8e0b7e7811783f286f77 (linux/amd64, linux/arm64).
- Database sidecar: the official MariaDB image docker.io/library/mariadb 11.4.14 index sha256:3142de550b6cd60c30636e2b260eb2f923fe10a5675e88dc86a8ea09eacda8c5 (MariaDB Server, GPL-2.0), unmodified.
- icon.svg is Grimmory's own logo, copied byte for byte from assets/logo.svg at v3.6.0 (3.6.0 redrew it in the web app's colours; the mark of the README and the web app). No separate trademark or brand policy found; the name and logo identify the product without endorsement.
- The three screenshots are copied byte for byte from the official documentation repository grimmory-tools/grimmory-docs at commit 2a0f2bc, "update docs for 3.6.0" (Git LFS objects, fetched from media.githubusercontent.com): src/assets/images/grid/overview/dark.png, metadata-center/book-details/dark.png and pdf-reader/pdf-reader-overview/dark.png (the last unchanged since 926b997). The documentation repository names no licence; the pictures show Grimmory's AGPL-3.0 interface. UI attribution: Grimmory contributors. Sample library of public-domain books with their covers (paintings) and a sample user "John Doe". Inspected in full: no credentials or personal data.
- Asset hashes are in asset-provenance.json.
