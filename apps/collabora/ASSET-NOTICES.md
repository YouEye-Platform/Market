# Collabora Office for Web presentation and source notices

Reviewed 2026-11-24 for 26.04.6.2.1; again 2026-12-20 for 26.04.7.1.1 (upstream renamed Collabora Online to
Collabora Office for Web and CODE to Collabora Office Development Edition, and moved its site to collaboraoffice.com;
the logo and screenshots are unchanged).

- Application: Collabora Office Development Edition (CODE) 26.04.7.1, source
  https://github.com/CollaboraOnline/online.mirror/tree/cp-26.04.7-1 (development happens on Collabora's Gerrit;
  https://github.com/CollaboraOnline/online holds issues), Mozilla Public License 2.0 (COPYING at the tag). It is
  built on LibreOffice (MPL-2.0). The CODE theme (browser/branding, packaged as code-brand) is Apache-2.0 at the tag.
- Official image: docker.io/collabora/code:26.04.7.1.1, index
  sha256:4bd55e0ce1d019bd491c661136c69eac51d8e2d0b273ce3d3da33f54f2fc798d (linux/amd64, linux/arm64).
  YouEye runs it unmodified and only sets its documented environment (WOPI host allow-list, server name, frame
  ancestors, admin console account, TLS termination).
- Collabora, Collabora Office, Collabora Online, Collabora Office Development Edition (CODE) and the Collabora logo
  are trademarks of Collabora Productivity Ltd. The name and logo identify the unmodified upstream image
  (https://www.collaboraoffice.com/trademark-policy/, section 6); they imply no endorsement of YouEye.
- icon.svg is Collabora's logomark, taken from the theme's full logo
  https://raw.githubusercontent.com/CollaboraOnline/online.mirror/cp-26.04.6-2/browser/branding/themes/collabora-online-brand/images/full-logo.svg
  (Apache-2.0 file): the logomark group is copied unchanged; the wordmark group is left out and the svg element's
  size and viewBox fit the mark (the same mark collaboraonline.com uses alone as its favicon).
- Screenshots, copied byte for byte:
  - screenshots/writer.png, Collabora's own, from the product home page:
    https://www.collaboraonline.com/wp-content/uploads/2026/01/Draft-Legal-Document-scaled.png
  - screenshots/nextcloud-writer.png and screenshots/nextcloud-spreadsheet.png, the editor inside Nextcloud
    (Nextcloud Office), CC0-1.0:
    https://raw.githubusercontent.com/nextcloud/richdocuments/v12.0.2/screenshots/Nextcloud-writer.png
    https://raw.githubusercontent.com/nextcloud/richdocuments/v12.0.2/screenshots/Nextcloud-spreadsheet.png
- Exact asset hashes are in asset-provenance.json.
