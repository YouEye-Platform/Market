# Maintaining Pangolin (`pangolin`)

## Upstream

- Image: `docker.io/fosrl/newt`, published by Pangolin. Pin the multi-architecture index for the latest stable release.
- Releases: https://github.com/fosrl/newt/releases

## Data that matters

- YouEye app inputs carry the Newt site ID, secret and endpoint. The Pangolin server owns the site and its private resources.

## Updating

- Qualify against Pangolin Cloud or a private Pangolin deployment. Confirm that the existing site reconnects and a separate Pangolin client can open an HTTPS app through its private resource after an update and restore.
- The startup command clears Newt's health file before launching the client. Newt writes it once the tunnel is ready. Check private resource access from a second device after updating.
