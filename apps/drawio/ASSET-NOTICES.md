# draw.io presentation and source notices

Reviewed 2026-12-25 for draw.io 33.0.9.

- Application source: https://github.com/jgraph/drawio/tree/v33.0.9, Apache License 2.0 (LICENSE.upstream.txt). Its icon
  sets, stencil libraries and templates may not be used in Atlassian products or the Atlassian marketplace (README.md).
- Official image docker.io/jgraph/drawio:33.0.9 (pushed 2026-12-23), index
  sha256:81fd604e330b2c96fd057a7225361e2032b95a9bdafaeb19c84906fccd9a112d (linux/amd64, linux/arm64). YouEye runs it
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
