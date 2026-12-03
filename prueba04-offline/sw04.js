// Alcance exclusivo de la carpeta de prueba. No toca cachés de 0.3.1.
const CACHE = 'sm04-offline-preview-v1';
const BASE = new URL(self.registration.scope);
const FILES = ['index.html','SM_Camper_04_calculador4.html'].map(p=>new URL(p,BASE).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==BASE.origin)return;
let target=u.href;if(u.pathname===BASE.pathname||u.pathname===BASE.pathname+'index.html')target=FILES[0];else if(u.pathname===BASE.pathname+'SM_Camper_04_calculador4.html')target=FILES[1];else return;
// Solo archivos estáticos de esta versión. Nunca consultas API, claves ni mapas.
event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(target))||fetch(req);})());});
