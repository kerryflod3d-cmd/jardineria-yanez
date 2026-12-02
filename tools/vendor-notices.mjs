import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
const dir='dist/licenses';
mkdirSync(dir,{recursive:true});
for(const [pkg,name] of [['@fontsource/inter','inter'],['@fontsource/cormorant-garamond','cormorant-garamond'],['leaflet','leaflet']]){
 const base=join('node_modules',pkg);
 const path=['LICENSE','LICENSE.md','LICENSE.txt','OFL.txt','OFL','LICENSE-MIT'].map(f=>join(base,f)).find(existsSync);
 if(!path)throw Error('Licencia no encontrada: '+pkg);
 copyFileSync(path,join(dir,name+'.txt'));
 console.log('Licencia distribuida: '+name);
}
