# World Monitor listing assets

- `icon.png`: World Monitor's own logo (`public/favico/worldmonitor-icon-1024.png` at tag v2.11.12), copied byte for byte and used
  unmodified, only to identify the app. The code is AGPL-3.0-only; the name and the logo are the project's trademarks
  (`TRADEMARK.md` upstream), and this listing says that the project does not run or endorse it.
- `screenshots/dashboard.webp`, `screenshots/phone.webp`: upstream's own pictures of the app (`public/pwa/dashboard-wide.webp` and
  `public/pwa/dashboard-narrow.webp` at tag v2.11.12), copied byte for byte. AGPL-3.0-only, Copyright (C) Elie Habib.
- `agents-guide.json`: made from upstream's own API description (`docs/api/*.openapi.json` at tag v2.11.12, AGPL-3.0-only, Copyright (C)
  Elie Habib) by this catalog's `scripts/worldmonitor-guide.mjs`: the files joined, answers, examples and notes on paid plans taken
  out, summaries put together from upstream's names and descriptions, and the calls left out that the script lists.
- `LICENSE.upstream.txt`: World Monitor's licence.
