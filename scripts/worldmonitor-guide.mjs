// World Monitor's guide for AI agents, made from upstream's own API description (docs/api/*.openapi.json at the tag we ship):
//   node scripts/worldmonitor-guide.mjs <World Monitor checkout> > apps/worldmonitor/agents-guide.json
// It joins upstream's files, one per subject, puts what a call does in its summary, takes out what an agent has no use for (answers,
// examples, notes about upstream's paid plans) and leaves out every call that needs an account on worldmonitor.app or changes something.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const LEAVE_OUT = [
  /^\/api\/company-monitoring\//, // watch lists of the makers' own service: not in the self-hosted build
  /^\/api\/leads\//, // the makers' sales forms
  /^\/api\/feedback\//, // reports to the makers
  /^\/api\/news\/v1\/(list-sent-alerts|list-error-reports|submit-error-report|review-error-report)$/, // need an account there
  /^\/api\/investigations\/v1\/(get-investigation-user-state|pin-|subscribe-|vote-)/, // need an account there
  /^\/api\/intelligence\/v1\/(search-intel-history|get-similar-events|get-intel-timeline)$/, // the makers' hosted history store
  /^\/api\/batch\//, // one call that makes others, past any rule
  /^\/api\/v2\/shipping\/webhooks/, // webhooks
  /^\/api\/infrastructure\/v1\/record-baseline-snapshot$/, // the collectors' own
  /^\/api\/forecast\/v1\/trigger-simulation$/, // starts work only the makers' servers do
  /^\/api\/scenario\/v1\/(run-scenario|get-scenario-status)$/, // the same
];
const METHODS = ['get', 'post'];
const plans = /[^.]*\b(PRO-gated|PRO tier|entitlement|Requires? (a |an active )?Pro|premium|caller's plan)\b[^.]*\.\s*/gi;
const words = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
const cut = (text, max) => (text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, '') + ' …');

const dir = join(process.argv[2], 'docs/api');
const version = JSON.parse(readFileSync(join(process.argv[2], 'package.json'), 'utf8')).version;
const guide = { openapi: '3.1.0', info: { title: 'World Monitor', version }, paths: {}, components: { schemas: {} } };

function tidy(value) {
  if (Array.isArray(value)) return value.map(tidy);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (key === 'example' || key === 'examples' || key.startsWith('x-')) continue;
    out[key] = key === 'description' && typeof item === 'string' ? cut(item.replace(plans, '').replace(/\s+/g, ' ').trim(), 300) : tidy(item);
  }
  return out;
}

for (const file of readdirSync(dir).filter((name) => name.endsWith('.openapi.json')).sort()) {
  const source = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  const needed = new Set();
  const need = (value) => {
    for (const [, name] of JSON.stringify(value).matchAll(/#\/components\/schemas\/([A-Za-z0-9_.-]+)/g)) {
      if (!needed.has(name)) { needed.add(name); need(source.components.schemas[name]); }
    }
  };
  for (const [path, item] of Object.entries(source.paths)) {
    if (LEAVE_OUT.some((rule) => rule.test(path))) continue;
    for (const method of METHODS) {
      const call = item[method];
      if (!call) continue;
      const name = words(call.summary || call.operationId);
      const text = (call.description || '').replace(plans, '').replace(/\s+/g, ' ').trim().replace(new RegExp(`^${call.operationId} `), '');
      const parameters = (call.parameters || []).filter((p) => p.in !== 'header').map((p) => (p.name === 'jmespath'
        ? { name: 'jmespath', in: 'query', schema: { type: 'string' }, description: 'A JMESPath expression that picks a part of a large answer, such as items[:10].title' }
        : tidy({ ...p, description: p.description && p.example !== undefined && String(p.example) !== 'example' ? `${p.description} Example: ${p.example}` : p.description })));
      const entry = { operationId: call.operationId, tags: [file.replace('Service.openapi.json', '')], summary: cut(`${name}: ${text}`, 195), description: cut(text, 590), parameters,
        ...(call.requestBody ? { requestBody: tidy(call.requestBody) } : {}), responses: { 200: { description: 'OK' } } };
      if (call.requestBody) need(call.requestBody);
      (guide.paths[path] ??= {})[method] = entry;
    }
  }
  for (const name of needed) guide.components.schemas[name] = tidy(source.components.schemas[name]);
}
process.stdout.write(JSON.stringify(guide, null, 1) + '\n');
