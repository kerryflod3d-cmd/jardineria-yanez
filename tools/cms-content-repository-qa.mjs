import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, writeFileSync, readFileSync, mkdirSync, symlinkSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
const root=mkdtempSync(join(tmpdir(),'jy-transfer-')),script=resolve('tools/cms-content-repository.mjs');
const run=(mode,src,dest)=>spawnSync(process.execPath,[script,mode,src,dest],{encoding:'utf8'});
try{
 const seed=join(root,'seed'), valid=join(root,'valid');
 let r=run('export','public',seed);assert.equal(r.status,0,r.stderr);console.log(r.stdout.trim());
 r=run('import',seed,valid);assert.equal(r.status,0,r.stderr);console.log(r.stdout.trim());
 const d=JSON.parse(readFileSync(join(valid,'cms-demo/content/cesped.json'),'utf8'));
 assert.equal(d.gallery.length,8);assert.ok(d.gallery.every(x=>x.file.endsWith('-1600.webp')));
 const cases=[
 ['workflow ajeno',p=>{mkdirSync(join(p,'.github/workflows'),{recursive:true});writeFileSync(join(p,'.github/workflows/payload.yml'),'name: forbidden');}],
 ['archivo ejecutable',p=>writeFileSync(join(p,'media/evil.js'),'throw Error()')],
 ['imagen falsa',p=>writeFileSync(join(p,'media/evil.webp'),'not a webp')],
 ['enlace simbólico',p=>symlinkSync(join(seed,'media'),join(p,'media/linked'))],
 ['ruta de escape',p=>{const path=join(p,'cms-demo/content/home.json'),h=JSON.parse(readFileSync(path,'utf8'));h.hero='/media/../README.md';writeFileSync(path,JSON.stringify(h));}],
 ['documento ausente',p=>rmSync(join(p,'cms-demo/content/home.json'))],
 ['archivo referenciado ausente',p=>rmSync(join(p,'media/hero-1600.webp'))],
 ];
 for(let i=0;i<cases.length;i++){const [name,mutate]=cases[i],bad=join(root,'bad-'+i),dest=join(root,'out-'+i);cpSync(seed,bad,{recursive:true});mutate(bad);r=run('import',bad,dest);assert.notEqual(r.status,0,name);assert.equal(existsSync(dest),false,name);console.log('PASS rechaza '+name);}
 assert.notEqual(run('import',seed,valid).status,0,'No sobrescribir destino');
 console.log('PASS exportación, importación, 7 casos adversos y protección de destino');
}finally{rmSync(root,{recursive:true,force:true});}
