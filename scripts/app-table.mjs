#!/usr/bin/env node
// node scripts/app-table.mjs: one Markdown table row per app, read from the manifests (version, category, database,
// sidecars, sign-in, access, home network, GPU, app keys, what AI agents get, connections, setup files). For handbooks that list the catalog:
// generate it, never type it. Needs the yaml package of a YouEye checkout (YOUEYE_ROOT, default ../YouEye).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const youeye = resolve(process.env.YOUEYE_ROOT || join(root, '..', 'YouEye'));
const YAML = createRequire(join(youeye, 'control-panel', 'package.json'))('yaml');

const rows = [];
for (const id of readdirSync(join(root, 'apps')).sort()) {
  const file = join(root, 'apps', id, 'youeye-app.yaml');
  if (!existsSync(file)) continue;
  const m = YAML.parse(readFileSync(file, 'utf8')) ?? {};
  const native = Boolean(m.source);
  const db = typeof m.database === 'string' || m.database?.postgres ? 'pg' : m.database?.sidecar ? `sidecar ${m.database.sidecar}` : '—';
  const sidecars = (m.sidecars ?? []).map((s) => s.name).join(', ') || '—';
  const signIn = m.remote_access ? 'VPN enrollment' : m.sso ? (m.sso.env ? 'YouEye ID (env)' : 'YouEye ID (setup)') : m.gate_bypass ? 'YouEye only (switch; own admin at install)' : m.forward_auth ? 'gate header' : m.credentials ? 'own (admin at install)' : m.public_access ? 'own' : 'gate';
  const access = m.remote_access ? '—' : m.gate_bypass ? `gate + key paths (${m.gate_bypass.flatMap(e => e.paths).length})` : m.public_access ? 'public' : 'gate';
  const other = [
    m.api?.auth?.length && `keys ${[...new Set(m.api.auth.map((a) => a.provision))].join('+')}`,
    m.ai && 'ai', m.smtp && 'smtp', m.lan && 'lan', m.lan_access && 'lan_access', m.usb && 'usb', m.gpu && 'gpu',
    m.shared && 'shared', m.ports && 'ports', m.remote_access && 'remote_access', m.manual_update && 'manual_update', m.requires?.youeye && `needs ${m.requires.youeye.slice(2)}`,
  ].filter(Boolean).join(', ') || '—';
  // Agents: the app's whole API (agents.yaml), only the manifest's few tools or its own MCP server, or nothing.
  const agents = existsSync(join(root, 'apps', id, 'agents.yaml')) ? 'whole API' : [m.api?.tools && `${m.api.tools.length} tools`, m.api?.mcp && 'mcp'].filter(Boolean).join(', ') || '—';
  const connects = (m.connects ?? []).map((c) => c.app ?? `type ${c.type}`).join(', ') || '—';
  const provides = (m.provides ?? []).map((p) => p.type).join(', ') || '—';
  const setupDir = join(root, 'apps', id, 'setup');
  const setup = existsSync(setupDir) && statSync(setupDir).isDirectory() ? readdirSync(setupDir).map((f) => f.replace(/\.yaml$/, '')).sort().join(', ') : '—';
  const extras = ['integrations.yaml', 'MAINTAINING.md', 'checks'].filter((f) => existsSync(join(root, 'apps', id, f))).map((f) => f.split('.')[0]).join(', ') || '—';
  rows.push(`| ${id}${native ? ' (native)' : ''} | ${m.version} | ${m.listing?.category ?? '—'} | ${db} | ${sidecars} | ${signIn} | ${access} | ${connects} | ${provides} | ${setup} | ${other} | ${agents} | ${extras} |`);
}
console.log('| App | Version | Category | DB | Sidecars | Sign-in | Access | Connects | Provides | Setup files | Other | Agents | Records |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const row of rows) console.log(row);
