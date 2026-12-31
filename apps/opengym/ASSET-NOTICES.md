# openGym presentation and source notices

- Unmodified upstream containers: [`opengym-web:1.4.7`](https://github.com/DuarteSantos8/openGym/pkgs/container/opengym-web) and [`opengym-api:1.4.7`](https://github.com/DuarteSantos8/openGym/pkgs/container/opengym-api). The corresponding [source](https://github.com/DuarteSantos8/openGym/tree/v1.4.7) is AGPL-3.0-or-later; see upstream's [license](https://github.com/DuarteSantos8/openGym/blob/v1.4.7/LICENSE) and [notices](https://github.com/DuarteSantos8/openGym/blob/v1.4.7/NOTICE.md).
- The exercise stills and animations included by upstream are licensed to openGym by Gym visual and are not covered by the AGPL. None is copied into the listing assets.
- `icon.svg` is the unmodified rounded app icon from `website/brand/kit/icons/` at v1.4.7. The [openGym brand guidelines](https://opengym.ch/brand#using-h) allow referential use without implying endorsement; the name and logo are separate from the code license.
- `home.png`, `workout.png` and `stats.png` are upstream's official screenshots, copied byte for byte from `assets/screenshots/` at v1.4.7. The anatomical maps visible in two screenshots use MIT-licensed MuscleMap geometry by Melih Colpan (see upstream's notices).
- Exact sources and asset hashes are recorded in `asset-provenance.json`.

agents-guide.json is openGym's own API description, from
https://raw.githubusercontent.com/DuarteSantos8/openGym/v1.4.7/api/openapi.yaml
(AGPL-3.0-or-later, like the rest of the repository). Changed by YouEye on 2026-12-31: written as JSON and cut to the four calls a personal key opens, with clearer summaries. The Market publishes a shortened form of it (docs/agents.md).
