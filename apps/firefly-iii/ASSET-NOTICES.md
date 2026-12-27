# Firefly III presentation and source notices

Reviewed 2026-11-24 for 6.7.9; 2026-11-27 for 6.7.12; 2026-11-29 for 6.7.14; 2026-12-02 for 6.7.15; 2026-12-12 for 6.7.17; 2026-12-27 for 6.7.24: icon, screenshots and LICENSE are byte-identical at v6.7.24.

- Application source and UI: https://github.com/firefly-iii/firefly-iii/tree/v6.7.24, AGPL-3.0. Exact upstream LICENSE retained in LICENSE.upstream.txt; preserve its notices.
- Release: https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.24.
- Official image: docker.io/fireflyiii/core:version-6.7.24, index sha256:86e8bc9be181fb36f038d262b5246ba21e4dc350238096609ccb9f2dd33ea46b (linux/amd64, linux/arm64; revision 6534e32814746d805f75b5839fdfee974dd19068). Upstream rebuilds the tag; the digest is the pin.
- icon.svg is Firefly III's own logo, copied unmodified from https://raw.githubusercontent.com/firefly-iii/firefly-iii/v6.7.24/public/maskable-icon.svg (AGPL-3.0 header in the file, (c) 2022 james@firefly-iii.org; the README credits the logo to Cherie Woo; no separate trademark policy found). It identifies the application and does not claim endorsement by the Firefly III project.
- Screenshots are copied unmodified from the Firefly III repository at tag v6.7.24 (.github/assets/img/, shown in the README). They show upstream's demo data in device mock-ups. No passwords, tokens or private addresses.
- YouEye's setup/install.yaml calls Firefly III's own classes (UserRepository, NewUserRegistered) to create the owner account; no upstream code is copied.
- At start YouEye changes one line of 6.7.24 (app/Listeners/Model/Webhook/SendsWebhookMessages.php), the same change upstream made after the release for issue 13562 (https://github.com/firefly-iii/firefly-iii/issues/13562). The exact change is in S6_STAGE2_HOOK in youeye-app.yaml.
- Exact asset hashes are in asset-provenance.json.
