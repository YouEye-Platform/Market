# Maintaining draw.io (`drawio`)

## Upstream
- Project: https://github.com/jgraph/drawio; image: `docker.io/jgraph/drawio` (built by upstream from https://github.com/jgraph/docker-drawio, multi-arch)
- Versions: semver tags (`33.0.8`), several a week at times; ours is the upstream version, plus `.N` for a YouEye rebuild of the same one
- Release notes: https://github.com/jgraph/drawio/blob/dev/ChangeLog; the image's README (variables) at the same tag of docker-drawio

## Data that matters
- None: no data volume, no accounts. Diagrams live in Drive, on the person's device or in their browser's storage.
- Checks: none beyond the generic checks (nothing to snapshot)

## Updating
- After an update, open a `.drawio` file from Drive, change it and go back: the file must change, and open again. The
  exchange is `opens.files` (`by: message`): `init`, `load` (with `autosave` and `readOnly`), `autosave`, `save`,
  `status`. A renamed message or key there breaks Drive without failing the health check.
- Open one with view-only access too: `readOnly` in the `load` message must still lock the editor.
- Only `.drawio` and `.dio`: the editor answers every other type (`.svg`, `.png`, `.vsdx`, `.xml`) with draw.io's own
  format, which Drive would write under the old name.
- `DRAWIO_SERVER_URL` stays unset and `DRAWIO_VIEWER_URL` names upstream's hosted viewer: the manifest says why.
- Terms: the source is Apache-2.0; upstream calls the image a test version for evaluating draw.io and sells a production
  version. Its trademark guidelines allow the name in text and refuse the logo without written permission, so the icon
  is a plain one. Re-read https://www.drawio.com/trust/trademarks/ and the README's licence section at a major version.

## Gotchas and past incidents
- 2026-12-18: from 33.0 the image runs on workerd instead of Tomcat; the variables kept their names. 32.8.8 is the last
  Tomcat image and gets no fixes.
