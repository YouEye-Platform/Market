# LocalAI listing assets

- `icon.svg`: the Lucide icon "cpu" from `lucide-static` 1.91.0 (https://unpkg.com/lucide-static@1.91.0/icons/cpu.svg),
  ISC License, Copyright (c) 2026 Lucide Icons and Contributors; only its stroke colour is set (`#6366f1` for
  `currentColor`) so it shows on light and dark tiles. It is not LocalAI's logo: LocalAI's name, logo and mascot are
  outside its MIT licence (its BRAND-USAGE.md), so the Market shows a plain icon and names LocalAI only to say what the
  app is. LocalAI has not endorsed this listing.
- `screenshots/`: captured by the YouEye Market on a test box running LocalAI, of the page's main panel only (no logo,
  no mascot), with demo content.

agents-guide.json is part of LocalAI's own API description, from
https://raw.githubusercontent.com/mudler/LocalAI/v5.3.1/swagger/swagger.json
(MIT, Copyright (c) 2023-2025 Ettore Di Giacinto, like the rest of the repository). Changed by YouEye on 2026-12-31:
only the 91 calls a person uses every day were kept; the values of the three /v1 calls for chat, embeddings and
pictures were cut to the common ones; some summaries and descriptions were added. The Market publishes a shortened
form of it (docs/agents.md).
