const CACHE_NAME = 'bhavesh-os-creator-v44';
const ASSETS = [
  "./hinglish.js?v=44",...Array.from({length:20},(_,i)=>"./reader/covers/"+i+".jpg"),
  "./library.js?v=44","./guides.js?v=44","./guides.css?v=44","./reader/gita.json","./reader/gita1.png","./reader/gita2.png",
  "./brain.css?v=44","./brain.js?v=44",
  "./insights.js?v=44","./books.css?v=44",
  "./moments.css?v=44","./moments.js?v=44",
  "./glass.css?v=44","./forest.css?v=44","./forest-model.js?v=44","./forest.js?v=44","./island/world.mjs?v=44","./island/three.mjs",
  "./daily.css?v=44","./daily.js?v=44",
  "./studio15.css?v=44",
  "./plus.css?v=44","./plus.js?v=44","./page-layout.js?v=44","./books.js?v=44","./reader/pdf.min.mjs","./reader/pdf.worker.min.mjs","./waves/brown.mp3",
  './',
  './index.html', './creator.css?v=44', './creator.js?v=44', './manrope.woff2',
  './features.css?v=44', './challenge.js?v=44', './waves.js?v=44', './motion.js?v=44', './motion.css?v=44',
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
