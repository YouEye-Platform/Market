// arr-guide-words.mjs apps/<id>/agents-guide.json …: gives every call without words in the guide of an arr app (Sonarr,
// Radarr, Lidarr, Prowlarr, Chaptarr) a plain summary. Agents find a call by it, and a person reads it before they allow
// one. Words that are there stay: write the common calls (add, find, follow) by hand first. Says what is still without.
// It also takes out the calls that save one entry of a kind that holds a password or a key (KEEPS_SECRETS): YouEye hides
// the secret from the agent, and the app saves an entry that comes back without it with an empty one. What a guide
// doesn't have, no agent can call. Adding, deleting, and switching on or off (…/bulk) stay.
import { readFileSync, writeFileSync } from 'node:fs';
const THINGS = {
  applications: ['a connected app', 'connected apps'], appprofile: ['a sync profile', 'sync profiles'], autotagging: ['an automatic tagging rule', 'automatic tagging rules'],
  customfilter: ['a saved filter', 'saved filters'], customformat: ['a custom format', 'custom formats'], delayprofile: ['a delay profile', 'delay profiles'],
  downloadclient: ['a download client', 'download clients'], exclusions: ['an entry of the never-add list', 'the never-add list'], importlist: ['an import list', 'import lists'],
  importlistexclusion: ['an entry of the never-add list', 'the never-add list'], indexer: ['an indexer', 'indexers'], indexerproxy: ['an indexer proxy', 'indexer proxies'],
  languageprofile: ['a language profile', 'language profiles'], metadata: ['a metadata writer (files for Kodi and others)', 'metadata writers'], metadataprofile: ['a metadata profile', 'metadata profiles'],
  notification: ['a notification connection', 'notification connections'], qualitydefinition: ['a quality and its size limits', 'qualities and their size limits'], qualityprofile: ['a quality profile', 'quality profiles'],
  releaseprofile: ['a release profile (words a release must or must not have)', 'release profiles'], remotepathmapping: ['a remote path mapping', 'remote path mappings'], rootfolder: ['a library folder', 'library folders'],
  tag: ['a tag', 'tags'], blocklist: ['a blocked release', 'blocked releases'], ignored: ['an ignored download', 'ignored downloads'], language: ['a language', 'languages'], indexerflag: ['an indexer flag', 'indexer flags'],
  command: ['a task', 'waiting and recent tasks'], calendar: ['an entry of the calendar', 'the calendar'], credit: ['a cast or crew entry', 'cast and crew'], alttitle: ['another title of a film', 'other titles of films'],
  episodefile: ['an episode file', 'episode files'], moviefile: ['a film file', 'film files'], trackfile: ['a track file', 'track files'], bookfile: ['a book file', 'book files'], extrafile: ['an extra file', 'extra files (subtitles, metadata)'],
  book: ['a book', 'books'], author: ['an author', 'authors'], settings: ['a setting', 'settings'], localization: ['the interface words', 'the interface words'],
};
const CONFIG = { host: 'the server, sign-in and key settings', naming: 'how files and folders are named (renaming settings)', mediamanagement: 'how files are handled (import, permissions, recycle bin)', downloadclient: 'how finished downloads are handled',
  indexer: 'the search settings (waiting time, size limits)', importlist: 'the import list settings', ui: 'the look and date settings', metadata: 'the metadata settings', metadataprovider: 'the metadata source settings', development: 'the developer settings', conversion: 'the file conversion settings', hardcover: 'the Hardcover account settings' };
const EXACT = {
  'post release/push': 'Hand over a release by its link, to be downloaded when it fits', 'post queue/grab/bulk': 'Download several waiting releases now', 'post series/import': 'Add several TV series at once', 'post author/import': 'Add several authors at once',
  'post manualimport': 'Check chosen files again before a manual import', 'get parse': 'What a release name means: title, season, quality', 'get filesystem': 'List folders on the server', 'get filesystem/type': 'Whether a path is a file or a folder', 'get filesystem/mediafiles': 'List media files in a folder',
  'post system/shutdown': 'Shut the app down', 'post system/restart': 'Restart the app', 'post system/reset': 'Reset the app', 'get system/routes': "List the app's own addresses", 'get system/routes/duplicate': "List the app's doubled addresses", 'get system/task/{id}': 'One planned task and when it runs',
  'get series/{id}/folder': 'The folder name a TV series would get', 'get movie/{id}/folder': 'The folder name a film would get', 'put qualitydefinition/update': 'Change the size limits of several qualities at once', 'get qualitydefinition/limits': 'The smallest and largest size limits allowed',
  'put delayprofile/reorder/{id}': 'Change the order of the delay profiles', 'get config/naming/examples': 'Example file names for naming settings', 'post command/pause/all': 'Pause all tasks', 'post command/resume/all': 'Go on with all paused tasks',
  'get search': 'Search for something new to add', 'post search': 'Download a release found by a search', 'post search/bulk': 'Download several releases found by a search', 'get tag/detail/{id}': 'One tag and what uses it', 'get log/file': 'List the log files', 'get log/file/{filename}': 'Read one log file',
  'get log/file/update': 'List the update log files', 'get log/file/update/{filename}': 'Read one update log file', 'get localization/options': 'List the interface languages', 'get localization/language': 'The interface language now', 'get indexer/{id}/download': 'Fetch a release file through an indexer', 'get indexer/{id}/newznab': 'Search one indexer the Newznab way',
  'get wanted/missing/{id}': 'One missing entry', 'get wanted/cutoff/{id}': 'One entry whose quality could be better', 'put book': 'Change a book',
};
const KEEPS_SECRETS = /^\/?api\/v\d+\/(applications|downloadclient|importlist|indexer|indexerproxy|notification)\/\{\w+\}$/;
const SWITCH = /^(applications|downloadclient|importlist|indexer|notification)\/bulk$/;
const say = (method, path) => {
  const p = path.replace(/^\/?api\/v\d+\//, '').replace(/^\//, ''), key = `${method} ${p}`, s = p.split('/'), last = s.at(-1);
  if (EXACT[key]) return EXACT[key];
  if (/^mediacover\//.test(p)) return 'A cover picture';
  if (/^feed\//.test(p)) return 'The calendar as an iCal feed';
  if (s[0] === 'config' && CONFIG[s[1]] && (s.length === 2 || /^\{\w+\}$/.test(s[2])) && s.length < 4) return `${{ get: 'Read', put: 'Change', post: 'Set', delete: 'Remove' }[method]} ${CONFIG[s[1]]}`;
  const t = THINGS[s[0]]; if (!t) return null;
  if (s.length === 1) return { get: `List ${t[1]}`, post: `Add ${t[0]}`, put: `Change ${t[1]}`, delete: `Delete ${t[1]}` }[method];
  if (s.length === 2 && /^\{\w+\}$/.test(last)) return { get: `Read ${t[0]}`, put: `Change ${t[0]}`, delete: `Delete ${t[0]}`, post: null }[method];
  if (last === 'schema') return `The kinds of ${t[1]} there are, and what each takes`;
  if (last === 'test') return `Try out ${t[0]} before saving it`;
  if (last === 'testall') return `Try out all ${t[1]}`;
  if (last === 'paged') return `List ${t[1]}, page by page`;
  if (s[1] === 'action') return `Run a step of setting up ${t[0]}`;
  if (method === 'put' && SWITCH.test(p)) return `Turn one or several ${t[1]} on or off, or change their priority, tags and the like: ids, and only what changes`;
  if (last === 'bulk' || last === 'editor') return { put: `Change several ${t[1]} at once`, delete: `Delete several ${t[1]} at once`, post: `Add several ${t[1]} at once` }[method];
  return null;
};
for (const file of process.argv.slice(2)) {
  const text = readFileSync(file, 'utf8'), guide = JSON.parse(text), left = []; let added = 0;
  for (const [path, calls] of Object.entries(guide.paths)) if (KEEPS_SECRETS.test(path)) {
    delete calls.put; if (calls.get && !calls.get.description) calls.get.description = 'Its password or key is hidden. No agent can save it back; a person changes it in the app. On or off, priority and tags: PUT …/bulk, where there is one.';
  }
  for (const [path, calls] of Object.entries(guide.paths)) for (const [method, call] of Object.entries(calls)) {
    if (!['get', 'post', 'put', 'patch', 'delete'].includes(method) || call.summary || call.description) continue;
    const words = say(method, path); if (!words) { left.push(`${method} ${path}`); continue; }
    calls[method] = { summary: words, ...call }; added++;
  }
  const indent = text.match(/^\{\n( +|\t)/)?.[1] ?? 0; writeFileSync(file, JSON.stringify(guide, null, indent) + (text.endsWith('\n') ? '\n' : ''));
  console.log(`${file}: ${added} added${left.length ? `; still without words: ${left.join(', ')}` : ''}`);
}
