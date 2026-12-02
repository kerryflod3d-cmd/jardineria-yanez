import {readFile,writeFile} from 'node:fs/promises';
const dir='public/cms-demo/content/';
async function edit(name,fn){const p=dir+name+'.json',v=JSON.parse(await readFile(p,'utf8'));fn(v);await writeFile(p,JSON.stringify(v,null,2)+'\n');}
await edit('home',v=>{v.hero='/media/qa-new-photo.jpg';});
await edit('cesped',v=>{v.cover='/media/qa-new-photo.jpg';v.gallery.unshift({kind:'image',file:'/media/qa-new-photo.jpg',alt:'Fotografía sintética de prueba'});v.gallery.splice(1,0,{kind:'video',file:'/media/qa-new-video.mp4',alt:'Video sintético de prueba'});});
