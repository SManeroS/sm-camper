'use strict';
// Resultados de TomTom solo en memoria; no se copian al viaje.
(()=>{
const dialog=document.getElementById('nightSearch'), q=id=>document.getElementById('ns-'+id);
const groups=[
 ['camper','Áreas camper',[7360003]],
 ['parking','Aparcamientos',[7369,7369001,7369002,7369003,7369004]],
 ['camp','Campings',[7360,7360001,7360002]],
 ['hotel','Hoteles',[7314,7314001,7314003,7314006]],
 ['guest','Pensiones y hostales',[7314002,7314004]],
 ['apartment','Apartamentos',[7304006]]
];
const bucket=[['free','Gratuito'],['low','Económico'],['high','Sobre presupuesto'],['unknown','Sin precio confirmado']];
const checked=(id,list)=>[...q(id).querySelectorAll('input:checked')].map(e=>list.find(x=>x[0]===e.value));
for(const [id,list] of [['types',groups],['prices',bucket]])for(const [k,name] of list){
 const l=el('label'),c=el('input');l.className='checkline';c.type='checkbox';c.checked=id==='prices'||['camper','parking','camp'].includes(k);c.value=k;l.append(c,document.createTextNode(name));q(id).append(l);
}
let target=null, rows=[], controller=null;
const say=s=>q('status').textContent=s;
function coords(s){
 const m=s.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
 if(!m)return null;const [lat,lon]=m.slice(1).map(Number);
 return Math.abs(lat)<=90&&Math.abs(lon)<=180?[lon,lat]:null;
}
function budget(row){
 if(row.price==null)return 'unknown';
 if(row.price===0)return 'free';
 const v=q(['hotel','guest','apartment'].includes(row.group)?'budget-hotel':'budget-camper').value;
 if(v===''||!Number.isFinite(Number(v))||Number(v)<0)return null;
 return row.price<=Number(v)?'low':'high';
}
function render(){
 const cats=new Set(checked('types',groups).map(x=>x[0])), prices=new Set(checked('prices',bucket).map(x=>x[0]));
 q('count').textContent=rows.length?rows.filter(v=>cats.has(v.group)&&(!budget(v)||prices.has(budget(v)))).length+' de '+rows.length+' resultados visibles.':'';
 for(const row of rows){
   row.card.hidden=!cats.has(row.group)||Boolean(budget(row)&&!prices.has(budget(row)));
   row.badge.textContent=bucket.find(([id])=>id===budget(row))?.[1]||'Con precio; sin presupuesto de referencia';
 }
}
for(const id of ['types','prices','budget-hotel','budget-camper'])q(id).addEventListener('input',render);
for(const [id,value] of [['all-types',true],['clear-types',false]])q(id).onclick=()=>{for(const c of q('types').querySelectorAll('input'))c.checked=value;render();};
function safeLink(label,url){
 try{const u=new URL(/^https?:\/\//i.test(url)?url:'https://'+url);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return null;
 const a=el('a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch{return null;}
}
function show(list,isDemo){
 rows=[];q('results').replaceChildren();
 for(const v of list){
  const g=groups.find(x=>x[0]===v.group);if(!g)continue;
  const card=div('detail-card'),badge=el('strong'),meta=el('p',g[1]+(Number.isFinite(v.distance)?' · '+(v.distance/1000).toLocaleString('es-ES',{maximumFractionDigits:1})+' km en línea recta':''));
  card.append(el('h4',v.title),meta,el('p',isDemo?'Fuente: ejemplo ficticio':'Fuente: TomTom Nearby Search'),badge);
  if(v.group==='parking'||v.group==='camper'||v.group==='camp')card.append(el('p','Confirma permiso de pernocta y dimensiones antes de ir.'));
  if(!isDemo&&['hotel','guest','apartment'].includes(v.group))card.append(el('p','Disponibilidad y aparcamiento adecuado sin confirmar.'));
  if(v.address)card.append(el('p',v.address));
  if(v.phone)card.append(el('p','Teléfono indicado: '+v.phone));
  if(!isDemo&&v.url){const a=safeLink('Consultar la web indicada por TomTom',v.url);if(a)card.append(a);}
  const row={...v,card,badge,price:v.price??null};
  const l=el('label','Precio por noche que hayas comprobado (€)');const price=el('input');price.type='number';price.min='0';price.step='0.01';price.value=row.price??'';
  price.addEventListener('input',()=>{row.price=price.value!==''&&price.validity.valid?Number(price.value):null;
   badge.textContent=bucket.find(([id])=>id===budget(row))?.[1]||'Con precio; sin presupuesto de referencia';});
  price.addEventListener('change',render);l.append(price);card.append(l);q('results').append(card);rows.push(row);
 }
 render();
}
function fixture(){return [
 {group:'camper',title:'Área de ejemplo A',distance:1800,price:0},
 {group:'parking',title:'Aparcamiento de ejemplo B',distance:2500},
 {group:'camp',title:'Camping de ejemplo C',distance:7200,price:18},
 {group:'hotel',title:'Hotel de ejemplo D',distance:4100,price:60},
 {group:'guest',title:'Pensión de ejemplo E',distance:5500,price:42},
 {group:'apartment',title:'Apartamento de ejemplo F',distance:6800,price:130}
];}
function apiKey(){try{return (localStorage.getItem('sm-camper-04-tomtom-key')||'').trim();}catch{return '';}}
function preflight(){
 if(controller)return null;
 if(!navigator.onLine){say('Sin conexión. Puedes abrir el ejemplo o añadir una pernocta manual.');return null;}
 if(!q('ack').checked){say('Comprueba en MyTomTom que el plan es Freemium antes de habilitar una consulta real.');return null;}
 const k=apiKey();if(!k){say('No hay clave recordada. Usa «Recordar clave» en el calculador TomTom de la jornada.');return null;}return k;
}
async function request(url,options,apply){
 const ctl=new AbortController();controller=ctl;
 const timer=setTimeout(()=>ctl.abort(),16000);q('resolve').disabled=q('go').disabled=q('demo').disabled=true;
 say('Consultando TomTom…');
 try{
   const r=await fetch(url,{...options,signal:ctl.signal,cache:'no-store',credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});
   if(!r.ok){const e=new Error();e.http=r.status;throw e;}
   const result=await r.json();if(dialog.open&&controller===ctl)apply(result);
 }catch(e){if(dialog.open&&controller===ctl)say(e.http===401||e.http===403?'TomTom no autorizó el acceso (HTTP '+e.http+'). Comprueba los permisos y el dominio.':e.http===429?'TomTom ha señalado un límite de solicitudes (HTTP 429). No se ha reintentado.':e.http===400?'TomTom no ha aceptado la consulta (HTTP 400).':e.http?'TomTom devolvió HTTP '+e.http+'. No se ha reintentado.':e.name==='AbortError'?'Tiempo de espera agotado. No se ha reintentado.':'No se pudo completar o interpretar la consulta. No se ha reintentado.');}
 finally{clearTimeout(timer);if(controller===ctl){controller=null;q('resolve').disabled=q('go').disabled=q('demo').disabled=false;}}
}
q('center').addEventListener('input',()=>{q('matches').replaceChildren();q('matches').hidden=true;show([],false);});
q('radius').addEventListener('input',()=>{show([],false);});
q('resolve').onclick=()=>{
 const place=q('center').value.trim();if(!place){say('Escribe una localidad o una dirección.');return;}
 if(coords(place)){say('Ya tienes las coordenadas. Pulsa Buscar cerca.');return;}
 const k=preflight();if(!k)return;
 const u=new URL('https://api.tomtom.com/search/2/geocode/'+encodeURIComponent(place)+'.json');u.search=new URLSearchParams({key:k,limit:'5',language:'es-ES'});
 request(u,{},j=>{
  if(q('center').value.trim()!==place){say('El destino ha cambiado. Resuelve la nueva dirección.');return;}
  const s=q('matches');s.replaceChildren(new Option('Selecciona el lugar correcto',''));
  for(const v of Array.isArray(j.results)?j.results:[]){const p=v?.position;if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon))continue;
   const name=v.address?.freeformAddress||place;const country=v.address?.country||v.address?.countryCode||'';
   s.append(new Option([name,country].filter(Boolean).join(' · '),p.lat+', '+p.lon));}
  s.hidden=s.options.length===1;say(s.hidden?'No se ha encontrado esa dirección. Prueba con localidad y país.':'Selecciona una coincidencia y pulsa Buscar cerca.');
 });
};
q('matches').onchange=()=>{if(q('matches').value){q('center').value=q('matches').value;show([],false);}};
function classify(p){
 const ids=new Set((Array.isArray(p?.poi?.categorySet)?p.poi.categorySet:[]).map(c=>Number(c?.id)));
 // Priorizar subcategorías explícitas antes de categorías genéricas.
 return groups.find(g=>g[2].some(id=>id>9999&&ids.has(id)))||groups.find(g=>g[2].some(id=>ids.has(id)));
}
q('go').onclick=()=>{
 const xy=coords(q('center').value);if(!xy){say('Resuelve primero la dirección o introduce latitud, longitud.');return;}
 const selected=checked('types',groups),km=Number(q('radius').value);
 if(!selected.length){say('Marca al menos un tipo de alojamiento.');return;}
 if(!Number.isInteger(km)||km<1||km>50){say('El radio debe estar entre 1 y 50 km.');return;}
 const k=preflight();if(!k)return;show([],false);
 const u=new URL('https://api.tomtom.com/search/2/nearbySearch/.json');
 u.search=new URLSearchParams({key:k,lat:String(xy[1]),lon:String(xy[0]),radius:String(km*1000),limit:'20',language:'es-ES',categorySet:[...new Set(selected.flatMap(g=>g[2]))].join(',')});
 request(u,{},j=>{
  if(coords(q('center').value)?.join(',')!==xy.join(',')||Number(q('radius').value)!==km){say('Ha cambiado el centro o el radio. Pulsa Buscar cerca cuando quieras consultar de nuevo.');return;}
  if(!Array.isArray(j.results)){say('TomTom no devolvió una lista de resultados válida.');return;}
  const list=[];
  for(const p of j.results){const g=classify(p);if(!g||!selected.includes(g)||typeof p.poi?.name!=='string')continue;
   list.push({group:g[0],title:p.poi.name,address:p.address?.freeformAddress,distance:Number.isFinite(p.dist)?p.dist:undefined,url:p.poi.url,phone:p.poi.phone});}
  show(list.sort((a,b)=>(a.distance??Infinity)-(b.distance??Infinity)),false);
  say(list.length?'Resultados de TomTom Nearby Search. Precio, disponibilidad y condiciones sin confirmar. (Máximo 20 por consulta.)':'No se han encontrado resultados clasificables para esos tipos en el radio indicado.');
 });
};
q('demo').onclick=()=>{show(fixture(),true);say('Ejemplo ficticio: no son alojamientos reales. No se han consumido consultas.');};
q('manual').onclick=()=>{
 if(!target?.isConnected)return;
 const role=q('role').value;const dest=target;dialog.close();detailCard(dest,'night',{role});
 const card=dest.lastElementChild;card.scrollIntoView({block:'center'});card.querySelector('input')?.focus({preventScroll:true});
};
q('close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{controller?.abort();controller=null;target=null;show([],false);q('resolve').disabled=q('go').disabled=q('demo').disabled=false;});
window.openNightSearch=(list,destination)=>{
 target=list;q('center').value=destination;q('matches').replaceChildren();q('matches').hidden=true;q('ack').checked=false;
 say(navigator.onLine?'Buscador Nearby Search · revisión 2. Prueba primero el ejemplo sin conexión ni consumo.':'Sin conexión: el ejemplo y el alta manual siguen disponibles.');
 show([],false);dialog.showModal();
};
})();
