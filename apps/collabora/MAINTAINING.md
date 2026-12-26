# Maintaining Collabora Office for Web (`collabora`, formerly Collabora Online)

## Upstream
- Project: https://github.com/CollaboraOnline/online (the CODE image); image: `docker.io/collabora/code` (built by Collabora, multi-arch index, distroless)
- Versions: four-part tags (`26.04.7.1`, source tag `cp-26.04.7-1`); ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://www.collaboraoffice.com/code-26-04-release-notes/ (the line's page; the image label `release.notes` names it) and the tags at https://github.com/CollaboraOnline/online/tags

## Data that matters
- No data paths: documents stay in the app that opens them (WOPI); jails and the cache are scratch. Nothing to snapshot.
- Checks: none beyond the generic checks (there is no data store to read)

## Updating
- The manifest requires YouEye 0.11.0 or later (`opens:`); do not lower it.
- Everything is environment variables (`coolwsd --use-env-vars`): `aliasgroup1` (the WOPI host allow-list, a pattern for 10.x hosts; never unset, or upstream trusts the first host that connects), `server_name`, the framing policy, `extra_params` for TLS termination. Re-check that the names still exist after a bump (`initializeEnvOptions` in `wsd/COOLWSD.cpp`).
- The plain `password` variable is deprecated for `secure_password` (a PBKDF2 hash, `coolconfig generate-admin-password`) and leaves in 27.x (an `#error` at `COOLWSD_VERSION_MAJOR >= 27`): before the first 27 update, generate the hash at install (or move the console account another way) and test it as an update.
- There is no shell in the image, so no `command:` and no setup files; Nextcloud's `connect-collabora.yaml` does the wiring. After an update, open and save a document from Drive and from a connected Nextcloud.

## Gotchas and past incidents
- 2026-11-30: on YouEye 0.6.20 a connected Nextcloud lost its Valkey name after some starts (the suite's network DNS listed first in its resolv.conf); fixed in 0.6.21, hence the requirement.
- `internet: false` is deliberate: the WOPI host rule relies on the suite reaching only its own network. Update notices and outside AI providers are off; YouEye AI is on the app network.
- With ONLYOFFICE connected as well, Microsoft Office files open in ONLYOFFICE and OpenDocument files here; both keep working.
- Trademark attribution is in the long description and `ASSET-NOTICES.md`; keep it when the text changes.
- 2026-12-20, 26.04.7.1.1: upstream renamed the product to Collabora Office for Web (CODE = Collabora Office Development Edition) and moved its site to collaboraoffice.com; `name:`, the listing and the notices follow. The index dropped linux/ppc64le. New, all off by default and left off: the MCP endpoint `/cool/mcp` (needs `ai.mcp.enable` and a key), remote Python for `=PY()`, the file plugin, `/cool/collab`. Nextcloud's own text and its `connects:` entry still say "Collabora Online": rename them at Nextcloud's next update.
- 2026-12-25, 26.04.7.1.1.2 (same image): YouEye AI for the editor's assistant, as `--o:ai.*` options in `extra_params` (the image has no shell). `extra_params` is written twice in the manifest, in `env:` and in `ai:`: change both. The address goes without `/v1` (the suite adds it). `ai.allow_user_settings=false`, because the suite reaches no outside provider.
- 2026-12-26: **keep the `ai:` `extra_params` line exactly as it is in an update.** YouEye 0.12 and older takes AI Settings for on when a value mixes `${ai.*}` with other text, and then refuses an update that changes that line ("Update requires an unavailable installed credential or setting"), with AI Settings on or off (read in the code, not tried). An update that must change it `requires:` the YouEye version that has the fix. Until then don't put `${ai.*}` into a longer value in another app either.
