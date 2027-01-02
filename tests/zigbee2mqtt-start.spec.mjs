// Zigbee2MQTT's start script, taken out of its manifest and run in its dry-run mode on fake sysfs trees: a stick that
// comes back, another type of stick, and everything that must stay as it is. No container and no stick needed.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const manifest = readFileSync(fileURLToPath(new URL('../apps/zigbee2mqtt/youeye-app.yaml', import.meta.url)), 'utf8');
// SCRIPT: another copy of the script (an older one, to see a case fail); SHELL_CMD: another shell, such as "busybox sh".
const script = process.env.SCRIPT ? readFileSync(process.env.SCRIPT, 'utf8')
  : manifest.split('- path: /app/data/youeye-start.sh\n')[1].split('template: |\n')[1].split(/\n(?! {6}|\n)/)[0].replace(/^ {6}/gm, '') + '\n';
const shell = (process.env.SHELL_CMD || 'sh').split(' ');

// USB ids and strings the script knows. /dev/null (1:3) stands in for the stick's device node.
const EMBER = ['10c4', 'ea60', 'Nabu Casa', 'SkyConnect v1.0'];
const EMBER2 = ['10c4', 'ea60', 'SONOFF', 'SONOFF Dongle Plus MG24'];
const ZSTACK = ['10c4', 'ea60', 'ITead', 'Sonoff Zigbee 3.0 USB Dongle Plus'];
const CONBEE = ['1cf1', '0030', 'dresden elektronik', 'ConBee II'];
const UNKNOWN = ['10c4', 'ea60', 'Silicon Labs', 'CP2102N USB to UART Bridge Controller'];

const NETWORK = 'advanced:\n  network_key:\n    - 1\n    - 2\nfrontend:\n  enabled: true\n  port: 8080\ndevices:\n  \'0x01\':\n    friendly_name: lamp\n';
const conf = (adapter, extra = '', port = '/dev/ttyZigbee') =>
  `version: 5\nmqtt:\n  base_topic: zigbee2mqtt\n  server: mqtt://broker:1883\nserial:\n  port: ${port}\n${adapter ? `  adapter: ${adapter}\n` : ''}${extra}${NETWORK}`;
const EMBER_BACKUP = '{"metadata":{"internal":{"ezspVersion":13}},"stack_specific":{"ezsp":{}}}';
const ZSTACK_BACKUP = '{"metadata":{"internal":{"znpVersion":2}},"stack_specific":{"zstack":{}}}';

function box(t, config, { backup, database = '{"id":1,"type":"Coordinator"}\n' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'z2m-start-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const data = join(dir, 'data');
  mkdirSync(data);
  writeFileSync(join(dir, 'start.sh'), script);
  const path = (name) => join(data, name);
  const self = {
    read: (name) => readFileSync(path(name), 'utf8'),
    has: (name) => existsSync(path(name)),
    write: (name, text) => writeFileSync(path(name), text),
    conf: () => self.read('configuration.yaml'),
    // One start: the stick (null: unplugged), and "continue" to press the warning page's button. As Zigbee2MQTT does,
    // a forced setup page leaves "onboarding: true" in the configuration.
    start(stick, press = '') {
      const sys = mkdtempSync(join(dir, 'sys-'));
      mkdirSync(join(sys, 'dev/char'), { recursive: true });
      if (stick) {
        const usb = join(sys, 'devices/usb1/1-1');
        mkdirSync(join(usb, '1-1:1.0/ttyUSB0'), { recursive: true });
        ['idVendor', 'idProduct', 'manufacturer', 'product'].forEach((name, i) => writeFileSync(join(usb, name), `${stick[i]}\n`));
        symlinkSync(join(usb, '1-1:1.0/ttyUSB0'), join(sys, 'dev/char/1:3'));
      }
      const [command, ...args] = shell;
      const run = spawnSync(command, [...args, join(dir, 'start.sh'), 'dry-run', sys, stick ? '/dev/null' : join(dir, 'no-stick'), data, press],
        { encoding: 'utf8', env: { PATH: process.env.PATH } });
      assert.equal(run.status, 0, run.stderr);
      assert.equal(run.stderr, '');
      if (run.stdout.includes('Z2M_ONBOARD_FORCE_RUN=1') && !/^onboarding: true$/m.test(self.conf())) self.write('configuration.yaml', `${self.conf()}onboarding: true\n`);
      return run.stdout;
    },
    // Zigbee2MQTT has started fully: it takes the line out.
    started: () => self.write('configuration.yaml', self.conf().replace('onboarding: true\n', '')),
  };
  if (config) self.write('configuration.yaml', config);
  if (backup) self.write('coordinator_backup.json', backup);
  if (database) self.write('database.db', database);
  return self;
}
const runs = (out) => { assert.doesNotMatch(out, /page=|FORCE_RUN|watch=/); assert.match(out, /SERIAL_PORT=\/dev\/ttyZigbee/); };

test('the same stick coming back starts Zigbee2MQTT by itself, every time', (t) => {
  const b = box(t, conf('ember'));
  runs(b.start(EMBER));
  for (let i = 0; i < 2; i += 1) {
    const away = b.start(null);
    assert.match(away, /page=setup\nwatch=back/);
    assert.match(b.conf(), /onboarding: true/);
    assert.match(b.start(null), /page=setup\nwatch=back/, 'a restart while it is away changes nothing');
    runs(b.start(EMBER));
    assert.equal(b.conf(), conf('ember'), 'the configuration is as before');
    assert.ok(!b.has('youeye-away'));
  }
});

test('a setup that was never finished keeps its page', (t) => {
  const waiting = `${conf('ember')}onboarding: true\n`;
  const b = box(t, waiting, { database: null });
  assert.match(b.start(EMBER), /page=setup/);
  const away = b.start(null);
  assert.match(away, /page=setup/);
  assert.doesNotMatch(away, /watch=/);
  assert.match(b.start(EMBER), /page=setup/);
  assert.match(b.start(ZSTACK), /page=setup/, 'and no warning: there is no network to lose');
  assert.equal(b.conf(), waiting);
});

test('another adapter chosen on the page meanwhile keeps the page', (t) => {
  const b = box(t, conf('ember'));
  b.start(EMBER);
  b.start(null);
  b.write('configuration.yaml', b.conf().replace('adapter: ember', 'adapter: zstack'));
  assert.match(b.start(ZSTACK), /page=setup/);
  assert.match(b.conf(), /adapter: zstack[^]*onboarding: true/);
});

test('a network adapter is left alone', (t) => {
  const tcp = conf('ember', '', 'tcp://192.0.2.7:6638');
  const b = box(t, tcp);
  const away = b.start(null);
  assert.doesNotMatch(away, /page=|watch=|SERIAL_PORT/);
  assert.equal(b.conf(), tcp);
  assert.ok(!b.has('youeye-away') && !b.has('youeye-stick'));
});

test('the automatic first setup is as before, and records its stick', (t) => {
  const b = box(t, null, { database: null });
  b.write('youeye-mqtt.env', "export ZIGBEE2MQTT_CONFIG_MQTT_SERVER='mqtt://broker:1883'\n");
  const out = b.start(EMBER);
  assert.match(out, /SERIAL_ADAPTER=ember/);
  assert.match(out, /SERIAL_RTSCTS=true/);
  assert.match(out, /Z2M_ONBOARD_NO_SERVER=1/);
  assert.match(b.read('youeye-stick'), /SkyConnect/);
  b.write('configuration.yaml', conf('ember'));
  b.write('database.db', '{"id":1}\n');
  assert.match(b.start(ZSTACK), /page=warning ember zstack/, 'a swap before the second start is warned about');
});

test('the automatic first setup knows SONOFF\'s Dongle-MP10 by its own id', (t) => {
  const b = box(t, null, { database: null });
  b.write('youeye-mqtt.env', "export ZIGBEE2MQTT_CONFIG_MQTT_SERVER='mqtt://broker:1883'\n");
  const out = b.start(['303a', '83f3', 'SONOFF', 'SONOFF Dongle Max CC2674P10']);
  assert.match(out, /SERIAL_ADAPTER=zstack/);
  assert.doesNotMatch(out, /RTSCTS|BAUDRATE|page=/);
});

test('another type of stick is warned about, and nothing changes until Continue', (t) => {
  for (const [adapter, first, other, type] of [['ember', EMBER, ZSTACK, 'zstack'], ['ezsp', EMBER, ZSTACK, 'zstack'], ['zstack', ZSTACK, EMBER, 'ember'], ['zstack', ZSTACK, CONBEE, 'deconz'], ['deconz', CONBEE, EMBER2, 'ember']]) {
    const b = box(t, conf(adapter), { backup: EMBER_BACKUP });
    b.start(first);
    for (let i = 0; i < 2; i += 1) assert.match(b.start(other), new RegExp(`page=warning ${adapter} ${type}\n$`));
    b.start(null);
    assert.match(b.start(other), /page=warning/, 'also after it was unplugged');
    assert.equal(b.conf(), conf(adapter));
    assert.equal(b.read('coordinator_backup.json'), EMBER_BACKUP);
    runs(b.start(first));
    assert.equal(b.conf(), conf(adapter));
    assert.ok(!b.has('youeye-before-switch'));
  }
});

test('sticks that are never judged', (t) => {
  for (const [adapter, first, other] of [['ember', EMBER, EMBER2], ['ezsp', EMBER, EMBER2], ['ember', EMBER, UNKNOWN], ['zoh', EMBER, ZSTACK], ['zoh', ZSTACK, EMBER], ['auto', EMBER, ZSTACK], [null, EMBER, ZSTACK]]) {
    const b = box(t, conf(adapter));
    runs(b.start(first));
    runs(b.start(other));
    assert.equal(b.conf(), conf(adapter));
    assert.match(b.read('youeye-stick'), new RegExp(other[3]));
  }
  // The first start after the update: no record yet.
  const b = box(t, conf('ember'));
  runs(b.start(ZSTACK));
  assert.equal(b.conf(), conf('ember'));
});

test('Continue opens the setup page with the right type, and the old stick undoes it', (t) => {
  const before = conf('ember', '  rtscts: true\n  baudrate: 115200\n  disable_led: false\n');
  const b = box(t, before, { backup: EMBER_BACKUP, database: 'devices\n' });
  b.start(EMBER);
  const out = b.start(ZSTACK, 'continue');
  assert.match(out, /page=setup\nwatch=switch/);
  assert.doesNotMatch(out, /SERIAL_ADAPTER|FORCE_RUN/, 'by the file, so the choice on the page counts');
  assert.equal(b.conf(), `${conf('zstack', '  disable_led: false\n')}onboarding: true\n`);
  assert.equal(b.read('coordinator_backup.json'), EMBER_BACKUP, 'zstack takes the backup as it is');
  assert.equal(b.read('youeye-before-switch/configuration.yaml'), before);
  assert.match(b.start(ZSTACK), /page=setup\nwatch=switch/, 'a restart stays on the page');
  // The page was submitted with another choice, and a failed start already emptied the device list.
  b.write('configuration.yaml', b.conf().replace('adapter: zstack', 'adapter: ember').replace('- 1\n', '- 9\n'));
  b.write('database.db', '');
  assert.match(b.start(ZSTACK), /page=setup\nwatch=switch/);
  assert.match(b.start(null), /page=setup\nwatch=back/);
  runs(b.start(EMBER));
  assert.deepEqual([b.conf(), b.read('coordinator_backup.json'), b.read('database.db')], [before, EMBER_BACKUP, 'devices\n']);
  assert.ok(!b.has('youeye-switch'));
  assert.match(b.start(ZSTACK), /page=warning/, 'the next switch warns again');
});

test('to ember: another type\'s backup is set aside, the stick\'s options are set, and a finished switch stays', (t) => {
  const b = box(t, conf('zstack'), { backup: ZSTACK_BACKUP });
  b.start(ZSTACK);
  b.start(EMBER, 'continue');
  assert.equal(b.conf(), `${conf('ember', '  rtscts: true\n')}onboarding: true\n`);
  assert.ok(!b.has('coordinator_backup.json'));
  assert.equal(b.read('youeye-before-switch/coordinator_backup.json'), ZSTACK_BACKUP);
  b.write('coordinator_backup.json', EMBER_BACKUP);
  b.started();
  runs(b.start(EMBER));
  assert.ok(!b.has('youeye-switch'));
  assert.match(b.read('youeye-stick'), /SkyConnect/);
  assert.equal(b.read('coordinator_backup.json'), EMBER_BACKUP);
  assert.match(b.start(ZSTACK), /page=warning ember zstack/, 'now the first stick is the other type');
  // An ember backup is kept for an ember stick.
  const c = box(t, conf('zstack'), { backup: EMBER_BACKUP });
  c.start(ZSTACK);
  c.start(EMBER, 'continue');
  assert.equal(c.read('coordinator_backup.json'), EMBER_BACKUP);
});

test('an unfinished switch: what was not there before does not stay, a third stick is judged against the first', (t) => {
  const b = box(t, conf('ember'));
  b.start(EMBER);
  b.start(ZSTACK, 'continue');
  b.write('coordinator_backup.json', ZSTACK_BACKUP);
  assert.match(b.start(CONBEE), /page=warning ember deconz/);
  assert.equal(b.conf(), conf('ember'));
  assert.ok(!b.has('coordinator_backup.json'));
  // Stopped between the copies and the new configuration: the warning comes again.
  b.write('youeye-switch', '1cf1:0030 dresden elektronik ConBee II \n');
  assert.match(b.start(CONBEE), /page=warning ember deconz/);
  runs(b.start(EMBER));
  assert.equal(b.conf(), conf('ember'));
});
