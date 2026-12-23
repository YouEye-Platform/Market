# Kiwix presentation and source notices

Reviewed 2026-12-23 for kiwix-serve 4.0.0.

- Application source: https://github.com/kiwix/kiwix-tools/tree/4.0.0 (commit bfacc5f17706852626fc87e16159ea39c13cccc8), GPL-3.0; its web UI comes from libkiwix (https://github.com/kiwix/libkiwix, GPL-3.0). Exact upstream COPYING retained in LICENSE.upstream.txt; preserve its notices.
- Release: https://github.com/kiwix/kiwix-tools/releases/tag/4.0.0.
- Official image ghcr.io/kiwix/kiwix-serve:4.0.0 (built 2026-12-22), index sha256:7fb50a2b81e5806c63393c51d5777c71f18611b099ce90695e5cb973447a4ee3 (linux/386, linux/amd64, linux/arm64, linux/arm/v6, linux/arm/v7).
- icon.svg is Kiwix's app icon (the kiwi), copied unmodified from the official Kiwix desktop app repository at tag 2.5.1: https://raw.githubusercontent.com/kiwix/kiwix-desktop/2.5.1/resources/icons/kiwix-app-icons-square.svg (repository licence GPL-3.0; no separate brand rules found). It identifies the application and does not claim endorsement by Kiwix or Wikimedia CH.
- Screenshots are own captures (2026-11-24, kiwix-serve 3.8.2 on a YouEye test box; compared with 4.0.0 on 2026-12-23: the pages look the same) because upstream's only screenshots (kiwix-tools docker/server/pictures) show the old 2.x library page. They show Kiwix's sample ZIM wikipedia_en_ray-charles_maxi_2026-10 (download.kiwix.org): article text from English Wikipedia, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/; Wikipedia contributors, https://en.wikipedia.org/wiki/Ray_Charles); the photo is Ray_Charles_classic_piano_pose.jpg (Maurice Seymour, 1969), public domain per Wikimedia Commons. The Kiwix UI is GPL-3.0 (libkiwix).
- Exact asset hashes are in asset-provenance.json.
