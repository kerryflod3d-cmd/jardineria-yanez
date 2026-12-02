import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '/tmp/jy-qa/node_modules/playwright/index.mjs';

const base='http://127.0.0.1:4321', url=base+'/admin-demo/';
const results=[], errors=[], blocked=[];
await mkdir('qa-sveltia',{recursive:true});
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:1440,height:900}});
const page=await ctx.newPage();
page.setDefaultTimeout(12000);
page.on('pageerror',e=>errors.push(String(e)));
// The real CMS is loaded from its CDN. No external writes or GitHub credentials.
await ctx.route('**/*',async r=>{
 const req=r.request();
 if(!req.url().startsWith(base+'/') && !['GET','HEAD','OPTIONS'].includes(req.method())){
   blocked.push({url:req.url(),method:req.method()});return r.abort();
 }
 return r.continue();
});
const pause=()=>page.waitForTimeout(350);
async function shot(name){await page.screenshot({path:'qa-sveltia/'+name+'.png',fullPage:true}).catch(()=>{})}
async function check(name,fn){
 const started=performance.now();try {const detail=await fn();results.push({name,status:'PASS',detail,durationMs:Math.round(performance.now()-started)});console.log('PASS '+name+' '+JSON.stringify(detail??null));}
 catch(e){results.push({name,status:'FAIL',detail:String(e)});console.log('FAIL '+name+' '+String(e));await shot('failure-'+results.length);console.log('JY_UI',JSON.stringify((await page.locator('body').innerText().catch(()=>'' )).slice(0,5000)));console.log('JY_CONTROLS',JSON.stringify(await page.locator('button,input,textarea,[role=button]').evaluateAll(els=>els.slice(0,100).map(e=>({tag:e.tagName,text:e.textContent?.trim().slice(0,70),label:e.getAttribute('aria-label'),title:e.getAttribute('title'),type:e.getAttribute('type'),value:e.value,disabled:e.disabled}))).catch(()=>[])));}
}
async function clickText(text){const loc=page.getByText(text,{exact:true});for(const l of await loc.all()){if(await l.isVisible()){await l.click();return;}}await loc.first().click()}
async function dismiss(p=page){
 for(const re of [/Get Started|Comenzar|Empezar/i,/Continue|Continuar/i]){
  const b=p.getByRole('button',{name:re}).first();if(await b.isVisible().catch(()=>false))await b.click().catch(()=>{});
 }
}
async function start(p=page){
 await p.goto(url,{waitUntil:'domcontentloaded'});
 const b=p.getByRole('button',{name:/Start Demo|Iniciar demo|Empezar demo|Iniciar demostración|Probar demo|Comenzar demo/i}).first();
 const collection=p.getByText('Página web',{exact:true}).first();
 await Promise.race([b.waitFor({timeout:60000}).catch(()=>{}),collection.waitFor({timeout:60000}).catch(()=>{})]);
 if(await b.isVisible().catch(()=>false))await b.click();
 await collection.waitFor({timeout:60000});
 await dismiss(p);
}
async function openEntry(collection,entry){
 await start();
 await clickText(collection);
 await clickText(entry);
 await pause();
}
async function fieldWithValue(value){
 const l=page.locator('input:not([type=hidden]),textarea,[contenteditable=true]');
 await page.waitForFunction(v=>[...document.querySelectorAll('input:not([type=hidden]),textarea,[contenteditable=true]')].some(e=>(e.value??e.textContent)===v),value,{timeout:15000});
 for(const item of await l.all()){if(await item.evaluate((e,v)=>(e.value??e.textContent)===v,value)&&await item.isVisible())return item;}
 throw Error('Campo visible no encontrado: '+value);
}
async function save(){
 const b=page.getByRole('button',{name:/^(Save|Guardar|Publish|Publicar)( changes| entry| cambios| entrada)?$/i});
 await b.first().waitFor();
 for(const x of await b.all()){if(await x.isVisible()&&await x.isEnabled()){await x.click();break;}}
 const confirm=page.getByRole('dialog').getByRole('button',{name:/^(Save|Guardar|Publish|Publicar|Confirm|Confirmar)$/i}).last();
 if(await confirm.isVisible().catch(()=>false))await confirm.click();
 await pause();await page.waitForTimeout(1000);
}
async function fieldEdit(collection,entry,oldValue,newValue){
 await openEntry(collection,entry);
 const f=await fieldWithValue(oldValue);await f.fill(newValue);
 await save();
 await openEntry(collection,entry);
 await fieldWithValue(newValue);
 return 'Guardado y comprobado tras recargar';
}
async function assetLibrary(){
 await start();
 const b=page.getByRole('button',{name:/^(Assets|Media|Media Library|Multimedia|Biblioteca de archivos|Archivos)$/i}).first();
 const a=page.getByRole('link',{name:/^(Assets|Media|Media Library|Multimedia|Biblioteca de archivos|Archivos)$/i}).first();
 if(await b.isVisible().catch(()=>false))await b.click();
 else if(await a.isVisible().catch(()=>false))await a.click();
 else {const icon=page.getByText('photo',{exact:true}).first();await icon.click();}
 await pause();
}
async function upload(payload){
 await assetLibrary();
 const input=page.locator('input[type=file]').first();
 if(await input.count()){await input.setInputFiles(payload);}
 else{
  const btn=page.getByRole('button',{name:/Upload|Subir|Cargar|Add files|Añadir archivos/i}).first();
  const chooser=page.waitForEvent('filechooser',{timeout:10000});await btn.click();await (await chooser).setFiles(payload);
 }
 const confirm=page.getByRole('button',{name:/^(Upload|Subir|Cargar)$/i,exact:true}).last();
 await confirm.waitFor({timeout:20000});await confirm.click();await confirm.waitFor({state:'hidden',timeout:30000});
 await page.waitForTimeout(700);
}
async function storedFiles(){
 return await page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(), result=[];
  async function walk(dir,prefix=''){for await(const [n,h] of dir.entries()){const path=prefix+n;if(h.kind==='directory')await walk(h,path+'/');else{const f=await h.getFile();result.push({path,size:f.size,type:f.type});}}}
  await walk(root);return result;
 });
}
async function readStoredJson(name){
 return page.evaluate(async name=>{
  const root=await navigator.storage.getDirectory();
  async function find(dir){for await(const [n,h] of dir.entries()){if(h.kind==='directory'){const v=await find(h);if(v!==undefined)return v;}else if(n===name){return JSON.parse(await (await h.getFile()).text());}}}
  const v=await find(root);if(v===undefined)throw Error('No existe '+name);return v;
 },name);
}
async function waitStored(name){
 for(let i=0;i<30;i++){const file=(await storedFiles()).find(f=>f.path.endsWith('/'+name)||f.path===name);if(file)return file;await page.waitForTimeout(300);}
 throw Error('No se guardó '+name);
}
try{
 await check('Arranque real del editor y colecciones',async()=>{await start();await shot('editor');await page.getByText('Portada e introducción',{exact:true}).waitFor();await clickText('Servicios');for(const n of ['Mantención de césped','Poda ornamental','Retiro de Sarmientos y Escombros','Tala y despeje','Limpieza y perfilado de ligustinas'])await page.getByText(n,{exact:true}).first().waitFor();return '5 servicios visibles';});
 await check('Edición de portada y persistencia tras recarga',()=>fieldEdit('Página web','Portada e introducción','Jardinería profesional en el Maule.','QA: jardines cuidados en el Maule.'));
 await check('Edición de descripción de servicio y persistencia',()=>fieldEdit('Servicios','Mantención de césped','Corte, perfilado y cuidado periódico de prados.','QA: descripción de servicio editada.'));
 await check('Edición de contacto y persistencia',()=>fieldEdit('Página web','Contacto y cobertura','jardineriayanez@icloud.com','qa@example.invalid'));
 await check('Validación del teléfono inválido',async()=>{
  await openEntry('Página web','Contacto y cobertura');const f=await fieldWithValue('+56932210427');await f.fill('123');await f.blur();
  const b=page.getByRole('button',{name:/^(Save|Guardar|Publish|Publicar)( changes| entry| cambios| entrada)?$/i}).first();
  if(await b.isEnabled().catch(()=>false)){await b.click();await pause();}
  const validation=await page.getByText(/Introduce un celular chileno/).count();
  const invalid=await f.getAttribute('aria-invalid').catch(()=>null);
  const rejected=validation||invalid==='true'||await b.isDisabled().catch(()=>false);await openEntry('Página web','Contacto y cobertura');
  await fieldWithValue('+56932210427');assert.ok(rejected,'No se observó señal de error antes de recargar');
  return 'El valor inválido no persistió';
 });
 await check('Galería: elementos originales y orden inicial',async()=>{
  await openEntry('Servicios','Mantención de césped');
  const content=await readStoredJson('cesped.json');
  const expected=Array.from({length:8},(_,i)=>'/media/mantenimiento-cesped-0'+(i+1)+'-560.webp');
  assert.deepEqual(content.gallery.map(x=>x.file),expected);
  await page.getByText('8 Galería de trabajos',{exact:true}).waitFor();
  return '8 fotografías en orden, verificación del JSON persistido y contador del editor';
 });
 await check('Subida de imagen JPEG y conversión a WebP',async()=>{
  const bytes=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=2000;c.height=1800;const x=c.getContext('2d');x.fillStyle='#567943';x.fillRect(0,0,2000,1800);return c.toDataURL('image/jpeg',.9).split(',')[1]});
  await upload({name:'jy-qa-image.jpg',mimeType:'image/jpeg',buffer:Buffer.from(bytes,'base64')});
  await page.waitForFunction(()=>document.body.innerText.includes('jy-qa-image'),{},{timeout:20000});
  const match=await waitStored('jy-qa-image.webp');
  const dimensions=await page.evaluate(async path=>{
   const parts=path.split('/');const root=await navigator.storage.getDirectory();let dir=root;
   for(const part of parts.slice(0,-1))dir=await dir.getDirectoryHandle(part);
   const file=await (await dir.getFileHandle(parts.at(-1))).getFile();const bytes=new Uint8Array(await file.arrayBuffer());
   const sig=String.fromCharCode(...bytes.slice(8,12));const bitmap=await createImageBitmap(file);const d={width:bitmap.width,height:bitmap.height,signature:sig};bitmap.close();return d;
  },match.path);assert.equal(dimensions.signature,'WEBP');assert.ok(dimensions.width<=1600&&dimensions.height<=1600);return {...match,...dimensions};
 });
 await check('Subida de video MP4',async()=>{
  const bytes=await readFile('public/media/poda-ornamental-01.mp4');
  assert.ok(bytes.length<=26214400,'Video de prueba excede el límite');
  await upload({name:'jy-qa-video.mp4',mimeType:'video/mp4',buffer:bytes});
  await page.waitForFunction(()=>document.body.innerText.includes('jy-qa-video'),{},{timeout:20000});
  const file=await waitStored('jy-qa-video.mp4');assert.equal(file.size,bytes.length);return {bytes:bytes.length};
 });
 await check('Reordenar galería y comprobar el JSON guardado',async()=>{
  await openEntry('Servicios','Mantención de césped');
  const before=(await readStoredJson('cesped.json')).gallery.map(x=>x.file);
  await page.getByRole('button',{name:'Move Down',exact:true}).first().click();
  await save();await openEntry('Servicios','Mantención de césped');
  const expected=[before[1],before[0],...before.slice(2)];
  assert.deepEqual((await readStoredJson('cesped.json')).gallery.map(x=>x.file),expected);return expected;
 });
 await check('Eliminar elemento de galería sin borrar archivo original',async()=>{
  await openEntry('Servicios','Mantención de césped');
  const before=(await readStoredJson('cesped.json')).gallery;
  await page.getByRole('button',{name:'Remove',exact:true}).first().click();
  const confirm=page.getByRole('dialog').getByRole('button',{name:/^(Remove|Delete|Eliminar)$/i}).last();
  if(await confirm.isVisible().catch(()=>false))await confirm.click();
  await save();await openEntry('Servicios','Mantención de césped');
  assert.deepEqual((await readStoredJson('cesped.json')).gallery,before.slice(1));
  assert.ok((await storedFiles()).some(x=>x.path.endsWith(before[0].file)));return 'Elemento eliminado; archivo original conservado';
 });
 await check('Editar reseña existente sin publicar ni enviar correos',async()=>{
  await openEntry('Página web','Reseñas publicadas');
  const before=await readStoredJson('reviews.json');
  const quote=before.items[0].quote;const field=await fieldWithValue(quote);
  await field.fill('QA: opinión editada en el entorno aislado.');await save();
  await openEntry('Página web','Reseñas publicadas');
  assert.equal((await readStoredJson('reviews.json')).items[0].quote,'QA: opinión editada en el entorno aislado.');
  return 'Reseña persistida localmente';
 });
 await check('Validación anticipada de correo inválido',async()=>{
  await openEntry('Página web','Contacto y cobertura');
  const original=(await readStoredJson('contact.json')).email;
  const f=await fieldWithValue(original);await f.fill('correo-invalido');await f.blur();
  const saveButton=page.getByRole('button',{name:/^(Save|Guardar)$/i}).first();
  if(await saveButton.isEnabled())await saveButton.click();
  await pause();const warning=await page.getByText('Introduce un correo válido.',{exact:true}).count();
  assert.equal((await readStoredJson('contact.json')).email,original);
  assert.ok(warning||await saveButton.isDisabled()||await f.getAttribute('aria-invalid')==='true','No hubo feedback de validación');
  return 'Correo incorrecto rechazado sin perder el valor guardado';
 });
 await check('Abrir biblioteca desde la portada y cancelar sin cambios',async()=>{
  await openEntry('Página web','Portada e introducción');
  const original=(await readStoredJson('home.json')).hero;
  await page.getByRole('button',{name:'Replace Image',exact:true}).first().click();
  await page.waitForTimeout(500);
  await shot('cover-picker');
  const cancel=page.getByRole('button',{name:/^(Cancel|Cancelar|Close|Cerrar)$/i}).last();
  await cancel.waitFor({timeout:15000});await cancel.click();
  assert.equal((await readStoredJson('home.json')).hero,original);
  return 'Selector de imagen abierto y cancelado sin modificar el contenido';
 });
 await check('Vista previa real del borrador guardado en Sveltia',async()=>{
  const home=await readStoredJson('home.json'),service=await readStoredJson('cesped.json'),contact=await readStoredJson('contact.json'),reviews=await readStoredJson('reviews.json');
  const preview=await ctx.newPage(),exceptions=[];preview.on('pageerror',e=>exceptions.push(String(e)));
  try{
   await preview.goto(base+'/cms-preview/?local=1',{waitUntil:'domcontentloaded'});
   await preview.locator('aside[data-status]').waitFor({timeout:20000});
   assert.equal(await preview.locator('aside[data-status]').getAttribute('data-status'),'ready',await preview.locator('aside[data-status]').innerText());
   assert.equal(await preview.locator('.jy-hero-content p').innerText(),home.subtitle);
   assert.equal(await preview.locator('.jy-service p').first().innerText(),service.description);
   assert.ok((await preview.locator('.quotes').innerText()).includes(reviews.items[0].quote));
   assert.equal(await preview.locator('a[aria-label="Correo electrónico"]').getAttribute('href'),'mailto:'+contact.email);
   await preview.locator('[data-gallery="cesped"]').click();
   assert.equal(await preview.locator('.gallery-thumbs button').count(),service.gallery.length);
   const image=preview.locator('#gallery-view img');assert.match(await image.getAttribute('src'),/^blob:/);await image.evaluate(el=>el.decode());
   assert.equal(await image.getAttribute('alt'),service.gallery[0].alt);
   await preview.keyboard.press('Escape');assert.equal(await preview.locator('#review-form button[type=submit]').isDisabled(),true);
   assert.equal(await preview.locator('#contact-form button[type=submit]').isDisabled(),true);
   await preview.screenshot({path:'qa-sveltia/local-preview.png',fullPage:true,animations:'disabled'});
   assert.deepEqual(exceptions,[]);
  }finally{await preview.close();}
  return 'Portada, servicio, galería, reseña y correo procedentes de los datos locales guardados en el editor';
 });
 await check('Aislamiento de cambios frente a página pública',async()=>{
  const response=await page.request.get(base+'/cms-demo/content/home.json');assert.equal((await response.json()).subtitle,'Jardinería profesional en el Maule.');
  const pub=await page.request.get(base+'/');assert.ok((await pub.text()).includes('Jardinería profesional en el Maule.'));
  const another=await browser.newContext();try{const p=await another.newPage();await p.goto(url);await p.getByRole('button',{name:/Start Demo|Iniciar demo|Empezar demo|Iniciar demostración|Probar demo|Comenzar demo/i}).first().waitFor({timeout:30000});}finally{await another.close();}
  assert.equal(blocked.length,0,'Se detectó intento de escritura externa');return 'Contenido original intacto; sesión independiente sin cambios';
 });
 await check('Inicio del editor en móvil 390×844',async()=>{
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});try{const p=await mobile.newPage();await start(p);await dismiss(p);let entry=p.getByText('Portada e introducción',{exact:true}).first();if(!await entry.isVisible()){await p.getByText('Página web',{exact:true}).first().click();}await entry.waitFor({timeout:20000});await entry.click();await p.locator('input:visible').first().waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('input')].some(e=>e.value==='Jardinería profesional en el Maule.'));const old='Jardinería profesional en el Maule.';
  const target=p.locator('input:visible');let input;for(const i of await target.all()){if(await i.inputValue().catch(()=>null)===old){input=i;break;}}assert.ok(input,'No se encontró el subtítulo editable en móvil');
  await input.fill('QA móvil: subtítulo guardado.');await p.getByRole('button',{name:/^(Save|Guardar)$/i}).first().click();await p.waitForTimeout(800);
  const saved=await p.evaluate(async()=>{const root=await navigator.storage.getDirectory();const repo=await root.getDirectoryHandle('sveltia-cms-test');const d=await (await repo.getDirectoryHandle('cms-demo')).getDirectoryHandle('content');return JSON.parse(await (await (await d.getFileHandle('home.json')).getFile()).text()).subtitle;});
  assert.equal(saved,'QA móvil: subtítulo guardado.');await p.screenshot({path:'qa-sveltia/mobile.png'});}finally{await mobile.close();}return 'Edición y guardado de un texto desde móvil verificados en OPFS';
 });
}finally{
 await shot('final');
 const files=await storedFiles().catch(()=>[]);
 console.log('JY_SVELTIA_RESULTS '+JSON.stringify({results,errors,blocked,storedFiles:files.length}));
 await writeFile('qa-sveltia/results.json',JSON.stringify({results,errors,blocked,files},null,2));
 await browser.close();
}
if(results.some(r=>r.status==='FAIL')||errors.length)process.exitCode=1;
