import { CONTENT_IDS, validateContent, matchesSignature, MAX_MEDIA_BYTES } from './cms-content.mjs';
import { makeSnapshot } from './cms-snapshot.mjs';

// Read only the saved demo repository in this browser. Never upload editorial data.
export async function loadLocalPreview(){
 const banner=document.createElement('aside');
 banner.setAttribute('role','status');
 banner.style.cssText='position:fixed;z-index:100;bottom:0;left:0;right:0;background:#203624;color:white;padding:10px 16px;font:14px system-ui;box-shadow:0 -2px 12px #0003';
 banner.textContent='Cargando borrador guardado…';document.body.append(banner);
 const urls=[];
 try{
  const root=await navigator.storage.getDirectory(),repo=await root.getDirectoryHandle('sveltia-cms-test'),dir=await (await repo.getDirectoryHandle('cms-demo')).getDirectoryHandle('content'),media=await repo.getDirectoryHandle('media');
  const data=Object.fromEntries(await Promise.all(CONTENT_IDS.map(async id=>[id,JSON.parse(await (await (await dir.getFileHandle(id+'.json')).getFile()).text())])));
  const {errors,references}=validateContent(data);
  if(errors.length)throw Error(errors.join('; '));
  const source=new Map();
  for(const ref of new Map(references.map(r=>[r.path,r])).values()){
   const file=await (await media.getFileHandle(ref.path.slice('/media/'.length))).getFile();
   if(file.size<1||file.size>MAX_MEDIA_BYTES||!matchesSignature(new Uint8Array(await file.slice(0,16).arrayBuffer()),ref.kind,ref.path))throw Error('Archivo no válido: '+ref.path);
   const blob=URL.createObjectURL(file);urls.push(blob);source.set(ref.path,blob);
  }
  const snap=makeSnapshot(data,p=>source.has(p));
  const local=p=>source.get(p)||null;
  const txt=(q,t)=>{const el=document.querySelector(q);if(el)el.textContent=t;};
  const img=(q,p)=>{const el=document.querySelector(q);if(el&&local(p))el.src=local(p);};
  const home=snap.home,heroSource=document.querySelector('.jy-hero picture source');
  if(heroSource)heroSource.srcset=local(home.heroDesktop);
  img('.jy-hero picture img',home.heroMobile);
  txt('#jy-hero-title span:first-child',home.headline1);txt('#jy-hero-title em',home.headline2);
  txt('.jy-hero-content p',home.subtitle);txt('#intro-title',home.introTitle);txt('.jy-intro h2 + p',home.introText);
  img('.collage .back',home.introImage1);img('.collage .front',home.introImage2);img('.jy-closing > img',home.closingImage);
  const entries=snap.services.map(s=>({...s,cover:local(s.cover),media:s.media.map(m=>({...m,src:local(m.src),thumb:local(m.thumb),poster:local(m.poster)}))}));
  const catalog=document.querySelector('.jy-catalog');catalog.dataset.entries=JSON.stringify(entries);
  for(const s of entries){
   const card=document.querySelector('[data-gallery="'+s.id+'"]')?.closest('article');
   if(!card)continue;card.querySelector('img').src=s.cover;card.querySelector('h3').textContent=s.name;card.querySelector('p').textContent=s.description;card.querySelector('[data-quote-service]').dataset.quoteService=s.name;
  }
  for(const b of document.querySelectorAll('[data-place]')){b.hidden=!snap.coverage.includes(b.dataset.place);if(b.hidden)b.style.display='none';}
  function options(selector,items,placeholder,last){
   const el=document.querySelector(selector);if(!el)return;
   el.replaceChildren(new Option(placeholder,''),...items.map(x=>new Option(x,x)),new Option(last,last));
  }
  options('#contact-service',entries.map(s=>s.name),'Selecciona un servicio','Consulta general');
  options('#contact-form select[name=locality]',snap.coverage,'Selecciona tu localidad','Otra localidad');
  options('#review-form select[name=Servicio]',entries.map(s=>s.name),'Selecciona un servicio','Otro');
  const contact=snap.contact;
  document.querySelector('#contact-form').dataset.whatsapp=contact.whatsappNumber;
  const review=document.querySelector('#review-form');review.removeAttribute('action');review.removeAttribute('data-ajax');
  for(const a of document.querySelectorAll('a[href^="tel:"],a[href^="mailto:"],a[href^="https://wa.me/"],a[href^="https://www.instagram.com/"],a[href^="https://instagram.com/"]')){
   const old=a.getAttribute('href');
   if(old.startsWith('tel:')){a.href='tel:'+contact.phoneE164;if(a.textContent.trim().startsWith('+56'))a.textContent=contact.phoneLabel;}
   else if(old.startsWith('mailto:')){a.href='mailto:'+contact.email;if(a.textContent.includes('@'))a.textContent=contact.email;}
   else if(old.includes('wa.me/'))a.href='https://wa.me/'+contact.whatsappNumber;
   else a.href=contact.instagram;
  }
  // External contact and social navigation are disabled in this experimental preview.
  document.addEventListener('click',e=>{const a=e.target.closest?.('a');if(a&&/^(tel:|mailto:|https:\/\/wa\.me\/|https:\/\/(?:www\.)?instagram\.com\/)/i.test(a.href))e.preventDefault();},{capture:true});
  const quotes=document.querySelector('.quotes');
  if(quotes){
   const original=quotes.querySelector('figure'),template=original?.cloneNode(true);
   if(template){quotes.replaceChildren(...snap.reviews.map(r=>{
    const f=template.cloneNode(true),stars=f.querySelector('.stars');stars.setAttribute('aria-label',r.rating+' de 5 estrellas');stars.replaceChildren(document.createTextNode('★'.repeat(r.rating)));const muted=document.createElement('span');muted.className='muted';muted.textContent='★'.repeat(5-r.rating);stars.append(muted);
    f.querySelector('blockquote').textContent='“'+r.quote+'”';const cap=f.querySelector('figcaption'),strong=document.createElement('strong');strong.textContent=r.name;cap.replaceChildren(strong,document.createElement('br'),document.createTextNode(r.service));return f;
   }));}
  }
  const footer=document.querySelector('.footer-grid > div:last-child p');if(footer)footer.textContent=snap.coverage.join(' · ');
  banner.textContent='Borrador local · Cambios guardados en este navegador. No publicado.';
  banner.dataset.status='ready';
 }catch(e){
  banner.textContent='No se pudo cargar el borrador: '+String(e.message||e).slice(0,350)+'. Abre el CMS, guarda los cambios y vuelve a esta vista.';
  banner.dataset.status='error';
 }finally{
  const a=document.createElement('a');a.href='/admin-demo/';a.textContent=' Volver al editor';a.style.cssText='color:white;text-decoration:underline;margin-left:8px';banner.append(a);
  document.dispatchEvent(new Event('jy-local-preview-ready'));
 }
 window.addEventListener('pagehide',()=>urls.forEach(URL.revokeObjectURL),{once:true});
}
