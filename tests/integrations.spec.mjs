// Every app's integrations.yaml is valid (docs/integrations.md). Needs the yaml package of a YouEye checkout
// (YOUEYE_ROOT), like the generator; skipped without one.
import { existsSync } from 'node:fs';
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
