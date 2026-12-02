// Transfer editorial data only. Never execute code or workflows from a content repository.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, lstatSync, realpathSync, copyFileSync, rmSync } from 'node:fs';
import { resolve, join, sep, basename } from 'node:path';
import { CONTENT_IDS, validateContent, matchesSignature, MAX_MEDIA_BYTES } from '../src/lib/cms-content.mjs';
const MAX_TOTAL=250*1024*1024, MAX_FILES=1200, MAX_JSON=128*1024;
const [mode,input,output]=process.argv.slice(2);
if(!['export','import'].includes(mode)||!input||!output)throw Error('Uso: node tools/cms-content-repository.mjs export|import ORIGEN DESTINO');
const root=realpathSync(input), out=resolve(output);
if(existsSync(out)||out===root||root.startsWith(out+sep)||out.startsWith(root+sep))throw Error('Destino nuevo, separado del origen, requerido');
function directory(rel){let p=root;for(const part of rel.split('/')){p=join(p,part);const s=lstatSync(p);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Directorio no permitido: '+rel);}return p;}
const content=directory('cms-demo/content'), media=directory('media');
const expected=CONTENT_IDS.map(id=>id+'.json').sort();
const actual=readdirSync(content).sort();
if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('El repositorio debe contener exactamente los ocho documentos editoriales');
function safeFile(dir,name,max){
 const p=join(dir,name),s=lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<1||s.size>max||!realpathSync(p).startsWith(dir+sep))throw Error('Archivo inválido: '+name);
 return {p,size:s.size};
}
const data=Object.fromEntries(CONTENT_IDS.map(id=>{const f=safeFile(content,id+'.json',MAX_JSON);return [id,JSON.parse(readFileSync(f.p,'utf8'))];}));
let report=validateContent(data);
if(report.errors.length)throw Error(report.errors.join('\n'));
if(mode==='import'){
 const extras=readdirSync(root).filter(x=>!['cms-demo','media','README.md','.git'].includes(x));
 if(extras.length)throw Error('Entradas ajenas al contenido: '+extras.join(', '));
 const demo=readdirSync(directory('cms-demo'));if(demo.length!==1||demo[0]!=='content')throw Error('Estructura editorial no permitida');
}
// For the initial seed, reference the existing largest variant; do not upscale or recompress.
const large=p=>{if(!/-560\.webp$/i.test(p))return p;const candidate=p.replace(/-560\.webp$/i,'-1600.webp');return existsSync(join(media,basename(candidate)))?candidate:p;};
if(mode==='export'){
 for(const k of ['hero','introImage1','introImage2','closingImage'])data.home[k]=large(data.home[k]);
 for(const id of CONTENT_IDS.slice(3)){data[id].cover=large(data[id].cover);for(const item of data[id].gallery)if(item.kind==='image')item.file=large(item.file);}
 report=validateContent(data);if(report.errors.length)throw Error(report.errors.join('\n'));
}
const selected=new Set(report.references.map(r=>basename(r.path)));
if(mode==='export'){
 for(const n of [...selected]){
  if(/-(560|720|1600)\.webp$/i.test(n)){for(const size of [560,720,1600]){const v=n.replace(/-(560|720|1600)\.webp$/i,'-'+size+'.webp');if(existsSync(join(media,v)))selected.add(v);}}
  else if(/\.mp4$/i.test(n)){const v=n.replace(/\.mp4$/i,'-poster.jpg');if(existsSync(join(media,v)))selected.add(v);}
 }
}else for(const n of readdirSync(media))selected.add(n);
if(selected.size>MAX_FILES)throw Error('Demasiados archivos');
let total=0;const checked=[];
for(const n of selected){
 if(!/^[a-z0-9][a-z0-9_-]*\.(webp|jpe?g|png|mp4)$/i.test(n))throw Error('Nombre o tipo prohibido: '+n);
 const f=safeFile(media,n,MAX_MEDIA_BYTES);total+=f.size;if(total>MAX_TOTAL)throw Error('Límite provisional de biblioteca: 250 MiB');
 const bytes=readFileSync(f.p);
 if(!matchesSignature(bytes,/\.mp4$/i.test(n)?'video':'image',n))throw Error('Firma incompatible: '+n);
 checked.push({name:n,...f});
}
for(const ref of report.references)if(!selected.has(basename(ref.path)))throw Error('Referencia faltante: '+ref.path);
// Write only to a fresh output directory after all input validation.
mkdirSync(out,{recursive:false});
try{
 mkdirSync(join(out,'cms-demo/content'),{recursive:true});mkdirSync(join(out,'media'));
 for(const id of CONTENT_IDS)writeFileSync(join(out,'cms-demo/content',id+'.json'),JSON.stringify(data[id],null,2)+'\n');
 for(const f of checked)copyFileSync(f.p,join(out,'media',f.name));
 writeFileSync(join(out,'README.md'),'# Jardinería Yáñez — contenidos\n\nSolo documentos editoriales y archivos multimedia. No introducir código, secretos, configuraciones de despliegue ni workflows. La publicación pertenece al repositorio del sistema TenTen.\n');
 console.log('JY_CONTENT_TRANSFER '+JSON.stringify({mode,documents:CONTENT_IDS.length,media:checked.length,bytes:total,references:report.references.length}));
}catch(e){rmSync(out,{recursive:true,force:true});throw e;}
