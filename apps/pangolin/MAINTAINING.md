# Maintaining Pangolin (`pangolin`)

## Upstream

- Image: `docker.io/fosrl/newt`, published by Pangolin. Pin the multi-architecture index for the latest stable release.
- Releases: https://github.com/fosrl/newt/releases

## Data that matters

- YouEye app inputs carry the Newt site ID, secret and endpoint. The Pangolin server owns the site and its private resources.

## Updating

- Qualify against Pangolin Cloud or a private Pangolin deployment. Confirm that the existing site reconnects and a separate Pangolin client can open an HTTPS app through its private resource after an update and restore.
- The startup command clears Newt's health file before launching the client. Newt writes it once the tunnel is ready. Check private resource access from a second device after updating.
- A private server is enough: the `pangolin` and `gerbil` images (no Traefik), an integration API key, one Newt site, one private resource for the box's address with the wildcard alias, and Olm as the device outside. The server needs its admin before its first organization.
- Test both ways to connect: through the relay (direct UDP to the box blocked for the device outside) and directly.

## Gotchas and past incidents

- Newt's README says that Newt is being phased out in favour of the Pangolin CLI (`pangolin up site`), also at 1.22.2. Releases still come out. Check at each update whether the project names a successor image for sites; moving to it is a tested update that keeps the site's ID and secret.
