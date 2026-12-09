#!/usr/bin/env bash
# Your Spotify's data: its MongoDB (the mongo sidecar, database your_spotify), read through mongosh in that sidecar,
# so the app must be running (MongoDB's files can't be read while it is stopped). Each collection prints its
# document count and the md5 of its documents' ids in order (accounts, listens, tracks, artists, albums, playlists);
# its indexes and the migrations collection move with a new server version: shown, not compared. The database's
# feature compatibility version must stay; MongoDB's own version is shown. Ids and counts only, never a document.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
box "incus exec app-${APP_ID}-mongo -- sh -c 'cat > /tmp/youeye-snapshot.js && mongosh --quiet --norc your_spotify /tmp/youeye-snapshot.js; s=\$?; rm -f /tmp/youeye-snapshot.js; exit \$s'" <<'JS'
const crypto = require('crypto');
print('~ mongo version ' + db.version());
print('mongo feature compatibility ' + db.adminCommand({getParameter: 1, featureCompatibilityVersion: 1}).featureCompatibilityVersion.version);
const names = db.getCollectionNames().sort();
print('mongo your_spotify collections ' + names.length);
for (const n of names) {
  const c = db.getCollection(n);
  const h = crypto.createHash('md5');
  let count = 0;
  c.find({}, {_id: 1}).sort({_id: 1}).forEach(d => { h.update(EJSON.stringify(d._id) + '\n'); count++; });
  print((n === 'migrations' ? '~ ' : '') + 'mongo your_spotify ' + n + ' ' + count + ' ' + h.digest('hex'));
  print('~ mongo your_spotify ' + n + ' indexes ' + c.getIndexes().map(i => i.name).sort().join(','));
}
JS
