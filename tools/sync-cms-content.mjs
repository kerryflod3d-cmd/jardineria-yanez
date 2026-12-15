// Import only validated editorial data from a pinned GitHub revision at build time.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { CONTENT_IDS, validateContent, matchesSignature, MAX_MEDIA_BYTES } from '../src/lib/cms-content.mjs';

const token = process.env.CMS_READ_TOKEN;
if (!token) {
  if (process.env.VERCEL_ENV === 'production') throw new Error('CMS_READ_TOKEN is required for production');
  console.log('CMS: using checked-in content for non-production build');
  process.exit(0);
}
const api = 'https://api.github.com/repos/kerryflod3d-cmd/jardineria-yanez-content';
async function request(path, accept = 'application/vnd.github+json') {
  const response = await fetch(api + path, {
    headers: { Authorization: 'Bearer ' + token, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' },
    redirect: 'error', signal: AbortSignal.timeout(90000),
  });
  if (!response.ok) throw new Error('CMS GitHub request failed: ' + response.status + ' ' + path);
  return response;
}
const json = async path => (await request(path)).json();
const sha = (await json('/git/ref/heads/main')).object.sha;
if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Invalid CMS revision');
const commit = await json('/git/commits/' + sha);
const tree = await json('/git/trees/' + commit.tree.sha + '?recursive=1');
if (tree.truncated) throw new Error('CMS tree too large');
const entries = new Map(tree.tree.map(entry => [entry.path, entry]));
async function read(path, max) {
  const entry = entries.get(path);
  if (!entry || entry.type !== 'blob' || entry.mode !== '100644' ||
      !Number.isInteger(entry.size) || entry.size < 1 || entry.size > max) {
    throw new Error('CMS invalid or missing file: ' + path);
  }
  const response = await request('/contents/' + path.split('/').map(encodeURIComponent).join('/') + '?ref=' + sha, 'application/vnd.github.raw+json');
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  if (bytes.length !== entry.size || digest !== entry.sha) throw new Error('CMS file integrity check failed: ' + path);
  return bytes;
}
const documents = {};
for (const id of CONTENT_IDS) {
  documents[id] = JSON.parse((await read('content/' + id + '.json', 256 * 1024)).toString('utf8'));
}
const { errors, references } = validateContent(documents);
if (errors.length) throw new Error('CMS invalid content:\n' + errors.join('\n'));
const root = resolve('public');
await mkdir(resolve(root, 'media'), { recursive: true });
await mkdir(resolve(root, 'cms-demo/content'), { recursive: true });
const unique = new Map(references.map(ref => [ref.path, ref]));
for (const ref of unique.values()) {
  const bytes = await read(ref.path.slice(1), MAX_MEDIA_BYTES);
  if (!matchesSignature(bytes, ref.kind, ref.path)) throw new Error('CMS invalid media format: ' + ref.path);
  await writeFile(resolve(root, ref.path.slice(1)), bytes);
}
for (const id of CONTENT_IDS) {
  await writeFile(resolve(root, 'cms-demo/content', id + '.json'), JSON.stringify(documents[id], null, 2) + '\n');
}
console.log('CMS synced revision ' + sha + ': ' + CONTENT_IDS.length + ' documents, ' + unique.size + ' media files');
