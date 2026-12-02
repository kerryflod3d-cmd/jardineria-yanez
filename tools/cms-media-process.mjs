// Procesamiento multimedia de compilación. Nunca sobrescribe los originales.
import { readFileSync, writeFileSync, existsSync, realpathSync, lstatSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs';
import { resolve, sep, join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
import { CONTENT_IDS, validateContent, matchesSignature, MAX_MEDIA_BYTES } from '../src/lib/cms-content.mjs';
const root=resolve('public'), mediaRoot=realpathSync(resolve(root,'media'));
const target=resolve(root,'cms-generated');
const data=Object.fromEntries(CONTENT_IDS.map(id=>[id,JSON.parse(readFileSync(resolve('src/content',id+'.json'),'utf8'))]));
const {errors,references}=validateContent(data);
if(errors.length)throw Error(errors.join('\n'));
const auto=process.argv.includes('--auto');
const chosen=process.argv.slice(2).filter(p=>p!=='--auto');
// Los archivos originales homologados se identifican por su hash Git y no se recomprimen.
const baseline=JSON.parse(readFileSync(new URL('./cms-optimized-originals.json',import.meta.url),'utf8'));
const gitHash=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const refs=[...new Map(references.map(ref=>[ref.path,ref])).values()].filter(ref=>{
 if(chosen.length)return chosen.includes(ref.path);
 if(!auto)return true;
 const bytes=readFileSync(resolve(root,ref.path.slice(1)));
 return gitHash(bytes)!==baseline[ref.path];
});
if(chosen.some(p=>!refs.some(r=>r.path===p)))throw Error('Solo se procesan rutas multimedia referenciadas por contenido válido');
// Solo se instalan las herramientas de conversión cuando hay medios nuevos que procesar.
let ffmpeg='ffmpeg',ffprobe='ffprobe';
if(refs.length){
 try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});execFileSync(ffprobe,['-version'],{stdio:'ignore'});}
 catch{
  const dir=resolve('.cms-tools');
  const npm=process.platform==='win32'?'npm.cmd':'npm';
  execFileSync(npm,['install','--prefix',dir,'--no-save','--no-package-lock','--no-audit','--no-fund','ffmpeg-static@5.2.0','@ffprobe-installer/ffprobe@2.1.2'],{stdio:'inherit',shell:process.platform==='win32'});
  ffmpeg=require(resolve(dir,'node_modules/ffmpeg-static'));
  ffprobe=require(resolve(dir,'node_modules/@ffprobe-installer/ffprobe')).path;
 }
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,24);
const run=(exe,args,timeout=180000)=>execFileSync(exe,args,{timeout,maxBuffer:2*1024*1024,stdio:['ignore','pipe','pipe']});
const probe=file=>JSON.parse(run(ffprobe,['-v','error','-protocol_whitelist','file,pipe','-show_format','-show_streams','-of','json',file],30000).toString());
const ff=(input,args,out)=>run(ffmpeg,['-hide_banner','-loglevel','error','-nostdin','-y','-threads','2','-protocol_whitelist','file,pipe','-i',input,...args,out]);
// Construye los derivados en un directorio temporal para no dejar resultados parciales.
const stage=mkdtempSync(join(root,'.cms-stage-')), manifest={version:1,assets:{}};
function imageDims(file){const v=probe(file).streams.find(s=>s.codec_type==='video');if(!v?.width||!v?.height)throw Error('Imagen ilegible');return {width:v.width,height:v.height};}
// Comprueba ubicación, tamaño y firma del recurso antes de pasarlo a FFmpeg.
function local(ref){const file=resolve(root,ref.path.slice(1));const s=lstatSync(file);
 if(!s.isFile()||!realpathSync(file).startsWith(mediaRoot+sep)||s.size<1||s.size>MAX_MEDIA_BYTES)throw Error('Archivo no válido: '+ref.path);
 const bytes=readFileSync(file);if(!matchesSignature(bytes,ref.kind,ref.path))throw Error('Formato no válido: '+ref.path);
 return {file,bytes};
}
function output(name){return join(stage,name);}
function publicPath(name){return '/cms-generated/'+name;}
const scale=n=>"scale=w='min("+n+",iw)':h='min("+n+",ih)':force_original_aspect_ratio=decrease";
try{
 for(const ref of refs){
  const {file,bytes}=local(ref), key=hash(bytes), source=probe(file), stream=source.streams.find(s=>s.codec_type==='video');
  if(!stream?.width||!stream?.height||stream.width*stream.height>40_000_000)throw Error('Dimensiones no admitidas: '+ref.path);
  // El nombre depende del contenido binario: cambios de imagen generan nuevas URLs.
  if(ref.kind==='image'){
   const variants={};for(const size of [560,720,1600]){
    const name=key+'-'+size+'.webp', dest=output(name);
    if(!existsSync(dest))ff(file,['-map','0:v:0','-frames:v','1','-vf',scale(size),'-map_metadata','-1','-an','-c:v','libwebp','-quality','82'],dest);
    const dim=imageDims(dest), sizeBytes=statSync(dest).size;
    if(Math.max(dim.width,dim.height)>size||sizeBytes<1||!matchesSignature(readFileSync(dest),'image',dest))throw Error('Variante inválida: '+name);
    variants[size]={path:publicPath(name),...dim,bytes:sizeBytes};
   }
   manifest.assets[ref.path]={kind:'image',sourceHash:key,variants};
  }else{
   const duration=Number(source.format.duration);
   if(!Number.isFinite(duration)||duration<=0||duration>180)throw Error('Video: máximo de 180 segundos. '+ref.path);
   const name=key+'.mp4', poster=key+'-poster.jpg', dest=output(name), posterDest=output(poster);
   if(!existsSync(dest)){
    // MP4 compatible con navegadores; se descartan metadatos y pistas adicionales.
    ff(file,['-map','0:v:0','-map','0:a:0?','-vf',scale(1080)+':force_divisible_by=2','-c:v','libx264','-preset','fast','-crf','24','-maxrate','1500k','-bufsize','3000k','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-b:a','96k','-movflags','+faststart','-map_metadata','-1','-map_chapters','-1'],dest);
    ff(dest,['-ss',String(Math.min(1,duration/3)),'-map','0:v:0','-frames:v','1','-vf',scale(720),'-q:v','3','-map_metadata','-1'],posterDest);
   }
   const v=probe(dest), video=v.streams.find(s=>s.codec_type==='video'), audio=v.streams.filter(s=>s.codec_type==='audio');
   const sizeBytes=statSync(dest).size, dims=imageDims(posterDest);
   if(video?.codec_name!=='h264'||video.pix_fmt!=='yuv420p'||Math.max(video.width,video.height)>1080||audio.some(a=>a.codec_name!=='aac')||sizeBytes>MAX_MEDIA_BYTES||!matchesSignature(readFileSync(dest),'video',dest)||Math.max(dims.width,dims.height)>720)throw Error('Video procesado no cumple los límites: '+ref.path);
   manifest.assets[ref.path]={kind:'video',sourceHash:key,src:publicPath(name),poster:publicPath(poster),bytes:sizeBytes,width:video.width,height:video.height,duration:Number(v.format.duration)};
  }
  console.log('JY_MEDIA '+ref.path+' '+JSON.stringify(manifest.assets[ref.path]));
 }
 writeFileSync(join(stage,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 // Sustituye únicamente el directorio de derivados una vez completado el procesamiento.
 if(existsSync(target)){
  const s=lstatSync(target);if(!s.isDirectory()||s.isSymbolicLink()||!existsSync(join(target,'manifest.json')))throw Error('Directorio de salida no administrado; no se sobrescribe');
  rmSync(target,{recursive:true});
 }
 renameSync(stage,target);
 console.log('JY_MEDIA_COMPLETE '+Object.keys(manifest.assets).length+' fuentes procesadas; originales conservados');
}catch(e){rmSync(stage,{recursive:true,force:true});throw e;}
