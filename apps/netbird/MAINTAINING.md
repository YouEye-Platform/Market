# Maintaining NetBird (`netbird`)

## Upstream

- Image: `docker.io/netbirdio/netbird`, published by NetBird. Pin the multi-architecture index for the latest stable release.
- Releases: https://github.com/netbirdio/netbird/releases

## Data that matters

- `/var/lib/netbird` holds enrollment state. Compare the peer ID in the management dashboard or API before updating and after restoring.
- YouEye app inputs hold the setup key and management server.

## Updating

- Qualify with a live NetBird network. Confirm that the routing peer remains the same and another peer can open an HTTPS app through the box resource.
- Keep userspace netstack and local forwarding enabled. The startup wrapper keeps the daemon available for status checks when enrollment fails.
