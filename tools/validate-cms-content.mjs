import { readFileSync, lstatSync, realpathSync, openSync, readSync, closeSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { CONTENT_IDS, validateContent, matchesSignature, MAX_MEDIA_BYTES } from '../src/lib/cms-content.mjs';
const root=resolve('public'), mediaRoot=realpathSync(resolve(root,'media'));
const data=Object.fromEntries(CONTENT_IDS.map(id=>[id,JSON.parse(readFileSync(resolve('src/content',id+'.json'),'utf8'))]));
const {errors,references}=validateContent(data);
// Valida que cada referencia exista en la biblioteca y no sea un enlace fuera de ella.
for(const ref of references){
 try{
 const file=resolve(root,ref.path.slice(1)), stat=lstatSync(file);
 if(!stat.isFile()||!realpathSync(file).startsWith(mediaRoot+sep)||stat.size===0||stat.size>MAX_MEDIA_BYTES)throw Error('archivo no regular, fuera de biblioteca o superior a 25 MiB');
 const buf=Buffer.alloc(16), fd=openSync(file,'r');try{readSync(fd,buf,0,16,0);}finally{closeSync(fd);}
 if(!matchesSignature(buf,ref.kind,ref.path))throw Error('firma de archivo incompatible');
 }catch(e){errors.push(ref.field+': '+ref.path+' — '+e.message);}
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log('JY_CMS_CONTENT: '+CONTENT_IDS.length+' documentos, '+references.length+' referencias válidas, '+new Set(references.map(x=>x.path)).size+' archivos únicos');
