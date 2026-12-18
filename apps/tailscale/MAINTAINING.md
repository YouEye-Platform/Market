# Maintaining Tailscale (`tailscale`)

## Upstream

- Image: `docker.io/tailscale/tailscale`, published by Tailscale. Pin the multi-architecture index for the latest Linux stable version.
- Releases: https://tailscale.com/changelog. A later mobile-only tag does not change the container.

## Data that matters

- `/var/lib/tailscale` contains node and login state. Compare its node ID from `tailscale status --json` before and after updating or restoring.
- The optional auth key and control-server address come from YouEye app inputs.

## Updating

- Qualify with a live tailnet or a private Headscale server. Confirm that the device and its route approval survive and that a second device can still open an HTTPS app through the VPN.
- Keep userspace networking, the persistent state directory and a sign-in wait that leaves the app running. `TS_AUTH_ONCE=false` reapplies the route and exit-node flags after settings change.
