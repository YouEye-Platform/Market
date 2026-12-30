// What an agent may do without a tap, by the rules this Market publishes (docs/agents.md). Needs a YouEye checkout
// (YOUEYE_ROOT), like the generator; skipped without one.
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));
const youeye = process.env.YOUEYE_ROOT || resolve(root, '..', 'YouEye');
const panel = join(youeye, 'control-panel');
const skip = existsSync(join(panel, 'node_modules', 'tsx')) && existsSync(join(panel, 'src/lib/market/agent-rules.ts'))
  ? false : `no YouEye checkout with control-panel/node_modules at ${youeye} (set YOUEYE_ROOT)`;

/** Each call's fate with Look and change, by YouEye's own reading of a rule. */
function fates(app, calls) {
  const script = `
    import { readFileSync } from 'node:fs';
    import { parse } from 'yaml';
    import { agentRuleCovers } from './src/lib/market/agent-rules.ts';
    const [file, calls] = JSON.parse(readFileSync(0, 'utf8'));
    const rules = parse(readFileSync(file, 'utf8'));
    const named = (list, call) => (list ?? []).some((rule) => agentRuleCovers(rule, ...call.split(' ')));
    console.log(JSON.stringify(calls.map((call) => named(rules.never, call) ? 'never' : named(rules.ask, call) ? 'ask'
      : call.startsWith('DELETE ') && !named(rules.trash, call) ? 'ask' : 'goes')));`;
  const result = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', script],
    { cwd: panel, encoding: 'utf8', input: JSON.stringify([join(root, 'apps', app, 'agents.yaml'), calls]) });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

const cases = {
  'home-assistant': {
    ask: [
      // Deletes for good.
      'shopping_list/remove_item', 'shopping_list/clear_completed_items', 'todo/remove_item', 'calendar/delete_event',
      'imap/delete', 'onedrive/delete', 'minio/remove', 'group/remove', 'mealie/delete_mealplan', 'netgear_lte/delete_sms',
      'transmission/remove_torrent',
      // What opens the home or the car, and who else may.
      'nuki/lock_n_go', 'nuki/set_continuous_mode', 'schlage/add_code', 'schlage/delete_code', 'simplisafe/set_pin',
      'simplisafe/remove_pin', 'isy994/set_zwave_lock_user_code', 'subaru/unlock_specific_door',
      // Reaching the home from outside.
      'cloud/remote_connect', 'cloud/remote_disconnect',
    ].map((action) => `POST /api/services/${action}`),
    goes: ['shopping_list/add_item', 'shopping_list/complete_item', 'todo/add_item', 'light/turn_on', 'media_player/clear_playlist']
      .map((action) => `POST /api/services/${action}`),
  },
  immich: { ask: ['PUT /api/assets/copy', 'POST /api/shared-links'], goes: ['PUT /api/assets', 'POST /api/albums'] },
  vikunja: {
    ask: ['POST /api/v2/projects/7/duplicate', 'POST /api/v2/projects/7/shares'],
    goes: ['POST /api/v2/projects', 'POST /api/v2/projects/7/tasks'],
  },
};

for (const [app, wanted] of Object.entries(cases)) {
  test(`${app}: what waits for the person's tap, and what doesn't`, { skip }, () => {
    const calls = [...wanted.ask, ...wanted.goes];
    const got = fates(app, calls);
    assert.deepEqual(Object.fromEntries(calls.map((call, n) => [call, got[n]])),
      Object.fromEntries(calls.map((call) => [call, wanted.ask.includes(call) ? 'ask' : 'goes'])));
  });
}
