'use strict';
// Los resultados externos solo existen en este diálogo. No se copian al viaje.
(()=>{
const dialog=document.getElementById('nightSearch'), q=id=>document.getElementById('ns-'+id);
const groups=[
 ['camper','Áreas camper',['caravan_site']],
 ['parking','Aparcamientos',['parking_facility']],
 ['camp','Campings',['camping_ground','recreational_camping_ground']],
 ['hotel','Hoteles',['hotel','motel']],
 ['guest','Pensiones y hostales',['bandb_or_guest_house','hostel']],
 ['apartment','Apartamentos',['apartment_rental']]
];
const bucket=[['free','Gratuito'],['low','Económico'],['high','Sobre presupuesto'],['unknown','Sin precio confirmado']];
const checked=(id,list)=>[...q(id).querySelectorAll('input:checked')].map(e=>list.find(x=>x[0]===e.value));
for(const [id,list] of [['types',groups],['prices',bucket]])for(const [k,name] of list){
 const l=el('label'),c=el('input');l.className='checkline';c.type='checkbox';c.checked=id==='prices'||['camper','parking','camp'].includes(k);c.value=k;l.append(c,document.createTextNode(name));q(id).append(l);
}
let target=null, rows=[], controller=null;
const say=s=>q('status').textContent=s;
const point=([lon,lat])=>({type:'point',coordinates:[lon,lat]});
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
 try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return null;
 const a=el('a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch{return null;}
}
function show(list,isDemo){
 rows=[];q('results').replaceChildren();
 for(const v of list){
  const g=groups.find(x=>x[0]===v.group);if(!g)continue;
  const card=div('detail-card'),badge=el('strong'),meta=el('p',g[1]+(Number.isFinite(v.distance)?' · '+(v.distance/1000).toLocaleString('es-ES',{maximumFractionDigits:1})+' km en línea recta':''));
  card.append(el('h4',v.title),meta,el('p',isDemo?'Fuente: ejemplo ficticio':'Fuente: TomTom'),badge);
  if(v.group==='parking'||v.group==='camper')card.append(el('p','Confirma permiso de pernocta y dimensiones antes de ir.'));
  if(v.address)card.append(el('p',v.address));
  if(!isDemo&&v.url){const a=safeLink('Consultar la web indicada por TomTom',v.url);if(a)card.append(a);}
  const row={...v,card,badge,price:v.price??null};
  const l=el('label','Precio por noche que hayas comprobado (€)');const price=el('input');price.type='number';price.min='0';price.step='0.01';price.value=row.price??'';
  price.addEventListener('input',()=>{row.price=price.value!==''&&price.validity.valid?Number(price.value):null;
   // No ocultar la fila mientras se está tecleando el precio.
   badge.textContent=bucket.find(([id])=>id===budget(row))?.[1]||'Con precio; sin presupuesto de referencia';});
  price.addEventListener('change',render);l.append(price);card.append(l);q('results').append(card);rows.push(row);
 }
 render();
}
function fixture(){
 return [
 {group:'camper',title:'Área de ejemplo A',distance:1800,price:0},
 {group:'parking',title:'Aparcamiento de ejemplo B',distance:2500},
 {group:'camp',title:'Camping de ejemplo C',distance:7200,price:18},
 {group:'hotel',title:'Hotel de ejemplo D',distance:4100,price:60},
 {group:'guest',title:'Pensión de ejemplo E',distance:5500,price:42},
 {group:'apartment',title:'Apartamento de ejemplo F',distance:6800,price:130}
 ];
}
function apiKey(){try{return (localStorage.getItem('sm-camper-04-tomtom-key')||'').trim();}catch{return '';}}
function preflight(){
 if(controller)return null;
 if(!navigator.onLine){say('Sin conexión. Puedes abrir el ejemplo o añadir una pernocta manual.');return null;}
 if(!q('ack').checked){say('Comprueba en MyTomTom que el plan es Freemium antes de habilitar una consulta real.');return null;}
 const k=apiKey();
 if(!k){say('No hay clave recordada. Usa «Recordar clave» en el calculador TomTom de la jornada.');return null;}
 return k;
}
async function request(url,options,apply){
 const ctl=new AbortController();controller=ctl;
 const timer=setTimeout(()=>ctl.abort(),16000);q('resolve').disabled=q('go').disabled=q('demo').disabled=true;
 say('Consultando TomTom…');
 try{
   const r=await fetch(url,{...options,signal:ctl.signal,cache:'no-store',credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});
   if(!r.ok){const e=new Error();e.http=r.status;throw e;}
   const result=await r.json();if(dialog.open&&controller===ctl)apply(result);
 }catch(e){if(dialog.open&&controller===ctl)say(e.http===401||e.http===403?'TomTom no autorizó el acceso. Comprueba los permisos de esta API y el dominio de la clave.':e.http===429?'TomTom ha señalado un límite de solicitudes. No se ha reintentado.':e.http===400?'TomTom no ha aceptado la consulta. Prueba otro centro o categoría.':'No se pudo completar la consulta. Puedes añadir una pernocta manual; no se ha reintentado.');}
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
    s.append(new Option(v.address?.freeformAddress||place,p.lat+', '+p.lon));}
  s.hidden=s.options.length===1;say(s.hidden?'No se ha encontrado esa dirección. Prueba con localidad y país.':'Selecciona una coincidencia y pulsa Buscar cerca.');
 });
};
q('matches').onchange=()=>{if(q('matches').value)q('center').value=q('matches').value;};
q('go').onclick=()=>{
 const xy=coords(q('center').value);if(!xy){say('Resuelve primero la dirección o introduce latitud, longitud.');return;}
 const selected=checked('types',groups),km=Number(q('radius').value);
 if(!selected.length){say('Marca al menos un tipo de alojamiento.');return;}
 if(!Number.isInteger(km)||km<1||km>50){say('El radio debe estar entre 1 y 50 km.');return;}
 const k=preflight();if(!k)return;show([],false);
 const body={query:'',origin:point(xy),maxResults:20,filters:{types:['poi'],poiTypes:[...new Set(selected.flatMap(g=>g[2]))],geometry:{type:'circle',center:xy,radiusInMeters:km*1000}},preferences:{geometry:point(xy)}};
 request('https://api.tomtom.com/maps/orbis/places/discover',{method:'POST',headers:{'Content-Type':'application/json','TomTom-Api-Key':k,'TomTom-Api-Version':'3','Attributes':'results(title,poiTypes(id,parentId),subtitles,distanceInMeters,contacts(websites))','Accept-Language':'es-ES'},body:JSON.stringify(body)},j=>{
  if(coords(q('center').value)?.join(',')!==xy.join(',')||Number(q('radius').value)!==km){say('Ha cambiado el centro o el radio. Pulsa Buscar cerca cuando quieras consultar de nuevo.');return;}
  const list=[];
  for(const p of Array.isArray(j.results)?j.results:[]){
   const types=Array.isArray(p?.poiTypes)?p.poiTypes:[];
   const g=groups.find(v=>v[2].some(id=>types.some(t=>t?.id===id)))
      ||groups.find(v=>v[2].some(id=>types.some(t=>t?.parentId===id)));
   if(!g||!selected.includes(g)||typeof p.title!=='string')continue;
   list.push({group:g[0],title:p.title,address:p.address?.freeformAddress||(Array.isArray(p.subtitles)?p.subtitles:[]).join(', '),distance:p.distanceInMeters,url:(Array.isArray(p.contacts)?p.contacts:[]).flatMap(c=>Array.isArray(c?.websites)?c.websites:[])[0]});
  }
  show(list.sort((a,b)=>(a.distance??Infinity)-(b.distance??Infinity)),false);
  say(list.length?'Resultados de TomTom. Precio, disponibilidad y condiciones sin confirmar.':'No aparecieron resultados para esos tipos en el radio indicado.');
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
 say(navigator.onLine?'Prueba primero el ejemplo sin conexión ni consumo.':'Sin conexión: el ejemplo y el alta manual siguen disponibles.');
 show([],false);dialog.showModal();
};
})();
