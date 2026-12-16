const cachePrefix='homeboard-apt-', version=cachePrefix+'862cf4440abe788',base=self.registration.scope, paths=['./','./index.html','./icon-192.png','./icon-180.png','./icon-512.png','./manifest.webmanifest','./homeboard.html'].map(p=>new URL(p,base).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{let c=await caches.open(version);await c.addAll(paths);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith(cachePrefix)&&k!==version)await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{let r=e.request,u=new URL(r.url);u.search='';u.hash='';if(r.method!=='GET'||!paths.includes(u.href))return;
 e.respondWith((async()=>{let c=await caches.open(version);try{let q=await fetch(r);if(!q.ok||q.redirected)throw Error();await c.put(u.href,q.clone());return q}catch{return await c.match(u.href)||Response.error()}})())});
