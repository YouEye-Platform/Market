# Firefly III presentation and source notices

Reviewed 2026-11-24 for 6.7.9; 2026-11-27 for 6.7.12; 2026-11-29 for 6.7.14; 2026-12-02 for 6.7.15: icon, screenshots and LICENSE are byte-identical at v6.7.15.

- Application source and UI: https://github.com/firefly-iii/firefly-iii/tree/v6.7.15, AGPL-3.0. Exact upstream LICENSE retained in LICENSE.upstream.txt; preserve its notices.
- Release: https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.15.
- Official image: docker.io/fireflyiii/core:version-6.7.15, index sha256:f394519b738e72e55ad4f99916f30d04c2668709501a7f4267b50288ffe8db37 (linux/amd64, linux/arm64; revision 18542db456d7324d2572e9e8d6f5974f463d1960). Upstream rebuilds the tag; the digest is the pin.
- icon.svg is Firefly III's own logo, copied unmodified from https://raw.githubusercontent.com/firefly-iii/firefly-iii/v6.7.15/public/maskable-icon.svg (AGPL-3.0 header in the file, (c) 2022 james@firefly-iii.org; the README credits the logo to Cherie Woo; no separate trademark policy found). It identifies the application and does not claim endorsement by the Firefly III project.
- Screenshots are copied unmodified from the Firefly III repository at tag v6.7.15 (.github/assets/img/, shown in the README). They show upstream's demo data in device mock-ups. No passwords, tokens or private addresses.
- YouEye's setup/install.yaml calls Firefly III's own classes (UserRepository, NewUserRegistered) to create the owner account; no upstream code is copied or changed.
- Exact asset hashes are in asset-provenance.json.
