// SM Camper 0.5.1: revisión Nearby Search. Caché independiente por alcance.
// No se borran cachés anteriores ni datos locales. No se guardan mapas ni consultas API.
const CACHE='sm051-release-v2-nearby:'+self.registration.scope;
const BASE=new URL(self.registration.scope);
const FILES=['index.html','SM_Camper_04_calculador_final.html','manifest.webmanifest','icon.svg','pernoctas.js'].map(p=>new URL(p,BASE).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})));const index=await cache.match(FILES[0]);if(!(await index.text()).includes('name="sm-camper-release" content="0.5.1"'))throw Error('Versión incompleta');const js=await cache.match(FILES[4]);if(!(await js.text()).includes('Buscador Nearby Search · revisión 2'))throw Error('Buscador sin actualizar');await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{if(event.data?.type!=='SM051_STATUS'||!event.ports[0])return;event.waitUntil((async()=>{const cache=await caches.open(CACHE);const hits=await Promise.all(FILES.map(url=>cache.match(url)));event.ports[0].postMessage({version:'0.5.1',ready:hits.every(Boolean)});})());});
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==BASE.origin)return;
 let target;if(u.pathname===BASE.pathname||u.pathname===BASE.pathname+'index.html')target=FILES[0];else target=FILES.find(f=>new URL(f).pathname===u.pathname);if(!target)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(target))||fetch(req);})());});
