# Maintaining Collabora Online (`collabora`)

## Upstream
- Project: https://github.com/CollaboraOnline/online (the CODE image); image: `docker.io/collabora/code` (built by Collabora, multi-arch index, distroless)
- Versions: four-part tags (`26.04.6.2`, source tag `cp-26.04.6-2`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://www.collaboraonline.com/code/ and the tags at https://github.com/CollaboraOnline/online/tags

## Data that matters
- No data paths: documents stay in the app that opens them (WOPI); jails and the cache are scratch. Nothing to snapshot.
- Checks: none beyond the generic checks (there is no data store to read)

## Updating
- The manifest requires YouEye 0.6.21 or later; do not lower it.
- Everything is environment variables (`coolwsd --use-env-vars`): `aliasgroup1` (the WOPI host allow-list, a pattern for 10.x hosts; never unset, or upstream trusts the first host that connects), `server_name`, the framing policy, `extra_params` for TLS termination. Re-check that the names still exist after a bump.
- There is no shell in the image, so no `command:` and no setup files; Nextcloud's `connect-collabora.yaml` does the wiring. After an update, open and save a document from a connected Nextcloud.

## Gotchas and past incidents
- 2026-11-30: on YouEye 0.6.20 a connected Nextcloud lost its Valkey name after some starts (the suite's network DNS listed first in its resolv.conf); fixed in 0.6.21, hence the requirement.
- `internet: false` is deliberate: the WOPI host rule relies on the suite reaching only its own network. Update notices and AI providers are off.
- With ONLYOFFICE connected as well, Microsoft Office files open in ONLYOFFICE and OpenDocument files here; both keep working.
- Trademark attribution is in the long description and `ASSET-NOTICES.md`; keep it when the text changes.
