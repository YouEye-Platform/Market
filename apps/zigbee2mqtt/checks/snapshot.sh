#!/usr/bin/env bash
# Zigbee2MQTT's data in /app/data: the configuration (network key, adapter, devices' names; Zigbee2MQTT rewrites it
# only when something changed), the Mosquitto connection's file, the coordinator backup and the paired devices in
# database.db, by hash and mode, never their contents. The start script and the warning page are rewritten by every
# update, and the script's own markers (the stick it last saw, an unplugged stick, a switch) come and go: shown, not
# compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-$APP_ID
tmp="/tmp/youeye-check-$APP_ID-$$"
box "rm -rf $tmp && mkdir -p $tmp && for f in configuration.yaml youeye-mqtt.env coordinator_backup.json database.db youeye-start.sh youeye-stick-page.js youeye-autosetup youeye-stick youeye-away youeye-switch; do \
       $(pull "$c" "/app/data/\$f" "$tmp/\$f") >/dev/null 2>&1 || true; done"
box "cd $tmp && for f in configuration.yaml youeye-mqtt.env coordinator_backup.json; do \
       if [ -e \$f ]; then echo \"\$f \$(sha256sum < \$f | cut -c1-16)\"; else echo \"\$f absent\"; fi; done; \
     if [ -e database.db ]; then echo \"database.db devices \$(grep -c '\"type\":\"\(Router\|EndDevice\)\"' database.db || true)\"; \
       echo \"database.db ieee \$(grep -o '\"ieeeAddr\":\"[^\"]*\"' database.db | sort | sha256sum | cut -c1-16)\"; else echo 'database.db absent'; fi; \
     if [ -e youeye-start.sh ]; then echo \"~ youeye-start.sh \$(sha256sum < youeye-start.sh | cut -c1-16)\"; else echo '~ youeye-start.sh absent'; fi; \
     if [ -e youeye-stick-page.js ]; then echo \"~ youeye-stick-page.js \$(sha256sum < youeye-stick-page.js | cut -c1-16)\"; fi; \
     if [ -e youeye-autosetup ]; then echo '~ automatic setup pending'; fi; \
     if [ -e youeye-stick ]; then echo \"~ stick \$(cat youeye-stick)\"; fi; \
     if [ -e youeye-away ]; then echo '~ stick unplugged'; fi; \
     if [ -e youeye-switch ]; then echo '~ switch to another type of stick unfinished'; fi; \
     cd / && rm -rf $tmp"
