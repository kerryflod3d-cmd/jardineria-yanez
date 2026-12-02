import {readFileSync,writeFileSync} from 'node:fs';
function edit(path,fn){const before=readFileSync(path,'utf8');const after=fn(before);if(after===before)throw Error('No changes: '+path);writeFileSync(path,after)}
edit('src/layouts/CinematicPage.astro',s=>{
 const imports=["@fontsource/inter/latin-400.css","@fontsource/inter/latin-500.css","@fontsource/inter/latin-600.css","@fontsource/cormorant-garamond/latin-400.css","@fontsource/cormorant-garamond/latin-500.css","@fontsource/cormorant-garamond/latin-600.css","@fontsource/cormorant-garamond/latin-500-italic.css"].map(p=>"import '"+p+"';").join('\n');
 return s.replace(/^---\n/,'---\n'+imports+'\n').replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com"\/>.*?<link href="https:\/\/fonts\.googleapis\.com\/[^"]+" rel="stylesheet"\/>\n/,'');
});
edit('src/components/cinematic/Coverage.astro',s=>{
 const start=s.indexOf('function load(){'),end=s.indexOf("if('IntersectionObserver'in window)",start);
 if(start<0||end<0)throw Error('Map loader not found');
 const loader=`async function load(){if(started)return;started=true;try{const [module]=await Promise.all([import('leaflet'),import('leaflet/dist/leaflet.css')]);const L=module.default??module;map=L.map(box,{scrollWheelZoom:false});const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);tiles.on('tileerror',()=>{status.textContent='Cartografía no disponible o parcial. Abre OpenStreetMap para consultarla.'});places.forEach(([name,lat,lon])=>{const m=L.circleMarker([lat,lon],{radius:name==='Retiro'?9:6,color:'#263d24',fillColor:'#b7d36e',fillOpacity:1,weight:2}).bindTooltip(name,{permanent:true,direction:'right'}).bindPopup(name+' · Localidad atendida').addTo(map);markers.set(name,m);m.on('click',()=>select(name))});map.fitBounds(places.map(p=>[p[1],p[2]]),{padding:[24,24]});status.textContent='Localidades atendidas · desplaza o acerca el mapa.';if(selected)select(selected)}catch{status.textContent='No se pudo cargar el mapa. Abre OpenStreetMap.'}}
`;
 return (s.slice(0,start)+loader+s.slice(end)).replace('<script is:inline>','<script>');
});
const layout=readFileSync('src/layouts/CinematicPage.astro','utf8');
if(layout.includes('fonts.googleapis.com')||layout.includes('fonts.gstatic.com'))throw Error('External fonts still present');
if(readFileSync('src/components/cinematic/Coverage.astro','utf8').includes('unpkg.com'))throw Error('External Leaflet still present');
