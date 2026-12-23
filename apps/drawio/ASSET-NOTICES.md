# draw.io presentation and source notices

Reviewed 2026-12-24 for draw.io 33.0.8.

- Application source: https://github.com/jgraph/drawio/tree/v33.0.8, Apache License 2.0 (LICENSE.upstream.txt). Its icon
  sets, stencil libraries and templates may not be used in Atlassian products or the Atlassian marketplace (README.md).
- Official image docker.io/jgraph/drawio:33.0.8 (pushed 2026-12-23), index
  sha256:6b303cc49aa0ff2d1c6d881808ef14994c817212ed3660e2f53ae3996b043b9b (linux/amd64, linux/arm64). YouEye runs it
  unmodified and sets only its documented variables. Upstream describes it as a test version for evaluating draw.io.
- draw.io is a registered trademark of draw.io Ltd. The name is used in text only to say what the app is
  (https://www.drawio.com/trust/trademarks/). This listing is not made or endorsed by draw.io Ltd.
- icon.svg is not draw.io's logo, which needs written permission: it is the Lucide icon "workflow" from lucide-static
  1.91.0 (https://unpkg.com/lucide-static@1.91.0/icons/workflow.svg), ISC License, Copyright (c) 2026 Lucide Icons and
  Contributors; only its stroke colour is set (`#ea580c` for `currentColor`) so it shows on light and dark tiles.
- screenshots/process.png and screenshots/network.png are upstream's own pictures of the editor from its home page,
  copied unmodified: https://www.drawio.com/img/home/editor-simple-bpmn.png and
  https://www.drawio.com/img/home/editor-classic-aws.png.
- Exact asset hashes are in asset-provenance.json.
