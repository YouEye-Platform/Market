// Every app's integrations.yaml is valid (docs/integrations.md). Needs the yaml package of a YouEye checkout
// (YOUEYE_ROOT), like the generator; skipped without one.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));
const youeye = process.env.YOUEYE_ROOT || resolve(root, '..', 'YouEye');
const skip = existsSync(join(youeye, 'control-panel', 'node_modules', 'yaml')) ? false : `no YouEye checkout with control-panel/node_modules at ${youeye} (set YOUEYE_ROOT)`;
const run = (...args) => spawnSync(process.execPath, [join(root, 'scripts', 'integrations.mjs'), ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, YOUEYE_ROOT: youeye } });

test('every app has a valid integrations.yaml', { skip }, () => {
  const result = run('--check', '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('the matching script answers for an app, a feature and the missing list', { skip }, () => {
  for (const args of [['sonarr', '--json'], ['--feature', 'sso', '--json'], ['--feature', 'drive', '--json'], ['--missing', '--json']]) {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    JSON.parse(result.stdout);
  }
});

test('--undecided gives a new app one group with its links both ways, and none once they are decided', { skip }, () => {
  const market = mkdtempSync(join(tmpdir(), 'market-links-'));
  const app = (id, file) => {
    mkdirSync(join(market, 'apps', id), { recursive: true });
    writeFileSync(join(market, 'apps', id, 'youeye-app.yaml'), `id: ${id}\nname: ${id}\nversion: 1.0.0\n`);
    writeFileSync(join(market, 'apps', id, 'integrations.yaml'), `upstream: "1"\nchecked: 2026-12-25\nsources: [https://example.org]\n${file}`);
  };
  const call = (...args) => spawnSync(process.execPath, [join(root, 'scripts', 'integrations.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, YOUEYE_ROOT: youeye, MARKET_ROOT: market } });
  const groups = () => { const r = call('--undecided', '--json'); const g = JSON.parse(r.stdout); assert.equal(r.status, g.length ? 1 : 0); return g; };
  try {
    app('lamp', 'uses:\n  - protocol: mqtt\n');
    app('sensor', 'uses:\n  - protocol: mqtt\n');
    app('reader', 'offers:\n  - protocol: api\n');
    assert.deepEqual(groups(), []);
    // The new app: two apps can use it, and it can use a third.
    app('broker', 'uses:\n  - app: reader\noffers:\n  - protocol: mqtt\n');
    const open = groups();
    assert.deepEqual(open.map((g) => g.app), ['broker']);
    assert.deepEqual(open[0].links.map((l) => l.link).sort(), ['broker>reader', 'lamp>broker', 'sensor>broker']);
    // Decided: planned, declined for one pair, waiting.
    app('lamp', 'uses:\n  - protocol: mqtt\n    decision: planned\n    when: with the smart home apps\n');
    app('sensor', 'uses:\n  - protocol: mqtt\n  - app: broker\n    decision: declined\n    reason: it has a broker of its own\n');
    app('broker', 'uses:\n  - app: reader\n    decision: waiting\n    on: an upstream API\noffers:\n  - protocol: mqtt\n');
    assert.deepEqual(groups(), []);
    assert.equal(call('--check', '--strict').status, 0);
    assert.match(call('--missing').stdout, /planned: with the smart home apps/);
    app('lamp', 'uses:\n  - protocol: mqtt\n    decision: planned\n');
    assert.match(call('--check').stdout, /a planned entry says when it is built/);
  } finally { rmSync(market, { recursive: true, force: true }); }
});
