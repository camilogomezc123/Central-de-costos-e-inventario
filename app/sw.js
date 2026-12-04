/* Service worker UCI Occidente 3D: funciona sin conexión. Sube la versión al cambiar archivos. */
const CACHE="uci3d-v9.0";
const FILES=["./","./index.html","./style.css","./inventario.css","./mobile.css","./guia.css","./mejoras.css","./data.js","./inventario_seed.js","./avatares.js","./engine.js","./inventario.js","./app.js","./mobile.js","./guia.js","./mejoras.js","./semanal.js","./semanal.css","./ayudas.js","./ayudas.css","./sheets-sync.js","./sheets-sync.css","./hojas.css","./facil.js","./facil.css","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/apple-touch-icon.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{const net=fetch(r).then(res=>{if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(()=>hit);return hit||net}))});
