import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';

const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4321';
const contact = JSON.parse(await readFile(new URL('../src/content/contact.json',import.meta.url),'utf8'));
const locality = contact.coverage[0];
const browser = await chromium.launch({headless:true});
const context = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
const page = await context.newPage();
const network=[], errors=[], results=[];
page.on('response',r=>{if(/api\.met\.no|tile\.openstreetmap\.org|unpkg\.com\/leaflet/.test(r.url()))network.push({url:r.url(),status:r.status()})});
page.on('requestfailed',r=>{if(/api\.met\.no|tile\.openstreetmap\.org|unpkg\.com\/leaflet/.test(r.url()))network.push({url:r.url(),failure:r.failure()?.errorText})});
page.on('pageerror',e=>errors.push(String(e)));
await page.route('https://formsubmit.co/**',r=>r.abort());
await page.route('https://wa.me/**',r=>r.abort());
async function check(name,fn) {
  try { results.push({name,status:'PASS',detail:await fn()}); }
  catch(e) {results.push({name,status:'NOT_VERIFIED',detail:String(e)});}
}
try {
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
 await check('MET Norway: datos reales visibles para cinco localidades',async()=>{
  await page.waitForFunction(()=>{const slots=[...document.querySelectorAll('.weather-group:not([aria-hidden]) [data-forecast]')];return slots.length===5&&slots.every(s=>/°C/.test(s.textContent));},{},{timeout:16000});
  return await page.locator('.weather-group:not([aria-hidden]) [data-weather]').allTextContents();
 });
 await check('Leaflet y OpenStreetMap: cartografía real, marcadores y selección',async()=>{
  await page.locator('#jy-map').scrollIntoViewIfNeeded();
  await page.waitForFunction(count=>document.querySelectorAll('#jy-map .leaflet-tile-loaded').length>0&&document.querySelectorAll('#jy-map .leaflet-tooltip').length===count,contact.coverage.length,{timeout:20000});
  await page.locator(`[data-place="${locality}"]`).click();
  await page.locator('#jy-map .leaflet-popup-content').filter({hasText:locality}).waitFor({state:'visible',timeout:5000});
  return {tiles:await page.locator('#jy-map .leaflet-tile-loaded').count(),markers:await page.locator('#jy-map .leaflet-tooltip').count()};
 });
 await mkdir('qa-artifacts',{recursive:true});
 await page.screenshot({path:'qa-artifacts/live-providers.png',fullPage:false,animations:'disabled'}).catch(()=>{});
} finally {
 await browser.close();
 await mkdir('qa-artifacts',{recursive:true});
 await writeFile('qa-artifacts/live-integrations.json',JSON.stringify({results,network,errors},null,2));
 console.log('JY_LIVE_PROVIDERS '+JSON.stringify({results,network,errors}));
}
