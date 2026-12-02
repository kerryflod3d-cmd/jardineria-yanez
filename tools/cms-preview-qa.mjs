import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { chromium } from '/tmp/jy-qa/node_modules/playwright/index.mjs';
const base='http://127.0.0.1:4321';
await mkdir('qa-cms-preview',{recursive:true});
const fixture=JSON.parse(await readFile('public/cms-demo/content/home.json','utf8'));
const service=JSON.parse(await readFile('public/cms-demo/content/cesped.json','utf8'));
const contact=JSON.parse(await readFile('public/cms-demo/content/contact.json','utf8'));
const reviews=JSON.parse(await readFile('public/cms-demo/content/reviews.json','utf8'));
const browser=await chromium.launch({headless:true});
const errors=[];
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<600,isMobile:width<600});
  try{
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
   await ctx.route('https://wa.me/**',r=>r.abort());
   await ctx.route('https://formsubmit.co/**',r=>r.abort());
   await page.goto(base+'/cms-preview/',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
   assert.equal(await page.locator('.jy-hero h1 span').first().innerText(),fixture.headline1);
   assert.equal(await page.locator('.jy-hero-content p').innerText(),fixture.subtitle);
   assert.equal(await page.locator('#intro-title').innerText(),fixture.introTitle);
   assert.equal(await page.locator('.jy-service h3').first().innerText(),service.title);
   assert.equal(await page.locator('.jy-service p').first().innerText(),service.description);
   assert.deepEqual(await page.locator('[data-place]').allTextContents(),contact.coverage);
   assert.equal(await page.locator('#review-form button[type=submit]').isDisabled(),true);
   assert.equal(await page.locator('#contact-form button[type=submit]').isDisabled(),true);
   assert.equal(await page.locator('#contact-form').getAttribute('data-whatsapp'),contact.phone.slice(1));
   assert.ok((await page.locator('.quotes').innerText()).includes(reviews.items[0].quote));
   await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('main img,header img,footer img')].map(async img=>{img.loading='eager';await img.decode()}));});
   await page.locator('[data-gallery="cesped"]').click();
   assert.equal(await page.locator('.gallery-thumbs button').count(),service.gallery.length);
   const item=service.gallery[0];
   const source=await page.locator('#gallery-view img').getAttribute('src');
   assert.ok(source===item.file||source===item.file.replace(/-560\.webp$/,'-1600.webp'));
   await page.locator('#gallery-view img').evaluate(img=>img.decode());
   await page.keyboard.press('Escape');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.screenshot({path:'qa-cms-preview/'+width+'.png',fullPage:true,animations:'disabled'});
   await page.goto(base+'/',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('.jy-hero-content p').innerText(),fixture.subtitle);
   assert.equal(await page.locator('.jy-service h3').first().innerText(),service.title);
   assert.equal(await page.locator('#review-form button[type=submit]').isDisabled(),false);
   assert.equal(await page.locator('#contact-form button[type=submit]').isDisabled(),false);
   assert.equal(await page.locator('#contact-form').getAttribute('data-whatsapp'),contact.phone.slice(1));
   assert.equal(await page.locator('#review-form').getAttribute('action'),'https://formsubmit.co/'+contact.email);
   assert.notEqual(await page.locator('body').getAttribute('data-editorial-preview'),'true');
   console.log('PASS CMS_PREVIEW '+width+'px: datos, galería, imágenes, contacto seguro y publicación y formularios activos');
  }finally{await ctx.close();}
 }
 assert.deepEqual(errors,[]);
 await writeFile('qa-cms-preview/results.json',JSON.stringify({status:'PASS',errors,fixture},null,2));
}finally{await browser.close();}
