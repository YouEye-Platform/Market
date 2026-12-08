# Maintaining Zigbee2MQTT (`zigbee2mqtt`)

## Upstream
- Project: https://github.com/Koenkk/zigbee2mqtt; image: `docker.io/koenkk/zigbee2mqtt` (built by upstream; the same digest is on ghcr.io)
- Versions: semver (2.14.4); releases are frequent. Ours is the upstream version, plus `.N` for a YouEye rebuild of the same one (2.14.4.1 added the home-network access)
- Release notes: https://github.com/Koenkk/zigbee2mqtt/releases

## Data that matters
- `/app/data`: `configuration.yaml` (the network key, adapter, devices and their names), `database.db` (the paired devices), `youeye-mqtt.env` (the Mosquitto connection's settings, mode 0600), state and backups.
- Checks: none beyond the generic checks. A snapshot could hash `configuration.yaml` and read the device list from `database.db`.

## Updating
- Keep `configuration.yaml` and `youeye-mqtt.env` identical across the update, plus the USB pick and the Mosquitto connection. Never set the network key by env: `GENERATE` would make a new one at every start.
- Env is applied, and written into `configuration.yaml`, at every start. The manifest sets only the frontend on and `Z2M_ONBOARD_NO_REDIRECT`.
- The start command sources the connection's env file, exports `/dev/ttyZigbee` when the stick is there, and sets `Z2M_ONBOARD_FORCE_RUN` when the configuration names the stick but it is unplugged. A configuration with a network coordinator (`tcp://`) is left alone. Re-check the env names and the onboarding behaviour on each update.
- The `usb:` match list holds the coordinators `zigbee-herdsman` knows; add new ids when a release adds adapters.

## Gotchas and past incidents
- Zigbee2MQTT stops at start when it has no stick or no broker, and its web interface starts only after both, so the app would have no page; the start command keeps the onboarding page up instead.
- The web interface has no accounts, so the app stays behind the YouEye gate.
- Its page shows in Home Assistant's sidebar (`provides: type: page`, administrators only). It works because the frontend sends no `Content-Security-Policy` or `X-Frame-Options` (`lib/extension/frontend.ts`); re-check that on each update.
- 2026-12-02: the update from 2.14.3 to 2.14.4 took 36 s with configuration and connection unchanged. Tested with a fake USB stick; real hardware was not verified.
