const V='dolgi-435af1faf0',FILES=["./","lang.js","phone.js","manifest.webmanifest","manifest-ky.webmanifest","icon-180.png","icon-192.png","icon-512.png","fonts/golos-cyr.woff2","fonts/golos-cyrx.woff2","fonts/golos-lat.woff2","fonts/literata-cyr.woff2","fonts/literata-cyrx.woff2","fonts/literata-lat.woff2"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('dolgi-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* всё берётся из памяти телефона, поэтому приложение открывается без интернета; новая версия ставится в фоне */
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>(await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true}))||fetch(e.request)));
});
