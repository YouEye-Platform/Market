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
- No vendor account is needed: the `netbird-server` image holds a complete server (management, signal, relay, STUN). With
  `NB_SETUP_PAT_ENABLED=true`, `POST /api/setup` with `create_pat` answers with an API token for groups, setup keys,
  networks and policies. Give it an address outside the home ranges: the app may not reach other devices at home.
- Test both ways to connect: through the relay, and directly (`netbird status -d` says `Relayed` or `P2P`).
- Test the start command too: change the management server to one that does not answer and back again, and stop the app
  while the server does not answer (seconds, not a minute).

## Gotchas and past incidents

- 2026-12-26 (0.86.0): the daemon connects by itself to the server saved in its data. `netbird up` then says "Already
  connected", or waits for good when that server is gone, so a management server changed in the app's settings was never
  used (also a typing mistake made at install). The start command runs `netbird down` first when the server differs from
  the one in `/var/lib/netbird/youeye-management-url`.
- 2026-12-26 (0.86.0): a shell acts on a stop only between commands or in `wait`. With `netbird up` in the foreground,
  each stop took 60 seconds while the server did not answer.
