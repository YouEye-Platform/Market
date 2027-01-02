#!/usr/bin/env bash
# Yuvomi's data: its encrypted SQLite database (SQLCipher). It is read in Yuvomi's own container, by its node user with
# its own driver and key, so the app must run; the key never leaves the container. Each table: row count and a hash of
# its rows without empty (NULL) columns and without values that are their column's default, so a column a migration adds
# changes nothing until something is written to it. Shown, not compared: what the app rewrites by itself (sessions,
# migrations, sync times, token use, the search index, the counters behind its live updates,
# the connections of AI apps).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
box "incus exec app-yuvomi -- setpriv --reuid=node --regid=node --init-groups -- node --input-type=module -" <<'JS'
import crypto from 'node:crypto';
import fs from 'node:fs';
import Database from '/app/server/utils/sqlite-driver.js';
const db = new Database(process.env.DB_PATH || '/data/yuvomi.db', { fileMustExist: true, readonly: true, timeout: 10000 });
const secret = process.env.DB_ENCRYPTION_KEY || fs.readFileSync('/data/.secrets/DB_ENCRYPTION_KEY', 'utf8').trim();
db.pragma("cipher = 'sqlcipher'");
db.pragma('key="x\'' + Buffer.from(secret, 'utf8').toString('hex') + '\'"');
const shown = /^(sessions|schema_migrations|sync_config|api_tokens|search_index.*|sqlite_.*|live_change_.*|health_changes|health_feed_state|oauth_(connections|records|signing_key))$/;
const hash = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
const plain = (v) => (Buffer.isBuffer(v) || v instanceof Uint8Array ? hash(v) : v);
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map((t) => t.name);
console.log('~ yuvomi tables ' + tables.length);
for (const t of tables) {
  const rows = db.prepare('SELECT * FROM "' + t + '"').all();
  if (shown.test(t)) { console.log('~ yuvomi ' + t + ' ' + rows.length); continue; }
  if (!rows.length) continue;
  const start = {}; // each column's default value (one that calls a function, such as the time, never matches)
  for (const c of db.prepare('PRAGMA table_info("' + t + '")').all()) {
    if (c.dflt_value !== null && !c.pk) start[c.name] = db.prepare('SELECT ' + c.dflt_value + ' AS v').get().v;
  }
  const text = rows.map((r) => JSON.stringify(Object.keys(r).sort().filter((k) => r[k] !== null && r[k] !== start[k]).map((k) => [k, plain(r[k])]))).sort().join('\n');
  console.log('yuvomi ' + t + ' ' + rows.length + ' ' + hash(text));
}
console.log('yuvomi integrity ' + db.pragma('integrity_check', { simple: true }) + ', broken links ' + db.pragma('foreign_key_check').length);
JS
