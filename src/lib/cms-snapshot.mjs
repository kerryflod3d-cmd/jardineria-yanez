import { SERVICE_IDS, validateContent } from './cms-content.mjs';

// Transforma datos validados en el modelo que utilizan los componentes de Astro.
export function makeSnapshot(data, hasFile, generated = {assets:{}}) {
 const { errors, references } = validateContent(data);
 for (const ref of references) if (!hasFile(ref.path)) errors.push(ref.field+': archivo no disponible');
 if (errors.length) throw Error(errors.join('\n'));
 const generatedPath = p => typeof p==='string' && /^\/cms-generated\/[a-f0-9]{24}(?:-(?:560|720|1600)\.webp|-poster\.jpg|\.mp4)$/.test(p) && hasFile(p) ? p : null;
 // Prioriza los derivados del build; conserva los recursos previamente optimizados.
 const variant = (path, size) => {
   const derived=generatedPath(generated.assets?.[path]?.variants?.[size]?.path);if(derived)return derived;
   const candidate = path.replace(/-(?:560|720|1600)\.webp$/i, '-'+size+'.webp');
   return candidate!==path && hasFile(candidate) ? candidate : path;
 };
 // Mantiene la secuencia editorial y separa miniaturas, imágenes completas y vídeos.
 const media = item => {
   if(item.kind==='image')return {type:'image',alt:item.alt,src:variant(item.file,1600),thumb:variant(item.file,560)};
   const entry=generated.assets?.[item.file];
   const converted=generatedPath(entry?.src), poster=generatedPath(entry?.poster);
   if(converted&&poster)return {type:'video',alt:item.alt,src:converted,poster,thumb:poster};
   const candidate=item.file.replace(/\.mp4$/i,'-poster.jpg');
   return {type:'video',alt:item.alt,src:item.file,poster:hasFile(candidate)?candidate:null,thumb:hasFile(candidate)?candidate:null};
 };
 const phone=data.contact.phone;
 return {
   home:{...data.home,heroDesktop:variant(data.home.hero,1600),heroMobile:variant(data.home.hero,720),introImage1:variant(data.home.introImage1,1600),introImage2:variant(data.home.introImage2,560),closingImage:variant(data.home.closingImage,1600)},
   services:SERVICE_IDS.map((id,i)=>({id,number:String(i+1).padStart(2,'0'),name:data[id].title,description:data[id].description,cover:variant(data[id].cover,560),media:data[id].gallery.map(media)})),
   contact:{phoneE164:phone,phoneLabel:phone.replace(/^(\+56)(9)(\d{4})(\d{4})$/,'$1 $2 $3 $4'),whatsappNumber:phone.slice(1),email:data.contact.email,instagram:data.contact.instagram},
   coverage:[...data.contact.coverage],
   reviews:data.reviews.items.map(r=>({...r})),
 };
}
