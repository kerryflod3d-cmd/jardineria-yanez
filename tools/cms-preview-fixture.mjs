import {readFile,writeFile} from 'node:fs/promises';
const dir='public/cms-demo/content/';
async function edit(name,fn){const p=dir+name+'.json',v=JSON.parse(await readFile(p,'utf8'));fn(v);await writeFile(p,JSON.stringify(v,null,2)+'\n');}
await edit('home',v=>{v.headline1='QA portada';v.subtitle='QA: contenido de borrador';v.introTitle='QA: introducción';v.hero='/media/mantenimiento-cesped-03-1600.webp';});
await edit('cesped',v=>{v.title='QA: Servicio de césped';v.description='QA: descripción nueva.';v.gallery=[v.gallery[1],v.gallery[0],...v.gallery.slice(3)];v.cover=v.gallery[0].file;});
await edit('contact',v=>{v.phone='+56912345678';v.email='qa@example.invalid';v.coverage=['Retiro','Linares'];});
await edit('reviews',v=>{v.items[0].quote='QA: reseña de prueba aislada.';});
