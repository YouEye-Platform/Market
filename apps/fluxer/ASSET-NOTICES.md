# Fluxer presentation and source notices

Reviewed 2027-01-02 for 2026.1231.64307.

- Application source: https://github.com/fluxerapp/fluxer/tree/fluxer-release%402026.1231.64307. AGPL-3.0-or-later (LICENSE there). YouEye runs the official image unmodified; its own small module (youeye.mjs in youeye-app.yaml) is loaded beside it through a setting of Fluxer's own, and its source is in this folder.
- Official image: ghcr.io/fluxerapp/fluxer:2026.1231.64307, index sha256:ba5c91778ab2f2cec16d2f12aa4859389d67e2676ee86e1fbe027e6867179562 (linux/amd64, linux/arm64), signed by the release workflow of that repository (checked with cosign).
- icon.png is Fluxer's own app icon, copied unmodified from fluxer_static/web. Fluxer's artwork is copyright Fluxer Platform AB and licensed CC BY-SA 4.0 (fluxer_static/LICENSE).
- The screenshots are Fluxer's own, copied unmodified from its website, https://fluxer.com. The people and contents in them are invented.
- "Fluxer" and its logo are marks of Fluxer Platform AB. Its rules (https://fluxer.com/trademark) let others pass on unmodified or lightly patched builds under the name. They are used here only to name the application; this is not an official Fluxer service and claims no endorsement.
- Exact asset hashes are in asset-provenance.json.
