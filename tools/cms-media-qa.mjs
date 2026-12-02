import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from '/tmp/jy-qa/node_modules/playwright/index.mjs';
const base='http://127.0.0.1:4321';
await mkdir('qa-cms-media',{recursive:true});
const manifest=JSON.parse(await readFile('public/cms-generated/manifest.json','utf8'));
const photo=manifest.assets['/media/qa-new-photo.jpg'],video=manifest.assets['/media/qa-new-video.mp4'];
assert.equal(photo.kind,'image');assert.equal(video.kind,'video');
for(const [path,entry] of Object.entries(manifest.assets)){
 const source=await readFile('public'+path);assert.equal(createHash('sha256').update(source).digest('hex').slice(0,24),entry.sourceHash);
}
for(const size of [560,720,1600]){
 const v=photo.variants[size];assert.equal(v.width,size);assert.ok(v.height<=size);assert.ok(v.bytes>0);assert.equal((await stat('public'+v.path)).size,v.bytes);
}
assert.ok(video.width<=1080&&video.height<=1080);assert.ok(video.bytes<=25*1024*1024);assert.ok(video.duration>0);
const browser=await chromium.launch({headless:true});
const results=[];
try{
 for(const [width,height,hero] of [[1440,900,1600],[390,844,720]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<600,isMobile:width<600});
  try{
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await ctx.route('https://wa.me/**',r=>r.abort());await ctx.route('https://formsubmit.co/**',r=>r.abort());
   await page.goto(base+'/cms-preview/',{waitUntil:'domcontentloaded'});
   const img=page.locator('.jy-hero picture img');await img.evaluate(el=>el.decode());
   assert.equal(await img.evaluate(el=>new URL(el.currentSrc).pathname),photo.variants[hero].path);
   await page.locator('[data-gallery="cesped"]').click();
   assert.equal(await page.locator('#gallery-view img').getAttribute('src'),photo.variants[1600].path);
   await page.locator('#gallery-view img').evaluate(el=>el.decode());
   await page.locator('.gallery-step.next').click();
   assert.equal(await page.locator('#gallery-view video').getAttribute('src'),video.src);
   assert.equal(await page.locator('#gallery-view video').getAttribute('poster'),video.poster);
   assert.ok((await page.request.get(base+video.src)).ok());assert.ok((await page.request.get(base+video.poster)).ok());
   assert.deepEqual(errors,[]);
   await page.screenshot({path:'qa-cms-media/'+width+'.png',animations:'disabled'});
   results.push({width,height,status:'PASS'});
   console.log('PASS JY_MEDIA_PREVIEW '+width+'px: portada responsiva, galería WebP, MP4 y póster');
  }finally{await ctx.close();}
 }
 await writeFile('qa-cms-media/results.json',JSON.stringify({results,manifest},null,2));
}finally{await browser.close();}
