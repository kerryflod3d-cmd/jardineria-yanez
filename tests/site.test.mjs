import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { CONTENT_IDS, SERVICE_IDS, validateContent } from '../src/lib/cms-content.mjs';
import { makeSnapshot } from '../src/lib/cms-snapshot.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const load = () => Object.fromEntries(CONTENT_IDS.map(id => [id, JSON.parse(read('public/cms-demo/content/' + id + '.json'))]));
const hasFile = path => existsSync(new URL('../public' + path, import.meta.url));

test('la portada consume los datos editoriales, con archivos existentes y orden intacto', () => {
  const data = load();
  assert.deepEqual(validateContent(data).errors, []);
  const snapshot = makeSnapshot(data, hasFile);
  assert.deepEqual(snapshot.services.map(s => s.id), SERVICE_IDS);
  for (const service of snapshot.services) {
    const source = data[service.id];
    assert.equal(service.name, source.title);
    assert.equal(service.media.length, source.gallery.length);
    assert.deepEqual(service.media.map(m => m.alt), source.gallery.map(m => m.alt));
    assert.deepEqual(service.media.map(m => m.type), source.gallery.map(m => m.kind));
    assert.ok(hasFile(service.cover));
    for (const media of service.media) assert.ok(hasFile(media.src));
  }
  assert.equal(snapshot.contact.whatsappNumber, data.contact.phone.slice(1));
  assert.equal(snapshot.contact.email, data.contact.email);
  assert.deepEqual(snapshot.coverage, data.contact.coverage);
  assert.deepEqual(snapshot.reviews, data.reviews.items);
});

test('la navegación y las galerías activas conservan sus controles accesibles', () => {
  const header = read('src/components/cinematic/Header.astro');
  assert.match(header, /aria-controls="jy-navigation"/);
  assert.match(header, /aria-expanded/);
  const catalog = read('src/components/cinematic/Catalog.astro');
  assert.match(catalog, /<dialog[^>]*id="jy-gallery"/);
  assert.match(catalog, /aria-label="Cerrar galería"/);
  assert.match(catalog, /showModal\(\)/);
  assert.match(catalog, /ArrowLeft/);
  assert.match(catalog, /touchstart/);
  assert.match(read('src/components/cinematic/Weather.astro'), /prefers-reduced-motion/);
  assert.match(read('src/components/cinematic/Footer.astro'), /MET Norway/);
});
