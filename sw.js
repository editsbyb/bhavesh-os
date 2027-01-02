const CACHE_NAME = 'bhavesh-os-creator-v43';
const ASSETS = [
  "./examples.js?v=43",
  "./hinglish.js?v=43",...Array.from({length:20},(_,i)=>"./reader/covers/"+i+".jpg"),
  "./library.js?v=43","./guides.js?v=43","./guides.css?v=43","./reader/gita.json","./reader/gita1.png","./reader/gita2.png",
  "./brain.css?v=43","./brain.js?v=43",
  "./insights.js?v=43","./books.css?v=43",
  "./moments.css?v=43","./moments.js?v=43",
  "./glass.css?v=43","./forest.css?v=43","./forest-model.js?v=43","./forest.js?v=43","./island/world.mjs?v=43","./island/three.mjs",
  "./daily.css?v=43","./daily.js?v=43",
  "./studio15.css?v=43",
  "./plus.css?v=43","./plus.js?v=43","./page-layout.js?v=43","./books.js?v=43","./reader/pdf.min.mjs","./reader/pdf.worker.min.mjs","./waves/brown.mp3",
  './',
  './index.html', './creator.css?v=43', './creator.js?v=43', './manrope.woff2',
  './features.css?v=43', './challenge.js?v=43', './waves.js?v=43', './motion.js?v=43', './motion.css?v=43',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon-96.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  event.waitUntil(caches.open(CACHE_NAME).then(cache =>
    Promise.allSettled(['orbit','sprout','canopy','grove','river','fauna','rain','forest','tide','night','thunder','creek'].map(id => cache.add('./waves/'+id+'.mp3')))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('bhavesh-os-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const path = new URL(request.url).pathname;
  if (path.endsWith('.apk')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(request.url);
    if (hit) {
      const range = request.headers.get('range');
      if (!range) return hit;
      const bytes = /^bytes=(\d+)-(\d*)$/.exec(range);
      if (!bytes) return fetch(request);
      const buffer = await hit.arrayBuffer();
      const length = buffer.byteLength;
      const first = Number(bytes[1]);
      const last = Math.min(Number(bytes[2] || length-1),length-1);
      if (first > last) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
      return new Response(buffer.slice(first,last+1), {status:206, headers:{
        'Content-Type':'audio/mpeg', 'Content-Length':String(last-first+1),
        'Accept-Ranges':'bytes', 'Content-Range':'bytes '+first+'-'+last+'/'+length
      }});
    }
    const res = await fetch(request);
    if (res.status===200 && res.type==='basic' && !request.headers.has('range')) {
      cache.put(request,res.clone()).catch(()=>{});
    }
    return res;
  })());
});
