import {readFile,writeFile} from 'node:fs/promises';
const dir='src/content/';
async function edit(name,fn){const p=dir+name+'.json',v=JSON.parse(await readFile(p,'utf8'));fn(v);await writeFile(p,JSON.stringify(v,null,2)+'\n');}
// Modify an isolated CI checkout only; the repository is never written back.
await edit('home',v=>{v.headline1='QA portada';v.subtitle='QA: contenido de prueba';v.introTitle='QA: introducción';});
await edit('cesped',v=>{v.title='QA: Servicio de césped';v.description='QA: descripción nueva.';v.gallery=[{kind:'image',file:v.cover,alt:'Fotografía de prueba'},...v.gallery.filter(m=>m.file!==v.cover).reverse()].slice(0,80);});
await edit('contact',v=>{v.phone='+56912345678';v.email='qa@example.invalid';v.coverage=['Retiro','Linares'];});
await edit('reviews',v=>{v.items=[{name:'QA',service:'Servicio de prueba',quote:'QA: reseña de prueba aislada.',rating:5}];});
