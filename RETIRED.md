# Retired Market Apps

Entries here are deliberately absent from the installable catalog. Their former
manifests and assets remain recoverable from Forgejo history. Re-adding an entry
requires the stated gate plus the Market's current metadata, immutable-image,
fresh-install, Scout, persistence, and repository acceptance gates.

## Planka

- Delisted: 2026-08-14
- Former Market version: 2.1.1
- Reason: the secure Community 2.2.1 release removed OIDC/SSO into the separately
  licensed paid edition. Its supported local login cannot complete behind the current
  YouEye forward-auth gate because both layers use the `accessToken` and
  `accessTokenVersion` cookie names on the application hostname.
- Acceptance outcome: rejected after an exact clean install of official immutable
  Community 2.2.1 index `sha256:125f45330853210c678fed1132bedc0912b4a11a27779b79802fbca108e069e2`.
  The terms and login APIs completed, but the authenticated client remained on an
  infinite loader. Community 2.1.1 was also rejected because it predates the 2.2.1
  path-traversal security fix.
- Re-entry gate: YouEye must namespace its outer-auth cookies for app hostnames, or
  the product must approve and license PLANKA Pro's OIDC integration. The resulting
  current secure release must then pass clean-install admin and standard-user board
  collaboration plus supported restart persistence.

## Redlib

- Delisted: 2026-08-14
- Former Market version: sha-a4d36e9
- Reason: the exact maintained candidate could not create the spoofed Reddit OAuth
  client that its anonymous browsing path requires. Reddit returned HTTP 403, and
  real home and subreddit journeys rendered Redlib's 404 error page.
- Acceptance outcome: rejected after an exact clean install of official immutable
  Quay index `sha256:e6647a94d553bf3f7c95c53fc6d9da5785e6c278d9002e99ea32abdb5e3c513a`.
  Container health alone did not satisfy the primary browsing gate.
- Re-entry gate: a maintained immutable release must use an upstream-supported
  Reddit access method and complete real home, subreddit, post, and comment journeys
  from a clean YouEye install and after a supported restart.

## SparkyFitness

- Left out: 2027-01-02. It was never listed, so no box has it from the Market.
- Version looked at: 1.14.1
- Reason: its license allows non-commercial use only. Any product or project primarily
  intended for commercial advantage needs the author's written permission. The author's
  commercial use policy (`COMMERCIAL.md`, sections 3 and 4) counts one-click templates
  and recipes on commercial platforms as such use, even when the app itself is free.
  Only volunteer-run stores that earn nothing for the platform hosting them are exempt,
  and this Market does not rely on that exemption. A household may still run it for
  itself with the project's own guide.
- Acceptance outcome: not built, not installed. From its source and documentation alone
  it looked suitable.
- Re-entry gate: written permission from the author for a listing in this Market, or a
  license or policy that allows one. The app then needs a full review as a new app.

## TeslaMate

- Left out: 2026-12-28. It was never listed, so no box has it from the Market.
- Version looked at: 4.6.0
- Reason: the project's trademark policy (`TRADEMARK.md`, 2026-09-23, sections 4 and 5)
  forbids providing the software to others, changed or unchanged, under its name or
  with its logos without the project's written consent. App ids and subdomains with
  the name are covered too. The free code license (AGPL-3.0-or-later) gives no right
  to the name. A household may still run it for its own cars with the project's own
  guide.
- Acceptance outcome: not built, not installed. From its source alone it looked
  suitable.
- Re-entry gate: written consent from the project for a listing in this Market, or a
  policy that allows one. The app then needs a full review as a new app.

## Whoogle

- Delisted: 2026-08-14
- Former Market version: 0.9.0
- Reason: on 2026-07-24 the upstream maintainer declared that Whoogle no longer
  returns search results because Google removed the final non-JavaScript request
  path, and ended releases, fixes, contributions, and deployment support.
- Acceptance outcome: rejected. A container-start smoke test cannot replace a
  working primary search journey.
- Re-entry gate: a maintained upstream or fork must publish an immutable reviewed
  release that completes real searches from a clean YouEye install and remains
  functional after a supported restart.
