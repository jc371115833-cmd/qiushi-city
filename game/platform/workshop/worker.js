// Read only preverified, versioned workshop files. Never intercept HTML,
// the analytics endpoint or a different app hosted on the same origin.
const root=self.registration.scope
const bucket='qiushi.workshop.1:'+root
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET'||!r.url.startsWith(root+'assets/')||r.headers.has('Range')||r.cache==='reload')return
  if(!/^assets\/[\w.-]+-[\w-]{8}\.(js|css|glb|mp3)$/.test(r.url.slice(root.length)))return
  event.respondWith(caches.match(r,{cacheName:bucket}).catch(()=>undefined).then(hit=>hit||fetch(r)))
})
