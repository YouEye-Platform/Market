#!/usr/bin/env node
// What the Market's apps can do together: reads every apps/<id>/integrations.yaml (researched by hand: what the
// upstream app can use and offer) and every manifest (what is wired today: sso, smtp, ai, connects, provides), and
// crosses them. The files and this script are not published: the generator reads only youeye-app.yaml, setup/,
// the pictures the listing names and licence files.
//
//   node scripts/integrations.mjs <app-id>          what the app can use (YouEye features, Market apps, others)
//                                                   and which apps can use it, each wired / possible / declined /
//                                                   waiting / not in the Market
//   node scripts/integrations.mjs --feature <name>  the apps that could adopt a YouEye feature (sso, smtp, ai, …)
//   node scripts/integrations.mjs --missing         every match that is possible but not wired
//   node scripts/integrations.mjs --undecided [id…] the matches nobody decided on yet, one group per app (an app
//                                                   that is new or changed gets its links in both directions);
//                                                   exit 1 when there are any
//   node scripts/integrations.mjs --check [--strict] [id…]
//                                                   validate the files (--strict: every app must have one)
//   node scripts/integrations.mjs --protocols       the protocol words a file may use
//   add --json to any of them for machine-readable output.
//
// Needs the `yaml` package of a YouEye checkout (YOUEYE_ROOT, default ../YouEye), the same one the generator uses.
// MARKET_ROOT reads another catalog folder than this one (tests). The format is described in docs/integrations.md.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = process.env.MARKET_ROOT ? resolve(process.env.MARKET_ROOT) : fileURLToPath(new URL('..', import.meta.url));
const youeye = resolve(process.env.YOUEYE_ROOT || join(root, '..', 'YouEye'));

/**
 * The protocol words. `generic`: every sender and receiver speak it, but with payloads of their own, so apps are not
 * paired through it (name the app instead). `weak`: a real match of little value (a feed reader can read any feed):
 * listed per app, left out of --missing unless --all. `apart`: a connection between two apps is never about it (it was
 * made for something else), so it does not count as wired.
 * `youeye` names the YouEye feature that offers the protocol to apps that use it (so an app that
 * uses it is matched with the box itself); `wired` says how a manifest shows that the app uses that feature.
 */
export const PROTOCOLS = {
  oidc: { title: 'OpenID Connect sign-in', youeye: 'sso' },
  ldap: { title: 'LDAP directory (users, groups)' },
  smtp: { title: 'Sending mail through an SMTP server', youeye: 'smtp' },
  openai: { title: 'OpenAI-compatible API (chat, embeddings)', youeye: 'ai' },
  anthropic: { title: 'Anthropic-compatible API', youeye: 'ai' },
  'google-ai': { title: 'Google Gemini-compatible API', youeye: 'ai' },
  ollama: { title: 'Ollama API' },
  mcp: { title: 'Model Context Protocol (uses: an MCP client; offers: an MCP server)', apart: true },
  mqtt: { title: 'MQTT messages (uses: a client; offers: a broker)' },
  webhooks: { title: 'Webhooks (uses: calls a URL on events; offers: takes incoming webhooks)', generic: true },
  notifications: { title: 'Push notifications (uses: sends them, e.g. through ntfy, Gotify or Apprise; offers: a push service)', youeye: 'notifications' },
  s3: { title: 'S3 object storage (uses: stores in it; offers: an S3 server)', youeye: 's3' },
  caldav: { title: 'CalDAV calendars and tasks' },
  carddav: { title: 'CardDAV contacts' },
  ical: { title: 'iCalendar feeds (uses: subscribes; offers: publishes a feed)', weak: true },
  webdav: { title: 'WebDAV files' },
  rss: { title: 'RSS or Atom feeds (uses: reads feeds; offers: publishes them)', weak: true },
  opds: { title: 'OPDS book catalogs' },
  subsonic: { title: 'Subsonic music API' },
  wopi: { title: 'WOPI document editing (Collabora-style)' },
  'onlyoffice-docs': { title: 'ONLYOFFICE Docs editor API' },
  torznab: { title: 'Torznab indexer API' },
  newznab: { title: 'Newznab indexer API' },
  flaresolverr: { title: 'FlareSolverr-compatible challenge solver' },
  proxy: { title: 'HTTP or SOCKS proxy (uses: sends its requests through one; offers: a proxy)', apart: true },
  metrics: { title: 'Prometheus metrics (uses: scrapes; offers: an endpoint)', weak: true },
  page: { title: 'A web page shown inside another app (uses: shows other apps\' pages, e.g. a sidebar; offers: a page worth showing)', youeye: 'pages' },
  api: { title: 'Its own documented HTTP API (offers only)', offersOnly: true },
};

/** The `${ai.*}` variable that shows an app's `ai:` section uses one AI protocol. */
const AI_VARIABLE = { openai: 'ai.openai_base_url', anthropic: 'ai.anthropic_base_url', 'google-ai': 'ai.google_base_url' };

/**
 * YouEye features an app can adopt: the protocol that leads to them (`protocols`: one it uses; `offered`: one it
 * offers, which the box itself uses) and how a manifest shows it is wired.
 */
const FEATURES = {
  sso: { title: 'YouEye ID sign-in', protocols: ['oidc'], wired: (m) => Boolean(m.sso) },
  smtp: { title: 'The box\'s mail', protocols: ['smtp'], wired: (m) => Boolean(m.smtp) },
  ai: { title: 'Pointer (the box\'s AI)', protocols: ['openai', 'anthropic', 'google-ai'], wired: (m, protocol) => Boolean(m.ai) && (!protocol || JSON.stringify(m.ai).includes(AI_VARIABLE[protocol])) },
  notifications: {
    title: 'YouEye notifications',
    protocols: ['notifications'],
    wired: (m) => Boolean(m.notify || m.notifications || m.capabilities?.notifications || (m.surfaces ?? []).some((x) => x?.kind === 'notification')),
  },
  s3: { title: 'Box storage over S3', protocols: ['s3'], wired: (m) => Boolean(m.s3) },
  pages: {
    title: 'Pages inside other apps',
    protocols: ['page'],
    offered: ['page'],
    wired: (m) => (m.provides ?? []).some((p) => p?.type === 'page') || (m.connects ?? []).some((c) => c?.link === true),
  },
  drive: { title: 'Drive opens documents in the app (Open with)', protocols: [], offered: ['wopi'], wired: (m) => Boolean(m.opens) },
  forward_auth: { title: 'The YouEye gate\'s login header', protocols: [], wired: (m) => m.forward_auth === true },
};

/**
 * What an entry may decide. `possible` (also: nothing said) is not a decision: such a match is listed by --undecided
 * until it is wired, `planned` (when:), `waiting` (on:) or `declined` (reason:).
 */
const DECISIONS = ['possible', 'planned', 'declined', 'waiting'];
const INTERNAL = /\b(?:YE|IT)-\d{1,5}\b/;
const ID = /^[a-z0-9][a-z0-9-]{0,62}$/;

function loadYAML() {
  const pkg = join(youeye, 'control-panel', 'package.json');
  if (!existsSync(pkg)) {
    console.error(`integrations: no YouEye checkout at ${youeye} (set YOUEYE_ROOT; the yaml package of its control-panel is used)`);
    process.exit(2);
  }
  return createRequire(pkg)('yaml');
}

/** The YouEye features from the checkout's integration points list, when it has one, else the list above. */
function integrationPoints() {
  const script = join(youeye, 'control-panel', 'scripts', 'integration-points.ts');
  if (!existsSync(script)) return { source: 'built-in', points: Object.entries(FEATURES).map(([id, f]) => ({ id, title: f.title })) };
  const run = spawnSync(process.execPath, ['--import', 'tsx', script], { cwd: join(youeye, 'control-panel'), encoding: 'utf8' });
  try {
    const parsed = JSON.parse(run.stdout);
    const points = Array.isArray(parsed) ? parsed : parsed.points;
    if (Array.isArray(points)) return { source: script, points };
  } catch { /* fall through */ }
  return { source: 'built-in', points: Object.entries(FEATURES).map(([id, f]) => ({ id, title: f.title })) };
}

export function loadMarket(YAML = loadYAML()) {
  const apps = new Map();
  const dir = join(root, 'apps');
  for (const id of readdirSync(dir).sort()) {
    if (id.startsWith('.') || !statSync(join(dir, id)).isDirectory()) continue;
    const manifestPath = join(dir, id, 'youeye-app.yaml');
    if (!existsSync(manifestPath)) continue;
    const manifest = YAML.parse(readFileSync(manifestPath, 'utf8')) ?? {};
    const filePath = join(dir, id, 'integrations.yaml');
    let file = null;
    let parseError = null;
    if (existsSync(filePath)) {
      try { file = YAML.parse(readFileSync(filePath, 'utf8')) ?? {}; } catch (error) { parseError = error.message; }
    }
    apps.set(id, { id, name: manifest.name ?? id, version: String(manifest.version ?? ''), manifest, file, parseError, text: existsSync(filePath) ? readFileSync(filePath, 'utf8') : '' });
  }
  return apps;
}

const lower = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Problems of one app's file, as text lines. */
export function checkFile(app, apps) {
  const problems = [];
  const say = (text) => problems.push(`apps/${app.id}/integrations.yaml: ${text}`);
  if (app.parseError) { say(app.parseError); return problems; }
  const file = app.file;
  if (!file || typeof file !== 'object' || Array.isArray(file)) { say('must be a mapping'); return problems; }
  for (const key of Object.keys(file)) if (!['upstream', 'checked', 'sources', 'uses', 'offers', 'notes'].includes(key)) say(`unknown key "${key}"`);
  if (typeof file.upstream !== 'string' || !file.upstream.trim()) say('upstream: the upstream version this was checked at, as text (quote it)');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(file.checked instanceof Date ? file.checked.toISOString().slice(0, 10) : file.checked ?? ''))) say('checked: the date of the research, YYYY-MM-DD');
  if (!Array.isArray(file.sources) || file.sources.length === 0 || file.sources.some((s) => typeof s !== 'string' || !/^https:\/\//.test(s))) say('sources: at least one https URL the facts come from');
  if (INTERNAL.test(app.text)) say('names a plan or item id: the repository is published; name the YouEye feature instead');
  const names = new Map([...apps.values()].map((other) => [lower(other.name), other.id]));
  const seen = new Set();
  for (const list of ['uses', 'offers']) {
    if (file[list] === undefined) continue;
    if (!Array.isArray(file[list])) { say(`${list}: must be a list`); continue; }
    file[list].forEach((entry, index) => {
      const where = `${list}[${index}]`;
      if (!entry || typeof entry !== 'object') { say(`${where}: must be a mapping`); return; }
      for (const key of Object.keys(entry)) if (!['protocol', 'app', 'name', 'how', 'decision', 'reason', 'on', 'when'].includes(key)) say(`${where}: unknown key "${key}"`);
      const kinds = ['protocol', 'app', 'name'].filter((key) => entry[key] !== undefined);
      if (kinds.length !== 1) { say(`${where}: names exactly one of protocol, app or name`); return; }
      if (entry.protocol !== undefined) {
        const protocol = PROTOCOLS[entry.protocol];
        if (!protocol) say(`${where}: unknown protocol "${entry.protocol}" (node scripts/integrations.mjs --protocols)`);
        else if (protocol.offersOnly && list === 'uses') say(`${where}: "${entry.protocol}" is only offered`);
      }
      if (entry.app !== undefined) {
        if (!apps.has(entry.app)) say(`${where}: app "${entry.app}" is not in the Market (use name: for an app that isn't)`);
        if (entry.app === app.id) say(`${where}: the app itself`);
        if (list === 'offers') say(`${where}: offers lists protocols and names; an app that uses this one lists it under its own uses`);
      }
      if (entry.name !== undefined) {
        if (typeof entry.name !== 'string' || !entry.name.trim()) say(`${where}: name must be text`);
        else if (names.has(lower(entry.name))) say(`${where}: "${entry.name}" is in the Market as "${names.get(lower(entry.name))}": use app:`);
      }
      const key = `${list}:${entry.protocol ?? entry.app ?? lower(entry.name ?? '')}`;
      if (seen.has(key)) say(`${where}: listed twice`);
      seen.add(key);
      if (entry.decision !== undefined && !DECISIONS.includes(entry.decision)) say(`${where}: decision is ${DECISIONS.join(', ')} (wired is read from the manifests)`);
      if (entry.decision === 'declined' && !(typeof entry.reason === 'string' && entry.reason.trim())) say(`${where}: a declined entry says why (reason:)`);
      if (entry.decision === 'waiting' && !(typeof entry.on === 'string' && entry.on.trim())) say(`${where}: a waiting entry says what it waits on (on: the YouEye feature or upstream change)`);
      if (entry.decision === 'planned' && !(typeof entry.when === 'string' && entry.when.trim())) say(`${where}: a planned entry says when it is built (when:)`);
      if (entry.when !== undefined && entry.decision !== 'planned') say(`${where}: when: belongs to a planned entry`);
      if (entry.on !== undefined && entry.decision !== 'waiting') say(`${where}: on: belongs to a waiting entry`);
      if (entry.how !== undefined && typeof entry.how !== 'string') say(`${where}: how must be text`);
      // A declined or waiting entry that the manifests wire anyway is out of date.
      const wired = wiredState(app, list, entry, apps);
      if (wired && entry.decision && entry.decision !== 'possible') say(`${where}: marked ${entry.decision}, but the manifests wire it (${wired}); drop the decision`);
    });
  }
  return problems;
}

/** The apps a manifest is connected with, either way round, and how. */
function connections(app, apps) {
  const out = new Map();
  const add = (other, how) => { if (other !== app.id && apps.has(other)) out.set(other, out.get(other) ?? how); };
  const provides = (other, type) => (apps.get(other)?.manifest.provides ?? []).some((p) => p?.type === type);
  for (const c of app.manifest.connects ?? []) {
    if (c?.app) add(c.app, `connects: ${c.app}`);
    if (c?.type) for (const other of apps.keys()) if (provides(other, c.type)) add(other, `connects: type ${c.type}`);
  }
  for (const other of apps.values()) {
    for (const c of other.manifest.connects ?? []) {
      if (c?.app === app.id) add(other.id, `${other.id} connects: ${app.id}`);
      if (c?.type && provides(app.id, c.type)) add(other.id, `${other.id} connects: type ${c.type}`);
    }
  }
  return out;
}

/** How the manifests wire one entry, or null. */
function wiredState(app, list, entry, apps) {
  if (entry.app) return connections(app, apps).get(entry.app) ?? null;
  if (entry.protocol && list === 'uses') {
    const feature = PROTOCOLS[entry.protocol]?.youeye;
    if (feature && FEATURES[feature]?.wired(app.manifest, entry.protocol)) return `${feature}:`;
    // Uses a protocol that a connected app offers.
    if (!PROTOCOLS[entry.protocol]?.apart) for (const [other, how] of connections(app, apps)) if (offers(apps.get(other), entry.protocol)) return `${how} (offers ${entry.protocol})`;
  }
  return null;
}

const entries = (app, list) => (Array.isArray(app?.file?.[list]) ? app.file[list].filter((e) => e && typeof e === 'object') : []);
const offers = (app, protocol) => entries(app, 'offers').some((e) => e.protocol === protocol && e.decision !== 'declined');

/**
 * Every match of the catalog, one per (user, provider, via). `state` is wired, possible, planned, declined, waiting or
 * not-in-market; `provider` is an app id, `youeye:<feature>` or `name:<upstream name>`.
 */
export function matches(apps) {
  const out = [];
  for (const app of apps.values()) {
    const conn = connections(app, apps);
    for (const entry of entries(app, 'uses')) {
      const decided = entry.decision ?? 'possible';
      const base = { user: app.id, how: entry.how, reason: entry.reason, on: entry.on, when: entry.when };
      if (entry.app) {
        const wired = conn.get(entry.app);
        out.push({ ...base, provider: entry.app, via: 'app', state: wired ? 'wired' : decided, wired });
      } else if (entry.name) {
        out.push({ ...base, provider: `name:${entry.name}`, via: 'app', state: decided === 'possible' ? 'not-in-market' : decided });
      } else if (entry.protocol) {
        const feature = PROTOCOLS[entry.protocol]?.youeye;
        if (feature) {
          // One row per app and feature: the box's AI is one match whichever of its APIs the app speaks.
          const wired = FEATURES[feature].wired(app.manifest);
          const same = out.find((m) => m.user === app.id && m.provider === `youeye:${feature}`);
          if (same) { if (same.state !== 'wired' && (wired || decided === 'possible')) Object.assign(same, { via: entry.protocol, state: wired ? 'wired' : decided, how: entry.how, reason: entry.reason, on: entry.on, when: entry.when }); continue; }
          out.push({ ...base, provider: `youeye:${feature}`, via: entry.protocol, state: wired ? 'wired' : decided, wired: wired ? `${feature}:` : undefined });
        }
        for (const other of apps.values()) {
          // A protocol the box itself offers (OIDC, mail, AI) pairs the app with the box, not with every app that
          // also serves it; an app that should be used instead is named with app:.
          if (feature || PROTOCOLS[entry.protocol]?.generic || other.id === app.id || !offers(other, entry.protocol)) continue;
          // An app pair already named by app: is reported once, there.
          if (entries(app, 'uses').some((e) => e.app === other.id)) continue;
          const wired = PROTOCOLS[entry.protocol].apart ? undefined : conn.get(other.id);
          out.push({ ...base, provider: other.id, via: entry.protocol, state: wired ? 'wired' : decided, wired });
        }
      }
    }
    // Drive uses what the app offers (a WOPI editor): one row for the pair.
    const opened = entries(app, 'offers').find((e) => FEATURES.drive.offered.includes(e.protocol));
    const drive = FEATURES.drive.wired(app.manifest);
    if (opened || drive) out.push({ user: app.id, provider: 'youeye:drive', via: opened?.protocol ?? 'app', how: opened?.how, reason: opened?.reason, on: opened?.on, when: opened?.when, state: drive ? 'wired' : opened.decision ?? 'possible', wired: drive ? 'opens:' : undefined });
    // used_by-style knowledge: an app that offers a protocol is matched with every app that uses it (above).
  }
  // Connections the manifests make that no file names yet.
  for (const app of apps.values()) {
    for (const c of app.manifest.connects ?? []) {
      const others = c?.app ? [c.app] : [...apps.values()].filter((o) => (o.manifest.provides ?? []).some((p) => p?.type === c?.type)).map((o) => o.id);
      for (const other of others) {
        if (!apps.has(other)) continue;
        const known = out.some((m) => (m.user === app.id && m.provider === other) || (m.user === other && m.provider === app.id));
        if (!known) out.push({ user: app.id, provider: other, via: 'app', state: 'wired', wired: c.app ? `connects: ${other}` : `connects: type ${c.type}`, unrecorded: true });
      }
    }
  }
  return out;
}

const STATE_ORDER = ['wired', 'possible', 'planned', 'waiting', 'not-in-market', 'declined'];
const sortMatches = (list) => list.sort((a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state) || a.provider.localeCompare(b.provider) || a.user.localeCompare(b.user));
const label = (provider) => provider.startsWith('youeye:') ? `YouEye feature: ${FEATURES[provider.slice(7)]?.title ?? provider.slice(7)}` : provider.startsWith('name:') ? `${provider.slice(5)} (not in the Market)` : provider;
/**
 * The matches without a decision, grouped by the app to look at. A link between two apps goes to the one with more
 * undecided links (on a tie the one that uses the other), so an app that was just added, or that offers something new,
 * is one group with its links in both directions, not one per partner.
 */
export function undecided(all) {
  const open = all.filter((m) => m.state === 'possible' && !PROTOCOLS[m.via]?.weak);
  const count = new Map();
  const isApp = (provider) => !provider.includes(':');
  for (const m of open) for (const id of isApp(m.provider) ? [m.user, m.provider] : [m.user]) count.set(id, (count.get(id) ?? 0) + 1);
  const groups = new Map();
  for (const m of open) {
    const owner = isApp(m.provider) && count.get(m.provider) > count.get(m.user) ? m.provider : m.user;
    groups.set(owner, [...(groups.get(owner) ?? []), { link: `${m.user}>${m.provider}`, ...m }]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([app, links]) => ({ app, links: sortMatches(links) }));
}

function line(m, side) {
  const who = side === 'provider' ? label(m.provider) : m.user;
  const via = m.via === 'app' ? '' : ` via ${m.via}`;
  const extra = m.state === 'wired' ? ` [${m.wired}]` : m.state === 'declined' ? ` (${m.reason})` : m.state === 'waiting' ? ` (on ${m.on})` : m.state === 'planned' ? ` (${m.when})` : '';
  const note = m.unrecorded ? ' — not in either file yet' : '';
  return `  ${m.state.padEnd(13)} ${who}${via}${extra}${note}`;
}

function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  if (args[0] === '--protocols') {
    if (json) console.log(JSON.stringify(PROTOCOLS, null, 2));
    else for (const [id, p] of Object.entries(PROTOCOLS)) console.log(`${id.padEnd(16)} ${p.title}${p.youeye ? `  → YouEye: ${p.youeye}` : ''}`);
    return 0;
  }
  const apps = loadMarket();
  if (args[0] === '--check') {
    const strict = args.includes('--strict');
    const ids = args.slice(1).filter((a) => !a.startsWith('--'));
    const chosen = ids.length ? ids : [...apps.keys()];
    const problems = [];
    const missing = [];
    for (const id of chosen) {
      const app = apps.get(id);
      if (!app) { problems.push(`${id}: no such app`); continue; }
      if (!app.file && !app.parseError) { missing.push(id); continue; }
      problems.push(...checkFile(app, apps));
    }
    if (strict || ids.length) for (const id of missing) problems.push(`apps/${id}/integrations.yaml: missing`);
    if (json) console.log(JSON.stringify({ problems, missing }, null, 2));
    else {
      for (const p of problems) console.log(p);
      console.log(`${chosen.length - missing.length} of ${chosen.length} apps have a file; ${problems.length} problem(s)`);
    }
    return problems.length ? 1 : 0;
  }
  const all = matches(apps);
  if (args[0] === '--undecided') {
    const ids = args.slice(1);
    const groups = undecided(all).filter((g) => !ids.length || ids.includes(g.app));
    const total = groups.reduce((n, g) => n + g.links.length, 0);
    if (json) console.log(JSON.stringify(groups, null, 2));
    else {
      for (const g of groups) {
        console.log(`${g.app}:`);
        for (const m of g.links) console.log(`  ${m.user} → ${label(m.provider)}${m.via === 'app' ? '' : ` via ${m.via}`}${m.how ? `: ${m.how}` : ''}`);
      }
      console.log(`${total} without a decision, in ${groups.length} app(s)`);
    }
    return total ? 1 : 0;
  }
  if (args[0] === '--missing') {
    const everything = args.includes('--all');
    const list = sortMatches(all.filter((m) => ['possible', 'planned'].includes(m.state) && (everything || !PROTOCOLS[m.via]?.weak)));
    if (json) console.log(JSON.stringify(list, null, 2));
    else {
      for (const m of list) console.log(`${m.user.padEnd(22)} → ${label(m.provider)}${m.via === 'app' ? '' : ` via ${m.via}`}${m.how ? `: ${m.how}` : ''}${m.state === 'planned' ? ` [planned: ${m.when}]` : ''}`);
      console.log(`${list.length} possible, not wired${everything ? '' : ' (feeds, calendars and metrics left out: --all)'}`);
    }
    return 0;
  }
  if (args[0] === '--feature') {
    const name = args[1];
    const { source, points } = integrationPoints();
    const point = points.find((p) => p.id === name);
    const feature = FEATURES[name];
    if (!feature && !point) { console.error(`unknown feature "${name}"; known: ${[...new Set([...Object.keys(FEATURES), ...points.map((p) => p.id)])].join(', ')}`); return 2; }
    const rows = [];
    for (const app of apps.values()) {
      const wired = feature ? feature.wired(app.manifest) : false;
      const entry = entries(app, 'uses').find((e) => feature?.protocols.includes(e.protocol)) ?? entries(app, 'offers').find((e) => feature?.offered?.includes(e.protocol));
      const state = wired ? 'wired' : entry ? (entry.decision ?? 'possible') : app.file ? null : 'not-researched';
      if (state) rows.push({ app: app.id, state, via: entry?.protocol, how: entry?.how, reason: entry?.reason, on: entry?.on, when: entry?.when });
    }
    rows.sort((a, b) => [...STATE_ORDER, 'not-researched'].indexOf(a.state) - [...STATE_ORDER, 'not-researched'].indexOf(b.state) || a.app.localeCompare(b.app));
    if (json) console.log(JSON.stringify({ feature: name, title: point?.title ?? feature?.title, source, apps: rows }, null, 2));
    else {
      console.log(`${name}: ${point?.title ?? feature?.title} (features from ${source})`);
      for (const r of rows.filter((x) => x.state !== 'not-researched')) console.log(`  ${r.state.padEnd(15)} ${r.app}${r.via ? ` via ${r.via}` : ''}${r.state === 'declined' ? ` (${r.reason})` : r.state === 'waiting' ? ` (on ${r.on})` : r.state === 'planned' ? ` (${r.when})` : ''}`);
      const unknown = rows.filter((x) => x.state === 'not-researched').map((x) => x.app);
      if (unknown.length) console.log(`  not researched (no integrations.yaml): ${unknown.join(', ')}`);
    }
    return 0;
  }
  const id = args[0];
  if (!id || id.startsWith('-')) { console.error('usage: integrations.mjs <app-id> | --feature <name> | --missing | --undecided [id…] | --check [--strict] [id…] | --protocols  [--json]'); return 2; }
  const app = apps.get(id);
  if (!app) { console.error(`no app "${id}"`); return 2; }
  const uses = sortMatches(all.filter((m) => m.user === id));
  const usedBy = sortMatches(all.filter((m) => m.provider === id));
  const offered = entries(app, 'offers').map((e) => e.protocol ?? e.name);
  if (json) { console.log(JSON.stringify({ app: id, upstream: app.file?.upstream ?? null, offers: offered, uses, used_by: usedBy }, null, 2)); return 0; }
  console.log(`${app.name} (${id} ${app.version}; ${app.file ? `researched at upstream ${app.file.upstream}, ${app.file.checked instanceof Date ? app.file.checked.toISOString().slice(0, 10) : app.file.checked}` : 'no integrations.yaml yet'})`);
  console.log(`\n${app.name} can use:`);
  for (const m of uses) console.log(line(m, 'provider'));
  if (!uses.length) console.log('  (nothing recorded)');
  console.log(`\nCan use ${app.name}:`);
  for (const m of usedBy) console.log(line(m, 'user'));
  if (!usedBy.length) console.log('  (nothing recorded)');
  if (offered.length) console.log(`\n${app.name} offers: ${offered.join(', ')}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
