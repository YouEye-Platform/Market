# Firefly III presentation and source notices

Reviewed 2026-11-24 for 6.7.9; 2026-11-27 for 6.7.12; 2026-11-29 for 6.7.14; 2026-12-02 for 6.7.15; 2026-12-12 for 6.7.17: icon, screenshots and LICENSE are byte-identical at v6.7.17.

- Application source and UI: https://github.com/firefly-iii/firefly-iii/tree/v6.7.17, AGPL-3.0. Exact upstream LICENSE retained in LICENSE.upstream.txt; preserve its notices.
- Release: https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.17.
- Official image: docker.io/fireflyiii/core:version-6.7.17, index sha256:a779d12146e5fdbaa86e6a29aa1cec07b441252fc957c2dd18bb7be3c4b4e75d (linux/amd64, linux/arm64; revision 37bd1f624c17b86228906d2facac76040c11af2d). Upstream rebuilds the tag; the digest is the pin.
- icon.svg is Firefly III's own logo, copied unmodified from https://raw.githubusercontent.com/firefly-iii/firefly-iii/v6.7.17/public/maskable-icon.svg (AGPL-3.0 header in the file, (c) 2022 james@firefly-iii.org; the README credits the logo to Cherie Woo; no separate trademark policy found). It identifies the application and does not claim endorsement by the Firefly III project.
- Screenshots are copied unmodified from the Firefly III repository at tag v6.7.17 (.github/assets/img/, shown in the README). They show upstream's demo data in device mock-ups. No passwords, tokens or private addresses.
- YouEye's setup/install.yaml calls Firefly III's own classes (UserRepository, NewUserRegistered) to create the owner account; no upstream code is copied or changed.
- Exact asset hashes are in asset-provenance.json.
