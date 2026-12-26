// SurfSense's youeye.mjs, taken out of its manifest and run against a made-up YouEye ID, a made-up YouEye AI and stand-ins
// for the parts of SurfSense it uses: who gets in, who doesn't, and what it does to the settings. No container needed.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const manifest = readFileSync(fileURLToPath(new URL('../apps/surfsense/youeye-app.yaml', import.meta.url)), 'utf8');
const script = manifest.split('- path: /data/youeye/youeye.mjs\n')[1].split('template: |\n')[1].split(/\n(?! {6}|\n)/)[0].replace(/^ {6}/gm, '') + '\n';

// Just enough of SurfSense's headless/ at v2.4.0. SURFSENSE_HEADLESS=<checkout>/surfsense_local/headless runs the real files.
const STUBS = {
  'access/password-store.ts': `
    import { readFileSync, writeFileSync } from 'node:fs';
    export function readPassword(dir) { try { return JSON.parse(readFileSync(dir + '/access.json', 'utf8')); } catch { return null; } }
    export async function setPassword(dir, password, source) { writeFileSync(dir + '/access.json', JSON.stringify({ hash: 'hash of ' + password.length, version: (readPassword(dir)?.version ?? 0) + 1, source })); }`,
  'access/session.ts': `
    import { createHmac } from 'node:crypto';
    export const sessionKey = (secret) => 'key of ' + secret;
    const sign = (key, text) => createHmac('sha256', key).update(text).digest('base64url');
    export const issue = (key, version, now) => { const p = version + '.' + Math.floor(now / 1000); return p + '.' + sign(key, p); };
    export const valid = (key, token, version) => { const [v, at, s] = (token ?? '').split('.'); return s === sign(key, v + '.' + at) && Number(v) === version; };
    export const cookieHeader = (token, secure) => 'surfsense_session=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000' + (secure ? '; Secure' : '');
    export const readCookie = (header) => /(?:^|; )surfsense_session=([^;]*)/.exec(header ?? '')?.[1];`,
  'secret.ts': `export const resolveSecret = () => 'the-secret';`,
};
const MAIN = `console.log('MAIN ' + process.env.YOUEYE_PORT + ' ' + Object.keys(process.env).filter((n) => n.startsWith('YOUEYE_')).sort()); setInterval(() => {}, 1000);`;

const listen = async (t, handler) => {
  const http = createServer(async (q, r) => {
    let body = ''; for await (const part of q) body += part;
    const [status, value] = await handler(q, new URL(q.url, 'http://x'), body);
    r.statusCode = status; r.end(value === undefined ? undefined : JSON.stringify(value));
  });
  await new Promise((done) => http.listen(0, '127.0.0.1', done));
  t.after(() => { http.closeAllConnections(); http.close(); });
  return 'http://127.0.0.1:' + http.address().port;
};

// A YouEye ID that lets one person in. `bend` changes what it says, to play a wrong or hostile answer.
async function youeyeId(t) {
  const id = { bend: {}, codes: new Map() };
  id.url = await listen(t, (q, url, body) => {
    if (url.pathname === '/discovery') return [200, { issuer: 'http://id.example', authorization_endpoint: 'https://id.example/authorize', token_endpoint: id.url + '/token' }];
    const form = new URLSearchParams(body); const code = id.codes.get(form.get('code')); id.codes.delete(form.get('code'));
    if (!code || form.get('client_secret') !== 'secret' || createHash('sha256').update(form.get('code_verifier')).digest('base64url') !== code.challenge) return [400, { error: 'invalid_grant' }];
    return [200, { id_token: 'x.' + Buffer.from(JSON.stringify({ iss: 'http://id.example', aud: 'client', exp: Date.now() / 1000 + 60, sub: 'u1', nonce: code.nonce, ...id.bend })).toString('base64url') + '.x' }];
  });
  return id;
}

// SurfSense's API as far as the settings go. Contacting a host that wasn't allowed first is refused, as there.
async function surfsense(t) {
  const s = { allowed: new Set(), connections: [], selection: null, images: null, search: null, calls: [] };
  const host = (address) => 'host:' + new URL(address).hostname;
  s.url = await listen(t, (q, url, text) => {
    const body = text ? JSON.parse(text) : undefined; const id = Number(url.pathname.split('/')[3]);
    if (q.method !== 'GET') s.calls.push(q.method + ' ' + url.pathname);
    const row = ({ api_key, ...rest }) => rest;
    if (url.pathname === '/egress') { for (const d of body.destinations) body.enabled ? s.allowed.add(d) : s.allowed.delete(d); return [200, []]; }
    if (url.pathname === '/web-search/server') { if (q.method === 'PUT') s.search = body.url; return [200, { url: s.search }]; }
    if (url.pathname.startsWith('/llm/selection/')) {
      const slot = { text_gen: 'selection', image_gen: 'images' }[url.pathname.split('/')[3]];
      if (q.method === 'PUT') s[slot] = body;
      return s[slot] ? [200, s[slot]] : [404, {}];
    }
    if (url.pathname.startsWith('/llm/connections')) {
      if (q.method === 'GET') return [200, s.connections.map(row)];
      if (q.method === 'DELETE') { s.connections = s.connections.filter((c) => c.id !== id); for (const slot of ['selection', 'images']) if (s[slot]?.connection_id === id) s[slot] = null; return [204]; }
      if (!s.allowed.has(host(body.base_url))) return [403, {}];
      if (s.connections.some((c) => c.label === body.label && c.id !== id)) return [409, {}];
      if (q.method === 'POST') { s.connections.push({ ...body, id: 1 + Math.max(0, ...s.connections.map((c) => c.id)) }); /* as SQLite: a freed last id comes again */ return [201, row(s.connections.at(-1))]; }
      Object.assign(s.connections.find((c) => c.id === id), body); return [200, {}];
    }
    return [404, {}];
  });
  return s;
}

const folder = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'surfsense-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'data')); mkdirSync(join(dir, 'headless/access'), { recursive: true });
  for (const [name, text] of Object.entries(STUBS)) writeFileSync(join(dir, 'headless', name), text);
  writeFileSync(join(dir, 'main.mjs'), MAIN);
  // The pauses are shortened, nothing else.
  writeFileSync(join(dir, 'youeye.mjs'), script.replace("'/data'", JSON.stringify(join(dir, 'data')))
    .replace("'/app/surfsense_local/headless'", JSON.stringify(process.env.SURFSENSE_HEADLESS || join(dir, 'headless')))
    .replace('setTimeout(keep, 5000)', 'setTimeout(keep, 20)').replace('setTimeout(keep, 1000)', 'setTimeout(keep, 20)'));
  return dir;
};
async function start(t, dir, env = {}) {
  const child = spawn(process.execPath, ['--import', join(dir, 'youeye.mjs'), join(dir, 'main.mjs')], { cwd: dir,
    env: { PATH: process.env.PATH, YOUEYE_PROXY_NETWORK: '10.0.0.0/24', YOUEYE_PASSWORD: 'first-password', YOUEYE_APP_URL: 'https://notes.example', YOUEYE_OIDC_ID: 'client', YOUEYE_OIDC_SECRET: 'secret', YOUEYE_ID_NAME: 'Home <ID>', ...env } });
  const gone = new Promise((done) => child.on('exit', done));
  t.after(() => child.kill('SIGKILL'));
  const run = { log: '', stop: () => { child.kill('SIGKILL'); return gone; } };
  child.stderr.on('data', (d) => { run.log += d; });
  await new Promise((done, fail) => { child.stdout.on('data', (d) => { run.log += d; const m = /MAIN (\d+) (.*)/.exec(run.log); if (m) { run.port = m[1]; run.env = m[2]; done(); } }); gone.then(() => fail(new Error('stopped: ' + run.log))); });
  run.get = (path, headers = {}) => fetch('http://127.0.0.1:' + run.port + path, { redirect: 'manual', headers });
  return run;
}
const until = async (what, check) => { for (let n = 0; n < 250; n++) { if (check()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail('never happened: ' + what); };
const settle = () => new Promise((r) => setTimeout(r, 400));
const jarOf = (answer) => answer.headers.getSetCookie().map((c) => c.split(';')[0]).filter((c) => !c.endsWith('=')).join('; ');

async function running(t, env) {
  const id = await youeyeId(t); const dir = folder(t);
  const run = await start(t, dir, { YOUEYE_OIDC_DISCOVERY: id.url + '/discovery', ...env });
  const begin = async () => {
    const answer = await run.get('/youeye/login');
    const to = new URL(answer.headers.get('location')); const code = 'code' + Math.random();
    id.codes.set(code, { nonce: to.searchParams.get('nonce'), challenge: to.searchParams.get('code_challenge') });
    return { answer, to, code, jar: jarOf(answer), back: '/youeye/callback?code=' + code + '&state=' + to.searchParams.get('state') };
  };
  const signIn = async () => { const trip = await begin(); return run.get(trip.back, { cookie: trip.jar }); };
  return { id, dir, run, begin, signIn, gate: (cookie = '', site = 'none') => run.get('/youeye/gate', { cookie, 'sec-fetch-site': site }) };
}

test('the password is set once, and nothing secret is handed on', async (t) => {
  const { run, dir } = await running(t);
  assert.equal(run.env, 'YOUEYE_PORT,YOUEYE_PROXY_NETWORK');
  const record = () => JSON.parse(readFileSync(join(dir, 'data/access.json'), 'utf8'));
  assert.deepEqual([record().version, record().source], [1, 'app']);
  await run.stop();
  await start(t, dir, { YOUEYE_PASSWORD: 'another-password' });
  assert.equal(record().version, 1, 'a restart signs nobody out');
});

test('a person signs in, stays in, and signs out for good', async (t) => {
  const s = await running(t);
  assert.equal((await s.gate()).headers.get('location'), '/youeye/login');
  const trip = await s.begin();
  assert.equal(trip.to.origin, 'https://id.example');
  assert.equal(trip.to.searchParams.get('redirect_uri'), 'https://notes.example/youeye/callback');
  assert.equal(trip.to.searchParams.get('code_challenge_method'), 'S256');
  assert.match(trip.answer.headers.getSetCookie()[0], /^__Host-.*Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
  const done = await s.run.get(trip.back, { cookie: trip.jar });
  assert.equal(done.status, 200);
  assert.equal(done.headers.get('cache-control'), 'no-store');
  assert.match(await done.text(), /http-equiv="refresh" content="0;url=\/"/);
  assert.match(done.headers.getSetCookie().find((c) => c.startsWith('surfsense_session=')), /SameSite=Strict.*Secure/);
  const jar = jarOf(done);
  assert.equal((await s.gate(jar)).status, 200);
  assert.equal((await s.run.get('/youeye/signed-out', { cookie: jar })).headers.get('location'), '/');

  const out = jar.replace(/surfsense_session=[^;]*/, 'x=y');
  assert.equal((await s.gate(out)).headers.get('location'), '/youeye/signed-out');
  const page = await (await s.run.get('/youeye/signed-out', { cookie: out })).text();
  assert.match(page, /You’re signed out/);
  assert.match(page, /Sign in with Home &#60;ID&#62;/);
  // A link on another site: the browser keeps the session back, so our own page opens the app.
  assert.equal((await s.gate(out, 'cross-site')).headers.get('location'), '/youeye/open');
  assert.equal((await s.run.get('/youeye/open')).status, 200);
});

test('a changed password ends the sessions, and the password page stays reachable', async (t) => {
  const s = await running(t);
  const jar = jarOf(await s.signIn());
  const file = join(s.dir, 'data/access.json'); const record = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...record, version: record.version + 1 }));
  assert.equal((await s.gate(jar)).status, 302);
  assert.equal((await s.gate(jarOf(await s.run.get('/youeye/password')))).status, 200);
  assert.equal((await s.gate(jarOf(await s.signIn()))).status, 200);
});

test('nobody gets in with a wrong, used or foreign answer', async (t) => {
  const s = await running(t);
  const refused = async (what, answer, status) => { assert.equal(answer.status, status, what); assert.doesNotMatch(answer.headers.getSetCookie().join(), /surfsense_session|signed-in/, what); };
  const trip = await s.begin(); const other = await s.begin(); const state = trip.to.searchParams.get('state');
  const back = (path, cookie) => s.run.get(path, { cookie });
  await refused('no cookie', await back(trip.back, ''), 400);
  await refused("somebody else's cookie", await back(trip.back, other.jar), 400);
  await refused('no state', await back('/youeye/callback?code=' + trip.code, trip.jar), 400);
  await refused('state twice', await back(trip.back + '&state=x', trip.jar), 400);
  await refused('empty cookie', await back('/youeye/callback?code=x&state=', '__Host-youeye-sign-in=..'), 400);
  await refused('refused by YouEye ID', await back('/youeye/callback?error=access_denied&state=' + state, trip.jar), 403);
  await refused('made-up code', await back('/youeye/callback?code=no&state=' + state, trip.jar), 502);
  const used = await s.begin(); await back(used.back, used.jar);
  await refused('used code', await back(used.back, used.jar), 502);
  for (const bend of [{ iss: 'http://other.example' }, { aud: 'other' }, { exp: Date.now() / 1000 - 3600 }, { exp: undefined }, { nonce: 'other' }, { nonce: undefined }, { sub: undefined }]) {
    s.id.bend = bend;
    await refused(JSON.stringify(bend), await s.signIn(), 502);
  }
  assert.equal((await s.gate('surfsense_session=1.1.x')).status, 302);
  for (const [path, status] of [['/youeye/nothing', 404], ['/youeye/constructor', 404], ['/', 404]]) assert.equal((await s.run.get(path)).status, status, path);
  assert.doesNotMatch(s.run.log, /secret|code0|first-password/);
});

test('YouEye ID away: a page with the password as the way in', async (t) => {
  const s = await running(t, { YOUEYE_OIDC_DISCOVERY: 'http://127.0.0.1:9/' });
  const answer = await s.run.get('/youeye/login');
  assert.equal(answer.status, 502);
  assert.match(await answer.text(), /href="\/youeye\/password"/);
});

async function settings(t) {
  const app = await surfsense(t); const dir = folder(t);
  const ai = { answer: [200, { data: [] }] };
  ai.url = await listen(t, (q) => (ai.key = q.headers.authorization, ai.answer));
  // A name and not 127.0.0.1's number, as on a box.
  const env = { YOUEYE_AI_URL: ai.url.replace('127.0.0.1', 'localhost') + '/v1', YOUEYE_AI_KEY: 'key1', YOUEYE_AI_MODEL: 'default' };
  // SurfSense writes its address once it runs; the one of an earlier run must not be used.
  const go = async (change = {}) => { writeFileSync(join(dir, 'data/api-url'), 'http://127.0.0.1:9'); const run = await start(t, dir, { ...env, ...change }); assert.equal(existsSync(join(dir, 'data/api-url')), false); writeFileSync(join(dir, 'data/api-url'), app.url); return run; };
  return { app, ai, dir, go, state: () => { try { return JSON.parse(readFileSync(join(dir, 'data/youeye-settings.json'), 'utf8')); } catch { return {}; } } };
}

test('YouEye AI: set up once, kept current, removed when it is turned off, and never in the household\'s way', async (t) => {
  const s = await settings(t);
  s.app.connections.push({ id: 7, label: 'Mine', base_url: 'https://mine.example/v1' });
  let run = await s.go();
  await until('offered', () => s.state().ai?.offered);
  assert.equal(s.ai.key, 'Bearer key1');
  assert.deepEqual(s.app.connections.map((c) => c.label), ['Mine', 'YouEye AI']);
  assert.deepEqual(s.app.selection, { provider: 'openai_compatible', connection_id: 8, name: 'default', allow_unlisted: true });
  const calls = s.app.calls.length; await settle();
  assert.equal(s.app.calls.length, calls, 'nothing is written again');
  await run.stop();

  // Renamed and another model chosen in SurfSense; then the box's key changes.
  s.app.connections[1].label = 'Box'; s.app.selection = { connection_id: 7, name: 'big' };
  run = await s.go({ YOUEYE_AI_KEY: 'key2' });
  await until('new key', () => s.app.connections[1].api_key === 'key2');
  await settle();
  assert.equal(s.app.connections[1].label, 'Box'); assert.equal(s.app.selection.name, 'big');

  // Away or refusing for another reason changes nothing; turned off removes ours only.
  for (const answer of [[500, {}], [403, { error: { code: 'connection_unavailable' } }], [200, { data: [] }]]) { s.ai.answer = answer; await settle(); assert.equal(s.app.connections.length, 2, JSON.stringify(answer)); }
  s.ai.answer = [403, { error: { code: 'installation_disabled' } }];
  await until('removed', () => s.app.connections.length === 1);
  await until('forgotten', () => !s.state().ai);
  assert.equal(s.app.selection.name, 'big');
  s.ai.answer = [200, { data: [] }];
  await until('back', () => s.app.connections.length === 2);
  // Removed by hand: it stays away.
  await until('offered again', () => s.state().ai?.offered);
  s.app.connections.pop(); await settle();
  assert.equal(s.app.connections.length, 1);
  await run.stop();
  run = await s.go({ YOUEYE_AI_URL: '', YOUEYE_AI_KEY: '' });
  await until('tidied', () => !s.state().ai);
  assert.doesNotMatch(run.log + readFileSync(join(s.dir, 'data/youeye-settings.json'), 'utf8'), /key[12]/);
});

test('YouEye AI: a start cut short makes no second entry', async (t) => {
  const s = await settings(t);
  const run = await s.go(); await until('offered', () => s.state().ai?.offered); await run.stop();
  rmSync(join(s.dir, 'data/youeye-settings.json')); s.app.selection = null;
  await s.go({ YOUEYE_AI_KEY: 'key2' }); await until('offered', () => s.state().ai?.offered);
  assert.equal(s.app.connections.length, 1); assert.equal(s.app.selection.connection_id, 1);
  assert.equal(s.app.connections[0].api_key, 'key2', 'the entry found gets the key of today');
});

test('YouEye AI: an entry that somebody else made or changed is never touched', async (t) => {
  const s = await settings(t);
  let run = await s.go(); await until('offered', () => s.state().ai?.offered);
  // Ours deleted, and another one gets its id.
  s.app.connections = [{ id: 1, label: 'Theirs', base_url: 'https://theirs.example/v1', api_key: 'own' }];
  await run.stop(); run = await s.go({ YOUEYE_AI_KEY: 'key2' }); await settle();
  s.ai.answer = [403, { error: { code: 'installation_disabled' } }];
  await until('forgotten', () => !s.state().ai);
  assert.deepEqual(s.app.connections, [{ id: 1, label: 'Theirs', base_url: 'https://theirs.example/v1', api_key: 'own' }]);
  // Ours pointed at another server.
  s.ai.answer = [200, { data: [] }]; await until('back', () => s.state().ai?.offered);
  s.app.connections[1].base_url = 'https://moved.example/v1';
  s.ai.answer = [403, { error: { code: 'installation_disabled' } }]; await until('forgotten again', () => !s.state().ai);
  assert.equal(s.app.connections.length, 2);
});

test('YouEye AI: off and on again brings back what was chosen', async (t) => {
  const s = await settings(t);
  await s.go(); await until('offered', () => s.state().ai?.offered);
  s.app.selection = { connection_id: 1, name: 'large' }; s.app.images = { connection_id: 1, name: 'painter' };
  s.ai.answer = [403, { error: { code: 'installation_disabled' } }]; await until('off', () => !s.state().ai);
  assert.deepEqual([s.app.selection, s.app.images], [null, null]);
  s.app.images = { connection_id: null, name: 'local' }; // chosen meanwhile
  s.ai.answer = [200, { data: [] }]; await until('on', () => s.state().ai?.offered);
  assert.deepEqual([s.app.selection.name, s.app.images.name, s.state().choices], ['large', 'local', undefined]);
});

test('SearXNG: on, moved, off again, with what was there before', async (t) => {
  const s = await settings(t); await s.go({ YOUEYE_AI_URL: '' });
  const connect = (url) => writeFileSync(join(s.dir, 'data/youeye-searxng.url'), url + '\n'); const cut = () => rmSync(join(s.dir, 'data/youeye-searxng.url'));
  connect('http://searxng:8080');
  await until('on', () => s.state().searxng?.on);
  assert.equal(s.app.search, 'http://searxng:8080'); assert.ok(s.app.allowed.has('host:searxng'));
  connect('http://moved:8080'); await until('moved', () => s.app.search === 'http://moved:8080' && s.state().searxng?.on);
  cut(); await until('off', () => !s.state().searxng);
  assert.equal(s.app.search, null); assert.equal(s.app.allowed.has('host:moved'), false);
  s.app.search = 'https://own.example'; connect('http://searxng:8080'); await until('on', () => s.state().searxng?.on);
  cut(); await until('off', () => !s.state().searxng);
  assert.equal(s.app.search, 'https://own.example', 'the earlier server comes back');
  connect('http://searxng:8080'); await until('on', () => s.state().searxng?.on);
  s.app.search = 'https://later.example'; cut(); await until('off', () => !s.state().searxng);
  assert.equal(s.app.search, 'https://later.example', 'a server chosen meanwhile stays');
  // The memory of it lost while connected: disconnecting still takes it out.
  s.app.search = 'http://searxng:8080'; connect('http://searxng:8080'); await until('on', () => s.state().searxng?.on);
  cut(); await until('off', () => !s.state().searxng);
  assert.equal(s.app.search, null);
});

test('a part of SurfSense that changed stops the start', async (t) => {
  if (process.env.SURFSENSE_HEADLESS) return t.skip('only with the stand-ins');
  const dir = folder(t); const file = join(dir, 'headless/access/session.ts');
  writeFileSync(file, readFileSync(file, 'utf8').replace('const valid', 'const checked'));
  await assert.rejects(start(t, dir), /stopped: [^]*valid/);
});
