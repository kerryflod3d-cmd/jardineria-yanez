// Contrato de datos entre Pages CMS y Astro. No ejecuta contenido editorial.
export const SERVICE_IDS = Object.freeze(['cesped','poda','retiro','arboles','ligustrinas']);
export const CONTENT_IDS = Object.freeze(['home','contact','reviews',...SERVICE_IDS]);
// El mapa admite únicamente localidades con coordenadas conocidas.
export const COVERAGE = Object.freeze(['Retiro','Parral','Linares','Longaví','Copihue','Miraflores']);
export const MAX_MEDIA_BYTES = 25 * 1024 * 1024;
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
// Acumula errores y referencias para comprobar el contenido antes de publicarlo.
export function validateContent(data){
 const errors=[], references=[];
 const err=(p,m)=>errors.push(p+': '+m);
 function text(v,p,max=500){if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v??''))err(p,'texto obligatorio, máximo '+max+' caracteres');}
 function keys(v,p,allowed){if(!object(v)){err(p,'objeto requerido');return false;}for(const k of Object.keys(v))if(!allowed.includes(k))err(p+'.'+k,'campo no permitido');return true;}
 // Solo se admiten rutas locales de la biblioteca; se excluyen URLs externas y rutas relativas.
 function media(v,p,kind){if(typeof v!=='string'||!/^\/media\/[a-z0-9][a-z0-9_-]*\.(webp|jpe?g|png|mp4)$/i.test(v)){err(p,'ruta de multimedia local no válida');return;}if(kind==='image'&&/\.mp4$/i.test(v)||kind==='video'&&!/\.mp4$/i.test(v)){err(p,'extensión incompatible');return;}references.push({path:v,kind,field:p});}
 if(!keys(data,'contenido',CONTENT_IDS))return {errors,references};
 const h=data.home;
 if(keys(h,'home',['headline1','headline2','subtitle','hero','introTitle','introText','introImage1','introImage2','closingImage'])){
 for(const k of ['headline1','headline2'])text(h[k],'home.'+k,50);
 text(h.subtitle,'home.subtitle',140);text(h.introTitle,'home.introTitle',160);text(h.introText,'home.introText',500);
 for(const k of ['hero','introImage1','introImage2','closingImage'])media(h[k],'home.'+k,'image');
 }
 const c=data.contact;
 if(keys(c,'contact',['phone','email','instagram','coverage'])){
 if(typeof c.phone!=='string'||!/^\+569\d{8}$/.test(c.phone))err('contact.phone','teléfono móvil chileno requerido');
 if(typeof c.email!=='string'||c.email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(c.email))err('contact.email','correo inválido');
 try{const u=new URL(c.instagram);if(u.protocol!=='https:'||!['instagram.com','www.instagram.com'].includes(u.hostname)||u.username||u.password||u.port||!/^\/[a-z0-9_.]+\/?$/i.test(u.pathname)||u.search||u.hash)throw Error();}catch{err('contact.instagram','enlace HTTPS de perfil de Instagram requerido');}
 if(!Array.isArray(c.coverage)||!c.coverage.length||c.coverage.some(x=>!COVERAGE.includes(x))||new Set(c.coverage).size!==c.coverage.length)err('contact.coverage','localidades conocidas, únicas y no vacías; nuevas coordenadas requieren revisión');
 }
 const rev=data.reviews;
 if(keys(rev,'reviews',['items'])){
 if(!Array.isArray(rev.items)||rev.items.length>100)err('reviews.items','lista requerida (máximo 100)');
 else rev.items.forEach((v,i)=>{const p='reviews.items.'+i;if(!keys(v,p,['name','service','quote','rating']))return;text(v.name,p+'.name',80);text(v.service,p+'.service',100);text(v.quote,p+'.quote',800);if(!Number.isInteger(v.rating)||v.rating<1||v.rating>5)err(p+'.rating','entero entre 1 y 5');});
 }
 for(const id of SERVICE_IDS){
 const s=data[id];if(!keys(s,id,['title','description','cover','gallery']))continue;
 text(s.title,id+'.title',100);text(s.description,id+'.description',240);media(s.cover,id+'.cover','image');
 if(!Array.isArray(s.gallery)||s.gallery.length<1||s.gallery.length>80){err(id+'.gallery','entre 1 y 80 elementos');continue;}
 const seen=new Set();
 s.gallery.forEach((v,i)=>{const p=id+'.gallery.'+i;if(!keys(v,p,['kind','file','alt']))return;if(!['image','video'].includes(v.kind))err(p+'.kind','tipo inválido');else media(v.file,p+'.file',v.kind);text(v.alt,p+'.alt',240);if(seen.has(v.file))err(p+'.file','archivo repetido');seen.add(v.file);});
 }
 return {errors,references};
}
// Verifica los bytes iniciales del archivo, no solo su extensión.
export function matchesSignature(bytes,kind,path){
 if(!(bytes instanceof Uint8Array))return false;
 const ascii=(a,b)=>String.fromCharCode(...bytes.slice(a,b));
 if(kind==='video')return /\.mp4$/i.test(path)&&bytes.length>=12&&ascii(4,8)==='ftyp';
 if(/\.webp$/i.test(path))return bytes.length>=12&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP';
 if(/\.jpe?g$/i.test(path))return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(/\.png$/i.test(path))return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
 return false;
}
