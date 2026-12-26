// AnythingLLM's youeye.js, taken out of its manifest and run against a made-up YouEye ID and stand-ins for the parts of
// AnythingLLM it uses: who gets in, who doesn't, and what `prepare` writes into the settings. No container needed.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const manifest = readFileSync(fileURLToPath(new URL('../apps/anythingllm/youeye-app.yaml', import.meta.url)), 'utf8');
const script = manifest.split('- path: /app/server/storage/youeye/youeye.js\n')[1].split('template: |\n')[1].split(/\n(?! {6}|\n)/)[0].replace(/^ {6}/gm, '') + '\n';
const has = (name) => { try { return Boolean(process.getBuiltinModule(name)); } catch { return false; } };

// The stand-ins: just enough of express, prisma and the models, with the data in memory at /debug.
const STUBS = {
  'node_modules/dotenv/index.js': `exports.parse = (t) => Object.fromEntries(t.split('\\n').map((l) => /^(\\w+)='(.*)'$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));`,
  'node_modules/better-sqlite3/index.js': `module.exports = require('node:sqlite').DatabaseSync;`,
  'utils/prisma.js': `
    const users = [], settings = []; let id = 0;
    module.exports = { users, settings,
      make: (data) => { if (users.some((u) => u.username === data.username)) throw new Error('taken'); const u = { id: ++id, suspended: 0, ...data }; users.push(u); return u; },
      ...{ users: Object.assign(users, { findUnique: async ({ where }) => { await new Promise((r) => setTimeout(r, 5)); return users.find((u) => where.id ? u.id === where.id : u.username === where.username) || null; } }) },
      system_settings: { findUnique: async ({ where }) => settings.find((s) => s.label === where.label) || null,
        upsert: async ({ where, update, create }) => { const s = settings.find((x) => x.label === where.label); if (s) Object.assign(s, update); else settings.push(create); } } };`,
  'models/user.js': `
    const p = require('../utils/prisma');
    exports.User = { create: async (d) => { if (!/^[a-z][a-z0-9._@-]*$/.test(d.username) || d.username.length < 2 || d.username.length > 64) return { user: null, error: 'bad name' }; return { user: { ...p.make(d) }, error: null }; },
      _update: async (id, data) => { Object.assign(p.users.find((u) => u.id === id), data); return { message: null }; } };`,
  'models/temporaryAuthToken.js': `exports.TemporaryAuthToken = { issue: async (id) => ({ token: 'token-for-' + id, error: null }) };`,
  'models/eventLogs.js': `exports.EventLogs = { logEvent: async () => {} };`,
  'endpoints/system.js': `exports.systemEndpoints = (router) => {
    router.get('/ping', (_, r) => r.status(200).send('ok'));
    router.get('/request-token/sso/simple', (q, r) => r.status(200).json({ valid: true })); };`,
  'worker.js': `process.send(process.execArgv.length + ' ' + process.argv.length);`,
  'index.js': `
    const { systemEndpoints } = require('./endpoints/system');
    const p = require('./utils/prisma');
    const uses = [], gets = {};
    systemEndpoints({ use: (path, f) => uses.push([path, f]), get: (path, f) => { (gets['/api' + path] ||= []).push(f); } });
    require('http').createServer((q, r) => {
      const url = new URL(q.url, 'http://x'); q.query = Object.fromEntries(url.searchParams);
      // What Express makes of error[toString]=x (qs with allowPrototypes).
      for (const k of Object.keys(q.query)) { const m = /^(\\w+)\\[(\\w+)\\]$/.exec(k); if (m) { q.query[m[1]] = { [m[2]]: q.query[k] }; delete q.query[k]; } }
      r.json = (b) => r.end(JSON.stringify(b));
      r.status = (s) => { r.statusCode = s; return r; }; r.type = () => { r.setHeader('Content-Type', 'text/html'); return r; };
      r.send = (b) => r.end(b); r.redirect = (s, to) => { r.statusCode = s; r.setHeader('Location', to); r.end(); };
      if (url.pathname === '/debug') return r.end(JSON.stringify({ users: [...p.users], settings: p.settings, env: Object.keys(process.env).filter((k) => k.startsWith('YOUEYE_')) }));
      if (url.pathname === '/make') { p.make(q.query); return r.end(); }
      if (url.pathname === '/change') { Object.assign(p.users.find((u) => u.id === Number(q.query.id)), JSON.parse(q.query.set)); return r.end(); }
      if (url.pathname === '/delete') { p.users.splice(p.users.findIndex((u) => u.id === Number(q.query.id)), 1); return r.end(); }
      for (const [path, f] of uses) if (url.pathname.startsWith('/api' + path)) f(q, r, () => {});
      if (url.pathname === '/worker') return void require('child_process').fork(__dirname + '/worker.js').on('message', (m) => r.end(m));
      if (gets[url.pathname]) { const chain = [...gets[url.pathname]]; const next = () => chain.shift()(q, r, next); return next(); }
      r.statusCode = 404; r.end();
    }).listen(0, '127.0.0.1', function () { console.log('PORT ' + this.address().port); });`,
};

function server(t, change = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'anythingllm-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries({ ...STUBS, ...change })) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  for (const name of ['youeye', 'youeye-settings']) mkdirSync(join(dir, 'storage', name), { recursive: true });
  writeFileSync(join(dir, 'storage/youeye/youeye.js'), script.replace("'/app/server'", JSON.stringify(dir)));
  return dir;
}

// A YouEye ID with one switchable person. `bend` changes what it says, to play a wrong or hostile answer.
async function youeyeId(t) {
  const id = { person: { sub: 'u1', preferred_username: 'mia', groups: [] }, bend: {}, codes: new Map() };
  const http = createServer(async (q, r) => {
    const url = new URL(q.url, id.url);
    const json = (body, status = 200) => { r.statusCode = status; r.end(JSON.stringify(body)); };
    if (url.pathname === '/discovery') return json({ issuer: 'http://id.example', authorization_endpoint: 'https://id.example/authorize', token_endpoint: id.url + '/token', userinfo_endpoint: id.url + '/userinfo' });
    if (url.pathname === '/token') {
      let body = ''; for await (const part of q) body += part;
      const form = new URLSearchParams(body); const code = id.codes.get(form.get('code')); id.codes.delete(form.get('code'));
      if (!code || form.get('client_secret') !== 'secret' || createHash('sha256').update(form.get('code_verifier')).digest('base64url') !== code.challenge) return json({ error: 'invalid_grant' }, 400);
      const claims = { iss: 'http://id.example', aud: 'client', exp: Date.now() / 1000 + 60, sub: code.person.sub, nonce: code.nonce, ...id.bend.claims };
      return json({ access_token: encodeURIComponent(JSON.stringify(code.person)), id_token: 'x.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.x' });
    }
    if (url.pathname === '/userinfo') return json({ ...JSON.parse(decodeURIComponent(q.headers.authorization.slice(7))), ...id.bend.profile });
    json({}, 404);
  });
  await new Promise((done) => http.listen(0, '127.0.0.1', done));
  t.after(() => http.close());
  id.url = 'http://127.0.0.1:' + http.address().port;
  return id;
}

async function running(t) {
  const id = await youeyeId(t);
  const dir = server(t);
  const child = spawn(process.execPath, [join(dir, 'storage/youeye/youeye.js'), 'server'], { cwd: dir,
    env: { PATH: process.env.PATH, YOUEYE_APP_URL: 'https://llm.example', YOUEYE_OIDC_DISCOVERY: id.url + '/discovery', YOUEYE_OIDC_ID: 'client', YOUEYE_OIDC_SECRET: 'secret', YOUEYE_OIDC_ADMINS: 'admin', YOUEYE_ID_NAME: 'Home <ID>', YOUEYE_AI_KEY: 'k' } });
  t.after(() => child.kill());
  let log = ''; child.stderr.on('data', (d) => { log += d; });
  const port = await new Promise((done, fail) => { child.stdout.on('data', (d) => { const m = /PORT (\d+)/.exec(d); if (m) done(m[1]); }); child.on('exit', () => fail(new Error(log))); });
  const url = 'http://127.0.0.1:' + port;
  const get = (path, cookie = '') => fetch(url + path, { redirect: 'manual', headers: { cookie } });
  const cookie = (answer) => answer.headers.getSetCookie().map((c) => c.split(';')[0]).filter((c) => !c.endsWith('=')).join('; ');
  const start = async (jar = '') => {
    const answer = await get('/api/youeye/login?again=1', jar);
    const to = new URL(answer.headers.get('location'));
    const code = 'code' + Math.random();
    id.codes.set(code, { person: { ...id.person }, nonce: to.searchParams.get('nonce'), challenge: to.searchParams.get('code_challenge') });
    return { answer, to, code, jar: cookie(answer), back: '/api/youeye/callback?code=' + code + '&state=' + to.searchParams.get('state') };
  };
  const signIn = async () => { const trip = await start(); return get(trip.back, trip.jar); };
  return { id, get, cookie, start, signIn, log: () => log, data: async () => (await get('/debug')).json() };
}

test('a person signs in, keeps their account, and follows YouEye for the admin role only', async (t) => {
  const s = await running(t);
  const trip = await s.start();
  assert.equal(trip.to.origin, 'https://id.example');
  assert.equal(trip.to.searchParams.get('redirect_uri'), 'https://llm.example/api/youeye/callback');
  assert.equal(trip.to.searchParams.get('code_challenge_method'), 'S256');
  assert.match(trip.answer.headers.getSetCookie()[0], /^__Host-.*Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
  const done = await s.get(trip.back, trip.jar);
  assert.equal(done.status, 302);
  assert.equal(done.headers.get('location'), '/sso/simple?token=token-for-1');
  assert.equal(done.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(done.headers.get('cache-control'), 'no-store');
  assert.deepEqual((await s.data()).users.map((u) => [u.username, u.role]), [['mia', 'default']]);
  assert.deepEqual((await s.data()).env, [], 'the secrets left the environment');

  const role = async (groups, before) => {
    if (before) await s.get('/change?id=1&set=' + encodeURIComponent(JSON.stringify({ role: before })));
    s.id.person.groups = groups;
    assert.equal((await s.signIn()).headers.get('location'), '/sso/simple?token=token-for-1');
    return (await s.data()).users[0].role;
  };
  assert.equal(await role(['admin']), 'admin');
  assert.equal(await role([]), 'default');
  assert.equal(await role([], 'manager'), 'manager');
  assert.equal(await role([], 'family'), 'family');
  assert.equal(await role(['admins', 'administrator'], 'default'), 'default');
  s.id.person.preferred_username = 'renamed';
  await s.signIn();
  assert.equal((await s.data()).users.length, 1, 'a new name is still the same person');
});

test('a name never opens an existing account, and every name becomes one AnythingLLM accepts', async (t) => {
  const s = await running(t);
  await s.get('/make?username=mia&role=admin');
  await s.signIn();
  const names = [['u2', 'Zoë Müller'], ['u3', '42'], ['u4', ''], ['u5', 'x'.repeat(90)], ['u6', '李雷'], ['u7', '-_a.b@home.example']];
  for (const [sub, preferred_username] of names) { s.id.person = { sub, preferred_username, groups: [] }; assert.equal((await s.signIn()).status, 302, preferred_username); }
  assert.deepEqual((await s.data()).users.map((u) => u.username), ['mia', 'mia-2', 'zoemuller', 'person', 'person-2', 'x'.repeat(56), 'person-3', 'a.b@home.example']);
});

test('a deleted account comes back empty, and a suspended one stays out', async (t) => {
  const s = await running(t);
  await s.signIn();
  await s.get('/delete?id=1');
  assert.equal((await s.signIn()).headers.get('location'), '/sso/simple?token=token-for-2');
  await s.get('/change?id=2&set=' + encodeURIComponent('{"suspended":1}'));
  const answer = await s.signIn();
  assert.equal(answer.status, 403);
  assert.match(await answer.text(), /suspended/);
});

test('two tabs of a new person make one account', async (t) => {
  const s = await running(t);
  await Promise.all([s.signIn(), s.signIn(), s.signIn(), s.signIn()]);
  assert.equal((await s.data()).users.length, 1);
});

test('nobody gets in with a wrong, used or foreign answer', async (t) => {
  const s = await running(t);
  const refused = async (what, answer, status) => {
    assert.equal(answer.status, status, what);
    assert.equal(answer.headers.get('location'), null, what);
    assert.doesNotMatch(answer.headers.getSetCookie().join(), /signed-in/, what);
  };
  const trip = await s.start(); const other = await s.start();
  await refused('no cookie', await s.get(trip.back), 400);
  await refused("somebody else's cookie", await s.get(trip.back, other.jar), 400);
  await refused('no state', await s.get('/api/youeye/callback?code=' + trip.code, trip.jar), 400);
  await refused('state twice', await s.get(trip.back + '&state=x', trip.jar), 400);
  await refused('empty cookie', await s.get('/api/youeye/callback?code=x&state=', '__Host-youeye-sign-in=..'), 400);
  await refused('refused by YouEye ID', await s.get('/api/youeye/callback?error=access_denied&state=' + trip.to.searchParams.get('state'), trip.jar), 403);
  await refused('made-up code', await s.get('/api/youeye/callback?code=no&state=' + trip.to.searchParams.get('state'), trip.jar), 502);
  const used = await s.start(); await s.get(used.back, used.jar);
  await refused('used code', await s.get(used.back, used.jar), 502);
  const before = (await s.data()).users.length;
  for (const claims of [{ iss: 'http://other.example' }, { aud: 'other' }, { exp: Date.now() / 1000 - 3600 }, { exp: undefined }, { nonce: 'other' }, { nonce: undefined }, { sub: 'other' }, { sub: undefined }]) {
    s.id.bend = { claims };
    await refused(JSON.stringify(claims), await s.signIn(), 502);
  }
  s.id.bend = { profile: { sub: 'other' } };
  await refused("another person's profile", await s.signIn(), 502);
  assert.equal((await s.data()).users.length, before);
  assert.doesNotMatch(s.log(), /secret|code0/);
});

test('signing out stays signed out until the person asks', async (t) => {
  const s = await running(t);
  assert.equal((await s.get('/api/youeye/login')).status, 302, 'the first visit goes straight on');
  const jar = s.cookie(await s.signIn());
  const page = await s.get('/api/youeye/login', jar);
  assert.equal(page.status, 200);
  const text = await page.text();
  assert.match(text, /You’re signed out/);
  assert.match(text, /Sign in with Home &#60;ID&#62;/);
  assert.equal((await s.get('/api/youeye/login?again=1', jar)).status, 302);
});

test('the server refuses to run without its sign-in', (t) => {
  const dir = server(t, { 'index.js': `require('http').createServer().listen(0);` });
  const run = spawnSync(process.execPath, [join(dir, 'storage/youeye/youeye.js'), 'server'], { cwd: dir, encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH } });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /sign-in could not be added/);
});

test('prepare: accounts, YouEye AI and SearXNG in the settings', { skip: !has('node:sqlite') && 'needs node:sqlite' }, (t) => {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const dir = server(t);
  const path = (name) => join(dir, 'storage/youeye-settings', name);
  const db = new DatabaseSync(join(dir, 'storage/anythingllm.db'));
  t.after(() => db.close());
  db.exec('CREATE TABLE system_settings (id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT UNIQUE NOT NULL, value TEXT, createdAt DATETIME, lastUpdatedAt DATETIME)');
  const setting = (label) => db.prepare('SELECT value FROM system_settings WHERE label = ?').get(label)?.value;
  const choose = (value) => db.prepare("UPDATE system_settings SET value = ? WHERE label = 'agent_search_provider'").run(value);
  writeFileSync(path('settings.env'), '');
  const AI = { YOUEYE_AI_URL: 'http://box:3003/v1', YOUEYE_AI_KEY: 'key1', YOUEYE_AI_MODEL: 'default' };
  const start = (env = {}) => {
    const run = spawnSync(process.execPath, [join(dir, 'storage/youeye/youeye.js'), 'prepare'], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } });
    assert.equal(run.status, 0, run.stderr);
    assert.doesNotMatch(run.stdout, /key\d/);
    return Object.fromEntries(readFileSync(path('settings.env'), 'utf8').split('\n').filter(Boolean).map((l) => /^(\w+)='(.*)'$/.exec(l)?.slice(1) ?? [l, '']));
  };

  assert.deepEqual(start(), { DISABLE_TELEMETRY: 'true' });
  assert.equal(setting('multi_user_mode'), 'true');
  assert.equal(statSync(path('settings.env')).mode & 0o777, 0o600);
  let now = start(AI);
  assert.equal(now.LLM_PROVIDER, 'generic-openai');
  assert.equal(now.GENERIC_OPEN_AI_API_KEY, 'key1');
  assert.equal(now.GENERIC_OPEN_AI_MODEL_PREF, 'default');
  assert.deepEqual(start(AI), now, 'a second start changes nothing');

  // The household's model stays when the box's address and key change.
  writeFileSync(path('settings.env'), readFileSync(path('settings.env'), 'utf8').replace("MODEL_PREF='default'", "MODEL_PREF='big'").replace("DISABLE_TELEMETRY='true'", "DISABLE_TELEMETRY='false'"));
  now = start({ ...AI, YOUEYE_AI_URL: 'http://new:3003/v1', YOUEYE_AI_KEY: 'key2' });
  assert.deepEqual([now.GENERIC_OPEN_AI_BASE_PATH, now.GENERIC_OPEN_AI_API_KEY, now.GENERIC_OPEN_AI_MODEL_PREF, now.DISABLE_TELEMETRY], ['http://new:3003/v1', 'key2', 'big', 'false']);
  assert.equal(start().LLM_PROVIDER, undefined, 'without the box\'s AI, no dead provider stays');

  // Their own provider stays, also another OpenAI-compatible server.
  for (const own of ["LLM_PROVIDER='openai'\nOPEN_AI_KEY='mine'\n", "LLM_PROVIDER='generic-openai'\nGENERIC_OPEN_AI_BASE_PATH='http://mine/v1'\nGENERIC_OPEN_AI_API_KEY='mine'\n"]) {
    writeFileSync(path('settings.env'), own + "DISABLE_TELEMETRY='true'\n");
    start(AI); start();
    assert.equal(readFileSync(path('settings.env'), 'utf8'), own + "DISABLE_TELEMETRY='true'\n");
  }

  // SearXNG: on, off again, and what was there before.
  const connect = (url) => writeFileSync(path('searxng.url'), url + '\n');
  connect('http://searxng/search');
  assert.equal(start().AGENT_SEARXNG_API_URL, 'http://searxng/search');
  assert.equal(setting('agent_search_provider'), 'searxng-engine');
  connect('http://moved/search');
  assert.equal(start().AGENT_SEARXNG_API_URL, 'http://moved/search');
  rmSync(path('searxng.url'));
  assert.equal(start().AGENT_SEARXNG_API_URL, undefined);
  assert.equal(setting('agent_search_provider'), undefined);
  db.exec("INSERT INTO system_settings (label, value) VALUES ('agent_search_provider', 'tavily-search')");
  connect('http://searxng/search'); start(); rmSync(path('searxng.url')); start();
  assert.equal(setting('agent_search_provider'), 'tavily-search');
  // A start cut short after the search service was switched and before the rest was saved.
  connect('http://searxng/search'); start(); const cut = JSON.parse(readFileSync(path('state.json'), 'utf8')); delete cut.searxng.url;
  writeFileSync(path('state.json'), JSON.stringify(cut)); start(); rmSync(path('searxng.url')); start();
  assert.equal(setting('agent_search_provider'), 'tavily-search', 'the earlier search service survives a start cut short');
  connect('http://searxng/search'); start(); choose('brave-search'); start(); rmSync(path('searxng.url')); start();
  assert.equal(setting('agent_search_provider'), 'brave-search', 'a search service chosen meanwhile stays');
});

test('a sign-in link works only in the browser that signed in', async (t) => {
  const s = await running(t);
  const link = (token, jar) => s.get('/api/request-token/sso/simple?token=' + token, jar);
  const mine = s.cookie(await s.signIn());
  assert.equal((await link('token-for-1', mine)).status, 200);
  s.id.person = { sub: 'u2', preferred_username: 'eve', groups: [] };
  await s.signIn();
  for (const [what, token, jar] of [['no cookie', 'token-for-2', ''], ["another person's token", 'token-for-2', mine], ['no token', '', mine], ['a wrong cookie', 'token-for-1', '__Host-youeye-token=x']]) assert.equal((await link(token, jar)).status, 401, what);
});

test('odd addresses do not stop the server, and its workers start without the sign-in', async (t) => {
  const s = await running(t);
  const trip = await s.start(); const state = trip.to.searchParams.get('state');
  for (const odd of ['error[toString]=x', 'error[toString]=x&code[a]=b', 'code[toString]=x']) assert.equal((await s.get('/api/youeye/callback?state=' + state + '&' + odd, trip.jar)).status, 403, odd);
  assert.equal((await s.get('/api/youeye/callback?state[toString]=x', trip.jar)).status, 400);
  assert.equal((await s.get('/api/youeye/login?again[toString]=x')).status, 302);
  assert.equal((await s.get('/api/ping')).status, 200);
  assert.equal(await (await s.get('/worker')).text(), '0 2');
});
