// Blinko's youeye.js, taken out of its manifest and run against a made-up YouEye ID, a made-up YouEye AI and a stand-in
// for Prisma: whose account somebody gets, their role, and the AI entry coming and going. No container needed.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const manifest = readFileSync(fileURLToPath(new URL('../apps/blinko/youeye-app.yaml', import.meta.url)), 'utf8');
const script = manifest.split('- path: /app/.blinko/youeye/youeye.js\n')[1].split('template: |\n')[1].split(/\n(?! {6}|\n)/)[0].replace(/^ {6}/gm, '') + '\n';

// Just enough of @prisma/client, with the data in one JSON file.
const PRISMA = `
  const fs = require('node:fs'); const FILE = process.env.TEST_DB;
  const load = () => JSON.parse(fs.readFileSync(FILE, 'utf8')); const store = (d) => fs.writeFileSync(FILE, JSON.stringify(d));
  const fits = (row, where) => Object.entries(where || {}).every(([k, v]) => v && v.in ? v.in.includes(row[k]) : row[k] === v);
  const table = (name) => ({
    findFirst: async ({ where }) => { await new Promise((r) => setTimeout(r, 3)); return load()[name].find((r) => fits(r, where)) || null; },
    findMany: async ({ where }) => load()[name].filter((r) => fits(r, where)),
    findUnique: async ({ where }) => { const d = load(); const r = d[name].find((x) => fits(x, where)); return r ? { ...r, ...(name === 'aiProviders' ? { models: d.aiModels.filter((m) => m.providerId === r.id) } : {}) } : null; },
    count: async ({ where }) => load()[name].filter((r) => fits(r, where)).length,
    create: async ({ data }) => { const d = load(); const r = { id: ++d.next, ...data }; d[name].push(r); store(d); return r; },
    update: async ({ where, data }) => { const d = load(); const r = d[name].find((x) => fits(x, where)); Object.assign(r, data); store(d); return r; },
    delete: async ({ where }) => { const d = load(); d[name] = d[name].filter((x) => !fits(x, where)); if (name === 'aiProviders') d.aiModels = d.aiModels.filter((m) => m.providerId !== where.id); store(d); },
  });
  exports.PrismaClient = class {
    accounts = table('accounts'); config = table('config'); aiProviders = table('aiProviders'); aiModels = table('aiModels');
    $disconnect = async () => {};
    $transaction = (f) => f(this);
    $executeRawUnsafe = async (sql, a, b) => { const d = load(); if (/INTO youeye.people/.test(sql)) d.people.push({ sub: a, account_id: b }); if (/INTO youeye.state/.test(sql)) d.state = JSON.parse(a); store(d); };
    $queryRawUnsafe = async (sql, a) => { const d = load(); return /youeye.people/.test(sql) ? d.people.filter((p) => p.sub === a && d.accounts.some((x) => x.id === p.account_id)) : d.state ? [{ value: d.state }] : []; };
  };`;
// What Blinko's own provider code does with the answers (server/routerExpress/auth/config.ts, 1.8.9).
const SERVER = `
  const { PrismaClient } = require('@prisma/client'); const db = new PrismaClient();
  require('node:http').createServer(async (q, r) => {
    const url = new URL(q.url, 'http://x');
    try {
      if (url.pathname === '/env') return r.end(Object.keys(process.env).filter((k) => k.startsWith('YOUEYE_')).join());
      const known = await (await fetch(process.env.DISCOVERY)).json();
      const answer = await fetch(known.userinfo_endpoint, { headers: { Authorization: 'Bearer ' + url.searchParams.get('as') } });
      if (!answer.ok) throw new Error('Failed to fetch user info');
      const info = await answer.json();
      const found = await db.accounts.findFirst({ where: { name: info.preferred_username || info.name, loginType: 'oauth' } });
      r.end(JSON.stringify(found || { made: info.preferred_username }));
    } catch (e) { r.statusCode = 500; r.end(e.message); }
  }).listen(0, '127.0.0.1', function () { console.log('PORT ' + this.address().port); });`;

const EMPTY = { next: 1, accounts: [{ id: 1, name: 'admin', loginType: '', role: 'superadmin' }], config: [], aiProviders: [], aiModels: [], people: [], state: null };

async function box(t, data = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'blinko-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'node_modules/@prisma/client'), { recursive: true });
  mkdirSync(join(dir, '.blinko/youeye'), { recursive: true });
  const file = join(dir, 'db.json'); const hook = join(dir, '.blinko/youeye/youeye.js');
  writeFileSync(join(dir, 'node_modules/@prisma/client/index.js'), PRISMA);
  // Half a minute between two looks at YouEye AI is too long for a test.
  writeFileSync(hook, script.replace('setTimeout(look, waiting ? 5000 : 30000)', 'setTimeout(look, 40)'));
  writeFileSync(join(dir, 'server.js'), SERVER);
  writeFileSync(file, JSON.stringify({ ...structuredClone(EMPTY), ...data }));
  const people = {}; const ai = { status: 200, body: '{"data":[]}' };
  const world = createServer((q, r) => {
    if (q.url === '/discovery') return r.end(JSON.stringify({ issuer: 'x', userinfo_endpoint: 'http://' + q.headers.host + '/userinfo' }));
    if (q.url === '/v1/models') { r.statusCode = ai.status; return r.end(ai.body); }
    const who = people[String(q.headers.authorization).slice(7)];
    r.statusCode = who ? 200 : 401; r.end(JSON.stringify(who || {}));
  });
  await new Promise((ready) => world.listen(0, '127.0.0.1', ready));
  t.after(() => world.close());
  const at = 'http://127.0.0.1:' + world.address().port;
  const SSO = { YOUEYE_OIDC_DISCOVERY: at + '/discovery', YOUEYE_OIDC_ID: 'blinko', YOUEYE_OIDC_SECRET: 's', YOUEYE_OIDC_ADMINS: 'admin', YOUEYE_ID_NAME: 'Home ID' };
  const AI = { YOUEYE_AI_URL: at + '/v1', YOUEYE_AI_KEY: 'k', YOUEYE_AI_MODEL: 'default' };
  const env = (more) => ({ PATH: process.env.PATH, TEST_DB: file, DATABASE_URL: 'postgresql://x', DISCOVERY: at + '/discovery', ...more });
  const read = () => JSON.parse(readFileSync(file, 'utf8'));
  return {
    people, ai, SSO, AI, at, read,
    write: (change) => { const d = read(); change(d); writeFileSync(file, JSON.stringify(d)); },
    prepare: async (more) => { const p = spawn(process.execPath, [hook], { env: env(more) }); let text = ''; p.stdout.on('data', (b) => { text += b; }); p.stderr.on('data', (b) => { text += b; }); assert.equal(await new Promise((r) => p.on('exit', r)), 0, text); return text; },
    start: async (more) => {
      const p = spawn(process.execPath, ['-r', hook, join(dir, 'server.js')], { env: env({ ...more, YOUEYE_SERVER: '1' }) });
      const stop = () => new Promise((r) => { if (p.exitCode !== null || p.signalCode) return r(); p.on('exit', r); p.kill(); });
      t.after(stop);
      const port = await new Promise((ok, no) => { let text = ''; const see = (b) => { text += b; const m = /PORT (\d+)/.exec(text); if (m) ok(m[1]); }; p.stdout.on('data', see); p.stderr.on('data', see); p.on('exit', () => no(new Error(text))); });
      const get = async (path) => { const r = await fetch('http://127.0.0.1:' + port + path); const text = await r.text(); return r.ok ? text : Promise.reject(new Error(text)); };
      return { stop, get, signIn: async (as) => JSON.parse(await get('/?as=' + as)) };
    },
    until: async (check) => { for (let n = 0; n < 200; n++) { if (check(read())) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail('never happened: ' + JSON.stringify(read())); },
  };
}

test('the script holds nothing the manifest would read as a variable', () => {
  assert.doesNotMatch(script, /`|\$\{/);
  assert.equal(spawnSync(process.execPath, ['--check', '-'], { input: script }).status, 0);
});

test('YouEye ID is one of the providers, beside the household\'s own, and goes when it is off', async (t) => {
  const b = await box(t, { config: [{ id: 9, key: 'oauth2Providers', config: { type: 'object', value: [{ id: 'github', name: 'GitHub' }, { id: 'youeye', name: 'Old', clientSecret: 'old' }] } }] });
  await b.prepare(b.SSO);
  let list = b.read().config[0].config.value;
  assert.deepEqual(list.map((p) => [p.id, p.name]), [['youeye', 'Home ID'], ['github', 'GitHub']]);
  assert.equal(list[0].clientSecret, 's');
  // Blinko's own check of an entry (shared/lib/types.ts, ZOAuth2ProviderSchema): one that fails hides every setting.
  for (const key of ['id', 'name', 'icon', 'wellKnown', 'scope', 'authorizationUrl', 'tokenUrl', 'userinfoUrl', 'clientId', 'clientSecret']) assert.equal(typeof list[0][key], 'string', key);
  await b.prepare({});
  list = b.read().config[0].config.value;
  assert.deepEqual(list.map((p) => p.id), ['github']);
});

test('an account belongs to the person, not to a name, and admins follow YouEye', async (t) => {
  const b = await box(t);
  Object.assign(b.people, {
    ann: { sub: '1', preferred_username: 'ann', name: 'Ann', groups: ['admin', 'users'] },
    bob: { sub: '2', preferred_username: 'bob', groups: [] },
    root: { sub: '3', preferred_username: 'admin', groups: [] },
    nobody: { preferred_username: 'ann', groups: ['admin'] },
  });
  await b.prepare(b.SSO);
  const s = await b.start(b.SSO);
  assert.equal(await s.get('/env'), '');
  const both = await Promise.all([s.signIn('ann'), s.signIn('ann')]);
  assert.equal(both[0].id, both[1].id);
  assert.equal(both[0].role, 'superadmin');
  assert.equal(both[0].nickname, 'Ann');
  const bob = await s.signIn('bob');
  assert.equal(bob.role, 'user');
  // A YouEye person called like the installer's admin gets an account of their own.
  const root = await s.signIn('root');
  assert.deepEqual([root.name, root.role], ['admin-2', 'user']);

  // Renamed in Blinko: still the same account. Somebody new with the old name gets another one.
  b.write((d) => { d.accounts.find((a) => a.id === bob.id).name = 'robert'; });
  assert.equal((await s.signIn('bob')).id, bob.id);
  b.people.bob2 = { sub: '4', preferred_username: 'robert', groups: [] };
  assert.equal((await s.signIn('bob2')).name, 'robert-2');

  // Two accounts of one name (the database refuses it): nobody gets in rather than the wrong one.
  b.write((d) => { d.accounts.find((a) => a.id === bob.id).name = 'ann'; });
  await assert.rejects(s.signIn('ann'), /can not be told apart/);
  b.write((d) => { d.accounts.find((a) => a.id === bob.id).name = 'bob'; });

  b.people.ann.groups = [];
  assert.equal((await s.signIn('ann')).role, 'user');
  b.people.bob.groups = ['admin'];
  assert.equal((await s.signIn('bob')).role, 'superadmin');
  await assert.rejects(s.signIn('nobody'), /did not say who/);
  await assert.rejects(s.signIn('stranger'), /Failed to fetch user info/);
  assert.equal(b.read().accounts.length, 5);
  for (const a of b.read().accounts.slice(1)) assert.match(a.password, /^pbkdf2:[0-9a-f]{32}:[0-9a-f]{128}$/);

  // Deleted in Blinko, back at the next sign-in with an empty account.
  b.write((d) => { d.accounts = d.accounts.filter((a) => a.id !== root.id); d.people = d.people.filter((p) => p.sub !== '3'); });
  assert.notEqual((await s.signIn('root')).id, root.id);
});

test('YouEye AI comes and goes with its switch and touches nothing else', async (t) => {
  const own = { aiProviders: [{ id: 50, title: 'Mine', baseURL: 'http://mine' }], aiModels: [{ id: 51, providerId: 50, modelKey: 'm' }] };
  const b = await box(t, { ...own, accounts: [] });
  const off = () => { b.ai.status = 403; b.ai.body = '{"error":{"code":"installation_disabled"}}'; };
  const on = () => { b.ai.status = 200; b.ai.body = '{"data":[]}'; };
  await b.prepare(b.AI);
  let s = await b.start(b.AI);
  // The first start comes before the installer's admin, who the choice of model must belong to.
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(b.read().aiProviders.length, 1);
  b.write((x) => { x.accounts.push({ id: 7, name: 'admin', loginType: '', role: 'superadmin' }); });
  await b.until((d) => d.aiProviders.length === 2 && d.state?.on);
  let d = b.read();
  const made = d.aiProviders[1]; const model = d.aiModels.find((m) => m.providerId === made.id);
  assert.deepEqual([made.baseURL, made.apiKey, model.modelKey], [b.AI.YOUEYE_AI_URL, 'k', 'default']);
  const choice = d.config.find((c) => c.key === 'mainModelId');
  assert.deepEqual([choice.config.value, choice.userId], [model.id, 7]);

  // A provider that is away changes nothing.
  for (const [status, body] of [[403, '{"error":{"code":"connection_unavailable"}}'], [502, ''], [404, 'nothing here']]) {
    Object.assign(b.ai, { status, body });
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(b.read().aiProviders.length, 2);
  }
  off();
  await b.until((x) => x.aiProviders.length === 1 && !x.state.on);
  d = b.read();
  assert.deepEqual([d.aiProviders[0].id, d.aiModels.length, d.config.length], [50, 1, 0]);

  // Back on: the household's own choice of model stays.
  b.write((x) => { x.config.push({ id: 60, key: 'mainModelId', config: { type: 'number', value: 51 } }); });
  on();
  await b.until((x) => x.aiProviders.length === 2 && x.state?.on);
  assert.equal(b.read().config[0].config.value, 51);

  // Deleted in Blinko: stays away, also after a restart.
  b.write((x) => { x.aiProviders.pop(); x.aiModels.pop(); });
  await s.stop();
  await b.prepare(b.AI);
  s = await b.start(b.AI);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(b.read().aiProviders.length, 1);
  off(); await b.until((x) => x.state.on === false);
  on(); await b.until((x) => x.aiProviders.length === 2 && x.state?.on);
  await s.stop();

  // A new key reaches the entry; without YouEye AI at all the entry goes at the start.
  s = await b.start({ ...b.AI, YOUEYE_AI_KEY: 'k2' });
  await b.until((x) => x.aiProviders[1].apiKey === 'k2');
  await s.stop();
  await b.prepare({});
  assert.equal(b.read().aiProviders.length, 1);
});
