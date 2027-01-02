# Maintaining Wikiless (`wikiless`)

## Upstream
- Project: https://github.com/tiekoetter/Wikiless; image: `ghcr.io/tiekoetter/wikiless` (built by upstream, linux/amd64 only), with a Valkey sidecar (`docker.io/valkey/valkey`)
- Versions: Wikiless has no releases or version tags. Ours is the build date of the image, and the manifest comment names the upstream commit. The tracked image is `:latest`: a new digest is a new build.
- Release notes: none; read the commit log at https://github.com/tiekoetter/Wikiless/commits

## Data that matters
- `/wikiless/media` and the Valkey `/data` are both `kind: cache`: nothing of the household's is stored. An update empties the page cache.
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- Pin the index digest of the new `:latest` and check that it exists. Only amd64 is published upstream.
- Keep `THEME`, `WIKIMEDIA_USERAGENT` and the `WIKILESS_*` instance settings unset (upstream defaults): pages follow the browser's light or dark setting, and Wikimedia sees Wikiless's own user agent.
- The app has no sign-in of its own and stays behind the YouEye gate.

## Gotchas and past incidents
- 2027-01-01: upstream build 864b1af updates only node-html-parser (9.0.23 to 9.0.24: unclosed `caption`, `colgroup` and `thead`, `textContent`, inserting one node twice, attribute names are checked when an attribute is set); same image configuration. Wikiless sets only `href`, so the new check can't stop a page. Shipped as 2027.1.1.
- 2026-12-30: upstream build f15d3f5 updates only http-proxy-agent and https-proxy-agent (9.1.0 to 9.1.1, with agent-base 9.0.1 and proxy-agent-negotiate 1.1.1); same image configuration, and a comparison of every file in the changed layers shows nothing else. Wikiless loads them only when `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY` or `WIKILESS_HTTP_PROXY` is set (`gotOptionsForUrl` in `src/utils.js`); we set none. It was upstream's second build on 2026-12-29, so it shipped as 2026.12.29.2.
- 2026-12-29: upstream build e87b0f5 updates only node-html-parser (9.0.22 to 9.0.23: `replaceWith()`, `set_content()` and `closest()`); same image configuration. Wikiless uses `replaceWith()` to put wide tables (`table.wikitable`) in a scrolling box, so compare articles with many tables before and after such an update, not only plain ones. Shipped as 2026.12.29.
- 2026-12-27: upstream build 42ae264 only adds a funding file to the repository; every image layer is byte-identical to the build before, only the labels (date, commit) differ. Shipped as 2026.12.27 so the pin stays on the tagged build, because a registry may delete untagged digests. Compare the layers' `diff_ids` first: when they are all the same, the app cannot have changed.
- 2026-12-23: upstream build 0c684c2 only moves the base image from Node.js 26.15.0 to 26.15.1; no app change, same image configuration. Shipped as 2026.12.23.
- 2026-12-22: upstream build 2f72996 adds Dracula themes and optional settings for instance name, operator links, About page and Redis socket or database (`WIKILESS_*`, `REDIS_SOCKET`, `REDIS_DB`; README). All stay unset here. The image configuration is unchanged; the page cache keys changed, which an update empties anyway. Shipped as 2026.12.21.
- 2026-12-18: upstream build 6d7adff updates Got to 16.3.2 to fix its build. The runtime configuration is unchanged. Shipped as 2026.12.17.
- 2026-12-16: upstream build 3437767 updates Node.js to 26.15.0, Got to 16.3.1 and express-rate-limit to 8.7.6. The image's user, port, entrypoint and storage requirements are unchanged. This is the 2026.12.15 build.
- 2026-12-15: upstream's audit workflow (commit 4446063) moved the parser's selector stack up majors: node-html-parser 9.0.22 with css-select 7.0.0, css-what 8.1.0, domutils 4.1.2, domhandler 6.0.1, entities 9.0.0 (its own entities stays 8.0.0). Same image config: shipped as 2026.12.14. Its `.github/npm-audit-report.md` now lists no findings. A selector-library major can change page output: compare articles before and after (on the lived-in test box: the same pages, the same bytes).
- 2026-12-12: dependency bumps upstream (node-html-parser 9.0.18, css-select 5.2.2, css-what 6.2.2; commits 49267c7 and 01fbad4, the second by its npm audit workflow), same image config: shipped as 2026.12.12. Upstream's `.github/npm-audit-report.md` still lists three moderate css-what advisories (fixed only in css-what 8.1.0, which node-html-parser 9 doesn't take); Wikiless runs only its own selectors on Wikipedia's HTML. Read that file at each update.
- 2026-12-11: a dependency bump upstream (node-html-parser 9.0.14, commit 169523f; cross-spawn is dev-only), same image config: shipped as 2026.12.10.
- 2026-12-10: a dependency bump upstream (node-html-parser 9.0.12, commit abfae65), same image config: shipped as 2026.12.9.
- 2026-12-09: Valkey 8.1.12 → 8.1.13 as 2026.12.8.1 (a helper image update adds a part to upstream's build date; the next upstream build is newer either way). Valkey's `/data` is `kind: cache`, so a Valkey patch converts nothing.
- 2026-12-09: a dependency bump upstream (node-html-parser 9.0.10, commit 8a6ca60), same image config: shipped as 2026.12.8.
- 2026-12-06: an image rebuild on Node.js 26.14.0 with no app change shipped as a new date version.
- 2026-11-29: the design changed upstream (light and dark by browser setting); the screenshots are our own captures of it, so recapture them after a visible redesign.
- 2026-12-30 (2026.12.29.1), shared limit: `TRUST_PROXY_ADDRESS` defaults to 127.0.0.1, so the 120 a minute for uncached
  media and `/about` (`src/routes.js`) was one budget for the household. Now it is Caddy's one address
  (`${app.proxy_address}`, YouEye 0.14.0).
