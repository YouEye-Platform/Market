# Mumble presentation and source notices

Reviewed 2026-12-03 for Mumble 1.5.939.

- Application source: https://github.com/mumble-voip/mumble/tree/v1.5.939 (commit dfbac8d3d9c967003e74b4ffc5610f7d45e8f666), BSD-3-Clause, The Mumble Developers. Upstream licence: https://raw.githubusercontent.com/mumble-voip/mumble/v1.5.939/LICENSE.
- Image: the official docker.io/mumblevoip/mumble-server:v1.5.939 (https://github.com/mumble-voip/mumble-docker, BSD-3-Clause), index sha256:2373aaf071dfcea95b0d45bc2ddf6c10318674a313a7e4816e826e9ba4bca942 (linux/amd64, linux/arm64, linux/arm/v7), pushed 2026-10-11.
- icon.svg is Mumble's application logo, copied unmodified from https://raw.githubusercontent.com/mumble-voip/mumble/dfbac8d3d9c967003e74b4ffc5610f7d45e8f666/icons/mumble.svg under the repository's BSD-3-Clause licence. It identifies the application, with a link to https://www.mumble.info, and does not claim endorsement by The Mumble Developers.
- screenshots/main-window.png is the screenshot of Mumble's README, copied unmodified from https://raw.githubusercontent.com/mumble-voip/mumble/dfbac8d3d9c967003e74b4ffc5610f7d45e8f666/screenshots/Mumble.png (BSD-3-Clause, The Mumble Developers). screenshots/audio-settings.png is from Mumble's user documentation, copied unmodified from https://raw.githubusercontent.com/mumble-voip/mumble-www/f15a702967ba20fd6755739acee340de25c44553/hugo/content/documentation/user/audio-settings/audio-input.png (BSD-3-Clause, The Mumble Website Developers).
- YouEye writes no files into the app and copies or changes no upstream code: the install sets the image's documented environment (MUMBLE_SUPERUSER_PASSWORD, MUMBLE_CONFIG_SERVERPASSWORD) and starts the image's own entrypoint, without the SuperUser password once the server has its database.
- Exact asset hashes are in asset-provenance.json.
