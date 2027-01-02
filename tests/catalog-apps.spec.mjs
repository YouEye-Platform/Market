// Structural checks of the youeye.app.v1 catalog. Dependency-free (node:test only), so these are
// text checks; the full check of every manifest, setup file, bundle, picture and provenance record
// is the Market generator in the YouEye repository (tests/market-build.spec.mjs runs it).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));
const catalog = readFileSync(join(root, 'catalog.yaml'), 'utf8');
const apps = readdirSync(join(root, 'apps'))
  .filter((entry) => !entry.startsWith('.') && statSync(join(root, 'apps', entry)).isDirectory()).sort();
const manifest = (id) => readFileSync(join(root, 'apps', id, 'youeye-app.yaml'), 'utf8');
const setupFiles = (id) => {
  const directory = join(root, 'apps', id, 'setup');
  return existsSync(directory) ? readdirSync(directory).sort().map(name => ({ name, text: readFileSync(join(directory, name), 'utf8') })) : [];
};

/** The lines of a top-level block (`key:` up to the next top-level key). */
function block(text, key) {
  const start = text.search(new RegExp(`^${key}:`, 'm'));
  if (start < 0) return '';
  const rest = text.slice(start).split('\n');
  const lines = [rest[0]];
  for (const line of rest.slice(1)) {
    if (/^\S/.test(line) && !line.startsWith('#')) break;
    lines.push(line);
  }
  return lines.join('\n');
}

// Accepted apps passed their own fresh-install acceptance; new apps start in REMAINING_DEBT.
const ACCEPTED = new Set(['worldmonitor', 'fluxer', 'excalidash', 'open-notebook', 'affine', 'sure', 'tubehaus', 'bookorbit', 'agent-zero', 'photocraft', 'lightcraft', 'paperless-ai', 'peertube', 'anythingllm', 'super-productivity', 'stremio-jellyfin', 'cliproxyapi', 'cadcraft', 'figcraft', 'deckcraft', 'gridcraft', 'wordcraft', 'vectorcraft', 'pdfcraft', 'bazarr', 'calibre-web-automated', 'ghostfolio', 'trek', 'gramps-web', 'homebox', 'actual-budget', 'audiobookshelf', 'docuseal', 'freshrss', 'hedgedoc', 'immich', 'jellyfin', 'jellyseerr', 'kavita', 'linkwarden', 'mealie', 'memos', 'miniflux', 'navidrome', 'nextcloud', 'open-webui', 'paperless-ngx', 'pingvin-share', 'prowlarr', 'qbittorrent', 'radarr', 'searxng', 'siyuan', 'sonarr', 'stirling-pdf', 'vaultwarden', 'vikunja', 'wallabag', 'wikiless', 'omnitools', 'anki', 'ryot', 'airtrail', 'grimmory', 'mumble', 'your-spotify', 'yuvomi', 'ollama', 'litellm', 'localai', 'opengym', 'webtop', 'tailscale', 'netbird', 'pangolin', 'drawio', 'audiomuse-ai', 'blinko', 'fizzy', 'subwave', 'surfsense', 'vert', 'opentodo']);
const REMAINING_DEBT = new Set(['stremio', 'aiostreams', 'byparr', 'chaptarr', 'profilarr', 'cleanuparr', 'razzia', 'filebrowser', 'livesync', 'forgejo', 'romm', 'changedetection', 'kiwix', 'karakeep', 'lidarr', 'wallos', 'donetick', 'sabnzbd', 'firefly-iii', 'radicale', 'onlyoffice', 'rallly', 'home-assistant', 'mosquitto', 'zigbee2mqtt', 'kitchenowl', 'collabora', 'hermes', 'opencodex', 'immichframe']);
// Native apps (YouEye 0.6.20): their manifest is the app release's own (pinned by the Market's release tooling), listed as
// the release ships it; they implement their own widgets and embeds.
const NATIVE = new Set(['notes', 'wiki', 'search', 'translate', 'weather', 'cinema']);

test('the completeness baseline accounts for every app folder exactly once', () => {
  const overlap = [...ACCEPTED, ...REMAINING_DEBT].filter((id) => NATIVE.has(id))
    .concat([...ACCEPTED].filter((id) => REMAINING_DEBT.has(id)));
  assert.deepEqual(overlap, []);
  assert.deepEqual([...new Set([...ACCEPTED, ...REMAINING_DEBT, ...NATIVE])].sort(), apps);
  for (const id of NATIVE) assert.match(manifest(id), /^source:\n(?:  .*\n)*  package:\n/m, `${id} is a native app with source.package`);
});

test('accepted apps have complete store listings with local icons and captioned screenshots', () => {
  const problems = [];
  for (const id of ACCEPTED) {
    const listing = block(manifest(id), 'listing');
    for (const field of ['tagline', 'description', 'long_description', 'release_notes', 'category', 'tags', 'icon',
      'icon_file', 'website', 'developer', 'license', 'source_code', 'support', 'docs']) {
      if (!new RegExp(`^  ${field}:`, 'm').test(listing)) problems.push(`${id}: listing.${field} missing`);
    }
    const icon = listing.match(/^  icon_file:\s*["']?([^"'\s]+)/m)?.[1];
    if (icon && (/^https?:/.test(icon) || !existsSync(join(root, 'apps', id, icon)))) problems.push(`${id}: icon ${icon} is not a local file`);
    const shots = [...listing.matchAll(/path:\s*["']?([^,"'}\s]+)["']?,?\s*caption:\s*["']?([^}\n]+?)["']?\s*}?$/gm)];
    if (shots.length < 2) problems.push(`${id}: needs at least two captioned screenshots`);
    for (const [, path, caption] of shots) {
      if (dirname(path) !== 'screenshots' || !existsSync(join(root, 'apps', id, path))) problems.push(`${id}: screenshot ${path} missing`);
      if (caption.trim().length < 12) problems.push(`${id}: weak caption for ${path}`);
    }
  }
  assert.deepEqual(problems, [], problems.join('; '));
});

// The variable registry of YouEye docs/app-environment.md.
const MANIFEST_VARIABLES = [
  /^platform\.(domain|version|locale|timezone|site_name|lan_address|lan_cidr)$/,
  /^app\.(id|name|subdomain|fqdn|url|internal_url|network_cidr|proxy_address)$/,
  /^sidecar\.[a-z0-9-]+\.(host|url)$/,
  /^secret\.[a-z0-9_]{1,40}$/,
  /^database\.(url|host|port|name|user|password)$/,
  /^sso\.(slug|issuer|discovery_url|authorize_url|client_id|client_secret|callback_url|logout_url|admin_group)$/,
  /^identity\.(name|external_url|internal_url)$/,
  /^smtp\.(host|port|user|password|from|security)$/,
  /^ai\.(openai_base_url|anthropic_base_url|google_base_url|api_key|default_model|utility_model|image_model|video_model|stt_model|tts_model|tts_voice|embedding_model|rerank_model|decision_model)$/,
  /^youeye\.(gateway_url|app_token)$/,
  /^input\.[a-z][a-z0-9_]{0,39}$/,
];
const SETUP_VARIABLES = [/^vars\.[A-Za-z_][\w.]*$/, /^item(\.[A-Za-z_][\w.]*)?$/];
const CONNECT_VARIABLES = [/^peer\.(id|host|url|api_key|name|public_url)$/, /^peer\.page\.(title|icon|audience)$/, /^self\.(host|url|api_key)$/];
// Only in youeye-app.yaml (env, command, files), of an app that declares gate_bypass: (0.9.0); never in setup files.
const ACCESS_VARIABLES = [/^access\.youeye_sign_in$/];
// Only in runtime fields of an app that declares remote_access: (0.10.0).
const REMOTE_ACCESS_VARIABLES = [/^remote_access\.(routes|exit_node)$/];
// Only in runtime fields of an app that declares opens: with wopi: (0.11.0): Drive's address on the app's network.
const OPENS_VARIABLES = [/^opens\.wopi_host$/];
// Drive fills these when it opens a file in an app (opens: files:, 0.11.0). The strict parser checks their placement.
const OPEN_FILE_VARIABLES = [/^open\.(read|save|name|type|text|dataurl|readonly)$/];
// Only in setup/gpu.yaml, of an app that declares gpu: on main or a sidecar.
const GPU_VARIABLES = [/^gpu\.(vendor|render|on)$/];
// notify: (0.15.0) defines these for the manifest and the two notify files.
const NOTIFY_VARIABLES = [/^notify\.(url|ntfy_url|gotify_url|webhook_url|apprise_url|apprise_api_url|token)$/];
// Only in setup/api-user.yaml (for: api-user, 0.11.0) and setup/notify-user.yaml: the person it runs for, and what is kept.
const API_USER_VARIABLES = [/^person\.(sub|username|email|name)$/, /^vault\.[A-Za-z0-9_-]+$/];
// Drive resolves these when a person opens an app. The strict parser checks their placement within drive:.
const DRIVE_VARIABLES = [/^person\.(sub|username)$/, /^vault\.(?!key$)[A-Za-z0-9_-]+$/, /^file\.(name|size|changed|type)$/];

function variableProblems(where, text, allowed, declared) {
  const problems = [];
  const body = text.split('\n').filter(line => !line.trimStart().startsWith('#')).join('\n');
  for (const [, name] of body.matchAll(/\$\{([^}]+)\}/g)) {
    if (!allowed.some(pattern => pattern.test(name))) { problems.push(`${where}: unknown variable \${${name}}`); continue; }
    const sidecar = name.match(/^sidecar\.([a-z0-9-]+)\./)?.[1];
    if (sidecar && !declared.sidecars.includes(sidecar)) problems.push(`${where}: \${${name}} names no declared sidecar`);
    const input = name.match(/^input\.(.+)$/)?.[1];
    if (input && !declared.inputs.includes(input)) problems.push(`${where}: \${${name}} names no declared input`);
    if (name.startsWith('remote_access.') && !declared.remote_access) problems.push(`${where}: \${${name}} without remote_access:`);
    if (name.startsWith('opens.') && !declared.opens) problems.push(`${where}: \${${name}} without opens: wopi:`);
    if (name.startsWith('access.') && !declared.gate_bypass) problems.push(`${where}: \${${name}} without gate_bypass:`);
    for (const feature of ['sso', 'smtp', 'ai', 'notify', 'database', 'gpu']) {
      if (name.startsWith(`${feature}.`) && !declared[feature]) problems.push(`${where}: \${${name}} without ${feature}:`);
    }
  }
  return problems;
}

test('every ${…} variable is in the registry and its feature is declared', () => {
  const problems = [];
  for (const id of apps) {
    const text = manifest(id);
    const declared = {
      sidecars: [...block(text, 'sidecars').matchAll(/^  - name:\s*([a-z0-9-]+)/gm)].map(match => match[1]),
      inputs: [...block(text, 'inputs').matchAll(/^  ([a-z][a-z0-9_]{0,39}):/gm)].map(match => match[1]),
      sso: /^sso:/m.test(text), smtp: /^smtp:/m.test(text), ai: /^ai:/m.test(text), notify: /^notify:/m.test(text), database: /^database:/m.test(text),
      gpu: /^\s*gpu:/m.test(text), gate_bypass: /^gate_bypass:/m.test(text), remote_access: /^remote_access:/m.test(text),
      opens: /^  wopi:/m.test(block(text, 'opens')),
    };
    const drive = block(text, 'drive');
    const opens = block(text, 'opens');
    problems.push(...variableProblems(`${id}/youeye-app.yaml (opens)`, opens, [...OPENS_VARIABLES, ...OPEN_FILE_VARIABLES], declared));
    problems.push(...variableProblems(`${id}/youeye-app.yaml`, text.replace(drive, '').replace(opens, ''), [...MANIFEST_VARIABLES, ...NOTIFY_VARIABLES, ...ACCESS_VARIABLES, ...REMOTE_ACCESS_VARIABLES, ...OPENS_VARIABLES], declared));
    problems.push(...variableProblems(`${id}/youeye-app.yaml (drive)`, drive, DRIVE_VARIABLES, declared));
    for (const { name, text: setup } of setupFiles(id)) {
      const allowed = [...MANIFEST_VARIABLES, ...SETUP_VARIABLES, ...(name.startsWith('connect-') ? CONNECT_VARIABLES : []),
        ...(name === 'gpu.yaml' ? GPU_VARIABLES : []), ...(['api-user.yaml', 'notify-user.yaml'].includes(name) ? API_USER_VARIABLES : []),
        ...(['notify.yaml', 'notify-user.yaml'].includes(name) ? NOTIFY_VARIABLES : [])];
      problems.push(...variableProblems(`${id}/setup/${name}`, setup, allowed, declared));
    }
  }
  assert.deepEqual(problems, [], problems.join('; '));
});

// A connect file's for: the connects entry that names it: connect-type:<type> for a type: entry (0.6.24), else
// connect:<app>; a file no entry names is expected to be connect:<the name after connect->.
function connectFor(text, name) {
  const entry = block(text, 'connects').split(/^  - /m).find((part) => part.includes(`setup: setup/${name}`)) ?? '';
  const type = entry.match(/^(?:\s*)type:\s*([a-z0-9-]+)/m)?.[1];
  return type ? `connect-type:${type}` : `connect:${name.replace(/^connect-/, '').replace(/\.yaml$/, '')}`;
}

test('setup steps use relative paths and act only on the app\'s own containers', () => {
  const problems = [];
  for (const id of apps) {
    const text = manifest(id);
    const own = ['main', ...[...block(text, 'sidecars').matchAll(/^  - name:\s*([a-z0-9-]+)/gm)].map(match => match[1])];
    for (const { name, text: setup } of setupFiles(id)) {
      const where = `${id}/setup/${name}`;
      const forValue = setup.match(/^for:\s*(\S+)/m)?.[1];
      const expected = name === 'sso.yaml' ? 'sso' : name === 'install.yaml' ? 'install' : name === 'url-change.yaml' ? 'url-change'
        : name === 'gpu.yaml' ? 'gpu' : name === 'api-user.yaml' ? 'api-user' : name === 'notify.yaml' ? 'notify' : name === 'notify-user.yaml' ? 'notify-user' : connectFor(text, name);
      if (forValue !== expected) problems.push(`${where}: for is ${forValue}, expected ${expected}`);
      for (const [, path] of setup.matchAll(/^\s+path:\s*["']?(\S+?)["']?\s*$/gm)) {
        if (!path.startsWith('/')) problems.push(`${where}: path ${path} is not relative to the app`);
      }
      if (/^\s+url:/m.test(setup)) problems.push(`${where}: steps take a relative path, not a url`);
      if (/\$\{(container|wire|install|secrets|containers|integration)\./.test(setup)) problems.push(`${where}: removed variable`);
      for (const [, container] of setup.matchAll(/container:\s*["']?([a-z0-9-]+)/g)) {
        if (!own.includes(container)) problems.push(`${where}: container ${container} is not part of ${id}`);
      }
      if (/target:\s*peer/.test(setup) && !name.startsWith('connect-')) problems.push(`${where}: target: peer outside a connect file`);
    }
  }
  assert.deepEqual(problems, [], problems.join('; '));
});

test('no old-format fields or variable names remain', () => {
  const old = /^(apiVersion|kind|metadata|detail|containers|env_mapping|configFiles|wants|apiKey|forwardAuth|integration|reconfigure|uninstall|backup|update):/m;
  const problems = [];
  for (const id of apps) {
    if (old.test(manifest(id))) problems.push(`${id}: ${manifest(id).match(old)[1]}`);
    if (/\$\{(secrets|containers|integration|install|container|wire|installParams)\./.test(manifest(id))) problems.push(`${id}: removed variable`);
    // x- keys are for third-party notes; a shipped app must use real fields (an x- key is never read).
    for (const { name, text } of [{ name: 'youeye-app.yaml', text: manifest(id) }, ...setupFiles(id)]) {
      const xKey = text.match(/^\s*(?:- )?(x-[a-z0-9-]+):/m);
      if (xKey) problems.push(`${id}/${name}: ${xKey[1]}`);
    }
    if (/^api_key:.*\b(file|regex)\b/m.test(manifest(id))) problems.push(`${id}: api_key must name a secret`);
  }
  assert.equal(existsSync(join(root, 'integrations')), false, 'integrations/ became apps/<id>/setup/sso.yaml');
  assert.equal(existsSync(join(root, 'updates')), false, 'update plans are gone');
  assert.deepEqual(problems, [], problems.join('; '));
});

test('external apps do not advertise dashboard widgets without a YouEye embed implementation', () => {
  const offenders = apps.filter((id) => !NATIVE.has(id)).filter((id) => /kind:\s*widget/.test(manifest(id)) && /placement:\s*dashboard/.test(manifest(id)));
  assert.deepEqual(offenders, []);
});

test('Open WebUI auto-activates OIDC users as standard users and delegates models to Pointer', () => {
  const text = manifest('open-webui');
  assert.match(block(text, 'sso'), /^\s+ENABLE_OAUTH_SIGNUP:\s*["']true["']\s*$/m);
  assert.match(block(text, 'env'), /^\s+DEFAULT_USER_ROLE:\s*user\s*$/m);
  assert.doesNotMatch(text, /DEFAULT_USER_ROLE:\s*["']?admin/);
  assert.match(block(text, 'env'), /^\s+BYPASS_MODEL_ACCESS_CONTROL:\s*["']true["']\s*$/m);
  const ai = block(text, 'ai');
  assert.match(ai, /OPENAI_API_BASE_URL: \$\{ai\.openai_base_url\}/);
  assert.match(ai, /OPENAI_API_KEY: \$\{ai\.api_key\}/);
  assert.match(ai, /DEFAULT_MODELS: \$\{ai\.default_model\}/);
  assert.match(ai, /SYSTEM_MODEL_EXTERNAL: \$\{ai\.utility_model\}/);
});

test('install setup files write only inside the app\'s own data, never in a shared folder', () => {
  // install.yaml runs once in the life of the app's data: not after a restore or a reinstall over kept data
  // (YouEye docs/app-manifest.md). A shared folder is not in the app's backup, so folders an app needs there are
  // made at every start (a files: script or command:), never only at install.
  const offenders = [];
  for (const id of apps) {
    const shared = block(manifest(id), 'shared');
    if (!shared) continue;
    const mounts = [...shared.matchAll(/^  [\w-]+: (\/\S+)\s*$/gm)].map((match) => match[1]);
    const install = setupFiles(id).find(({ name }) => name === 'install.yaml');
    if (!install) continue;
    for (const mount of mounts) {
      const writes = new RegExp(`(mkdir|install -d|touch|chown|chmod|cp|mv|ln)\\b[^\\n]*${mount.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/|\\s|,|\\]|$)`, 'm');
      if (writes.test(install.text)) offenders.push(`${id}: ${mount}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('the media apps share one media folder and connect to the downloader with its password', () => {
  for (const id of ['qbittorrent', 'sonarr', 'radarr']) assert.match(block(manifest(id), 'shared'), /^  media: \/data$/m, id);
  const qbittorrent = manifest('qbittorrent');
  for (const folder of ['/data/torrents/incomplete', '/data/media/tv', '/data/media/movies']) {
    assert.match(block(qbittorrent, 'files'), new RegExp(`mkdir -p [^\\n]*${folder}([ )]|$)`, 'm'), `qBittorrent's per-start script makes ${folder}`);
  }
  for (const { text } of setupFiles('qbittorrent')) {
    assert.doesNotMatch(text, /AuthSubnetWhitelist|LocalHostAuth=false/, 'no subnet bypasses the WebUI password');
  }
  assert.doesNotMatch(qbittorrent, /AuthSubnetWhitelist|LocalHostAuth=false/, 'no subnet bypasses the WebUI password');
  assert.match(manifest('qbittorrent'), /^api_key: \{secret: admin_password\}$/m);
  for (const id of ['sonarr', 'radarr']) {
    const connect = setupFiles(id).find(({ name }) => name === 'connect-qbittorrent.yaml');
    assert.match(connect.text, /name: password\n\s+value: \$\{peer\.api_key\}/, `${id} signs in to qBittorrent`);
  }
  for (const id of ['sonarr', 'radarr']) {
    for (const { text } of setupFiles(id)) assert.doesNotMatch(text, /exec:/, `${id} runs nothing inside another app`);
  }
});
