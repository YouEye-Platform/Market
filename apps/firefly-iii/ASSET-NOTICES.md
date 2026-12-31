# Firefly III presentation and source notices

Reviewed 2026-11-24 for 6.7.9; 2026-11-27 for 6.7.12; 2026-11-29 for 6.7.14; 2026-12-02 for 6.7.15; 2026-12-12 for 6.7.17; 2026-12-27 for 6.7.24; 2026-12-30 for 6.7.25: icon, screenshots and LICENSE are byte-identical at v6.7.25.

- Application source and UI: https://github.com/firefly-iii/firefly-iii/tree/v6.7.25, AGPL-3.0. Exact upstream LICENSE retained in LICENSE.upstream.txt; preserve its notices.
- Release: https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.25.
- Official image: docker.io/fireflyiii/core:v6.7.25, index sha256:725ab52491ee85353234440e831e649b6bf35de84c6d2ee283324cfe055f0d60 (linux/amd64, linux/arm64; revision 37a3ffe413aced383cc3f3037b79030f5e2ee26a). Upstream rebuilds the tag; the digest is the pin.
- icon.svg is Firefly III's own logo, copied unmodified from https://raw.githubusercontent.com/firefly-iii/firefly-iii/v6.7.25/public/maskable-icon.svg (AGPL-3.0 header in the file, (c) 2022 james@firefly-iii.org; the README credits the logo to Cherie Woo; no separate trademark policy found). It identifies the application and does not claim endorsement by the Firefly III project.
- Screenshots are copied unmodified from the Firefly III repository at tag v6.7.25 (.github/assets/img/, shown in the README). They show upstream's demo data in device mock-ups. No passwords, tokens or private addresses.
- YouEye's setup/install.yaml calls Firefly III's own classes (UserRepository, NewUserRegistered) to create the owner account; no upstream code is copied.
- At start YouEye changes one line of 6.7.25 (app/Api/V1/Requests/Models/Transaction/TransactionTypeApiRequest.php), so that a list of transactions asked for without a type is not empty; upstream corrected the same line after the release. The exact change is in S6_STAGE2_HOOK in youeye-app.yaml.
- Exact asset hashes are in asset-provenance.json.

agents-guide.json is Firefly III's own API description, version 6.7.8 (the newest published one), from
https://raw.githubusercontent.com/firefly-iii/api-docs/599501f4eb55b4078f4670d27bd9eebd370b8f31/dist/firefly-iii-v6.7.8-v1.yaml
(AGPL-3.0, like the rest of that repository). Changed by YouEye on 2026-12-31: turned from YAML into JSON; uploads,
the X-Trace-Id header value and two calls the app no longer has or that are not needed were left out; summaries and
descriptions were added to the common calls. The Market publishes a shortened form of it (docs/agents.md).
