import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONTENT_IDS, validateContent, matchesSignature } from '../src/lib/cms-content.mjs';
const load=()=>Object.fromEntries(CONTENT_IDS.map(id=>[id,JSON.parse(readFileSync(new URL('../src/content/'+id+'.json',import.meta.url),'utf8'))]));
test('CMS: contenido inicial válido con cinco galerías',()=>{const d=load(),v=validateContent(d);assert.deepEqual(v.errors,[]);assert.ok(v.references.length>0);assert.ok(d.cesped.gallery.length>0);});
for(const [name,mutate,field] of [
 ['ruta fuera de biblioteca',d=>d.home.hero='/media/../secret.webp','home.hero'],
 ['URL externa',d=>d.home.hero='https://example.com/img.webp','home.hero'],
 ['archivo ejecutable',d=>d.cesped.gallery[0].file='/media/test.svg','cesped.gallery.0.file'],
 ['tipo de archivo incorrecto',d=>{d.poda.gallery[0].kind='video';d.poda.gallery[0].file='/media/test.webp';},'poda.gallery.0.file'],
 ['galería vacía',d=>d.cesped.gallery=[],'cesped.gallery'],
 ['archivo repetido',d=>{d.cesped.gallery=[d.cesped.gallery[0],d.cesped.gallery[0]];},'cesped.gallery.1.file'],
 ['teléfono incorrecto',d=>d.contact.phone='123','contact.phone'],
 ['enlace de perfil incorrecto',d=>d.contact.instagram='https://instagram.com.evil.example/user','contact.instagram'],
 ['localidad sin coordenadas',d=>d.contact.coverage.push('Nueva localidad'),'contact.coverage'],
 ['valoración fuera de rango',d=>{d.reviews.items=[{name:'Prueba',service:'Servicio',quote:'Opinión',rating:8}];},'reviews.items.0.rating'],
 ['campo no permitido',d=>d.home.script='alert(1)','home.script'],
 ['texto demasiado largo',d=>d.home.headline1='a'.repeat(51),'home.headline1']
])test('CMS rechaza '+name,()=>{const d=load();mutate(d);assert.ok(validateContent(d).errors.some(x=>x.startsWith(field+':')));});
test('CMS comprueba firma binaria, no solo extensión',()=>{assert.equal(matchesSignature(Buffer.from('RIFF0000WEBP'),'image','/media/x.webp'),true);assert.equal(matchesSignature(Buffer.from('<script>bad</script>'),'image','/media/x.webp'),false);assert.equal(matchesSignature(Buffer.from('0000ftypisom'),'video','/media/x.mp4'),true);});
