import { SERVICE_IDS, validateContent } from './cms-content.mjs';

// Convert validated editorial data to display data. Never evaluate editor strings as code.
export function makeSnapshot(data, hasFile) {
 const { errors, references } = validateContent(data);
 for (const ref of references) if (!hasFile(ref.path)) errors.push(ref.field+': archivo no disponible');
 if (errors.length) throw Error(errors.join('\n'));
 const variant = (path, size) => {
   const candidate = path.replace(/-(?:560|720|1600)\.webp$/i, '-'+size+'.webp');
   return candidate!==path && hasFile(candidate) ? candidate : path;
 };
 const media = item => {
   if(item.kind==='image')return {type:'image',alt:item.alt,src:variant(item.file,1600),thumb:variant(item.file,560)};
   const candidate=item.file.replace(/\.mp4$/i,'-poster.jpg');
   return {type:'video',alt:item.alt,src:item.file,poster:hasFile(candidate)?candidate:null,thumb:hasFile(candidate)?candidate:null};
 };
 const phone=data.contact.phone;
 return {
   home:{...data.home,heroDesktop:variant(data.home.hero,1600),heroMobile:variant(data.home.hero,720)},
   services:SERVICE_IDS.map((id,i)=>({id,number:String(i+1).padStart(2,'0'),name:data[id].title,description:data[id].description,cover:variant(data[id].cover,560),media:data[id].gallery.map(media)})),
   contact:{phoneE164:phone,phoneLabel:phone.replace(/^(\+56)(9)(\d{4})(\d{4})$/,'$1 $2 $3 $4'),whatsappNumber:phone.slice(1),email:data.contact.email,instagram:data.contact.instagram},
   coverage:[...data.contact.coverage],
   reviews:data.reviews.items.map(r=>({...r})),
 };
}
