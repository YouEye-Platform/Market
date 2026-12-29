#!/usr/bin/env node
// node scripts/check-pins.mjs [app…]   (npm run check:pins): is every pinned image still downloadable?
//
// A registry may delete an image we pin by digest (quay.io drops the old one when a tag is rebuilt); from then on every
// new install of that app fails. This asks each registry, without an account, for every `name@sha256:…` in the YAML
// files under apps/. An app with `image_file:` is installed from that file, so its URL and size are checked instead of
// its `image:`. One line per pin: `ok`, `GONE` (the registry answers, without the image) or `NO ANSWER` (try again);
// exit 1 unless every pin is ok. It needs the network, so it is not part of `npm test`: run it before every push to main.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Node gives a connection 250 ms before it tries the next address; a registry on another continent needs longer.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

const root = fileURLToPath(new URL('..', import.meta.url));
const ACCEPT = [
  'application/vnd.oci.image.index.v1+json', 'application/vnd.docker.distribution.manifest.list.v2+json',
  'application/vnd.oci.image.manifest.v1+json', 'application/vnd.docker.distribution.manifest.v2+json',
].join(', ');
const ATTEMPTS = 6;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const only = process.argv.slice(2);
const ids = only.length ? only : readdirSync(join(root, 'apps')).sort();
const images = new Map(); // ref -> files that pin it
const files = []; // {url, size, where}

for (const id of ids) {
  const dir = join(root, 'apps', id);
  if (!existsSync(dir)) { console.error(`no such app: ${id}`); process.exit(2); }
  for (const name of readdirSync(dir, { recursive: true }).filter((f) => /\.ya?ml$/.test(f)).sort()) {
    const path = join(dir, name);
    const where = relative(root, path);
    let text = readFileSync(path, 'utf8').replace(/^\s*#.*$/gm, '');
    const block = text.match(/^image_file:[^\n]*\n((?:[ \t]+[^\n]*\n?|\n)*)/m)?.[1];
    if (block) {
      const url = block.match(/^\s+url:\s*['"]?([^\s'"]+)/m)?.[1];
      const size = Number(block.match(/^\s+size:\s*(\d+)/m)?.[1]);
      if (!url || !size) { console.error(`${where}: image_file without a readable url and size`); process.exit(2); }
      files.push({ url, size, where });
      text = text.replace(/^image:.*$/m, '');
    }
    for (const [ref] of text.matchAll(/[a-z0-9][A-Za-z0-9._:/-]*@sha256:[0-9a-f]{64}/g)) {
      images.set(ref, [...(images.get(ref) ?? []), where]);
    }
  }
}

/** Try again on lost lookups and busy registries; any other answer is final. */
async function ask(url, init) {
  let last;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
      if (response.status !== 429 && response.status < 500) return response;
      last = `HTTP ${response.status}`;
      await response.body?.cancel();
    } catch (error) {
      last = error.cause?.code ?? error.message;
    }
    if (attempt < ATTEMPTS) await sleep(2000 * attempt);
  }
  throw Object.assign(new Error(`${ATTEMPTS} tries, last: ${last}`), { unanswered: true });
}

const tokens = new Map(); // registry/repository -> Promise<token>
async function anonymousToken(key, repo, challenge) {
  const field = (name) => challenge.match(new RegExp(`${name}="([^"]*)"`))?.[1];
  if (!field('realm')) throw new Error('the registry asks for a sign-in');
  const url = new URL(field('realm'));
  if (field('service')) url.searchParams.set('service', field('service'));
  url.searchParams.set('scope', `repository:${repo}:pull`);
  const response = await ask(url);
  if (!response.ok) throw new Error(`no anonymous access to ${key} (HTTP ${response.status})`);
  const body = await response.json();
  return body.token ?? body.access_token;
}

async function checkImage(ref) {
  const [name, digest] = ref.split('@');
  const parts = name.replace(/:[^/:]+$/, '').split('/');
  let registry = /[.:]|^localhost$/.test(parts[0]) && parts.length > 1 ? parts.shift() : 'docker.io';
  if (registry === 'docker.io') {
    registry = 'registry-1.docker.io';
    if (parts.length === 1) parts.unshift('library');
  }
  const repo = parts.join('/');
  const key = `${registry}/${repo}`;
  const url = `https://${registry}/v2/${repo}/manifests/${digest}`;
  const get = (token) => ask(url, { method: 'HEAD', headers: { Accept: ACCEPT, ...(token && { Authorization: `Bearer ${token}` }) } });
  let response = await get(await tokens.get(key));
  if (response.status === 401) {
    tokens.set(key, anonymousToken(key, repo, response.headers.get('www-authenticate') ?? ''));
    response = await get(await tokens.get(key));
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

async function checkFile({ url, size }) {
  const response = await ask(url, { method: 'HEAD' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const got = Number(response.headers.get('content-length'));
  if (got !== size) throw new Error(`size ${got}, the manifest says ${size}`);
}

const jobs = [
  ...[...images].map(([ref, where]) => ({ what: ref, where: where.join(', '), run: () => checkImage(ref) })),
  ...files.map((file) => ({ what: file.url, where: file.where, run: () => checkFile(file) })),
];
let gone = 0;
let unanswered = 0;
const queue = jobs.values();
await Promise.all(Array.from({ length: 12 }, async () => {
  for (const job of queue) {
    try {
      await job.run();
      console.log(`ok    ${job.what}`);
    } catch (error) {
      if (error.unanswered) unanswered++; else gone++;
      console.log(`${error.unanswered ? 'NO ANSWER' : 'GONE'}  ${job.what}  ${error.message}  (${job.where})`);
    }
  }
}));
console.log(`${jobs.length} pins (${images.size} images, ${files.length} image files): ${jobs.length - gone - unanswered} ok, ${gone} gone, ${unanswered} without an answer`);
process.exitCode = gone || unanswered ? 1 : 0;
