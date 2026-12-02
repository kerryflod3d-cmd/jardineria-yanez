import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4321';
const out = 'qa-artifacts';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];
let failures = 0;
async function check(name, fn) {
  try { await fn(); results.push({name, status:'PASS'}); console.log('PASS '+name); }
  catch (e) { failures++; results.push({name,status:'FAIL',error:String(e)}); console.error('FAIL '+name+': '+e); }
}
const ids = ['cesped','poda','retiro','arboles','ligustrinas'];
const read = async id => JSON.parse(await readFile(new URL('../src/content/'+id+'.json',import.meta.url),'utf8'));
const names = await Promise.all(ids.map(async id=>(await read(id)).title));
const contact = await read('contact');
const locality = contact.coverage[0];
const forecast = { properties:{ timeseries:[{ data:{ instant:{ details:{air_temperature:23.4} },next_1_hours:{summary:{symbol_code:'clearsky_day'}} } }] } };
const cors = {'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,accept'};
async function prepare(width,height, motion='reduce') {
 const context=await browser.newContext({viewport:{width,height},reducedMotion:motion,hasTouch:width<600,isMobile:width<600});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://api.met.no/**',r=>r.fulfill({status:200,headers:cors,json:forecast}));
 await page.route('https://formsubmit.co/**',r=>r.fulfill({status:200,headers:cors,json:{success:true}}));
 await page.route('https://wa.me/**',r=>r.fulfill({status:200,body:'QA interception; no message sent'}));
 await page.goto(base,{waitUntil:'domcontentloaded'});
 return {page,context,errors};
}
try {
 for(const [w,h] of [[320,740],[390,844],[768,1024],[1440,900],[1920,1080]]) {
   await check('Responsive '+w+'x'+h+' con imágenes editoriales',async()=>{
    const {page,context,errors}=await prepare(w,h);
    try {
     assert.deepEqual(await page.locator('.jy-service h3').allTextContents(),names);
     assert.equal(await page.locator('#trabajos').count(),0);
     assert.equal(await page.locator('#coverage-diagram').count(),0);
     await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('main img,header img,footer img')].map(async img=>{img.loading='eager';await img.decode()}));});
     const dimensions=await page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}));
     assert.ok(dimensions.scrollWidth<=dimensions.width+1,JSON.stringify(dimensions));
     assert.equal(await page.locator('.closing-actions a[href^="tel:"]').evaluate(el=>getComputedStyle(el).borderRadius),'0px');
     await page.screenshot({path:out+'/page-'+w+'.png',fullPage:true,animations:'disabled',timeout:30000});
     assert.deepEqual(errors,[]);
    } finally { await context.close(); }
   });
 }
 await check('Galerías, contador, fotos, videos, zoom, cotización y persistencia',async()=>{
  const {page,context}=await prepare(1440,900);
  try {
   for (const id of ids) {
    await page.locator('[data-gallery="'+id+'"]').click();
    assert.ok(await page.locator('#jy-gallery').isVisible());
    assert.ok(await page.locator('.gallery-thumbs button').count()>0);
    const media=page.locator('#gallery-view img,#gallery-view video');
    await media.waitFor({state:'visible'});
    if(await page.locator('#gallery-view img').count()) {
     await page.locator('#gallery-view img').evaluate(img=>img.decode());
     await page.locator('#gallery-zoom').click();
     assert.equal(await page.locator('#gallery-zoom').getAttribute('aria-pressed'),'true');
    } else {
     const url=await media.getAttribute('src'); assert.ok(url.endsWith('.mp4'));
     const response=await page.request.get(new URL(url,base).href,{headers:{Range:'bytes=0-1023'}});assert.ok(response.ok());
    }
    if (await page.locator('.gallery-step.next').isEnabled()) {
     await page.locator('.gallery-step.next').click();
     assert.match(await page.locator('#gallery-counter').innerText(),/^2\s*\//);
    }
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#jy-gallery').isVisible(),false);
   }
   await page.locator('[data-gallery="poda"]').click();
   await page.locator('#gallery-quote').click();
   assert.ok(await page.locator('#cotizar').isVisible());
   assert.equal(await page.locator('#contact-service').inputValue(),names[1]);
   await page.locator('#contact-form input[name=name]').fill('Prueba QA');
   await page.locator('#contact-form select[name=locality]').selectOption(locality);
   await page.locator('#contact-form textarea').fill('Esta consulta es una prueba automática.');
   await page.locator('#quote-close').click();
   await page.locator('.closing-actions a[href="#cotizar"]').click();
   assert.equal(await page.locator('#contact-form input[name=name]').inputValue(),'Prueba QA');
   await page.locator('#contact-form button[type=submit]').click();
   await page.waitForURL('https://wa.me/**');
   const url=new URL(page.url());
   assert.equal(url.pathname,'/'+contact.phone.slice(1));
   const message=url.searchParams.get('text')||'';
   for(const word of ['Prueba QA',names[1],locality,'prueba automática'])assert.ok(message.includes(word),word);
  } finally {await context.close()}
 });
 await check('Menú móvil, estrellas y reseña simulada (no enviada)',async()=>{
  const {page,context}=await prepare(390,844);
  try{
   await page.locator('.menu').click();
   assert.equal(await page.locator('.menu').getAttribute('aria-expanded'),'true');
   await page.locator('#jy-navigation a[href="#testimonios"]').click();
   assert.equal(await page.locator('.menu').getAttribute('aria-expanded'),'false');
   await page.locator('[data-rating="4"] input').check();
   assert.equal(await page.locator('.rating-star.selected').count(),4);
   await page.locator('#review-form input[name=Nombre]').fill('Prueba QA');
   await page.locator('#review-form select[name=Servicio]').selectOption(names[0]);
   await page.locator('#review-form textarea').fill('Prueba automática sin envío real al negocio.');
   await page.locator('#review-form button[type=submit]').click();
   await page.waitForFunction(()=>document.querySelector('#review-status')?.textContent?.includes('Gracias'));
  }finally{await context.close()}
 });
 await check('Clima: cinco localidades, movimiento automático y selección de cobertura',async()=>{
  const {page,context}=await prepare(1440,900,'no-preference');
  try{
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-forecast]')].every(el=>el.textContent.includes('23')));
   assert.equal(await page.locator('.weather-group:not([aria-hidden]) [data-weather]').count(),5);
   const track=page.locator('.weather-track');
   const before=await track.evaluate(el=>getComputedStyle(el).transform);
   await page.waitForTimeout(300);
   const after=await track.evaluate(el=>getComputedStyle(el).transform);
   assert.notEqual(before,after);
   await page.locator(`[data-place="${locality}"]`).click();
   assert.equal(await page.locator(`[data-place="${locality}"]`).getAttribute('aria-pressed'),'true');
   assert.ok(await page.locator('#jy-map').isVisible());
  }finally{await context.close()}
 });
 // Smoke test of the public preview, no requests to messaging providers.
 const live=process.env.QA_LIVE_URL;
 if(live) {
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage();
  try {
   const response=await page.goto(live,{waitUntil:'domcontentloaded',timeout:30000});
   if(!response?.ok()||!(await page.locator('.jy-service').count())) {
    results.push({name:'Preview Vercel',status:'NOT_VERIFIED',error:'HTTP '+response?.status()+' o vista protegida'});
   } else {
    await check('Preview Vercel: portada y cinco servicios',async()=>{assert.equal(await page.locator('.jy-service').count(),5);await page.locator('.jy-hero picture img').evaluate(img=>img.decode());await page.screenshot({path:out+'/live-preview.png',animations:'disabled'})});
   }
  } catch(e){results.push({name:'Preview Vercel',status:'NOT_VERIFIED',error:String(e)})}finally{await context.close()}
 }
} finally {
 await browser.close();
 await writeFile(out+'/results.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify(results,null,2));
}
if(failures)process.exitCode=1;
